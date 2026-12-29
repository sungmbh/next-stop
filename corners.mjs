// Street corners and named trails anywhere in the Bay Area. Built by tools/build-bayarea-osm.py from OpenStreetMap.
// San Francisco's own corners come with its place files; these fill in the rest of the Bay.
import {townAt} from './names.mjs?v=136';
const files=new Map();
const load=name=>{if(!files.has(name))files.set(name,fetch('/'+name+'.bin?v=1').then(r=>{if(!r.ok||!r.body)throw Error(name);return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();}).catch(e=>{files.delete(name);throw e;}));return files.get(name);};
const short={street:'st',avenue:'ave',av:'ave',boulevard:'blvd',road:'rd',drive:'dr',court:'ct',place:'pl',lane:'ln',highway:'hwy',parkway:'pkwy',terrace:'ter',circle:'cir',expressway:'expy',north:'n',south:'s',east:'e',west:'w',northeast:'ne',northwest:'nw',southeast:'se',southwest:'sw',first:'1st',second:'2nd',third:'3rd',fourth:'4th',fifth:'5th',sixth:'6th',seventh:'7th',eighth:'8th',ninth:'9th',tenth:'10th'};
const suffixes=new Set('st ave blvd rd dr ct pl ln hwy pkwy ter cir expy way'.split(' ')),sides=new Set(['n','s','e','w','ne','nw','se','sw']);
const words=s=>s.normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').replace(/['’.]/g,'').split(/[^a-z0-9]+/).filter(Boolean).map(w=>short[w]||w);
function parts(name){let w=words(name),side='',kind='';if(w.length>1&&sides.has(w[0]))side=w.shift();if(w.length>1&&sides.has(w.at(-1)))side=w.pop();if(w.length>1&&/^(upper|lower)$/.test(w[0])&&!suffixes.has(w[1]))w.shift();// "Queen Street West", "Upper Wacker Drive"
 if(w.length>1&&suffixes.has(w.at(-1)))kind=w.pop();else if(w.length>1&&/^(rue|ave|blvd|chemin|calle|avenida|calz|calzada)$/.test(w[0]))kind=w.shift();// "Avenue Papineau", "Rue Sherbrooke"
 return {base:w.join(' '),side,kind};}
