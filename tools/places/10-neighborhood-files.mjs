// Merges doubles, makes the search keys with the app's own code and writes the files:  node 10-neighborhood-files.mjs
// w/hoods.json in, w/hoods/<n>.bin plus poi-h.bin (where each file is) and poi-h-top.bin (famous ones) in the repo out.
import {readFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';import {gzipSync,gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';
const repo=new URL('../../',import.meta.url),{bare}=await import(new URL('hoods.mjs',repo)),COUNT=1024;
const km=(a,b)=>Math.hypot((a.y-b.y)*111.2,(a.x-b.x)*111.2*Math.cos(a.y*Math.PI/180));
// 浅草一丁目 to 七丁目 are Asakusa. 이태원1동 and 2동 are Itaewon.
const piece={JP:[/[一二三四五六七八九十〇\d０-９]+丁目.*$/u,/\s*\d+(?:\s*-?\s*ch[oō]me)?$/i],KR:[/\d+(?:[.·]\d+)*(?=동$|가$)/u,/\s*\d+(?:\(\w+\))?-?(?:dong|ga)$/i]};
// Popular areas that aren't in the list, or only under another name. Position, reach in km, names.
const extra=[
 [36.1585,-115.1535,.9,['Arts District','Las Vegas Arts District','18b']],[36.1147,-115.1728,3.2,['The Strip','Las Vegas Strip','Vegas Strip']],[36.17,-115.1425,.7,['Fremont Street','Fremont East']],
 [34.0445,-118.2505,2,['Downtown Los Angeles','DTLA','Downtown LA']],[13.732,100.582,1.2,['Thong Lo','Thonglor','Thong Lor','ทองหล่อ']],[35.0037,135.775,.9,['祇園','Gion']],
 [25.0317,121.5297,.5,['永康街','Yongkang Street','Yongkang']],[25.0567,121.5098,.6,['迪化街','Dihua Street']],[25.0418,121.549,1.2,['東區','Taipei East District']]
].map(([y,x,r,names])=>[y,x,r,5,names,/^\p{Script=Latin}/u.test(names[0])?'':names[1],'',0,1,500]);
const generic=new Set('station park school hotel market road street village town city center centre hospital church university college plaza mall beach island train rail railway amtrak bus terminal airport'.split(' '));
const rows=[];
for(const [y,x,r,w,names,en,co,wd,known,near=0] of [...JSON.parse(readFileSync('w/hoods.json')),...extra]){
 const cut=piece[co]||[],all=[];let part=false;
 for(let n of [...names]){for(const c of cut){const m=n.replace(c,'').trim();if(m&&m!==n){n=m;part=true;}}
  all.push(n);const han=n.match(/[\p{Script=Han}]{2,}/gu),latin=n.match(/[\p{Script=Latin}][\p{Script=Latin}\p{M}'’ .-]{2,}/gu);if(han&&latin)all.push(han[0],latin[0].trim());for(const m of n.split(/\s*[\/(（)）|]\s*/))if(m.length>2)all.push(m);}
 const keys=[...new Set(all.map(bare))].filter(k=>k.length>1&&!/^[\d ]+$/.test(k)&&!(k.length<3&&/^[a-z0-9 ]+$/.test(k))&&!generic.has(k)&&k.length<48).slice(0,8);if(!keys.length)continue;
 const name=all[0],e=en&&bare(en)!==bare(name)?en.replace(cut[1]||/$^/,'').trim():'';rows.push({y,x,r,w:part?Math.min(w,3.5):w,keys,name:name+(e?'|'+e:''),part,wd,known,near,st:co==='station'});
}
rows.sort((a,b)=>a.st-b.st||b.w-a.w||b.r-a.r);const by=new Map();let kept=[];
for(const h of rows){
 let o=null;for(const c of by.get(h.keys[0])||[]){const d=km(c,h);if(d<Math.max(2,c.r*1.2)){o=c;c.n=(c.n||1)+1;c.near=Math.max(c.near,h.near);c.wd=Math.max(c.wd,h.wd);if(h.known&&!c.known&&!h.part){c.r=h.r;c.known=1;}if(h.part&&c.part)c.r=Math.min(4,Math.max(c.r,d+h.r));break;}}
 if(o){for(const k of h.keys)if(o.keys.length<10&&!o.keys.includes(k))o.keys.push(k);if(!o.name.includes('|')&&h.name.includes('|'))o.name=h.name;continue;}
 kept.push(h);for(const k of h.keys)by.set(k,[...by.get(k)||[],h]);
}
// One station pin on its own can be in the wrong spot. Several in the same spot are right.
const proof=h=>(h.n||1)+h.keys.length;
for(const h of kept)if(h.st){h.w+=Math.min(2.5,Math.log2(h.n||1));h.gone=proof(h)<4&&h.keys.some(k=>(by.get(k)||[]).some(o=>o!==h&&km(o,h)<30&&(!o.st||proof(o)>proof(h))));}
console.log('stray stations left out',kept.filter(h=>h.gone).length);kept=kept.filter(h=>!h.gone);
// Halve the list again and again, across its longer side, until there are COUNT parts of the same size.
const parts=[];(function split(l,n){if(n===1){parts.push(l);return;}const ys=l.map(h=>h.y),xs=l.map(h=>h.x),lo=a=>a.reduce((p,v)=>Math.min(p,v)),hi=a=>a.reduce((p,v)=>Math.max(p,v)),tall=hi(ys)-lo(ys),wide=(hi(xs)-lo(xs))*Math.cos((hi(ys)+lo(ys))/2*Math.PI/180),s=tall>wide?'y':'x';l.sort((a,b)=>a[s]-b[s]);split(l.slice(0,l.length>>1),n/2);split(l.slice(l.length>>1),n/2);})(kept.slice(),COUNT);
// Famous: known in many languages, on Wikidata, in a big city, or full of places to go.
const world=JSON.parse(gunzipSync(readFileSync(new URL('poi-world.bin',repo)))),big=new Map();world.p.forEach((p,i)=>{if(p<300)return;const c={y:world.y[i]/100,x:world.x[i]/100,p},k=Math.round(c.y)+','+Math.round(c.x);big.set(k,[...big.get(k)||[],c]);});
const fame=h=>{let p=0;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const c of big.get((Math.round(h.y)+a)+','+(Math.round(h.x)+b))||[])if(km(c,h)<16)p=Math.max(p,c.p);return h.w+(h.wd?1.5:0)+(p?Math.min(2.5,Math.log10(p/100)*1.2):-1)+Math.max(-1,Math.min(3,Math.log10((h.near+1)/300)*2.5));};
const pack=l=>{let a=0,b=0;const o={n:l.map(h=>h.name.replace(/\n/g,' ')).join('\n'),k:l.map(h=>h.keys.join('|')).join('\n'),y:[],x:[],r:[],w:[]};for(const h of l){const y=Math.round(h.y*1e3),x=Math.round(h.x*1e3);o.y.push(y-a);o.x.push(x-b);a=y;b=x;o.r.push(Math.max(3,Math.round(h.r*10)));o.w.push(Math.round(h.w));}return gzipSync(JSON.stringify(o),{level:9});};
rmSync('w/hoods',{recursive:true,force:true});mkdirSync('w/hoods');const sum=createHash('sha256'),sha=[],ix={v:'',s:[],w:[],t:[],l:[]};let bytes=0,most=0;
parts.forEach((l,n)=>{l.sort((a,b)=>a.y-b.y);const b=pack(l);writeFileSync(`w/hoods/${n}.bin`,b);bytes+=b.length;most=Math.max(most,b.length);const h=createHash('sha256').update(b).digest('hex');sum.update(h);sha.push(h);
 const s=Math.floor(Math.min(...l.map(h=>h.y))*1e3),w=Math.floor(Math.min(...l.map(h=>h.x))*1e3);ix.s.push(s);ix.w.push(w);ix.t.push(Math.ceil(Math.max(...l.map(h=>h.y))*1e3)-s);ix.l.push(Math.ceil(Math.max(...l.map(h=>h.x))*1e3)-w);});
ix.v=sum.digest('hex').slice(0,12);for(const h of kept)h.f=h.st||h.part&&!h.wd?0:fame(h);const top=kept.filter(h=>h.f).sort((a,b)=>b.f-a.f).slice(0,+(process.env.TOP||18000)).map(h=>({...h,w:h.f,keys:h.keys.slice(0,4),name:h.name.split('|').pop()})).sort((a,b)=>a.y-b.y),i=gzipSync(JSON.stringify(ix),{level:9}),t=pack(top);
writeFileSync(new URL('poi-h.bin',repo),i);writeFileSync(new URL('poi-h-top.bin',repo),t);writeFileSync('w/hoods.build.json',JSON.stringify({v:ix.v,sha}));
console.log('rows',rows.length,'kept',kept.length,'files',parts.length,'MB',(bytes/1e6).toFixed(1),'largest KB',most>>10,'index KB',i.length>>10,'famous',top.length,'KB',t.length>>10,'v',ix.v);
