// Opens Next Stop without a signal, and shows ride notifications. The rules are in AGENTS.md ("Without a signal").
//
// Code is kept only when it matches offline.json, the list made for each release, and the page is kept last, when every
// file it needs is there. So what opens offline is always one complete release. Anything that doesn't match is simply
// not kept, and the app loads from the network as if this file didn't exist. {"off":true} in offline.json switches it off.
const CODE='code-1',DATA='data-1',PAGE='/',MAX_FILES=220,MAX_SIZE=9e6,FRESH=6*36e5;
const wait=ms=>new Promise(done=>setTimeout(done,ms));
const hash=async bytes=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].slice(0,12).map(x=>x.toString(16).padStart(2,'0')).join('');
const isCode=u=>/^\/[\w-]+\.(?:mjs|js|css)$/.test(u.pathname)&&u.pathname!=='/sw.js'&&/^\?v=\d+$/.test(u.search);
const isData=u=>/^\/[\w./-]+\.(?:bin|json|webmanifest|png|jpg|svg)$/.test(u.pathname)&&u.pathname!=='/offline.json';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k!==CODE&&k!==DATA)await caches.delete(k);await self.registration.navigationPreload?.enable().catch(()=>{});await clients.claim();})()));

self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.origin!==location.origin||u.pathname.startsWith('/api/')||r.headers.has('range'))return;
 if(r.mode==='navigate'){if(u.pathname===PAGE)e.respondWith(page(e,r));return;}
 if(isCode(u))e.respondWith(code(r));else if(isData(u))e.respondWith(data(e,r,u));
});
// The newest page when there's a connection. The kept one when there's none, or when it takes too long to answer.
async function page(e,r){
 const ask=Promise.resolve(e.preloadResponse).then(x=>x||fetch(r));ask.catch(()=>{});
 const kept=await caches.open(CODE).then(c=>c.match(PAGE)).catch(()=>null);if(!kept)return ask;
 const live=ask.then(x=>x.ok?x:Promise.reject(Error(x.status)));live.catch(()=>{});
 return Promise.race([live.catch(()=>kept),wait(2500).then(()=>kept)]);
}
const code=async r=>await caches.open(CODE).then(c=>c.match(r.url)).catch(()=>null)||fetch(r);
// Maps, stops and timetables: the kept copy at once, and a newer one for next time if the site has it.
async function data(e,r,u){
 const c=await caches.open(DATA).catch(()=>null);if(!c)return fetch(r);const kept=await c.match(r.url).catch(()=>null);
 if(!kept){const got=await fetch(r);if(got.ok)e.waitUntil(keep(c,r.url,u,got.clone()).catch(()=>{}));return got;}
 if(Date.now()-(+kept.headers.get('x-kept')||0)>FRESH)e.waitUntil(fetch(r.url,{cache:'no-cache'}).then(x=>x.ok?keep(c,r.url,u,x):0).catch(()=>{}));
 return kept;
}
// Data is kept only next to a kept release, so switching that off (or dropping it) also stops this.
const released=()=>caches.open(CODE).then(c=>c.match('/kept-at')).catch(()=>null);
async function keep(c,url,u,got){
 if(!await released())return;
 const bytes=await got.arrayBuffer();if(!bytes.byteLength||bytes.byteLength>MAX_SIZE)return;
 // The site answers a missing file with the page itself, so look at what really came.
 const b=new Uint8Array(bytes);if(u.pathname.endsWith('.bin')?b[0]!==31||b[1]!==139:b[0]===60)return;
 const h=new Headers(got.headers);h.set('x-kept',String(Date.now()));h.delete('content-encoding');h.delete('content-length');
 const old=(await c.keys()).filter(k=>k.url!==url&&new URL(k.url).pathname===u.pathname);for(const k of old)await c.delete(k); // an older ?v=
 try{await c.delete(url);await c.put(url,new Response(bytes,{status:200,headers:h}));}catch{await trim(c,60);return;}
 if(!await released())await c.delete(url);else await trim(c,MAX_FILES);
}
async function trim(c,most){const all=await c.keys();for(const k of all.slice(0,Math.max(0,all.length-most)))await c.delete(k);}

// After the app has opened: bring the kept release up to date, in the background.
let busy=null;
self.addEventListener('message',e=>{if(!Array.isArray(e.data?.keep))return;e.waitUntil(busy||=release().catch(()=>false).then(ok=>ok&&already(e.data.keep)).catch(()=>{}).finally(()=>{busy=null;}));});
// Data files the page loaded before this file was in charge. They come from the browser's own cache, not the network.
async function already(urls){
 const c=await caches.open(DATA);for(const url of urls.slice(0,80)){const u=new URL(url,location.origin);if(u.origin!==location.origin||!isData(u)||await c.match(u.href))continue;const x=await fetch(u.href).catch(()=>null);if(x?.ok)await keep(c,u.href,u,x).catch(()=>{});}
}
async function release(){
 const r=await fetch('/offline.json',{cache:'no-store'});if(!r.ok)return false;const list=await r.json();
 if(list.off){await caches.delete(CODE);await caches.delete(DATA);return false;}
 const c=await caches.open(CODE),had=new Map();for(const k of await c.keys())had.set(new URL(k.url).pathname+new URL(k.url).search,k);
 const type={js:'text/javascript',mjs:'text/javascript',css:'text/css'},right=async(path,want)=>{const x=await c.match(path);return !!x&&x.headers.get('x-hash')===want;};
 const load=async(path,want,asked)=>{const x=await fetch(asked||path,{cache:'no-cache'});if(!x.ok)return false;const bytes=await x.arrayBuffer();if(await hash(bytes)!==want)return false;
  const ext=path===PAGE?'html':path.split('?')[0].split('.').pop(),h=new Headers(x.headers);h.delete('content-encoding');h.delete('content-length');h.set('content-type',(type[ext]||'text/html')+'; charset=utf-8');h.set('x-hash',want);await c.put(path,new Response(bytes,{status:200,headers:h}));return true;};
 // Every hour of use, each file is compared with the site. One that changed under the same number means the list can't be trusted.
 const at=+(await c.match('/kept-at').then(x=>x?.text()).catch(()=>0)||0),compare=!!at&&Date.now()-at>36e5;
 const todo=Object.entries(list.files);let whole=true,broken=false;
 await Promise.all(Array.from({length:6},async()=>{while(whole&&todo.length){const [path,want]=todo.shift(),good=await right(path,want);if(good&&!compare)continue;if(await load(path,want).catch(()=>null)===false)broken||=good;else if(await right(path,want))continue;whole=false;}}));
 if(!whole){if(broken)await caches.delete(CODE);return false;}
 if(!await load(PAGE,list.page)){if(await right(PAGE,list.page))await caches.delete(CODE);return false;}
 if(!at||compare)await c.put('/kept-at',new Response(String(Date.now())));
 for(const [path,k] of had)if(path!==PAGE&&path!=='/kept-at'&&!list.files[path])await c.delete(k);
 for(const x of await clients.matchAll({type:'window'}))x.postMessage('kept');
 return true;
}
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>l[0]?l[0].focus():clients.openWindow('/')));});
