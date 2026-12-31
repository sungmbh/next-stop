// Bus lines in the Los Angeles and Santa Barbara area that the worldwide planner doesn't have, from each
// operator's own GTFS timetable (built by tools/ingest-timetables.py). Published times only, no live data.
import {oneWay,addReturns} from './both.mjs?v=1';
import {optionsForSF} from './rank.mjs?v=147';
import {sfRouteMode} from './entry.mjs?v=139';
import {serves} from './tt-where.mjs?v=147';
import {timetableFeed,serviceDays,runs} from './sf-schedule.mjs?v=147';

// id, shown before the line number, operator, area covered [south, north, west, east]
const feeds=[
 ['weho','Cityline ','West Hollywood Cityline and PickUp',[34.075,34.101,-118.388,-118.339]],
 ['bbb','Big Blue Bus ','Big Blue Bus',[33.951,34.076,-118.549,-118.237]],
 ['culver','Culver ','Culver CityBus',[33.951,34.068,-118.472,-118.369]],
 ['ladot','LADOT ','LADOT DASH and Commuter Express',[33.722,34.323,-118.883,-118.132]],
 ['lbt','LBT ','Long Beach Transit',[33.743,34.069,-118.448,-118.064]],
 ['montebello','Montebello ','Montebello Bus Lines',[33.892,34.111,-118.266,-117.995]],
 ['commerce','Commerce ','Commerce buses',[33.966,34.063,-118.264,-118.128]],
 ['pasadena','Pasadena ','Pasadena Transit',[34.11,34.198,-118.193,-118.069]],
 ['norwalk','Norwalk ','Norwalk Transit',[33.865,34.072,-118.134,-117.959]],
 ['beach','Beach Cities ','Beach Cities Transit',[33.816,33.952,-118.418,-118.353]],
 ['cerritos','Cerritos ','Cerritos on Wheels',[33.848,33.883,-118.1,-118.045]],
 ['sbmtd','MTD ','Santa Barbara MTD',[34.383,34.455,-119.906,-119.481]]
].map(([id,prefix,name,box])=>({id,prefix,name,box}));
const jobs=new Map();
const load=f=>{if(!jobs.has(f.id))jobs.set(f.id,fetch('/tt-'+f.id+'.bin?v=1').then(r=>{if(!r.ok||!r.body)throw Error('Schedule unavailable');return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();}).then(index=>({...f,provider:f.id,index})).catch(e=>{jobs.delete(f.id);throw e;}));return jobs.get(f.id);};
const covers=(f,xy)=>xy[0]>f.box[0]-.015&&xy[0]<f.box[1]+.015&&xy[1]>f.box[2]-.018&&xy[1]<f.box[3]+.018&&serves(f.id,xy);
async function around(...points){return (await Promise.allSettled(feeds.filter(f=>points.some(p=>covers(f,p))).map(load))).filter(x=>x.status==='fulfilled').map(x=>x.value);}
const meters=(a,b)=>Math.hypot((a[0]-b[0])*111195,(a[1]-b[1])*111195*Math.cos(a[0]*Math.PI/180));
function look(feed,route){
 const [label,,hex]=feed.index.routes[route]||[route,3],color=hex&&!/^(f{6}|0{6})$/i.test(hex)?'#'+hex:'#22443a',[r,g,b]=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
 // West Hollywood's own names are too long for a line badge.
 const short={Pickup:'The PickUp','La Brea':'Cityline East','Cedars-Sinai':'Cityline West',Commuter:'Cityline Comm.'}[label];
 const name=feed.id==='weho'&&short||feed.prefix+label;
 return {kind:'bus',name,color,dark:r*.299+g*.587+b*.114>165};
}
function upcoming(index,wanted,now,horizon){
 const days=serviceDays(now),found=new Map();
 for(const [pi,service,,begin,off] of Object.values(index.tripIndex)){const pos=wanted.get(pi);if(pos===undefined)continue;
  for(const day of days){const t=day.base+begin+off[2*pos+1];if(t>=now&&t<=now+horizon&&runs(index,service,day)){if(!found.has(pi))found.set(pi,new Set());found.get(pi).add(t);}}}
 return found;
}
export async function nearbyLines(xy){
 const near=await linesWithin(xy,500);if(!oneWay(near.rows).size)return near;
 const far=await linesWithin(xy,900);return {rows:addReturns(near.rows,far.rows),operators:near.operators};
}
async function linesWithin(xy,radius){
 const now=Math.floor(Date.now()/1000),rows=new Map(),used=new Set();
 for(const feed of await around(xy)){const {index}=feed,wanted=new Map(),info=new Map();
  index.patterns.forEach(([route,,to,stops],pi)=>{let best=null;for(let i=0;i<stops.length-1;i++){if(!stops[i][1])continue;const s=index.stops[stops[i][0]];if(!s)continue;const d=meters(xy,s.slice(1,3));if(d<=radius&&(!best||d<best.d))best={d,i,s};}if(best){wanted.set(pi,best.i);info.set(pi,{...best,route,to,pi});}});
  for(const [pi,times] of upcoming(index,wanted,now,5400)){const x=info.get(pi),v=look(feed,x.route),key=feed.id+'|'+v.name+'|'+x.to,old=rows.get(key),d=Math.round(x.d);
   if(old&&old.distance<d-1)continue;used.add(feed.name);const same=old&&Math.abs(old.distance-d)<=1,all=same?new Set([...old.all,...times]):times;
   if(same&&Math.min(...old.all)<=Math.min(...times)){old.all=all;continue;}
   rows.set(key,{...v,toward:x.to||'',stop:x.s[0],xy:x.s.slice(1,3),distance:d,ref:{local:feed.id,pattern:x.pi,from:x.i},all,live:false});}}
 return {rows:[...rows.values()].map(({all,...x})=>({...x,times:[...all].sort((a,b)=>a-b).slice(0,12).map(t=>t*1000)})),operators:[...used]};
}
export async function onward(r){
 const {local,pattern,from}=r.ref,{index}=await load(feeds.find(f=>f.id===local)),seq=index.patterns[pattern][3],first=Math.round(r.times[0]/1000);let run=null;
 for(const [pi,service,,begin,off] of Object.values(index.tripIndex)){if(pi!==pattern)continue;for(const day of serviceDays(first)){const base=day.base+begin;if(base+off[2*from+1]===first&&runs(index,service,day)){run=k=>base+off[2*k];break;}}if(run)break;}
 return {stops:seq.slice(from).map(([id],k)=>{const s=index.stops[id],t=k?run?.(from+k):first;return {name:s[0],xy:s.slice(1,3),at:Number.isFinite(t)?t*1000:null};}),line:null};
}
export async function later(l,after){
 const feed=await load(feeds.find(f=>f.id===l.way.local)),{index}=feed,start=Math.floor(after/1000),days=serviceDays(start),lines=new Map(),rides=new Map();
 const same=(s,p)=>s&&(meters(s.slice(1,3),p.xy)<25||s[0]===p.name&&meters(s.slice(1,3),p.xy)<170);
 index.patterns.forEach(([,,,seq],pi)=>{let i=-1;for(let k=0;k<seq.length;k++){const s=index.stops[seq[k][0]];if(seq[k][1]&&same(s,l.from))i=k;else if(i>=0&&same(s,l.to)){rides.set(pi,[i,k]);break;}}});
 for(const [pi,service,,begin,off] of Object.values(index.tripIndex)){const r=rides.get(pi);if(!r)continue;
  for(const day of days){const at=day.base+begin+off[2*r[0]+1];if(at<start||at>start+64800||!runs(index,service,day))continue;
   const [route,,to]=index.patterns[pi],v=look(feed,route);if(!lines.has(v.name))lines.set(v.name,{...v,times:new Map()});lines.get(v.name).times.set(at+'|'+to,{at:at*1000,arrive:(day.base+begin+off[2*r[1]])*1000,toward:to||'',live:false});}}
 const rows=[...lines.values()].map(x=>({...x,times:[...x.times.values()].sort((a,b)=>a.at-b.at)}));
 return {times:rows.find(x=>x.name===l.name)?.times||[],others:rows.filter(x=>x.name!==l.name),source:'timetable'};
}
// Trips on these lines alone, with up to one change.
export async function plan(from,to,modes,when){
 if(!modes.has('bus'))return [];
 const now=Math.floor((when||Date.now())/1000),all=(await around(from,to)).map(x=>({...x,feed:timetableFeed(x.index,now)}));if(!all.length)return [];
 const r=optionsForSF(all,from,to,now,x=>x.legs.every(l=>sfRouteMode(x)==='bus'));
 return [...new Set([r.recommended,r.fastest,r.leastWalking,...r.alternatives.slice(0,4)].filter(Boolean))].map(x=>{
  const legs=x.legs.map(l=>{const feed=all.find(a=>a.id===l.provider),{index}=feed,pattern=index.patterns[index.tripIndex[l.trip][0]],stops=pattern[3].slice(l.i,l.j+1).map(([id])=>({name:index.stops[id][0],xy:index.stops[id].slice(1,3)}));
   return {...look(feed,pattern[0]),toward:l.headsign||'',from:stops[0],to:stops.at(-1),stops,way:{local:feed.id},count:l.stopsRidden,depart:l.start*1000,arrive:l.end*1000,live:false};});
  return {legs,walkIn:x.walkIn/60,walkOut:x.walkOut/60,transferWalk:x.transferWalk/60,walk:x.walk/60,stops:legs.reduce((a,l)=>a+l.count,0),changes:x.changes,arrive:(x.legs.at(-1).end+x.walkOut)*1000,leaveBy:(x.legs[0].start-x.walkIn-30)*1000,tooSoon:false,live:false};});
}
