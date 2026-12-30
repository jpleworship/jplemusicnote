# 새 버전 올리기 전에 실행: 파일마다 지문을 적어 바뀐 것만 다시 받게 함.  python3 tools/release.py 0.5.0
import sys,re,hashlib,glob,json
F=['app.css','app.js']+sorted(glob.glob('js/*.js'))+['lib/vexflow.js','lib/lame.js','lib/stretch.js','lib/ort.webgpu.min.js','lib/ort-wasm-simd-threaded.asyncify.mjs','lib/fflate.js','fonts/PretendardVariable.woff2','logo.png','mn.webp','mn-s.webp','icon180.png','icon-mask.png','icon.png','icon512.png','manifest.webmanifest','demo.zip']+sorted(glob.glob('logo/*.webp'))
h=lambda p:hashlib.sha1(open(p,'rb').read()).hexdigest()[:10]
M={'./':h('index.html'),**{f:h(f) for f in F}};B={'lib/ort-wasm-simd-threaded.asyncify.wasm':h('lib/ort-wasm-simd-threaded.asyncify.wasm')}
s=open('sw.js').read();s=re.sub(r"const V='[^']*',F=.*?;\n",lambda m:f"const V='jplemusicnote-{sys.argv[1]}',F={json.dumps(M,separators=(',',':'))},BIG={json.dumps(B,separators=(',',':'))};\n",s,1,re.S);open('sw.js','w').write(s);print(sys.argv[1],len(M))
