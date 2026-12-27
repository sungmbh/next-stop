// Street corners and named trails anywhere in the Bay Area. Built by tools/build-bayarea-osm.py from OpenStreetMap.
// San Francisco's own corners come with its place files; these fill in the rest of the Bay.
import {townAt} from './names.mjs?v=117';
const files=new Map();
const load=name=>{if(!files.has(name))files.set(name,fetch('/'+name+'.bin?v=1').then(r=>{if(!r.ok||!r.body)throw Error(name);return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();}).catch(e=>{files.delete(name);throw e;}));return files.get(name);};
const short={street:'st',avenue:'ave',av:'ave',boulevard:'blvd',road:'rd',drive:'dr',court:'ct',place:'pl',lane:'ln',highway:'hwy',parkway:'pkwy',terrace:'ter',circle:'cir',expressway:'expy',north:'n',south:'s',east:'e',west:'w',first:'1st',second:'2nd',third:'3rd',fourth:'4th',fifth:'5th',sixth:'6th',seventh:'7th',eighth:'8th',ninth:'9th',tenth:'10th'};
const suffixes=new Set('st ave blvd rd dr ct pl ln hwy pkwy ter cir expy way'.split(' ')),sides=new Set(['n','s','e','w']);
const words=s=>s.normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').replace(/['’.]/g,'').split(/[^a-z0-9]+/).filter(Boolean).map(w=>short[w]||w);
function parts(name){let w=words(name),side='',kind='';if(w.length>1&&sides.has(w[0]))side=w.shift();if(w.length>1&&suffixes.has(w.at(-1)))kind=w.pop();return {base:w.join(' '),side,kind};}
const apart=(a,b)=>Math.hypot((a[0]-b[0])*111195,(a[1]-b[1])*88000);
let streets=null;
// The streets a typed name can mean: 0 for the name itself, 1 when it's only the start ("El Camino" for El Camino Real).
function meant(all,text){
 const q=parts(text),out=new Map();if(q.base.length<2)return out;
 streets||=all.s.map(parts);
 streets.forEach((s,i)=>{if(q.kind&&s.kind!==q.kind||q.side&&s.side!==q.side)return;if(s.base===q.base)out.set(i,0);else if(!q.kind&&s.base.startsWith(q.base+' '))out.set(i,1);});
 return out;
}
export const cornerParts=q=>{const p=q.trim().split(/\s*(?:&|@|\/|\band\b|\bat\b|\bx\b)\s*/i);return p.length===2&&p.every(x=>x.length>1&&!/^\d+$/.test(x.trim()))?p:null;};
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
