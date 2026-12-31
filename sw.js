const V='trip-b8cf4d43f2',F=['./','trip.bin','app.webmanifest','icon-180.png','lib/d3-array.min.js','lib/d3-geo.min.js','lib/bricolage.woff2','lib/figtree.woff2','map/world.json','map/paris.json','map/riviera.json'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('trip-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
/* newest copy when online, saved copy when not */
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;const key=r.mode==='navigate'?'./':r;
 const saved=()=>caches.open(V).then(c=>c.match(key));
 if(/\/(map|lib)\//.test(u.pathname))return e.respondWith(saved().then(m=>m||fetch(r)));
 e.respondWith(Promise.race([fetch(r),new Promise((_,n)=>setTimeout(n,4000))]).then(x=>x.ok?x:saved().then(m=>m||x)).catch(()=>saved().then(m=>m||fetch(r))))});
