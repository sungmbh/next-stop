// Opens the app, takes the signal away, reopens it, searches and plans a trip. Then a release that's only half there, one with
// a file changed under the same number, and the off switch. Needs Playwright:  node tools/test-offline.mjs [sf|tp|release|careless|wifi]
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';import {createRequire} from 'node:module';import {execFileSync} from 'node:child_process';
const {chromium,devices}=createRequire(import.meta.url)('playwright'),ROOT=new URL('../',import.meta.url).pathname,only=process.argv[2];
const T={html:'text/html',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',webmanifest:'application/manifest+json',png:'image/png',jpg:'image/jpeg',bin:'application/octet-stream'};
let failed=0;const ok=(n,v,x='')=>{if(!v)failed++;console.log(v?'PASS':'FAIL',n,x);};
// A site whose files can be replaced one by one. A missing file gets the page, as on Cloudflare.
const site=()=>new Promise(done=>{const over=new Map(),asked=[];const s=http.createServer((q,r)=>{const u=new URL(q.url,'http://x'),f=u.pathname==='/'?'/index.html':path.posix.normalize(u.pathname);asked.push(u.pathname+u.search);
  if(f.startsWith('/api/'))return r.writeHead(503).end();const real=over.has(f)||fs.existsSync(ROOT+f)?f:'/index.html',b=over.get(real)??fs.readFileSync(ROOT+real),tag='"'+createHash('md5').update(b).digest('hex')+'"',h={'content-type':T[real.split('.').pop()]||'text/plain',etag:tag,'cache-control':real.endsWith('.bin')?'public, max-age=1800':'public, max-age=0, must-revalidate'};
  if(q.headers['if-none-match']===tag)return r.writeHead(304,h).end();r.writeHead(200,h).end(b);}).listen(0,()=>done({base:`http://localhost:${s.address().port}/`,over,asked,close:()=>{s.closeAllConnections();s.close();}}));});
const text=f=>fs.readFileSync(ROOT+f,'utf8');
const phone=async(b,s,zone,xy)=>{const c=await b.newContext({...devices['Pixel 7'],locale:'en-US',timezoneId:zone,geolocation:{latitude:xy[0],longitude:xy[1]},permissions:['geolocation']}),p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,150)));
 const kept=name=>p.evaluate(async n=>(await(await caches.open(n)).keys()).map(x=>new URL(x.url).pathname+new URL(x.url).search),name);
 const keep=()=>p.evaluate(async()=>{await navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'});const r=await navigator.serviceWorker.ready;return new Promise(d=>{const t=setTimeout(()=>d(false),7000);navigator.serviceWorker.addEventListener('message',e=>{if(e.data==='kept'){clearTimeout(t);d(true);}});r.active.postMessage({keep:performance.getEntriesByType('resource').map(x=>x.name).filter(u=>u.startsWith(location.origin)&&/\.(bin|json|png|jpg)(\?|$)/.test(u))});});});
 const open=async()=>{await p.goto(s.base).catch(()=>{});return p.waitForSelector('.tabs',{timeout:12000}).then(()=>true,()=>false);},version=()=>p.evaluate(()=>+/v=(\d+)/.exec(document.querySelector('script[type=module]').src)[1]);
 return {c,p,errs,kept,keep,open,version};};
const CITY={sf:['America/Los_Angeles',[37.7936,-122.3958],'Civic Center'],tp:['Asia/Taipei',[25.0418,121.5438],'Taipei Main Station']};
async function city(b,id){
 const [zone,xy,want]=CITY[id],s=await site(),x=await phone(b,s,zone,xy),{p}=x;await x.open();await p.waitForSelector('.near-line',{timeout:20000});ok(id+': this release is kept',await x.keep());await p.waitForTimeout(1500);
 s.asked.length=0;await x.open();await p.waitForSelector('.near-line',{timeout:15000});ok(id+': the second visit loads no code',!s.asked.some(u=>/\.(mjs|css)\?|app\.js/.test(u)));await p.waitForTimeout(2500);
 await x.c.setOffline(true);ok(id+': opens without a signal',await x.open());ok(id+': departures',await p.waitForSelector('.near-line',{timeout:15000}).then(()=>true,()=>false));
 ok(id+': says there is no signal',await p.locator('.no-signal').isVisible());
 await p.click('.where');await p.fill('#search input',want);const row=await p.waitForSelector('.search-list .row:not(.quiet)',{timeout:15000}).then(()=>true,()=>false);ok(id+': search',row);await p.waitForTimeout(2500);
 if(row){await p.click('.search-list .row');ok(id+': trip',await p.waitForSelector('.option',{timeout:20000}).then(()=>true,()=>false));}ok(id+': says so with the trips too',await p.locator('.no-signal').isVisible());await x.c.setOffline(false);await p.waitForTimeout(900);ok(id+': the note goes when the signal is back',!await p.locator('.no-signal').count());ok(id+': no errors',!x.errs.length,x.errs.join(' | '));await x.c.close();s.close();
}
// On Wi-Fi a place can be found without a signal even if you never searched before.
async function wifi(b){
 const s=await site(),x=await phone(b,s,'America/Los_Angeles',[34.0140,-118.4965]),{p}=x;await x.c.addInitScript(()=>Object.defineProperty(navigator,'connection',{value:{type:'wifi',saveData:false}}));await x.open();ok('wifi: kept',await x.keep());
 let n=0;for(let i=0;i<20&&n<2;i++){await p.waitForTimeout(500);n=(await x.kept('data-1')).filter(u=>/poi-places-la/.test(u)).length;}ok('wifi: the places came along',n===2);
 await x.c.setOffline(true);await x.open();await p.click('.where');await p.fill('#search input','santa monica pier');ok('wifi: search without a signal',await p.waitForSelector('.search-list .row:has-text("Santa Monica Pier")',{timeout:15000}).then(()=>true,()=>false));await x.c.close();s.close();
}
const V=+/app\.js\?v=(\d+)/.exec(text('index.html'))[1],next=()=>{const page=text('index.html').replace('app.js?v='+V,'app.js?v='+(V+1)),app=text('app.js')+'\n// next\n',h=t=>createHash('sha256').update(t).digest('hex').slice(0,24),l=JSON.parse(text('offline.json'));delete l.files['/app.js?v='+V];l.files['/app.js?v='+(V+1)]=h(app);l.page=h(page);return {page,app,list:JSON.stringify(l)};};
async function release(b){
 const s=await site(),x=await phone(b,s,...CITY.tp),n=next(),name=`/app.js?v=${V+1}`;await x.open();ok('release: kept',await x.keep());
 s.over.set('/index.html',n.page).set('/offline.json',n.list);ok('release: opens when only half of the next one is there',await x.open());ok('release: half of it is not kept',!await x.keep()&&!(await x.kept('code-1')).includes(name));
 await x.c.setOffline(true);ok('release: without a signal the last complete one opens',await x.open()&&await x.version()===V);await x.c.setOffline(false);
 s.over.set('/app.js',n.app);await x.open();ok('release: the next one is kept when complete',await x.keep());const k=await x.kept('code-1');ok('release: and the old one is gone',k.includes(name)&&!k.includes('/app.js?v='+V));
 await x.c.setOffline(true);ok('release: it opens without a signal',await x.open()&&await x.version()===V+1);await x.c.close();s.close();
}
async function careless(b){
 const s=await site(),x=await phone(b,s,...CITY.tp);await x.open();ok('careless: kept',await x.keep());
 ok('careless: a missing file is not kept',await x.p.evaluate(async()=>(await fetch('/poi-xx.bin?v=1')).status)===200&&(await x.p.waitForTimeout(500),!(await x.kept('data-1')).some(u=>/xx/.test(u))));
 s.over.set('/map.mjs',text('map.mjs')+'\n// changed\n');await x.p.evaluate(async()=>(await caches.open('code-1')).put('/kept-at',new Response(String(Date.now()-864e5))));await x.keep();ok('careless: a file changed under the same number is noticed',!(await x.kept('code-1')).includes('/'));
 s.over.delete('/map.mjs');await x.open();ok('careless: kept again when it matches',await x.keep());s.over.set('/offline.json','{"off":true}');await x.keep();await x.p.waitForTimeout(500);ok('careless: switched off, nothing is kept',!(await x.kept('code-1')).length&&!(await x.kept('data-1')).length);ok('careless: and the app still opens',await x.open());await x.c.close();s.close();
}
execFileSync(process.execPath,[ROOT+'tools/offline.mjs','--check'],{stdio:'inherit'});
const b=await chromium.launch(),run={sf:()=>city(b,'sf'),tp:()=>city(b,'tp'),release:()=>release(b),careless:()=>careless(b),wifi:()=>wifi(b)};
await Promise.all(Object.entries(run).filter(([k])=>!only||k===only).map(([k,f])=>f().catch(e=>ok(k,false,e.message.slice(0,300)))));await b.close();console.log(failed?failed+' failed':'All offline checks passed.');process.exit(failed?1:0);