const apart=(a,b)=>Math.hypot((a[0]-b[0])*111195,(a[1]-b[1])*88000);
const parsed=new Map();
// The streets a typed name can mean: 0 for the name itself, 1 when it's only the start ("El Camino" for El Camino Real).
function meant(all,text){
 const q=parts(text),out=new Map();if(!q.base)return out;
 let streets=parsed.get(all);if(!streets){parsed.set(all,streets=all.s.map(parts));if(parsed.size>12)parsed.delete(parsed.keys().next().value);}
 streets.forEach((s,i)=>{if(q.kind&&s.kind!==q.kind||q.side&&s.side!==q.side)return;if(s.base===q.base)out.set(i,0);else if(!q.kind&&s.base.startsWith(q.base+' '))out.set(i,1);});
 return out;
}
export const cornerParts=q=>{const p=q.trim().split(/\s*(?:&|@|\/|\band\b|\bat\b|\bx\b)\s*/i);return p.length===2&&p.some(x=>x.trim().length>1)&&p.every(x=>/^[a-z]$/i.test(x.trim())||x.trim().length>1&&!/^\d+$/.test(x.trim()))?p:null;};
export async function corners(q,mid){
 const p=cornerParts(q);if(!p)return [];const all=await load('poi-x-sf'),first=meant(all,p[0]);if(!first.size)return [];
 // Words after the second street are a town: "El Camino and Page Mill Palo Alto".
 const tail=p[1].split(/[\s,]+/).filter(Boolean);
 for(let cut=0;cut<=Math.min(3,tail.length-1);cut++){
  const second=meant(all,tail.slice(0,tail.length-cut).join(' ')),town=words(tail.slice(tail.length-cut).join(' ')).join(' ');if(!second.size)continue;
  const found=[];
  for(let k=0;k<all.x.length;k+=4){const a=all.x[k],b=all.x[k+1];let i=a,j=b;if(!(first.has(i)&&second.has(j))){i=b;j=a;if(!(first.has(i)&&second.has(j)))continue;}
   const xy=[all.x[k+2]/1e5,all.x[k+3]/1e5];found.push({i,j,xy,score:first.get(i)+second.get(j),far:mid?apart(xy,mid):0});}
  if(!found.length)continue;
  found.sort((a,b)=>a.score-b.score||a.far-b.far);
  const out=[];
  for(const f of found){if(out.some(o=>apart(o.xy,f.xy)<400))continue;const where=await townAt(f.xy).catch(()=>'');if(town&&!words(where).join(' ').includes(town))continue;
   out.push({label:all.s[f.i]+' & '+all.s[f.j]+(where?', '+where.split(',')[0]:''),sub:'Intersection',xy:f.xy,kind:'pin',type:'intersection',match:0,lead:true});if(out.length===5)break;}
  if(out.length)return out;
 }
 return [];
}
// The rest of the US and Canada: small files by area, built by tools/build-corners.py. at: the town you typed, or where you are.
const area=(n,v)=>{const id='c-'+n;if(!files.has(id))files.set(id,fetch(`/poi-w-c-${n}.bin?v=${v}`).then(r=>{if(!r.ok||!r.body)throw Error(id);return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();}).then(d=>{let a=0,y=0,x=0;const n=d.a.length,out={s:d.s.split('\n'),x:new Int32Array(n*4)};for(let i=0;i<n;i++){out.x[i*4]=a+=d.a[i];out.x[i*4+1]=d.b[i];out.x[i*4+2]=(y+=d.y[i])*10;out.x[i*4+3]=(x+=d.x[i])*10;}return out;}).catch(e=>{files.delete(id);throw e;}));const got=files.get(id);const old=[...files.keys()].filter(k=>k.startsWith('c-'));if(old.length>12)files.delete(old[0]);return got;};
export async function cornersNear(q,at,{town='',reach=25000}={}){
 const p=cornerParts(q);if(!p||!at)return [];const {v,box}=await load('poi-c'),near=[];
 for(let i=0;i<box.length;i+=4){const spot=[Math.min(Math.max(at[0],box[i]/1e4),box[i+2]/1e4),Math.min(Math.max(at[1],box[i+1]/1e4),box[i+3]/1e4)],far=apart(at,spot);if(far<reach)near.push([far,i/4]);}
 near.sort((a,b)=>a[0]-b[0]);const found=[];
 for(let k=0;k<Math.min(9,near.length);k+=3){
  for(const all of await Promise.all(near.slice(k,Math.min(9,k+3)).map(([,n])=>area(n,v)))){
   const first=meant(all,p[0]);if(!first.size)continue;const second=meant(all,p[1]);if(!second.size)continue;
   for(let i=0;i<all.x.length;i+=4){const a=all.x[i],b=all.x[i+1];let s=a,t=b;if(!(first.has(s)&&second.has(t))){s=b;t=a;if(!(first.has(s)&&second.has(t)))continue;}
    const xy=[all.x[i+2]/1e5,all.x[i+3]/1e5],far=apart(xy,at);if(far<reach)found.push({a:all.s[s],b:all.s[t],xy,score:first.get(s)+second.get(t),far});}
  }
  // Stop once nothing in the files not read yet can be closer.
  if(found.some(f=>!f.score&&f.far<=(near[k+3]?.[0]??Infinity)))break;
 }
 found.sort((a,b)=>a.score-b.score||a.far-b.far);const out=[];
 for(const f of found){if(out.some(o=>apart(o.xy,f.xy)<400))continue;const where=(await townAt(f.xy).catch(()=>'')).split(',')[0]||town;
  out.push({label:f.a+' & '+f.b+(where?', '+where:''),sub:'Intersection',xy:f.xy,kind:'pin',type:'intersection',match:0,lead:true,world:true});if(out.length===3)break;}
 return out;
}
const trailWords=/\b(trail ?head|trail|falls)\b/i;
export async function trails(q,mid){
 if(!trailWords.test(q))return [];const core=words(q.replace(/\b(trail ?head|trail|start of|the)\b/gi,' ')).join(' ');if(core.length<3)return [];
 const all=await load('poi-trail-sf'),head=/trail/i.test(q),found=[];
 for(const [name,lat,lon,kind] of all){const n=words(name.replace(/\b(trail ?head|trail)\b/gi,' ')).join(' ');if(n!==core&&!n.startsWith(core+' '))continue;const xy=[lat,lon];found.push({name,xy,kind,score:(n===core?0:2)+(head&&kind===2?1:0),far:mid?apart(xy,mid):0});}
 found.sort((a,b)=>a.score-b.score||a.far-b.far);
 const out=[];
 for(const f of found){if(out.some(o=>o.label===f.name&&apart(o.xy,f.xy)<3000))continue;const where=await townAt(f.xy).catch(()=>'');
  out.push({label:f.name,sub:[['Trail','Trailhead','Waterfall'][f.kind],where&&'near '+where.split(',')[0]].filter(Boolean).join(' · '),xy:f.xy,kind:'pin',type:'trail',match:0,lead:true});if(out.length===4)break;}
 return out;
}
