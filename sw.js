/* 제이플음악노트 오프라인 — 앱 파일만 저장, 곡은 다루지 않음 */
const V='jplemusicnote-0.4.0',F=['./','app.css','app.js','js/dsp.js','js/music.js','js/score.js','js/worker.js','lib/vexflow.js','lib/lame.js','lib/stretch.js','js/slow.js','lib/ort.webgpu.min.js','lib/ort-wasm-simd-threaded.asyncify.mjs','lib/fflate.js','fonts/PretendardVariable.woff2','logo.png','mn.webp','mn-s.webp','icon180.png','icon-mask.png','icon.png','icon512.png','manifest.webmanifest','demo.zip'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('jplemusicnote-')&&n!==V).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||!u.href.startsWith(self.registration.scope))return;
 // 큰 계산 파일은 처음 쓸 때 저장, 여러 코어를 쓰려면 아래 두 머리글이 필요
 const big=/\.wasm$/.test(u.pathname),iso=r=>{if(!r||r.status===0||r.status===206)return r;const h=new Headers(r.headers);h.set('Cross-Origin-Opener-Policy','same-origin');h.set('Cross-Origin-Embedder-Policy','require-corp');h.set('Cross-Origin-Resource-Policy','same-origin');return new Response(r.body,{status:r.status,statusText:r.statusText,headers:h})};
 e.respondWith(caches.open(V).then(async c=>{let r=await c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true});if(!r){r=await fetch(e.request);if(big&&r.ok)await c.put(e.request,r.clone())}return iso(r)}))});
