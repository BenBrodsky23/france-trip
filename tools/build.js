// builds the self-hosted version: page shell + encrypted trip, offline support, home screen icon
const fs=require('fs'),c=require('crypto'),{chromium}=require('playwright');const [src,codeFile]=process.argv.slice(2),out=require('path').join(__dirname,'..');
// use: node tools/build.js <folder of the private app> <file holding the trip code>
if(!src||!codeFile)throw 'usage: node tools/build.js <private app folder> <trip code file>';
(async()=>{fs.mkdirSync(out+'/lib',{recursive:true});fs.mkdirSync(out+'/map',{recursive:true});
for(const f of['lib/d3-array.min.js','lib/d3-geo.min.js','lib/bricolage.woff2','lib/figtree.woff2','map/world.json','map/paris.json','map/riviera.json'])fs.copyFileSync(`${src}/${f}`,`${out}/${f}`);
const code=fs.readFileSync(codeFile,'utf8').trim();if(!/^[a-z0-9]{12}$/.test(code))throw 'unexpected trip code';
let h=fs.readFileSync(src+'/index.html','utf8');const i=h.lastIndexOf('<script>'),j=h.lastIndexOf('</script>');const js=h.slice(i+8,j).replace('<div class="share"><claude-share></claude-share></div>','');
const salt=c.randomBytes(16),iv=c.randomBytes(12),key=c.pbkdf2Sync(code,salt,600000,32,'sha256'),e=c.createCipheriv('aes-256-gcm',key,iv);
fs.writeFileSync(out+'/trip.bin',Buffer.concat([salt,iv,e.update(js,'utf8'),e.final(),e.getAuthTag()]));
const boot=`
(async()=>{const $=i=>document.getElementById(i),norm=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');let bin=null;
const load=async()=>bin||(bin=await fetch('trip.bin').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}));
async function open(code){const b=await load(),k=await crypto.subtle.importKey('raw',new TextEncoder().encode(code),'PBKDF2',false,['deriveKey']),key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:b.slice(0,16),iterations:600000,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['decrypt']);
 const t=new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(16,28)},key,b.slice(28)));try{localStorage.setItem('trip-code',code)}catch{}
 $('gate').remove();document.body.dataset.tab='plan';const s=document.createElement('script');s.textContent=t;document.body.append(s)}
let saved='';try{saved=localStorage.getItem('trip-code')||''}catch{}
for(const c of new Set([norm(location.hash),saved]))if(c)try{return await open(c)}catch{}
$('gate').classList.add('ask');
$('gate').onsubmit=async e=>{e.preventDefault();const m=$('msg'),b=$('unlock');b.disabled=true;m.textContent='Opening…';try{await load()}catch{m.textContent='No connection. Try again.';b.disabled=false;return}try{await open(norm($('code').value))}catch{m.textContent='That code didn’t work. Check it and try again.';b.disabled=false}};
})();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
`;
h=h.slice(0,i)+'<script>'+boot+h.slice(j);
h=h.replace(/<meta name="claude:search"[^>]*>\n/,`<meta name="robots" content="noindex,nofollow">\n<meta name="referrer" content="no-referrer">\n<meta name="theme-color" content="#fdf6ea">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="France trip">\n<meta name="apple-mobile-web-app-status-bar-style" content="default">\n<link rel="apple-touch-icon" href="icon-180.png">\n<link rel="icon" href="icon-180.png">\n<link rel="manifest" href="app.webmanifest">\n`)
 .replace('<body data-tab="plan">',`<body data-tab="lock">\n<form id="gate"><img src="icon-180.png" alt="" width="84" height="84"><div class="q"><h1>France trip</h1><label for="code">Enter the trip code</label><input id="code" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" required><button type="submit" id="unlock">Open</button><p id="msg" role="status"></p></div></form>`)
 .replace('</style>',`[data-tab=lock] #app,[data-tab=lock] #tabs{display:none}#gate{position:fixed;inset:0;z-index:9;background:var(--bg);display:grid;place-content:center;justify-items:center;gap:18px;padding:24px;text-align:center}#gate img{border-radius:20px}#gate .q{display:none;width:min(320px,84vw)}#gate.ask .q{display:grid;gap:12px}#gate label{color:var(--soft)}#gate input{font:600 20px/1.2 inherit;font-family:inherit;color:var(--ink);background:#fff;border:2px solid #d8ccb4;border-radius:14px;height:54px;text-align:center;letter-spacing:.06em;width:100%}#gate button{height:54px;border-radius:14px;background:var(--ink);color:#fff;font-weight:700;font-size:18px;text-align:center}#gate button:disabled{opacity:.6}#msg{min-height:24px;color:#b3261e;font-weight:600}\n</style>`);
fs.writeFileSync(out+'/index.html',h);
fs.writeFileSync(out+'/app.webmanifest',JSON.stringify({name:'France trip',short_name:'France trip',display:'standalone',background_color:'#fdf6ea',theme_color:'#fdf6ea',icons:[{src:'icon-180.png',sizes:'180x180',type:'image/png'},{src:'icon-512.png',sizes:'512x512',type:'image/png'}]}));
fs.writeFileSync(out+'/robots.txt','User-agent: *\nDisallow: /\n');
const ver=c.createHash('sha256').update(h).update(fs.readFileSync(out+'/trip.bin')).digest('hex').slice(0,10);
fs.writeFileSync(out+'/sw.js',`const V='trip-${ver}',F=['./','trip.bin','app.webmanifest','icon-180.png','lib/d3-array.min.js','lib/d3-geo.min.js','lib/bricolage.woff2','lib/figtree.woff2','map/world.json','map/paris.json','map/riviera.json'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('trip-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
/* newest copy when online, saved copy when not */
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;const key=r.mode==='navigate'?'./':r;
 const saved=()=>caches.open(V).then(c=>c.match(key));
 if(/\\/(map|lib)\\//.test(u.pathname))return e.respondWith(saved().then(m=>m||fetch(r)));
 e.respondWith(Promise.race([fetch(r),new Promise((_,n)=>setTimeout(n,4000))]).then(x=>x.ok?x:saved().then(m=>m||x)).catch(()=>saved().then(m=>m||fetch(r))))});
`);
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#fff"/><rect width="150" height="512" fill="#2447c9"/><rect x="362" width="150" height="512" fill="#d9302a"/><g transform="translate(34 32) scale(9.250)"><g stroke="#fff" stroke-width="3.500" stroke-linejoin="round"><path fill="#14286b" d="M23 3h2v5h-2zM21.5 8h5l.8 9H20.700zM20.300 19h7.400q1 7 3 11H17.300q2-4 3-11zM16.300 32h15.400q2.600 6 7.300 12h-7.500q-1.500-7-7.500-7t-7.500 7H9q4.700-6 7.300-12z"/></g><path fill="#14286b" d="M23 3h2v5h-2zM21.5 8h5l.8 9H20.700zM20.300 19h7.400q1 7 3 11H17.300q2-4 3-11zM16.300 32h15.400q2.600 6 7.300 12h-7.500q-1.500-7-7.500-7t-7.500 7H9q4.700-6 7.300-12z"/></g><g transform="translate(300 432) rotate(-62) scale(1.9)"><rect x="0" y="0" width="100" height="24" rx="12" fill="#e2a347"/><path d="M6 6q44-7 88 0" stroke="#f3c778" stroke-width="4" fill="none" stroke-linecap="round"/><g stroke="#a9651f" stroke-width="4.5" stroke-linecap="round"><path d="M20 17l8-10M38 17l8-10M56 17l8-10M74 17l8-10"/></g></g></svg>`;
const b=await chromium.launch();for(const n of[180,512]){const p=await b.newPage({viewport:{width:n,height:n}});await p.setContent(`<style>body{margin:0}svg{display:block;width:${n}px}</style>${svg}`);await p.screenshot({path:`${out}/icon-${n}.png`})}await b.close();
// nothing private may be readable in the plain files
const D=js.slice(js.indexOf('const AP='),js.indexOf('DAYS.forEach')),leaks=[code,...new Set([...D.matchAll(/'([^'\n]{5,})'/g)].map(m=>m[1]))].filter(x=>!['Paris','Nice','paris','riviera'].includes(x));if(leaks.length<50)throw 'leak check found no trip data to look for';let bad=0;for(const f of['index.html','sw.js','app.webmanifest','trip.bin']){const t=fs.readFileSync(`${out}/${f}`,'latin1');const l=leaks.filter(x=>t.includes(x));if(l.length){bad=1;console.error('LEAK in',f,l.length,process.env.SHOW?l:'')}}if(bad)process.exit(1);console.log('built',ver)})()
