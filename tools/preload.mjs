// Lists every module the app starts with in index.html, so a phone asks for all of them at once instead of finding
// them one after another. Run it after raising any `?v=`:  node tools/preload.mjs   (--check only compares)
import {readFileSync,writeFileSync} from 'node:fs';
const root=new URL('../',import.meta.url),text=f=>readFileSync(new URL(f,root),'utf8'),page=text('index.html');
const start=/src="\/(app\.js\?v=\d+)"/.exec(page)[1],seen=new Set(),queue=[start];
while(queue.length){const at=queue.shift(),code=text(at.split('?')[0]);
 // Static imports only: a part loaded later, when a screen needs it, stays that way.
 for(const [,to] of code.matchAll(/^\s*(?:import|export)\s*(?:[\w*{][^;'"]*?\bfrom\s*)?['"]\.\/([\w-]+\.mjs\?v=\d+)['"]/gm))if(!seen.has(to)){seen.add(to);queue.push(to);}}
const tags='<!--modules-->'+[...seen].map(f=>`<link rel="modulepreload" href="/${f}">`).join('')+'<!--/modules-->';
const next=/<!--modules-->.*<!--\/modules-->/s.test(page)?page.replace(/<!--modules-->.*<!--\/modules-->/s,tags):page.replace(/(?=<script type="module")/,tags);
for(const f of ['app.js',...[...seen].map(f=>f.split('?')[0])]){const bare=/['"]\.\/[\w-]+\.mjs['"]/.exec(text(f));if(bare){console.error(f+' loads '+bare[0]+' without a ?v= number');process.exit(1);}}
const names=[...seen].map(f=>f.split('?')[0]),twice=names.filter((n,i)=>names.indexOf(n)!==i);
if(twice.length){console.error('Loaded under two versions:',twice.join(', '));process.exit(1);}
if(process.argv.includes('--check')){if(next!==page){console.error('index.html is out of date. Run: node tools/preload.mjs');process.exit(1);}console.log(seen.size+' modules, up to date');}
else{writeFileSync(new URL('index.html',root),next);console.log(seen.size+' modules listed');}
