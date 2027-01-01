# encoding: UTF-8
require 'json'
require 'base64'
require 'digest'
require 'fileutils'

module FurnitureDrawing
  DIR = File.dirname(__FILE__).dup.force_encoding('UTF-8')
  MM = 25.4
  SITE = 'https://mk990824-hash.github.io/together-app/furniture/'
  FILES = %w[app.html core.js samples.js font.js jspdf.js].freeze

  # 선택이 바뀌면 열려 있는 창에 새 가구를 보낸다
  class Picker < Sketchup::SelectionObserver
    def onSelectionBulkChange(_sel); FurnitureDrawing.later; end
    def onSelectionAdded(_sel, _entity); FurnitureDrawing.later; end
  end

  # 모델을 고치거나 그룹 편집을 끝내면 도면도 다시 그린다
  class Changes < Sketchup::ModelObserver
    def onTransactionCommit(_model); FurnitureDrawing.later; end
    def onTransactionUndo(_model); FurnitureDrawing.later; end
    def onTransactionRedo(_model); FurnitureDrawing.later; end
    def onActivePathChanged(_model); FurnitureDrawing.later; end
  end

  # 다른 파일을 열면 그 파일의 선택을 따라간다
  class AppWatch < Sketchup::AppObserver
    def onNewModel(model); FurnitureDrawing.watch(model); end
    def onOpenModel(model); FurnitureDrawing.watch(model); end
    def onActivateModel(model); FurnitureDrawing.watch(model); end
  end

  class << self
    def open
      if @dialog && @dialog.visible?
        @dialog.bring_to_front
        return send_selection
      end
      @dialog = UI::HtmlDialog.new(dialog_title: '가구 제작도', preferences_key: 'furniture_drawing', scrollable: true,
                                   resizable: true, width: 1100, height: 720, min_width: 740, min_height: 480,
                                   style: UI::HtmlDialog::STYLE_DIALOG)
      @dialog.add_action_callback('fd_ready') { |_c| @sent = nil; send_form; send_selection }
      @dialog.add_action_callback('fd_form') { |_c, data| File.binwrite(form_path, data.to_s) }
      @dialog.add_action_callback('fd_save') { |_c, name, data| save(name, data) }
      @dialog.set_file(File.join(app_dir, 'app.html'))
      watch(Sketchup.active_model)
      unless @app
        @app = AppWatch.new
        Sketchup.add_observer(@app)
      end
      @dialog.show
      update
    end

    # ---- 화면 파일 자동 업데이트. 받은 파일은 내 PC의 사용자 폴더에 둔다
    def home
      @home ||= begin
        base = ENV['APPDATA'] ? ENV['APPDATA'].dup.encode('UTF-8') : File.join(Dir.home, 'Library', 'Application Support')
        dir = File.join(base.tr('\\', '/'), 'FurnitureDrawing')
        FileUtils.mkdir_p(dir)
        dir
      end
    end

    def manifest(dir)
      JSON.parse(File.read(File.join(dir, 'version.json'), encoding: 'UTF-8'))
    rescue StandardError
      { 'version' => 0, 'files' => {} }
    end

    # 설치 파일에 든 것과 받아 둔 것 중 새 것
    def app_dir
      got = Dir.children(home).grep(/\Aapp-\d+\z/).map { |n| File.join(home, n) }
      ([DIR] + got).max_by { |d| manifest(d)['version'].to_i }
    rescue StandardError
      DIR
    end

    def update
      return if @req
      now = app_dir
      get("version.json?t=#{Time.now.to_i}") do |body|
        info = JSON.parse(body)
        next if info['version'].to_i <= manifest(now)['version'].to_i
        next unless info['files'].is_a?(Hash) && info['files'].keys.sort == FILES.sort
        tmp = File.join(home, 'tmp')
        FileUtils.rm_rf(tmp)
        FileUtils.mkdir_p(tmp)
        fetch(info, now, tmp, FILES.dup)
      end
    end

    # 바뀐 파일만 하나씩 받는다. 하나라도 다르면 쓰던 버전을 그대로 쓴다
    def fetch(info, now, tmp, left)
      name = left.shift
      return install(info, tmp) unless name
      want = info['files'][name]
      old = File.join(now, name)
      if File.file?(old) && Digest::SHA256.file(old).hexdigest == want
        FileUtils.cp(old, File.join(tmp, name))
        return fetch(info, now, tmp, left)
      end
      get("#{name}?v=#{want}") do |body|
        raise "#{name} 내용이 달라요" unless Digest::SHA256.hexdigest(body.b) == want
        File.binwrite(File.join(tmp, name), body)
        fetch(info, now, tmp, left)
      end
    end

    def install(info, tmp)
      File.write(File.join(tmp, 'version.json'), JSON.generate(info), encoding: 'UTF-8')
      dir = File.join(home, "app-#{info['version'].to_i}")
      FileUtils.rm_rf(dir)
      FileUtils.mv(tmp, dir)
      (Dir.children(home).grep(/\Aapp-\d+\z/) - [File.basename(dir)]).each { |n| FileUtils.rm_rf(File.join(home, n)) }
      @dialog.set_file(File.join(dir, 'app.html')) if @dialog && @dialog.visible?
    end

    def get(path)
      @req = Sketchup::Http::Request.new(SITE + path, Sketchup::Http::GET)
      @req.start do |_req, res|
        @req = nil
        begin
          yield res.body if res.status_code == 200
        rescue StandardError => e
          puts "furniture_drawing update: #{e.message}"
        end
      end
    end

    # 폼은 인터넷에 올리지 않고 내 PC에만 둔다
    def form_path
      File.join(home, 'form.json')
    end

    def send_form
      return unless File.file?(form_path)
      @dialog.execute_script("window.FDAPP && FDAPP.form && FDAPP.form(#{js(File.read(form_path, encoding: 'UTF-8'))})")
    end

    def watch(model)
      @picker ||= Picker.new
      model.selection.remove_observer(@picker)
      model.selection.add_observer(@picker)
      @changes ||= Changes.new
      model.remove_observer(@changes)
      model.add_observer(@changes)
      later
    end

    # 새로 고른 가구. 고른 게 없으면 보던 가구를 그대로 쓴다
    def pick(model)
      path = model.active_path || []
      return nil if (@target || []).any? { |e| path.include?(e) } # 가구 안을 편집하는 중
      sel = model.selection.to_a
      @target = sel unless sel.empty?
      (@target || []).select(&:valid?)
    end

    # 한 번 고를 때 알림이 여러 번 와도 한 번만 보낸다
    def later
      return unless @dialog && @dialog.visible?
      UI.stop_timer(@timer) if @timer
      @timer = UI.start_timer(0.15, false) { @timer = nil; send_selection }
    end

    def send_selection
      sel = pick(Sketchup.active_model)
      return if sel.nil? || sel.empty?
      data = extract(sel)
      return message('면이 있는 가구 그룹을 골라 주세요.') if data[:tri].empty?
      data[:id] = sel.map(&:entityID).join('-')
      return if data.hash == @sent
      @sent = data.hash
      @dialog.execute_script("FDAPP.load(#{js(data)})")
    rescue StandardError => e
      puts "furniture_drawing: #{e.message}\n#{e.backtrace.first(5).join("\n")}"
      message('이 가구를 읽지 못했어요. 그룹으로 묶어서 다시 골라 주세요.')
    end

    def message(text)
      @dialog.execute_script("FDAPP.msg(#{js(text)}, 1)")
    end

    def js(obj)
      JSON.generate(obj).gsub("\u2028", '').gsub("\u2029", '')
    end

    # ---- 형상 읽기. 결과 단위는 mm
    def extract(list)
      out = { name: '가구', tri: [], tm: [], tg: [], edge: [], soft: [], mats: [] }
      ctx = { out: out, mats: {}, part: 0 }
      single = list.length == 1 && container?(list[0]) ? list[0] : nil
      if single
        n = single.name.to_s
        n = single.definition.name.to_s if n.empty? && single.is_a?(Sketchup::ComponentInstance)
        out[:name] = n unless n.empty?
      end
      walk(list, frame(single), nil, ctx)
      out
    end

    def container?(e)
      e.is_a?(Sketchup::Group) || e.is_a?(Sketchup::ComponentInstance)
    end

    # 비스듬히 놓인 가구도 똑바로 그리도록 가구의 가로 축에 맞춘다
    def frame(inst)
      x = X_AXIS
      if inst && inst.transformation.zaxis.parallel?(Z_AXIS)
        a = inst.transformation.xaxis
        v = Geom::Vector3d.new(a.x, a.y, 0)
        x = v.normalize if v.length > 0
      end
      Geom::Transformation.axes(ORIGIN, x, Z_AXIS.cross(x), Z_AXIS).inverse
    end

    def visible?(e)
      !e.hidden? && e.layer.visible?
    end

    def walk(list, tr, mat, ctx)
      faces = []
      edges = []
      list.each do |e|
        if e.is_a?(Sketchup::Face) then faces << e if visible?(e)
        elsif e.is_a?(Sketchup::Edge) then edges << e
        elsif container?(e)
          walk(e.definition.entities.to_a, tr * e.transformation, e.material || mat, ctx) if visible?(e)
        end
      end
      return if faces.empty?
      ctx[:part] += 1
      normals = {}
      faces.each { |f| normals[f] = face(f, tr, mat, ctx) }
      edges.each { |e| edge(e, tr, normals, ctx) if e.layer.visible? }
    end

    def face(f, tr, mat, ctx)
      out = ctx[:out]
      m = material(f.material || f.back_material || mat, ctx)
      mesh = f.mesh(0)
      pts = mesh.points.map { |p| mm(tr * p) }
      normal = nil
      mesh.polygons.each do |poly|
        a, b, c = poly.map { |i| pts[i.abs - 1] }
        n = cross(a, b, c)
        next unless n
        normal ||= n
        out[:tri] << (a + b + c)
        out[:tm] << m
        out[:tg] << ctx[:part]
      end
      normal
    end

    def edge(e, tr, normals, ctx)
      line = mm(tr * e.start.position) + mm(tr * e.end.position)
      if e.soft? || e.smooth?
        n = e.faces.map { |f| normals[f] }.compact
        ctx[:out][:soft] << (line + n[0] + n[1]) if n.length == 2
      elsif !e.hidden?
        ctx[:out][:edge] << line
      end
    end

    def mm(p)
      [p.x, p.y, p.z].map { |v| (v.to_f * MM).round(3) }
    end

    def cross(a, b, c)
      u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
      v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
      n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
      l = Math.sqrt(n.sum { |x| x * x })
      l < 1e-6 ? nil : n.map { |x| (x / l).round(5) }
    end

    def material(m, ctx)
      ctx[:mats][m] ||= begin
        c = m ? m.color : nil
        ctx[:out][:mats] << { name: m ? m.display_name.to_s : '',
                              color: c ? format('#%02x%02x%02x', c.red, c.green, c.blue) : '#e8e6e0' }
        ctx[:out][:mats].length - 1
      end
    end

    # ---- 저장하고 연결된 프로그램(캐드, PDF 뷰어)으로 연다
    def save(name, data)
      path = UI.savepanel('저장할 위치', nil, name)
      return message('저장을 취소했어요.') unless path
      ext = File.extname(name)
      path += ext unless File.extname(path).downcase == ext
      File.binwrite(path, Base64.decode64(data))
      @dialog.execute_script("FDAPP.msg(#{js('저장했어요: ' + File.basename(path))})")
      UI.openURL('file:///' + path.tr('\\', '/').gsub(/[^A-Za-z0-9\-_.~\/:]/) { |ch| ch.bytes.map { |b| format('%%%02X', b) }.join })
    rescue SystemCallError
      message('저장하지 못했어요. 같은 파일이 캐드에 열려 있으면 닫고 다시 눌러 주세요.')
    end
  end

  unless file_loaded?(__FILE__)
    cmd = UI::Command.new('가구 제작도') { FurnitureDrawing.open }
    cmd.tooltip = '가구 제작도'
    cmd.status_bar_text = '고른 가구를 제작도로 만듭니다.'
    cmd.small_icon = cmd.large_icon = File.join(DIR, 'icon.png')
    UI.menu('Extensions').add_item(cmd)
    bar = UI::Toolbar.new('가구 제작도')
    bar.add_item(cmd)
    bar.show
    file_loaded(__FILE__)
  end
end
