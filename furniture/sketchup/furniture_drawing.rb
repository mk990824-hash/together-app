# encoding: UTF-8
# 가구 제작도: 고른 가구를 A3 제작도(평면, 정면, 측면, 단면, 3D)로 만든다
require 'sketchup.rb'
require 'extensions.rb'

module FurnitureDrawing
  unless file_loaded?(__FILE__)
    ext = SketchupExtension.new('가구 제작도', File.join(File.dirname(__FILE__), 'furniture_drawing', 'main'))
    ext.version = '1.2.0'
    ext.description = '고른 가구를 제작도로 만들어 캐드, PDF, 이미지로 저장합니다.'
    Sketchup.register_extension(ext, true)
    file_loaded(__FILE__)
  end
end
