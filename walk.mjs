// Walking directions along sidewalks, crosswalks, stairs and streets, worked out on this device.
import {tidy} from './places.mjs?v=110';
const E=1e5,CELL=5000,rad=Math.PI/180,M=1.11195;
const gz=url=>fetch(url).then(r=>{if(!r.ok||!r.body)throw Error();return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();});
const keep=(map,key,make)=>{if(!map.has(key))map.set(key,make().catch(e=>{map.delete(key);throw e;}));return map.get(key);};
const infos=new Map(),cells=new Map();
// A bare number is a route number or a map tag, never a street's name.
export const realName=n=>n&&!/^\s*\d{1,3}\s*[A-Za-z]?\s*$/.test(n)?n:'';
const info=city=>keep(infos,city,()=>gz(`/poi-way-${city}.bin?v=2`).then(d=>({...d,cells:new Set(d.cells)})));
const cell=(city,id)=>keep(cells,city+id,()=>gz(`/poi-walk-${city}-${id}.bin?v=2`).then(d=>{let at=0,x=0,y=0;return d.l.map((n,i)=>{const p=[];for(let k=0;k<n;k++){x+=d.xy[at++];y+=d.xy[at++];p.push([x,y]);}return {k:+d.k[i],name:realName(tidy(d.names[d.n[i]])),p};});}));
const flat=(a,b)=>Math.hypot(a[0]-b[0],(a[1]-b[1])*Math.cos(a[0]*rad))*111195;
export const metersApart=flat;
// Kinds: 0 street, 1 footpath, 2 crosswalk, 3 stairs, 4 main road, 5 service lane.
const effort=[1.05,1,1,1.5,1.3,1.15];
// Indoor links between stations that the street map leaves out. Every point also joins the closest mapped path.
// Taichung: the high-speed rail hall, the MRT station and Xinwuri train station share one passage.
const passages={tc:[{name:'Station passage 連通道',p:[[24.112484,120.615967],[24.11011,120.61405],[24.10937,120.61421]]}]};
async function network(city,a,b,room){
 const d=await info(city),cos=Math.cos((a[0]+b[0])/2*rad),px=room/M/cos,py=room/M;
 const w=Math.min(a[1],b[1])*E-px,e=Math.max(a[1],b[1])*E+px,s=Math.min(a[0],b[0])*E-py,n=Math.max(a[0],b[0])*E+py,ids=[];
 for(let x=Math.floor(w/CELL);x<=Math.floor(e/CELL);x++)for(let y=Math.floor(s/CELL);y<=Math.floor(n/CELL);y++)if(d.cells.has(x+'-'+y))ids.push(x+'-'+y);
 if(!ids.length)return null;
 const m=(p,q)=>Math.hypot((p[0]-q[0])*cos,p[1]-q[1])*M,nodes=new Map(),pts=[],links=[],edges=[],seen=new Set();
 const node=p=>{const k=p[0]*1e8+p[1];let i=nodes.get(k);if(i===undefined){nodes.set(k,i=pts.length);pts.push(p);links.push([]);}return i;};
 for(const list of await Promise.all(ids.map(i=>cell(city,i))))for(const q of list){
  const p=q.p;if(!p.some(v=>v[0]>=w&&v[0]<=e&&v[1]>=s&&v[1]<=n))continue;const z=p.at(-1),key=p[0]+'|'+z+'|'+p.length+'|'+q.k;if(ids.length>1){if(seen.has(key))continue;seen.add(key);}
  let len=0;for(let i=1;i<p.length;i++)len+=m(p[i-1],p[i]);const i=node(p[0]),j=node(z),id=edges.push({...q,i,j,len})-1;links[i].push(id);links[j].push(id);}
 // Only the main connected network counts, so a walk never starts on a cut-off fragment.
 const up=pts.map((_,i)=>i),top=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i;},size=new Map();for(const e of edges)up[top(e.i)]=top(e.j);
 for(const e of edges){const t=top(e.i);size.set(t,(size.get(t)||0)+e.len);}const main=[...size].sort((x,y)=>y[1]-x[1])[0]?.[0];for(const e of edges)e.ok=top(e.i)===main;
 const street=[...new Set(edges.filter(e=>e.ok).flatMap(e=>[e.i,e.j]))],add=(i,j,name)=>{const id=edges.push({k:1,name,p:[pts[i],pts[j]],i,j,len:m(pts[i],pts[j]),ok:true})-1;links[i].push(id);links[j].push(id);};
 for(const way of street.length&&passages[city]||[]){const q=way.p.map(([la,lo])=>[lo*E,la*E]);if(!q.every(v=>v[0]>=w&&v[0]<=e&&v[1]>=s&&v[1]<=n))continue;
  const at=q.map(v=>{const i=node(v);links[i]||=[];return i;});at.forEach((i,k)=>{if(k)add(at[k-1],i,way.name);const near=street.reduce((x,y)=>m(pts[i],pts[y])<m(pts[i],pts[x])?y:x);if(near!==i&&m(pts[i],pts[near])<90)add(i,near,'');});}
 return {m,cos,pts,links,edges};
}
function nearest(g,P,max){
 let best=null;for(let id=0;id<g.edges.length;id++){if(!g.edges[id].ok)continue;const p=g.edges[id].p;for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],dx=(b[0]-a[0])*g.cos,dy=b[1]-a[1],t=Math.max(0,Math.min(1,((P[0]-a[0])*g.cos*dx+(P[1]-a[1])*dy)/(dx*dx+dy*dy||1))),x=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],d=g.m(P,x)+(g.edges[id].k===4?4:0);if(d<max&&(!best||d<best.d))best={d,x,id,i};}}return best;
}
// Splits an edge where a walk starts or ends partway along it.
function attach(g,P){
 const q=nearest(g,P,150);if(!q)return -1;const e=g.edges[q.id],n=g.pts.length,x=[q.x[0],q.x[1]];g.pts.push(x);g.links.push([]);
 for(const p of [[...e.p.slice(0,q.i),x],[x,...e.p.slice(q.i)]]){let len=0;for(let i=1;i<p.length;i++)len+=g.m(p[i-1],p[i]);const i=p[0]===x?n:e.i,j=p[0]===x?e.j:n,id=g.edges.push({k:e.k,name:e.name,p,i,j,len,ok:true})-1;g.links[i].push(id);g.links[j].push(id);}
 return n;
}
function search(g,from,to){
 const cost=new Float64Array(g.pts.length).fill(Infinity),via=new Int32Array(g.pts.length).fill(-1),heap=[],h=i=>g.m(g.pts[i],g.pts[to]);
 const push=(f,i)=>{let c=heap.push([f,i])-1;while(c){const p=c-1>>1;if(heap[p][0]<=heap[c][0])break;[heap[p],heap[c]]=[heap[c],heap[p]];c=p;}};
 const pop=()=>{const top=heap[0],x=heap.pop();if(heap.length){heap[0]=x;let c=0;for(;;){let k=2*c+1;if(k>=heap.length)break;if(k+1<heap.length&&heap[k+1][0]<heap[k][0])k++;if(heap[c][0]<=heap[k][0])break;[heap[c],heap[k]]=[heap[k],heap[c]];c=k;}}return top;};
 cost[from]=0;push(h(from),from);
 while(heap.length){const [f,i]=pop();if(i===to)break;if(f>cost[i]+h(i)+1e-6)continue;for(const id of g.links[i]){const e=g.edges[id],j=e.i===i?e.j:e.i,c=cost[i]+e.len*effort[e.k]+(e.k===2?3:0);if(c<cost[j]-1e-9){cost[j]=c;via[j]=id;push(c+h(j),j);}}}
 if(!Number.isFinite(cost[to]))return null;const out=[];for(let i=to;i!==from;){const e=g.edges[via[i]],back=e.j!==i;out.push({k:e.k,name:e.name,len:e.len,p:back?[...e.p].reverse():e.p});i=back?e.j:e.i;}return out.reverse();
}
const bearing=(a,b)=>Math.atan2((b[1]-a[1])*Math.cos(a[0]*rad),b[0]-a[0])/rad;
const turnOf=(a,b)=>((b-a+540)%360+360)%360-180;
const compass=b=>['north','northeast','east','southeast','south','southwest','west','northwest'][Math.round(((b%360)+360)%360/45)%8];
// Turns the path into a short list of things to do.
function instruct(path,points,cum,fine=14){
 const at=[];let n=1;for(const e of path){const from=n;n+=e.p.length-1;at.push([from,n]);}
 const pointAt=d=>{if(d<=0)return points[0];let i=1;while(i<cum.length-1&&cum[i]<d)i++;const t=Math.max(0,Math.min(1,(d-cum[i-1])/(cum[i]-cum[i-1]||1)));return [0,1].map(k=>points[i-1][k]+(points[i][k]-points[i-1][k])*t);};
 let runs=[];path.forEach((e,x)=>{const [i,j]=at[x],kind=e.k===2?'cross':e.k===3?'stairs':'walk',from=cum[i],to=cum[j],last=runs.at(-1),dir=[bearing(pointAt(from),pointAt(Math.min(to,from+fine))),bearing(pointAt(Math.max(from,to-fine)),pointAt(to))];
  if(last&&last.kind===kind&&(kind!=='walk'||(last.name===e.name||!e.name||!last.name)&&Math.abs(turnOf(last.dir,dir[0]))<50)){last.to=to;last.dir=dir[1];if(!last.name)last.name=e.name;return;}
  runs.push({kind,name:e.name,from,to,first:dir[0],dir:dir[1]});});
 // Corner pieces of a few metres aren't worth an instruction of their own.
 const tidyRuns=[];for(const r of runs){const last=tidyRuns.at(-1);if(r.kind==='walk'&&r.to-r.from<fine&&last){last.to=r.to;continue;}if(last&&last.kind==='walk'&&r.kind==='walk'&&last.name&&last.name===r.name&&Math.abs(turnOf(last.dir,r.first))<50){last.to=r.to;last.dir=r.dir;continue;}if(last&&last.kind==='cross'&&r.kind==='cross'&&r.name===last.name){last.to=r.to;last.dir=r.dir;continue;}tidyRuns.push({...r});}
 // A short jog that comes back to the same street is part of that street.
 for(let i=2;i<tidyRuns.length;i++){const [a,b,c]=tidyRuns.slice(i-2,i+1);if(a.kind==='walk'&&b.kind==='walk'&&c.kind==='walk'&&b.to-b.from<30&&(a.name===c.name||!b.name)&&Math.abs(turnOf(a.dir,c.first))<50){a.to=c.to;a.dir=c.dir;a.name||=c.name;tidyRuns.splice(i-1,2);i=1;}}
 while(tidyRuns.length>1&&tidyRuns[0].kind==='walk'&&tidyRuns[0].to-tidyRuns[0].from<12){tidyRuns[1].from=tidyRuns[0].from;tidyRuns.shift();}
 let before=null;const list=tidyRuns.map((r,i)=>{const t=before===null?0:turnOf(before,r.first),side=t<0?'left':'right',big=Math.abs(t);before=r.dir;const on=r.name?' onto '+r.name:'',meters=Math.round(r.to-r.from);let text,icon;
  if(r.kind==='cross'){text='Cross '+(r.name||'the street')+' at the crosswalk'+(i&&big>50?', on your '+side:'');icon='cross';}
  else if(r.kind==='stairs'){text='Take the stairs';icon='stairs';}
  else if(!i){text='Head '+compass(r.first)+(r.name?' along '+r.name:'');icon='ahead';}
  else if(big<35){text='Continue'+(r.name?' along '+r.name:' straight on');icon='ahead';}
  else{text=(big>150?'Turn around':big<60?'Bear '+side:'Turn '+side)+on;icon=big>150?'ahead':side;}
  return {text,icon,from:r.from,to:r.to,meters};});
 // Going straight on needs no step of its own.
 const out=[];for(const s of list){const last=out.at(-1);if(last&&s.text==='Continue straight on'&&!['cross','stairs'].includes(last.icon)){last.to=s.to;last.meters=Math.round(last.to-last.from);}else out.push(s);}return out;
}
function build(a,b,path,fine,ride){
 // Shared ends of neighbouring pieces are listed once.
 const clean=[a];let k=1;for(const e of path){for(let i=0;i<e.p.length;i++){if(i||k===1)clean.push([e.p[i][1]/E,e.p[i][0]/E]);k=2;}}clean.push(b);
 // To or from a ride, never draw an unmapped line across to the stop's pin: it can run through a fence or a building.
 // The walk starts and ends on the mapped path nearest to it.
 if(ride?.end&&clean.length>2&&flat(clean.at(-2),b)>10)clean.pop();
 if(ride?.start&&clean.length>2&&flat(a,clean[1])>10)clean.shift();
 const cum=[0];for(let i=1;i<clean.length;i++)cum.push(cum[i-1]+flat(clean[i-1],clean[i]));
 const streets=[];for(const e of path)if(e.name&&e.k!==2&&!streets.includes(e.name)&&path.filter(x=>x.name===e.name&&x.k!==2).reduce((s,x)=>s+x.len,0)>=35)streets.push(e.name);
 const last=clean.at(-2),prev=clean[Math.max(0,clean.length-4)],off=flat(last,b),t=turnOf(bearing(prev,last),bearing(last,b));
 return {points:clean,cum,meters:Math.round(cum.at(-1)),streets,steps:instruct(path,clean,cum,fine),side:off>3&&off<40&&Math.abs(t)>40&&Math.abs(t)<140?(t<0?'left':'right'):''};
}
// Turns a walk worked out elsewhere (street name and points per piece) into the same kind of guide.
export function wayFrom(pieces,fine){
 const path=pieces.filter(p=>p.points.length>1).map(p=>{let len=0;for(let i=1;i<p.points.length;i++)len+=flat(p.points[i-1],p.points[i]);return {k:p.stairs?3:1,name:realName(p.name),len,p:p.points.map(([la,lo])=>[lo*E,la*E])};}).filter(p=>p.len>0);if(!path.length)return null;
 return {...build(pieces[0].points[0],pieces.at(-1).points.at(-1),path,fine),out:null,into:null,exits:[],online:true};
}
// ends: one place, or several (such as station exits); the easiest one to reach wins.
export async function walkPath(city,a,ends,ride){
 const list=(Array.isArray(ends[0])?ends:[ends]).slice(0,8),direct=Math.min(...list.map(b=>flat(a,b)));if(direct<12||direct>4000)return null;
 let g;try{const far=list.reduce((x,b)=>flat(a,b)>flat(a,x)?b:x);g=await network(city,a,far,Math.max(600,direct*.45));}catch{return null;}if(!g||!g.edges.length)return null;
 const from=attach(g,[a[1]*E,a[0]*E]);if(from<0)return null;let best=null;
 list.forEach((b,which)=>{const to=attach(g,[b[1]*E,b[0]*E]);if(to<0)return;const path=to===from?[]:search(g,from,to);if(!path?.length)return;const w={...build(a,b,path,undefined,ride),which},d=flat(a,b);if(w.meters>Math.max(d*2.2,d+1100))return;if(!best||w.meters<best.meters)best=w;});
 return best;
}
// English names for streets that came with local ones, read off this city's own map.
export async function englishStreets(city,pieces){
 const want=new Map();for(const p of pieces)if(/[\u3400-\u9fff]/.test(p.name)&&p.points.length>1){if(!want.has(p.name))want.set(p.name,[]);const l=want.get(p.name),i=p.points.length>>1,a=p.points[i-1],b=p.points[i];if(l.length<9)l.push([(a[0]+b[0])/2,(a[1]+b[1])/2]);}
 const out=new Map();if(!want.size)return out;const d=await info(city),at=xy=>Math.floor(xy[1]*E/CELL)+'-'+Math.floor(xy[0]*E/CELL),got=new Map();
 await Promise.all([...new Set([...want.values()].flat().map(at))].filter(i=>d.cells.has(i)).slice(0,12).map(async i=>got.set(i,await cell(city,i).catch(()=>[]))));
 for(const [name,spots] of want){const votes=new Map();for(const xy of spots){const cos=Math.cos(xy[0]*rad),X=xy[1]*E,Y=xy[0]*E,r=16/M;let best=null;
   for(const e of got.get(at(xy))||[]){if(!e.name||/[\u3400-\u9fff]/.test(e.name))continue;const p=e.p;for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i];if(Math.min(a[1],b[1])>Y+r||Math.max(a[1],b[1])<Y-r||Math.min(a[0],b[0])>X+r/cos||Math.max(a[0],b[0])<X-r/cos)continue;const dx=(b[0]-a[0])*cos,dy=b[1]-a[1],t=Math.max(0,Math.min(1,((X-a[0])*cos*dx+(Y-a[1])*dy)/(dx*dx+dy*dy||1))),m=Math.hypot((X-a[0])*cos-dx*t,Y-a[1]-dy*t);if(m<r&&(!best||m<best[0]))best=[m,e.name];}}
   if(best)votes.set(best[1],(votes.get(best[1])||0)+1);}
  const top=[...votes].sort((a,b)=>b[1]-a[1])[0];if(top&&top[1]*2>=spots.length)out.set(name,top[0]);}
 return out;
}
// Online routes often come without street names. Read them off this city's own map.
export async function nameStreets(city,pieces){
 const lost=pieces.filter(p=>!realName(p.name)&&!p.stairs&&p.points.length>1);for(const p of pieces)p.name=realName(p.name);if(!lost.length)return;
 const d=await info(city),at=xy=>Math.floor(xy[1]*E/CELL)+'-'+Math.floor(xy[0]*E/CELL),got=new Map();
 // Points a quarter, half and three quarters of the way along each piece.
 const spots=p=>{const len=[0];for(let i=1;i<p.points.length;i++)len.push(len[i-1]+flat(p.points[i-1],p.points[i]));return [.25,.5,.75].map(f=>{const want=len.at(-1)*f;let i=1;while(i<len.length-1&&len[i]<want)i++;const t=(want-len[i-1])/(len[i]-len[i-1]||1);return [0,1].map(k=>p.points[i-1][k]+(p.points[i][k]-p.points[i-1][k])*t);});};
 const list=lost.map(p=>[p,spots(p)]);
 await Promise.all([...new Set(list.flatMap(([,s])=>s.map(at)))].filter(i=>d.cells.has(i)).slice(0,16).map(async i=>got.set(i,await cell(city,i).catch(()=>[]))));
 for(const [piece,s] of list){const votes=new Map();for(const xy of s){const cos=Math.cos(xy[0]*rad),X=xy[1]*E,Y=xy[0]*E,r=14/M;let best=null;
   for(const e of got.get(at(xy))||[]){if(!e.name||e.k===2)continue;const p=e.p;for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i];if(Math.min(a[1],b[1])>Y+r||Math.max(a[1],b[1])<Y-r||Math.min(a[0],b[0])>X+r/cos||Math.max(a[0],b[0])<X-r/cos)continue;const dx=(b[0]-a[0])*cos,dy=b[1]-a[1],t=Math.max(0,Math.min(1,((X-a[0])*cos*dx+(Y-a[1])*dy)/(dx*dx+dy*dy||1))),m=Math.hypot((X-a[0])*cos-dx*t,Y-a[1]-dy*t);if(m<r&&(!best||m<best[0]))best=[m,e.name];}}
   if(best)votes.set(best[1],(votes.get(best[1])||0)+1);}
  const top=[...votes].sort((a,b)=>b[1]-a[1])[0];if(top&&top[1]>=2)piece.name=top[0];}
}
// Where someone is along a walk: how far they've come, how far off it they are, and what's next.
export function progress(w,xy){
 const cos=Math.cos(xy[0]*rad);let best={off:Infinity,done:0};for(let i=1;i<w.points.length;i++){const a=w.points[i-1],b=w.points[i],dx=(b[1]-a[1])*cos,dy=b[0]-a[0],t=Math.max(0,Math.min(1,((xy[1]-a[1])*cos*dx+(xy[0]-a[0])*dy)/(dx*dx+dy*dy||1))),off=flat(xy,[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);if(off<best.off-.5)best={off,done:w.cum[i-1]+(w.cum[i]-w.cum[i-1])*t};}
 let step=w.steps.findIndex(s=>best.done<s.to-6);if(step<0)step=w.steps.length;return {...best,left:Math.max(0,w.cum.at(-1)-best.done),step};
}
// Street-level exits of one station. Another station's exits are left out by comparing distances.
export async function exitsOf(city,station,others=[]){
 let d;try{d=await info(city);}catch{return [];}
 return d.exits.map(([la,lo,n,name])=>({xy:[la/E,lo/E],number:n,name})).filter(x=>{const m=flat(x.xy,station);return m<380&&!others.some(o=>flat(o,station)>120&&flat(o,x.xy)<m*.8);});
}
// The name printed on the sign, for places where it isn't in English.
export async function signAt(city,xy,rail){
 let d;try{d=await info(city);}catch{return '';}let best=null;for(const [la,lo,zh] of d.signs){const m=flat([la/E,lo/E],xy);if(m<(rail?120:28)&&(!rail||/站$/.test(zh))&&(!best||m<best[0]))best=[m,zh];}return best?.[1]||'';
}
