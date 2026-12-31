// Taichung engine: city buses and the MRT Green Line from TDX data (poi-tc-bus.bin, tools/ingest-taichung-bus.py),
// with live bus predictions through the app's own relay. TDX only publishes when buses leave their first stop, so
// times at later stops are estimates unless they're live.
import * as globe from './globe.mjs?v=147';
import {dayOff} from './twdays.mjs?v=147';
import {optionsForSF} from './rank.mjs?v=147';
import {sfRouteMode} from './entry.mjs?v=139';
let job=null,held=null,pending=null;
const data=()=>job||=fetch('/poi-tc-bus.bin?v=1').then(r=>{if(!r.ok||!r.body)throw Error('Schedule unavailable');return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();}).then(d=>{
 d.serving=new Map();d.patterns.forEach((p,pi)=>p[3].forEach((id,i)=>{if(!d.serving.has(id))d.serving.set(id,[]);d.serving.get(id).push([pi,i]);}));
 d.runs=d.patterns.map(()=>[]);for(const [p,mask,start] of d.trips)d.runs[p].push([mask,start]);return d;}).catch(e=>{job=null;throw e;});
// Live predictions, at most one request a minute. None is fine: then everything is timetable.
async function live(){
 if(held&&Date.now()-held.got<55000)return held.eta;
 pending||=fetch('/api/tc',{signal:AbortSignal.timeout(12000)}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(x=>{held={got:Date.now(),eta:Date.now()/1000-x.at<300?{at:x.at,by:x.eta}:null};}).catch(()=>{held={got:Date.now(),eta:null};}).finally(()=>pending=null);
 await pending;return held.eta;
}
const meters=(a,b)=>Math.hypot((a[0]-b[0])*111195,(a[1]-b[1])*101500);
const xyOf=(d,id)=>d.stops[id].slice(1,3);
function look(d,route){
 const [label,mode]=d.routes[route];
 return mode===1?{kind:'rail',name:'MRT '+label,color:'#0f7a3d',dark:false}:{kind:'bus',name:label,color:'#22443a',dark:false};
}
// Midnight in Taiwan and the weekday bit (Monday first) for the day before, the day and the day after. A holiday counts as a Sunday.
function days(now){const local=Math.floor((now+28800)/86400);return [-1,0,1].map(k=>{const base=(local+k)*86400-28800;return {base,bit:1<<(dayOff(base*1000)?6:(local+k+3)%7)};});}
// Every run of one line that matters around `now`, as [times per stop (NaN where none), live].
function runs(d,pi,now,rt,ahead=7200){
 const [,,,stops,key,off]=d.patterns[pi],out=[],eta=rt&&key&&now<rt.at+5400&&rt.by[key];let first=-Infinity;
 if(eta){let cur=null,last=Infinity;
  // Walking down the line, the wait grows while it's the same bus and drops where the next one ahead is.
  stops.forEach((id,i)=>{const s=eta[id];if(s===undefined)return;if(!cur||s<last-90){cur={seen:[]};out.push(cur);}cur.seen.push([i,rt.at+s]);last=s;if(i===0)first=rt.at+s;});
  out.forEach((c,n)=>{const t=Array(stops.length).fill(NaN);for(const [i,at] of c.seen)t[i]=at;const [i0,at0]=c.seen.at(-1);for(let i=i0+1;i<stops.length;i++)t[i]=at0+off[i]-off[i0];out[n]=[t,true];});
 }
 const span=off.at(-1),from=eta?Math.max(now,first+180):now-span;
 for(const day of days(now))for(const [mask,start] of d.runs[pi]){if(!(mask&day.bit))continue;const at=day.base+start;if(at<from||at>now+ahead)continue;out.push([off.map(o=>at+o),false]);}
 return out;
}
// The index and feed the shared router reads, for the lines near either end.
function sources(d,points,now,rt,radius=1900){
 const wanted=new Set();
 for(const [id,at] of d.serving)if(points.some(p=>meters(p,xyOf(d,id))<radius))for(const [pi] of at)wanted.add(pi);
 const tripIndex={},entries=[],patterns=[];
 for(const pi of wanted){const [route,dir,head,stops]=d.patterns[pi];patterns[pi]=[route,dir,head,stops.map((id,i)=>[id,i<stops.length-1,i>0])];
  const seq=stops.map((_,i)=>i+1);
  runs(d,pi,now,rt).forEach(([t,isLive],n)=>{const id=pi+'.'+n,events=[];
   for(let i=0;i<t.length;i++)if(Number.isFinite(t[i])&&t[i]>=now-60)events.push({stop:stops[i],seq:i+1,arrival:t[i],departure:t[i]});
   if(events.length<2)return;tripIndex[id]=[pi,null,seq,isLive];entries.push({id,route,live:isLive,events});});
 }
 return [{provider:'TC',index:{stops:d.stops,routes:d.routes,patterns,tripIndex},feed:{snapshot:now,entries}}];
}
const note='Taichung: times marked Timetable are estimated from when the bus leaves its first stop. Live ones come from TDX.';
export async function plan(from,to,modes,when=null){
 const d=await data(),now=Math.floor((when||Date.now())/1000),rt=!when||when-Date.now()<54e5?await live():null;
 const all=sources(d,[from,to],now,rt),r=optionsForSF(all,from,to,now,x=>modes.has(sfRouteMode(x))),{index}=all[0];
 const trips=[...new Set([r.recommended,r.fastest,r.leastWalking,...r.alternatives.slice(0,4)].filter(Boolean))].map(x=>{
  const legs=x.legs.map(l=>{const [pi,,,isLive]=index.tripIndex[l.trip],ids=d.patterns[pi][3].slice(l.i,l.j+1),stops=ids.map(id=>({name:d.stops[id][0],xy:xyOf(d,id)}));
   return {...look(d,d.patterns[pi][0]),toward:l.headsign||'',from:stops[0],to:stops.at(-1),stops,way:{tc:pi,i:l.i,j:l.j},stop:[ids[0],ids.at(-1)],count:l.stopsRidden,depart:l.start*1000,arrive:l.end*1000,live:isLive};});
  return {legs,walkIn:x.walkIn/60,walkOut:x.walkOut/60,transferWalk:x.transferWalk/60,walk:x.walk/60,stops:legs.reduce((a,l)=>a+l.count,0),changes:x.changes,arrive:(x.legs.at(-1).end+x.walkOut)*1000,leaveBy:(x.legs[0].start-x.walkIn-30)*1000,tooSoon:false,live:legs.some(l=>l.live)};});
 // Nothing on these lines: the worldwide planner may still know a train or coach.
 if(!trips.length){const far=await globe.plan(from,to,modes,when).catch(()=>null);if(far?.trips.length)return {...far,wide:true,note:'No city bus or MRT ride found in the next two hours. These come from Transitous.'};}
 return {now:now*1000,trips,untimed:[],tz:'Asia/Taipei',note:trips.length?note:''};
}
async function linesWithin(xy,radius){
 const d=await data(),now=Math.floor(Date.now()/1000),rt=await live(),best=new Map(),rows=new Map();
 for(const [id,at] of d.serving){const m=meters(xy,xyOf(d,id));if(m>radius)continue;for(const [pi,i] of at)if(i<d.patterns[pi][3].length-1&&(!best.has(pi)||best.get(pi).m>m))best.set(pi,{m,i,id});}
 for(const [pi,{m,i,id}] of best){const [route,,head]=d.patterns[pi],v=look(d,route),key=v.name+'|'+head,old=rows.get(key);if(old&&old.distance<m-1)continue;
  const times=runs(d,pi,now,rt).map(([t,l])=>[t[i],l]).filter(([t])=>t>=now&&t<=now+5400).sort((a,b)=>a[0]-b[0]);if(!times.length)continue;
  rows.set(key,{...v,toward:head,stop:d.stops[id][0],xy:xyOf(d,id),distance:Math.round(m),ref:{tc:pi,from:i},times:times.slice(0,12).map(x=>x[0]*1000),live:times[0][1]});}
 return [...rows.values()].sort((a,b)=>Math.round(a.distance/150)-Math.round(b.distance/150)||a.times[0]-b.times[0]);
}
export async function linesAt(xy,rail){
 if(rail)return [];const d=await data(),out=new Map();
 for(const [id,at] of d.serving){const spot=xyOf(d,id);if(meters(xy,spot)>45)continue;for(const [pi,i] of at){if(i>=d.patterns[pi][3].length-1)continue;const [route,,toward]=d.patterns[pi],v=look(d,route);out.set(v.name+'|'+toward,{...v,toward,stop:d.stops[id][0],xy:spot,stopId:id});}}
 return [...out.values()];
}
export async function nearbyLines(xy){return {rows:await linesWithin(xy,500),tz:'Asia/Taipei',note:''};}
export async function onward(r){
 const d=await data(),{tc,from}=r.ref,[,,,stops,,off]=d.patterns[tc];
 return {stops:stops.slice(from).map((id,k)=>({name:d.stops[id][0],xy:xyOf(d,id),at:r.times[0]+(off[from+k]-off[from])*1000})),line:null};
}
export async function later(l,after){
 const d=await data(),start=Math.floor(after/1000),rt=await live(),lines=new Map();
 for(const [pi,i] of d.serving.get(l.stop[0])||[]){const stops=d.patterns[pi][3],j=stops.indexOf(l.stop[1],i+1);if(j<0)continue;const [route,,head]=d.patterns[pi],v=look(d,route);
  if(!lines.has(v.name))lines.set(v.name,{...v,times:[]});for(const [t,isLive] of runs(d,pi,start,rt,64800))if(t[i]>=start&&Number.isFinite(t[j]))lines.get(v.name).times.push({at:t[i]*1000,arrive:t[j]*1000,toward:head,live:isLive});}
 const rows=[...lines.values()].map(x=>({...x,times:x.times.sort((a,b)=>a.at-b.at)})).filter(x=>x.times.length);
 return {times:rows.find(x=>x.name===l.name)?.times||[],others:rows.filter(x=>x.name!==l.name),source:'timetable'};
}
export async function board(st){
 const d=await data(),now=Math.floor(Date.now()/1000),rt=await live(),out=[];
 for(const id of st.ids||[st.id])for(const [pi,i] of d.serving.get(id)||[]){if(i>=d.patterns[pi][3].length-1)continue;const [route,,head]=d.patterns[pi];for(const [t,isLive] of runs(d,pi,now,rt))if(t[i]>=now&&t[i]<=now+7200)out.push({...look(d,route),toward:head,time:t[i]*1000,live:isLive});}
 return out.sort((a,b)=>a.time-b.time);
}
export async function locations(){
 const d=await data();return [...d.serving].map(([id,at])=>({id,name:d.stops[id][0],xy:xyOf(d,id),routes:[...new Set(at.map(([pi])=>d.routes[d.patterns[pi][0]][0]))],mode:id.startsWith('TMRT')?'MRT':'Bus'}));
}
export async function findStops(raw){
 const plain=x=>String(x).toLowerCase().replace(/台/g,'臺').replace(/[^\p{L}\p{N}]+/gu,' ').trim(),q=plain(raw);if(q.length<2)return [];const d=await data(),seen=new Set(),rows=[];
 for(const [id] of d.serving){const [en,,,zh]=d.stops[id],a=plain(en),b=plain(zh);if(!a.includes(q)&&!b.includes(q)||seen.has(en))continue;seen.add(en);const rail=id.startsWith('TMRT');
  rows.push({label:en,xy:xyOf(d,id),kind:rail?'rail':'bus',score:a===q||b===q?0:a.startsWith(q)||b.startsWith(q)?2:5,sub:(rail?'MRT station':'Bus stop')+(zh&&zh!==en?' · '+zh:'')});}
 rows.sort((a,b)=>a.score-b.score||a.label.length-b.label.length);return [...rows.filter(x=>x.kind==='rail').slice(0,4),...rows.filter(x=>x.kind==='bus').slice(0,5)];
}
export async function mapData(){
 const d=await data(),stops=new Map(),lines=[];
 for(const [id] of d.serving){const [name]=d.stops[id],rail=id.startsWith('TMRT'),k=rail?id:name+'|'+d.stops[id][1].toFixed(3)+d.stops[id][2].toFixed(3);if(!stops.has(k))stops.set(k,{name,xy:xyOf(d,id),rail,...(rail?{colors:['#0f7a3d']}:{})});}
 const mrt=d.patterns.find(p=>p[0]==='TMRT-G');if(mrt)lines.push({points:mrt[3].map(id=>xyOf(d,id)),color:'#0f7a3d',shift:0});
 return {stops:[...stops.values()],lines};
}
export const traced=async()=>null;
