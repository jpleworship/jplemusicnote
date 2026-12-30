/* 제이플음악노트 오프라인 — 앱 파일만 저장, 곡은 다루지 않음 */
const V='jplemusicnote-0.1.0',F=['./','app.css','app.js','lib/fflate.js','fonts/PretendardVariable.woff2','logo.png','icon.png','icon512.png','manifest.webmanifest','demo.zip'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('jplemusicnote-')&&n!==V).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||!u.href.startsWith(self.registration.scope))return;
 e.respondWith(caches.open(V).then(c=>c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
