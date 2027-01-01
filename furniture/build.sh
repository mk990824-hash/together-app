#!/bin/bash
# furniture 폴더에서 실행: 버전 파일을 새로 쓰고 rbz를 만든다
set -e; cd "$(dirname "$0")"
python3 - <<'P'
import hashlib,json,time
f=['app.html','core.js','samples.js','font.js','jspdf.js']
json.dump({'version':int(time.strftime('%Y%m%d%H%M')),'files':{n:hashlib.sha256(open(n,'rb').read()).hexdigest() for n in f}},open('version.json','w'),indent=1)
P
ruby -c sketchup/furniture_drawing/main.rb
T=$(mktemp -d); cp -r sketchup/. $T; cp app.html core.js samples.js font.js jspdf.js version.json LICENSE-Pretendard.txt $T/furniture_drawing/
rm -f "$T/out.rbz"; (cd $T && zip -qr out.rbz furniture_drawing.rb furniture_drawing); mv $T/out.rbz "${1:-furniture_drawing.rbz}"; rm -rf $T
