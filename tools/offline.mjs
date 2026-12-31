// Makes offline.json: every code file of this release with its fingerprint, for sw.js. Run it last, after
// tools/preload.mjs, whenever any code file or index.html changed:  node tools/offline.mjs   (--check only compares)
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url),raw=f=>readFileSync(new URL(f,root)),hash=f=>createHash('sha256').update(raw(f)).digest('hex').slice(0,24);
const files={},queue=[],add=(name,v)=>{const path='/'+name+'?v='+v;if(!files[path]){files[path]=hash(name);if(/js$/.test(name))queue.push(name);}};
for(const [,name,v] of raw('index.html').toString().matchAll(/["']\/([\w-]+\.(?:mjs|js|css))\?v=(\d+)["']/g))add(name,v);
// Also what's loaded later: languages and the route finder's own thread.
while(queue.length)for(const [,name,v] of raw(queue.shift()).toString().matchAll(/['"`]\.?\/([\w-]+\.mjs)\?v=(\d+)['"`]/g))add(name,v);
const out=JSON.stringify({page:hash('index.html'),files:Object.fromEntries(Object.entries(files).sort(([a],[b])=>a<b?-1:1))},null,1)+'\n';
const count=Object.keys(files).length;
if(process.argv.includes('--check')){let now='';try{now=raw('offline.json').toString();}catch{}if(now!==out){console.error('offline.json is out of date. Run: node tools/offline.mjs');process.exit(1);}console.log(count+' files, up to date');}
else{writeFileSync(new URL('offline.json',root),out);console.log(count+' files listed');}
