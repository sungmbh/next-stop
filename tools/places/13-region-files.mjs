// Cuts a region's places into small files sorted by every place in the name a search can start: "passport agency"
// finds "San Francisco Passport Agency". more.mjs reads them.
//   node 13-region-files.mjs <region> <rows.jsonl> <repo folder> <folder for the files>
// The index goes in the repo. The files are too many for it and only live on the site, like the worldwide ones.
import fs from 'node:fs';import zlib from 'node:zlib';import crypto from 'node:crypto';import {pathToFileURL} from 'node:url';
const [region,rows,repo,out]=process.argv.slice(2),{starts}=await import(pathToFileURL(repo+'/more.mjs').href),{road}=await import(pathToFileURL(repo+'/venues.mjs').href);
const SIZE=2400,MANY=150;
const all=fs.readFileSync(rows,'utf8').trimEnd().split('\n').map(x=>JSON.parse(x)),keys=[],door=[],count=new Map(),names=new Map();
// The street is only needed to tell branches of the same name apart.
for(const p of all)names.set(p[0],(names.get(p[0])||0)+1);for(const p of all)if(region!=='st'&&names.get(p[0])===1&&!/^\d+[a-z]? [a-z]/i.test(p[2]))p[2]='';
all.forEach((p,i)=>{const own=new Set([...starts(p[0]),...starts(p[1])]);if(region!=='tw'&&/^\d+[a-z]? [a-z]/i.test(p[2])){const at=road(p[2]).replaceAll(' ','').slice(0,40);door[i]=at;own.add(at);}for(const k of own){keys.push([k,i]);count.set(k,(count.get(k)||0)+1);}});
// An ending that hundreds of places share ("hair salon", "有限公司") says nothing. The full name always stays.
const full=all.map((p,i)=>new Set([starts(p[0])[0],starts(p[1])[0],door[i]])),kept=keys.filter(([k,i])=>count.get(k)<=MANY||full[i].has(k));
kept.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:a[1]-b[1]);
const files=[];let at=0;
while(at<kept.length){
 let end=Math.min(kept.length,at+SIZE);while(end<kept.length&&kept[end][0]===kept[end-1][0]&&end-at<SIZE*4)end++;
 files.push([kept[at][0],[...new Set(kept.slice(at,end).map(x=>x[1]))],kept[end-1][0]]);at=end;
}
const bins=files.map(([,ids])=>{
 const kinds=new Map(),lat=[],lon=[];let la=0,lo=0;const p=ids.map(i=>all[i]);
 for(const x of p){lat.push(x[3]-la);lon.push(x[4]-lo);la=x[3];lo=x[4];}
 const d={names:p.map(x=>x[0]).join('\n'),english:p.map(x=>x[1]).join('\n'),street:p.map(x=>x[2]).join('\n'),lat,lon,kind:p.map(x=>{if(!kinds.has(x[5]))kinds.set(x[5],kinds.size);return kinds.get(x[5]);}),weak:p.map(x=>x[6]).join('')};
 d.kinds=[...kinds.keys()];return zlib.gzipSync(JSON.stringify(d),{level:9});
});
const v=crypto.createHash('sha256').update(Buffer.concat(bins)).digest('hex').slice(0,10);
fs.mkdirSync(out,{recursive:true});for(const f of fs.readdirSync(out))if(new RegExp('^poi-w-m-'+region+'-\\d+\\.bin$').test(f))fs.unlinkSync(out+'/'+f);
bins.forEach((b,i)=>fs.writeFileSync(`${out}/poi-w-m-${region}-${i}.bin`,b));
// Only as much of each first key as tells it from the last key of the file before.
const first=files.map(([k],i)=>{const b=files[i-1]?.[2]||'';let n=0;while(n<k.length&&k[n]===b[n])n++;return k.slice(0,n+1);});
fs.writeFileSync(`${repo}/poi-m-${region}.bin`,zlib.gzipSync(JSON.stringify({v,first}),{level:9}));
console.log(region,'places',all.length,'entries',kept.length,'of',keys.length,'files',bins.length,'MB',(bins.reduce((n,b)=>n+b.length,0)/1e6).toFixed(1),'largest',Math.max(...bins.map(b=>b.length)));
