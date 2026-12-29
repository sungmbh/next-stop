import {oneWay,addReturns} from './both.mjs?v=1';
import {addAirportRail} from './airport-mrt.mjs?v=1';
import {lastTrain} from './tplast.mjs?v=82';
// Taipei transit engine: data loading, stop search, routing and departures. No screen code here.
let dataset=null,load=null,lastTimes=null;
// Without the file there's simply no last-train warning.
const loadLast=()=>lastTimes?Promise.resolve():fetch('/mrt-last.json?v=1').then(r=>r.ok?r.json():null).then(d=>{lastTimes=d;}).catch(()=>{});
const rad=x=>x*Math.PI/180;
const distance=(a,b)=>{const q=Math.sin(rad(b[0]-a[0])/2)**2+Math.cos(rad(a[0]))*Math.cos(rad(b[0]))*Math.sin(rad(b[1]-a[1])/2)**2;return Math.round(12742000*Math.asin(Math.sqrt(Math.min(1,q))));};
const walkMinutes=m=>m<32?0:Math.max(1,Math.ceil(m*1.24/74));
// The city's English names run words together, such as "88Shuttle".
const spaced=l=>String(l).replace(/([0-9A-Z])(Shuttle|Express|Night|Sub|East|South|Mingde|Zhongyang|Chengde|Chongqing|Xizang|Xintaiwu)/,'$1 $2');
function graph(){ if(dataset)return Promise.resolve(dataset);if(!load)load=fetch('/taipei.bin?v=6').then(r=>{if(!r.ok)throw 0;return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()}).then(d=>{for(const p of d.bus.paths)p[1]=spaced(p[1]);addAirportRail(d.rail);return dataset=d;}).catch(e=>{load=null;throw e});return load;}
const streetWords=new Set(['and','intersection','junction','crossing','road','rd','street','st','avenue','ave','section','sec','lane','ln','the','of']);
const simplify=v=>v.normalize('NFKD').toLowerCase().replace(/臺/g,'台').replace(/\p{M}/gu,'').replace(/['’]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const tokens=v=>simplify(v).split(/\s+/).filter(w=>w&&!streetWords.has(w));
const natural=new Intl.Collator('en',{numeric:true,sensitivity:'base'});
let stopDirectory;
function getStopDirectory(){
 if(stopDirectory)return stopDirectory;
 const groups=new Map(),famous=new Set(['Taipei Main Station','Ximen','Taipei City Hall','Taipei Arena','Daan Park','Dongmen']);
 const rails=[];
 for(const s of Object.values(dataset.rail.stops))if(!rails.some(x=>x.title===s[0]))rails.push({title:s[0],type:'rail',s,keys:[s[0]],default:famous.has(s[0])});
 for(const item of dataset.cityStops){
  const [title,lat,lon,,routes,aliases]=item,k=simplify(title),sub=groups.get(k)||[];
  let group=sub.find(g=>distance(g.s.slice(1,3),[lat,lon])<=375);
  if(!group){group={title,type:'bus',s:[title,lat,lon],items:[],keys:new Set([title]),routes:new Set()};sub.push(group);groups.set(k,sub);}
  group.items.push(item);for(const a of aliases)group.keys.add(a);for(const r of routes)group.routes.add(r);
 }
 const buses=[...groups.values()].flat();
 for(const sub of groups.values())if(sub.length>1)for(const g of sub)g.disambiguate=true;
 return stopDirectory=[...rails,...buses].map(g=>({...g,variants:[...g.keys].map(v=>[simplify(v),tokens(v)])}));
}
function searchScore(stop,phrase,words){
 let best=Infinity;
 for(const [name,parts] of stop.variants){
  if(name===phrase)best=0;
  else if(words.length&&words.length===parts.length&&words.every(w=>parts.includes(w)))best=Math.min(best,1);
  else if(name.startsWith(phrase))best=Math.min(best,2);
  else if(words.length&&words.every(w=>parts.includes(w)))best=Math.min(best,3);
  else if(words.length&&words.every(w=>parts.some(s=>s.startsWith(w))))best=Math.min(best,4);
  else if(name.includes(phrase))best=Math.min(best,5);
 }
 return best;
}
const officialSouth='https://ebus.gov.taipei/VirtualStop/1065600340';
function nearby(stops,xy,max){const n=new Map();for(const [id,s] of Object.entries(stops)){const d=distance(xy,s.slice(1,3));if(d<=max)n.set(String(id),d);}return n;}
// The usual pace, measured from 310,000 stop-to-stop times in the city's live feed on a weekday morning.
const busPace=(meters,segments)=>meters*1.21/1000*1.88+segments*0.77,busRide=(meters,segments)=>Math.max(1,busPace(meters,segments));
const busSpan=(data,seq)=>{const span=[0];for(let i=1;i<seq.length;i++)span[i]=span[i-1]+distance(data.stops[seq[i-1]].slice(1),data.stops[seq[i]].slice(1));return span;};
const spans=new WeakMap(),spanOf=(data,seq)=>{let s=spans.get(seq);if(!s)spans.set(seq,s=busSpan(data,seq));return s;};
// Minutes on the bus from stop i to stop j of a line. Between two stops the feed's times differ by how long that stretch takes
// right now. Where another bus is in between, or a time is missing, the usual pace fills in.
function rideOf(data,live,path,i,j){
 if(!live||live.plan)return busRide(spanOf(data,path[3])[j]-spanOf(data,path[3])[i],j-i);
 live.pace??=new Map();let sum=live.pace.get(path);
 if(!sum){const [id,,,seq]=path,span=spanOf(data,seq);sum=[0];for(let q=1;q<seq.length;q++){const usual=busPace(span[q]-span[q-1],1),d=(live.stops[id+':'+seq[q]]-live.stops[id+':'+seq[q-1]])/60;sum[q]=sum[q-1]+(d>=0&&d<=usual*4+1?d:usual);}live.pace.set(path,sum);}
 return Math.max(1,sum[j]-sum[i]);
}
// The feed gives one time per stop: the next bus. Going back up the line, the times fall until they jump up;
// the jump is where the next bus takes over. That bus is on the road now, so its time here is that time plus the ride.
// The ride is read from the bus ahead, which shows how fast that stretch is moving today.
// A jump only counts when the stop before it agrees, and nothing is guessed for a stop the feed gives no time for.
// Where the buses really are. The countdown jumps to the next bus as soon as one pulls in, so on its own it hides
// the bus standing in front of you. The nearest bus on this line, at most 4 stops back, puts that right.
function closest(data,live,path,x){
 if(!live.seen)return null;const [id,,,seq]=path;
 for(let i=x;i>=Math.max(0,x-4);i--){const v=live.seen[id+':'+seq[i]];if(!v||i===x&&!v.here)continue;return {back:x-i,s:i===x?0:Math.max(0,Math.round(rideOf(data,live,path,i,x)*60-v.age+(v.here?12:0)))};}
 return null;
}
// Checked on a recorded weekday morning: halfway between the countdown and the bus's own position comes closest.
function withClosest(data,live,path,x,list){
 const c=closest(data,live,path,x),first=list[0]?.s;if(!c||first===undefined&&c.back>2)return list;
 if(first===undefined||(c.back?first-c.s>300:first>45))return [{s:c.s,est:false},...list];
 return [{...list[0],s:c.back?Math.round((first+c.s)/2):0},...list.slice(1)];
}
const busesAt=(data,live,path,x)=>{if(!live)return [];live.known??=new Map();let rows=live.known.get(path);if(!rows)live.known.set(path,rows=[]);return rows[x]??=live.plan?planned(data,live,path,x):withClosest(data,live,path,x,countdown(data,live,path,x));};
// For a trip later on, the city's published timetable stands in for the live feed (tools/build-taipei-bus-times.py).
// It says when a bus leaves its first stop, or how often one does. The usual pace gives the time at your stop.
let busTimes=null;const loadBusTimes=()=>busTimes||=fetch('/poi-tp-times.bin?v=1').then(r=>{if(!r.ok)throw 0;return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();}).catch(()=>{busTimes=null;return null;});
// Public holidays on a fixed date run like a Sunday. The ones that follow the lunar calendar aren't known here.
const dayOff=date=>/^(01-01|02-28|04-04|10-10)$/.test(new Date(date.getTime()+288e5).toISOString().slice(5,10));
async function busPlan(date){const t=await loadBusTimes(),part=tpParts(date);if(dayOff(date))part.day=6;return t?{plan:true,at:date.getTime(),stops:{},paths:t.paths,part,lines:new Map(dataset.bus.paths.map((p,i)=>[p,i]))}:null;}
function planned(data,live,path,x){
 const {day,minutes}=live.part,ride=x?busPace(spanOf(data,path[3])[x],x):0,out=new Map();
 for(const [start,exact,bands] of live.paths[live.lines.get(path)]||[])for(const off of [-1,0]){
  const runs=days=>days>>((day+off+7)%7)&1,see=(m,every)=>{const at=m+off*1440+start+ride-minutes;if(at>=0&&at<=90){const k=Math.round(at);if(!out.has(k)||!every)out.set(k,{s:Math.round(at*60),est:true,...(every?{every}:{})});}};
  for(const [days,steps] of exact)if(runs(days)){let m=0;for(const s of steps)see(m+=s);}
  for(const [days,a,b,every] of bands)if(runs(days))for(let m=a;m<b;m+=every)see(m,every);
 }
 return [...out.values()].sort((a,b)=>a.s-b.s).filter((b,i,l)=>!i||b.s-l[i-1].s>=120);
}
function countdown(data,live,path,x){const [id,,,seq]=path,eta=i=>live.stops[id+':'+seq[i]],first=eta(x);if(!Number.isFinite(first))return [];
 const span=spanOf(data,seq),out=[{s:first,est:false}];let last=first,at=x,ride=0;
 for(let i=x-1;i>=0&&out.length<4;i--){const t=eta(i);if(!Number.isFinite(t))continue;
  if(t>last+90){let k=i-1;while(k>=0&&!Number.isFinite(eta(k)))k--;if(k>=0&&eta(k)>t+30)continue;ride+=busRide(span[at]-span[i],at-i)*60;const s=Math.round(t+ride);if(s>out.at(-1).s+60&&s<=5400)out.push({s,est:true});}
  else ride+=Math.max(0,last-t);
  last=t;at=i;}
 return out;
}
const catchBus=(list,from)=>list.find(b=>b.s/60>=from&&b.s/60<=90);
const grids=new WeakMap();
function stopsNear(stops,xy,max){let g=grids.get(stops);if(!g){g=new Map();for(const [id,s] of Object.entries(stops)){const k=Math.floor(s[1]/.003)+','+Math.floor(s[2]/.003);if(!g.has(k))g.set(k,[]);g.get(k).push(id);}grids.set(stops,g);}
 const a=Math.floor(xy[0]/.003),b=Math.floor(xy[1]/.003),out=[];for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)for(const id of g.get((a+u)+','+(b+v))||[]){const m=distance(xy,stops[id].slice(1,3));if(m<=max)out.push([id,m]);}return out;}
// Minutes you need before you can board. At the stop or within sight of it that's none, because GPS is often off by that much.
const need=m=>m<=80?0:m*1.24/80;
const canBoard=(eta,wants)=>Number.isFinite(eta)&&eta/60>=wants&&eta/60<=90;
function busOptions(data,a,b,live){
const o=nearby(data.stops,a,680),d=nearby(data.stops,b,630),routes=new Map(),walking=new Map();
for(const p of data.paths){let best=null,least=null;const [id,label,toward,seq]=p,span=spanOf(data,seq);
for(let j=0;j<seq.length-1;j++){
 const from=String(seq[j]),approach=o.get(from);if(approach===undefined)continue;
 for(let k=j+1;k<seq.length;k++){
  const to=String(seq[k]),exit=d.get(to);if(exit===undefined)continue;
  const walkIn=walkMinutes(approach),buses=busesAt(data,live,p,j),wants=need(approach),pick=catchBus(buses,wants),eta=(pick||buses[0])?.s,est=!!pick?.est,walkOut=walkMinutes(exit);
  // The city supplies a next-vehicle ETA per stop, not a per-vehicle arrival at both ends. Do not subtract independent ETAs.
  const ride=rideOf(data,live,p,j,k);
  const tooSoon=Number.isFinite(eta)&&eta/60<wants;
  const ready=canBoard(eta,wants);
  const wait=ready?Math.max(0,eta/60-walkIn):null;
  const total=ready?walkIn+wait+ride+walkOut:null;
  const rank=total??(1000+walkIn+ride+walkOut+(Number.isFinite(eta)?eta/60/10:12));
  const candidate={label,toward,id,from,to,approach,exit,eta,est,ready,tooSoon,rank,total,walkIn,walkOut,wait,ride,need:wants,mode:'bus',stopsRidden:k-j};if(!best||rank<best.rank)best=candidate;
  if(ready&&(!least||walkIn+walkOut<least.walkIn+least.walkOut||walkIn+walkOut===least.walkIn+least.walkOut&&rank<least.rank))least=candidate;
 }
}
if(best){const key=label+'|'+toward;const other=routes.get(key);if(!other||best.rank<other.rank)routes.set(key,best);if(least){const prev=walking.get(key);if(!prev||tripWalk(least)<tripWalk(prev)||tripWalk(least)===tripWalk(prev)&&least.rank<prev.rank)walking.set(key,least);}}
}
return [...new Set([...routes.values(),...walking.values()])].sort((x,y)=>x.rank-y.rank);}
function tpParts(date){const p=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Taipei',weekday:'short',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(date);const m=Object.fromEntries(p.map(x=>[x.type,x.value]));return {day:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].indexOf(m.weekday),minutes:+m.hour*60+ +m.minute+ +m.second/60};}
const timeIndex=new WeakMap();
function departures(graph,leg,part,earliest,most=120){
 let idx=timeIndex.get(graph);if(!idx){idx=new Map();for(const [key,times] of Object.entries(graph.times)){const i=key.lastIndexOf('|'),p=key.slice(0,i),flags=key.slice(i+1),old=idx.get(p)||[];old.push([flags,times]);idx.set(p,old);}timeIndex.set(graph,idx);}
 const rows=idx.get([leg.route,leg.dir,leg.from,leg.end].join('|'))||[], found=new Set();
 const origDay=part.day;for(const [flags,t] of rows)for(const off of [-1,0,1]){if(flags[(origDay+off+7)%7]!=='1')continue;for(const x of t){const minute=x+off*1440-part.minutes;if(minute>=earliest&&minute<=most)found.add(minute);}}
 return [...found].sort((a,b)=>a-b);
}
function shownTime(parts,delta){const t=(Math.round(parts.minutes+delta)+1440)%1440;return `${String(Math.floor(t/60)).padStart(2,'0')}:${String(t%60).padStart(2,'0')}`;}
function railRide(graph,ids,i,j){let sum=0;for(let x=i;x<j;x++){const a=ids[x],b=ids[x+1],official=graph.ride?.[a+'|'+b];sum+=Number.isFinite(official)?official:Math.max(75,distance(graph.stops[a].slice(1,3),graph.stops[b].slice(1,3))*0.10+37);}return sum/60;}
function railLeg(graph,p,i,j){return {route:p[0],dir:p[1],from:p[2][i],to:p[2][j],end:p[2].at(-1),ride:railRide(graph,p[2],i,j),mode:'rail',stopsRidden:j-i};}
const onFoot=m=>new Map([...m].map(([id,d])=>[id,walkMinutes(d)]));
const railOptions=(graph,a,b,now,far=0)=>railSearch(graph,onFoot(nearby(graph.stops,a,far||1150)),onFoot(nearby(graph.stops,b,far||1050)),now);
// o and d: how many minutes each station is from the start and from the end.
function railSearch(graph,o,d,now){
const stop=graph.stops,part=tpParts(now),choices=new Map(),transfers=graph.transfer||{};
const leg=(p,i,j)=>railLeg(graph,p,i,j);
function save(legs,walkIn,walkOut){
 const k=legs.map(t=>t.route.split('-')[0]+t.dir).join('/')+'|'+stop[legs[0].from][0]+'|'+stop[legs.at(-1).to][0];
 const access=1.5;const first=departures(graph,legs[0],part,walkIn+access), depart=first[0];
 let total=null,ride=legs.reduce((v,l)=>v+l.ride,0),change=0,transferWalk=0,wait=null,secondDeparture=null;
 if(depart!==undefined){wait=depart-walkIn;let arrive=depart+legs[0].ride;
  if(legs.length===2){const inside=(legs.some(l=>l.route==='AIR')?8:transfers[legs[1].from]||transfers[legs[0].to]||4);transferWalk=inside;const onward=departures(graph,legs[1],part,arrive+inside+0.75)[0];if(onward!==undefined){secondDeparture=onward;change=onward-arrive;arrive=onward+legs[1].ride;}else arrive=null;}
  if(arrive!==null)total=arrive+walkOut;
 }
 const x={legs,walkIn,walkOut,wait,ride,change,transferWalk,depart,secondDeparture,total,mode:'rail',rank:total??(1000+walkIn+ride+walkOut+(legs.length-1)*8),schedule:first.slice(0,3).map(v=>shownTime(part,v))};
 const old=choices.get(k);if(!old||x.rank<old.rank)choices.set(k,x);
}
for(const p of graph.paths){const seq=p[2];for(let i=0;i<seq.length-1;i++){const approach=o.get(seq[i]);if(approach===undefined)continue;
 for(let j=i+1;j<seq.length;j++){const id=seq[j];if(d.has(id))save([leg(p,i,j)],approach,d.get(id));const inter=stop[id][3];if(inter.length<2)continue;
 for(const q of graph.paths){if(q[0].split('-')[0]===p[0].split('-')[0])continue;const x=q[2].findIndex(s=>inter.includes(s));if(x<0)continue;
 for(let y=x+1;y<q[2].length;y++){const out=q[2][y];if(d.has(out))save([leg(p,i,j),leg(q,x,y)],approach,d.get(out));}}}}}
return [...choices.values()].sort((x,y)=>x.rank-y.rank);}
const transferCache=new WeakMap();
function mixedOptions(graph,a,b,now,live){
 if(!live?.at)return [];
 const bus=graph.bus,rail=graph.rail,part=tpParts(now),bos=nearby(bus.stops,a,680),bds=nearby(bus.stops,b,630),ros=nearby(rail.stops,a,1150),rds=nearby(rail.stops,b,1050);
 if((!bos.size||!rds.size)&&(!ros.size||!bds.size))return [];
 let cached=transferCache.get(graph);if(!cached){cached=new Map();transferCache.set(graph,cached);}
 function railNear(id){if(!cached.has(id)){const xy=bus.stops[id].slice(1,3), pairs=[];for(const [sid,s] of Object.entries(rail.stops)){const m=distance(xy,s.slice(1,3));if(m<=300)pairs.push([sid,walkMinutes(m)]);}cached.set(id,pairs);}return cached.get(id);}
 const railInto=new Map(),railOut=new Map();
 function append(map,id,value){const rows=map.get(id)||[];rows.push(value);map.set(id,rows);}
 for(const p of rail.paths){const seq=p[2];for(let i=0;i<seq.length-1;i++){
  if(ros.has(seq[i])){const walkIn=walkMinutes(ros.get(seq[i])),head=railLeg(rail,p,i,i+1),start=departures(rail,head,part,walkIn+1.5)[0];if(start!==undefined&&start<=90){for(let j=i+1;j<seq.length;j++){const leg=railLeg(rail,p,i,j);append(railInto,seq[j],{leg,start,arrive:start+leg.ride,walkIn});}}}
  for(let j=i+1;j<seq.length;j++){if(rds.has(seq[j]))append(railOut,seq[i],{leg:railLeg(rail,p,i,j),walkOut:walkMinutes(rds.get(seq[j]))});}
 }}
 const candidates=new Map();
 function add(first,second,walkIn,walkOut,start,secondStart,transferWalk,wants=walkIn){const ride=first.ride+second.ride,wait=Math.max(0,start-walkIn),change=secondStart-(start+first.ride),total=secondStart+second.ride+walkOut;if(total>125||change>30||change<0)return;
  const family=l=>l.label||l.route.split('-')[0];const k=[first.mode,family(first),first.from,family(second),second.from,second.to].join('|');const value={mode:'mixed',first,second,need:wants,walkIn,walkOut,wait,change,transferWalk,depart:start,secondDeparture:secondStart,ride,total,rank:total};const old=candidates.get(k);if(!old||total<old.total)candidates.set(k,value);
 }
 for(const path of bus.paths){const [id,label,toward,seq]=path;const starts=seq.map((sid,i)=>bos.has(String(sid))?i:-1).filter(i=>i>=0),ends=seq.map((sid,i)=>bds.has(String(sid))?i:-1).filter(i=>i>=0);if(!starts.length&&!ends.length)continue;
 const span=spanOf(bus,seq), busLeg=(i,j)=>({mode:'bus',id,label,toward,from:String(seq[i]),to:String(seq[j]),ride:rideOf(bus,live,path,i,j),stopsRidden:j-i});
 for(const i of starts){const sid=String(seq[i]),walkIn=walkMinutes(bos.get(sid)),wants=need(bos.get(sid)),hit=catchBus(busesAt(bus,live,path,i),wants);if(!hit)continue;const start=hit.s/60;
  for(let j=i+1;j<seq.length;j++)for(const [station,transferWalk] of railNear(String(seq[j]))){const options=railOut.get(station);if(!options)continue;const first=busLeg(i,j),arrive=start+first.ride;
   for(const option of options){const secondStart=departures(rail,option.leg,part,arrive+transferWalk+3)[0];if(secondStart!==undefined)add(first,option.leg,walkIn,option.walkOut,start,secondStart,transferWalk,wants);}}
 }
 for(const j of ends){const walkOut=walkMinutes(bds.get(String(seq[j])));for(let i=0;i<j;i++){const sid=String(seq[i]),buses=busesAt(bus,live,path,i);if(!buses.length)continue;
  for(const [station,transferWalk] of railNear(sid)){const options=railInto.get(station);if(!options)continue;const second=busLeg(i,j);for(const option of options){const hit=catchBus(buses,option.arrive+transferWalk+2);if(hit)add(option.leg,second,option.walkIn,walkOut,option.start,hit.s/60,transferWalk);}}}
 }
 }
 return [...candidates.values()].sort((x,y)=>x.total-y.total);
}
// Two buses. Both have to be buses that are out on the road, with time to change.
function transferOptions(data,a,b,live){
 if(!live)return [];const bos=nearby(data.stops,a,680),bds=nearby(data.stops,b,630);if(!bos.size||!bds.size)return [];
 const into=new Map(),best=new Map(),leg=(p,i,j,span)=>({mode:'bus',id:p[0],label:p[1],toward:p[2],from:String(p[3][i]),to:String(p[3][j]),ride:rideOf(data,live,p,i,j),stopsRidden:j-i});
 data.paths.forEach((p,n)=>{const seq=p[3],span=spanOf(data,seq);let exit=null;for(let i=seq.length-1;i>=0;i--){
  if(exit&&busesAt(data,live,p,i).length){const k=String(seq[i]);if(!into.has(k))into.set(k,[]);into.get(k).push({p,n,i,j:exit.j,out:exit.out,span});}
  const m=bds.get(String(seq[i]));if(m!==undefined){const out=walkMinutes(m);if(!exit||out<=exit.out+rideOf(data,live,p,i,exit.j))exit={j:i,out};}}});
 data.paths.forEach((p,n)=>{const seq=p[3],span=spanOf(data,seq);let on=null;
  seq.forEach((sid,i)=>{const m=bos.get(String(sid));if(m===undefined)return;const walkIn=walkMinutes(m),wants=need(m),hit=catchBus(busesAt(data,live,p,i),wants);if(!hit)return;const score=hit.s/60-rideOf(data,live,p,0,i)+walkIn*.5;if(!on||score<on.score)on={i,walkIn,need:wants,start:hit.s/60,score};});
  if(!on)return;
  for(let j=on.i+1;j<seq.length;j++){const arrive=on.start+rideOf(data,live,p,on.i,j);if(arrive>75)break;
   for(const [id,m] of stopsNear(data.stops,data.stops[seq[j]].slice(1,3),220)){const rows=into.get(id);if(!rows)continue;const transferWalk=walkMinutes(m);
    for(const q of rows){if(q.p[1]===p[1])continue;const hit=catchBus(busesAt(data,live,q.p,q.i),arrive+transferWalk+1.5);if(!hit)continue;const start=hit.s/60,ride=rideOf(data,live,q.p,q.i,q.j),total=start+ride+q.out,change=start-arrive;if(change>20||total>125)continue;
     const k=n*5000+q.n,old=best.get(k),rank=total+transferWalk*.75;if(old&&old.rank<=rank)continue;
     best.set(k,{rank,p,q,i:on.i,j,on,span,walkIn:on.walkIn,walkOut:q.out,transferWalk,secondDeparture:start,total,change});}}}
 });
 const all=[...best.values()].sort((x,y)=>x.total-y.total);
 return [...all.slice(0,60),...all.slice(60).sort((a,b)=>tripWalk(a)-tripWalk(b)).slice(0,20)].map(x=>({mode:'mixed',first:leg(x.p,x.i,x.j,x.span),second:leg(x.q.p,x.q.i,x.q.j,x.q.span),walkIn:x.walkIn,walkOut:x.walkOut,transferWalk:x.transferWalk,change:x.change,depart:x.on.start,need:x.on.need,secondDeparture:x.secondDeparture,total:x.total,rank:x.total}));
}
// Which lines go from one stop to another. This never changes, so it's worked out once.
const rideCache=new WeakMap();
function rides(data,from,to,wide=0){
 let c=rideCache.get(data);if(!c){c={at:new Map(),known:new Map()};for(const p of data.paths)p[3].forEach((id,i)=>{const k=String(id);if(!c.at.has(k))c.at.set(k,[]);c.at.get(k).push([p,i]);});rideCache.set(data,c);}
 const key=from+'|'+to+'|'+wide;if(c.known.has(key))return c.known.get(key);if(c.known.size>3000)c.known.clear();
 const near=(id,m)=>stopsNear(data.stops,data.stops[id].slice(1,3),Math.max(110,m)).filter(([k,d])=>d<=m||simplify(data.stops[k][0])===simplify(data.stops[id][0])).flatMap(([k])=>c.at.get(k)||[]);
 const on=new Map(),best=new Map();for(const [p,i] of near(from,wide?130:40)){if(!on.has(p))on.set(p,[]);on.get(p).push(i);}
 for(const [p,j] of near(to,wide||60))for(const i of on.get(p)||[])if(i<j){const gap=distance(data.stops[p[3][i]].slice(1,3),data.stops[from].slice(1,3))+distance(data.stops[p[3][j]].slice(1,3),data.stops[to].slice(1,3)),old=best.get(p);if(!old||gap<old[2])best.set(p,[i,j,gap]);}
 const out=[...best].map(([p,[i,j]])=>{const span=spanOf(data,p[3]);return [p,i,busRide(span[j]-span[i],j-i),j];});c.known.set(key,out);return out;
}
// Every line someone at this stop could take instead for the same ride, with buses that are really coming.
function sameRide(data,live,leg,earliest,now,wide=0,wants=0){
 const lines=new Map();const place=id=>data.stops[id][0];for(const [p,x,ride,y] of rides(data,leg.from,leg.to,wide)){if(ride>leg.ride*1.4+3)continue;
  const got=busesAt(data,live,p,x).filter(b=>b.s/60>=earliest&&b.s/60<=60);if(!got.length)continue;
  const a=String(p[3][x]),b=String(p[3][y]),row=lines.get(p[1])||{name:p[1],toward:p[2],times:[],at:simplify(place(a))===simplify(place(leg.from))?'':place(a),off:simplify(place(b))===simplify(place(leg.to))?'':place(b)};for(const x of got)row.times.push({at:now.getTime()+x.s*1000,est:x.est,...(x.s/60<wants?{soon:true}:{})});lines.set(p[1],row);}
 for(const r of lines.values())r.times=r.times.sort((x,y)=>x.at-y.at).filter((x,i,l)=>!i||x.at-l[i-1].at>45000).filter((x,i,l)=>!x.soon||!l[i+1]?.soon).slice(0,4);for(const r of lines.values())if(!r.times[0].soon)r.times.length=Math.min(3,r.times.length);
 return [...lines.values()].sort((x,y)=>x.times[0].at-y.times[0].at);
}
const tripWalk=x=>x.walkIn+x.walkOut+(x.transferWalk||0);
// Working out one trip asks for these files many times over. They're shared for a few seconds, and so is a failure:
// without that, a feed that's down is asked again dozens of times a second.
const files=new Map(),cityFile=name=>{
 const old=files.get(name);if(old)return old;const get=fetchFile(name),drop=()=>setTimeout(()=>files.delete(name),6000);
 files.set(name,get);get.then(drop,drop);return get;
};
const fetchFile=async name=>{
 const r=await fetch('https://tcgbusfs.blob.core.windows.net/blobbus/'+name+'.gz',{cache:'no-store',signal:AbortSignal.timeout(9500)});if(!r.ok)throw Error('Bus feed unavailable');
 const raw=await r.arrayBuffer();if(raw.byteLength>5e6)throw Error('Large response');const bytes=new Uint8Array(raw);
 return (bytes[0]===31&&bytes[1]===139?new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))):new Response(raw)).json();
};
const cityTime=t=>Date.parse(String(t).replaceAll('/','-').replace(' ','T')+'+08:00');
// The countdowns per stop, plus the stop each bus last reached. Without the second file the countdowns still work.
async function busLive(){const [times,events]=await Promise.all([cityFile('GetEstimateTime'),cityFile('GetBusEvent').catch(()=>null)]);return readLive(times,events,Date.now());}
export function readLive(obj,events,now){
 const at=obj.EssentialInfo?.UpdateTime,age=(now-cityTime(at))/1000;
 if(!Number.isFinite(age)||age>100||age< -15)return null; const stops={};
 for(const v of obj.BusInfo||[]){const val=Number(v.EstimateTime),rid=Number(v.RouteID),sid=Number(v.StopID);if(!Number.isInteger(val)||val<0||val>10800||!Number.isInteger(rid)||!Number.isInteger(sid))continue;const key=rid+':'+sid,a=Math.max(0,Math.round(val-Math.max(0,age)));if(stops[key]===undefined||stops[key]>a)stops[key]=a;}
 let seen=null;if(events){seen={};for(const v of events.BusInfo||[]){if(String(v.BusStatus)!=='0'||String(v.DutyStatus)==='2')continue;const old=(now-cityTime(v.DataTime))/1000,key=Number(v.RouteID)+':'+Number(v.StopID),here=String(v.CarOnStop)==='1';if(!(old>-20&&old<=(here?90:240)))continue;const a=Math.max(0,Math.round(old));if(!seen[key]||here&&!seen[key].here||here===seen[key].here&&a<seen[key].age)seen[key]={here,age:a};}}
 return {at,stops,seen};
}


const railName={AIR:'Airport MRT Express',R:'Red Line',G:'Green Line',BL:'Blue Line',BR:'Brown Line',O:'Orange Line',Y:'Circular Line'};
const railColor={AIR:'#76419b',R:'#d90023',G:'#00754a',BL:'#0067b3',BR:'#94641c',O:'#f5a81c',Y:'#ffdb00'};
const darkText=new Set(['O','Y']);
const lineKey=route=>route.split('-')[0];
function look(leg){if(leg.mode==='rail'){const k=lineKey(leg.route);return {kind:'rail',name:railName[k]||k,color:railColor[k]||'#444',dark:darkText.has(k)};}return {kind:'bus',name:leg.label,color:'#22443a',dark:false};}
// One shape for every trip, so the screens don't care which city or mode it came from.
const serves=(p,leg)=>{const q=p[3].map(String),b=q.lastIndexOf(String(leg.to));return b>0&&q.lastIndexOf(String(leg.from),b-1)>=0;};
// The road or track a line really follows, one piece per pair of stops. Where it isn't known the piece is straight.
let paths=null;
const loadPaths=()=>paths||=fetch('/poi-paths-tp.bin?v=1').then(r=>{if(!r.ok)throw Error();return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();}).catch(e=>{paths=null;throw e;});
export function unpack(t){const out=[];let i=0,a=0,b=0;const next=()=>{let shift=0,n=0,c;do{c=t.charCodeAt(i++)-63;n|=(c&31)<<shift;shift+=5;}while(c>=32);return n&1?~(n>>1):n>>1;};while(i<t.length){a+=next();b+=next();out.push([a/1e5,b/1e5]);}return out;}
export async function traced(leg){
 const w=leg.way;if(!w)return null;const d=await loadPaths(),refs=d[w.rail?'rail':'bus'][w.line];if(!refs)return null;const out=[];
 for(let i=w.from;i<w.to;i++){const t=d.shapes[refs[i]];out.push(...(t?unpack(t):[leg.stops[i-w.from].xy,leg.stops[i-w.from+1].xy]));}return out.length>1?out:null;
}
function legView(g,leg,start,ride,now,live){
 const data=leg.mode==='rail'?g.rail:g.bus,at=id=>data.stops[id];
 const found=leg.mode==='rail'?data.paths.find(p=>p[0]===leg.route&&p[1]===leg.dir&&p[2].at(-1)===leg.end&&p[2].includes(leg.from)&&p[2].includes(leg.to)):data.paths.find(p=>p[0]===leg.id&&p[1]===leg.label&&p[2]===leg.toward&&serves(p,leg))||data.paths.find(p=>p[0]===leg.id&&p[1]===leg.label&&p[3].some(x=>String(x)===leg.to)),path=found?.[leg.mode==='rail'?2:3];
 let way=null,ids=[leg.from,leg.to];
 if(path){const seq=path.map(String),to=seq.lastIndexOf(String(leg.to)),from=seq.lastIndexOf(String(leg.from),to);if(from>=0&&to>from){ids=seq.slice(from,to+1);way={rail:leg.mode==='rail',line:data.paths.indexOf(found),from,to};}}
 const stops=ids.map(id=>({name:at(id)[0],xy:at(id).slice(1,3)}));
 const depart=Number.isFinite(start)?now.getTime()+start*60000:null;
 return {...look(leg),toward:leg.mode==='rail'?at(leg.end)[0]:leg.toward,from:stops[0],to:stops.at(-1),stops,way,count:leg.stopsRidden,depart,arrive:depart===null?null:depart+ride*60000,live:live&&leg.mode==='bus',...(leg.mode==='rail'?{lastAt:lastTrain(g.rail.paths,lastTimes,String(leg.from),String(leg.to),now.getTime())}:{})};
}
function view(g,x,now,feed=null){
 const legs=x.mode==='mixed'?[x.first,x.second]:x.mode==='rail'?x.legs:[{...x,mode:'bus'}];
 const start=x.mode==='bus'?(Number.isFinite(x.eta)?x.eta/60:NaN):x.depart;
 const views=legs.map((l,i)=>legView(g,l,i?x.secondDeparture:start,l.ride,now,!feed?.plan));
 const timed=Number.isFinite(x.total);
 if(timed&&feed)views.forEach((v,i)=>{if(v.kind!=='bus')return;const from=i?x.depart+legs[0].ride+(x.transferWalk||0)+1.5:0,wants=i?0:x.need??x.walkIn,k=legs[i].from+'|'+legs[i].to+'|'+Math.round(from*2)+'|'+Math.round(wants*2)+'|'+(i===legs.length-1);feed.rides??=new Map();if(!feed.rides.has(k))feed.rides.set(k,sameRide(g.bus,feed,legs[i],from,now,i===legs.length-1?230:0,wants));v.lines=feed.rides.get(k);});
 return {legs:views,walkIn:x.walkIn,walkOut:x.walkOut,transferWalk:x.transferWalk||0,walk:tripWalk(x),stops:views.reduce((a,l)=>a+l.count,0),changes:views.length-1,
  arrive:timed?now.getTime()+x.total*60000:null,leaveBy:Number.isFinite(start)?now.getTime()+(start-(legs[0].mode==='rail'?x.walkIn+1.5:(x.need??x.walkIn)+(x.need===0?0:.5)))*60000:null,tooSoon:!!x.tooSoon,live:views.some(l=>l.live)&&timed};
}
export async function plan(from,to,modes,when=null){
 const [g,feed]=await Promise.all([graph(),modes.has('bus')&&!when?busLive().catch(()=>null):null,loadLast()]),now=when?new Date(when):new Date(),live=feed||(modes.has('bus')?await busPlan(now):null);
 const bus=modes.has('bus')?busOptions(g.bus,from,to,live):[],rail=modes.has('metro')?railOptions(g.rail,from,to,now):[],mixed=modes.has('bus')&&modes.has('metro')?mixedOptions(g,from,to,now,live):[],two=modes.has('bus')?transferOptions(g.bus,from,to,live):[];
 // Nothing within an easy walk: accept a longer walk to the MRT rather than show no route at all.
 if(modes.has('metro')&&!bus.length&&!rail.length&&!mixed.length&&!two.length)rail.push(...railOptions(g.rail,from,to,now,1800));
 const all=[...bus,...rail,...mixed.slice(0,80),...mixed.slice(80).sort((a,b)=>tripWalk(a)-tripWalk(b)).slice(0,20),...two];
 return {now:now.getTime(),trips:all.filter(x=>Number.isFinite(x.total)).map(x=>view(g,x,now,live)),untimed:[...(live?[]:bus),...rail].filter(x=>!Number.isFinite(x.total)).slice(0,6).map(x=>view(g,x,now)),
  note:modes.has('bus')&&live?.plan?(when?'':'Live bus times aren’t coming through right now. ')+'Bus times are worked out from the city’s timetable. Allow a few extra minutes.':modes.has('bus')&&!live?'Live bus times aren’t coming through right now, so buses are listed without times.':''};
}
// For trips that reach or leave the MRT by bike: the stations around a point, and the trains between two sets of stations.
export async function stationsNear(xy,max){const g=await graph();return [...nearby(g.rail.stops,xy,max)].map(([id,m])=>({id,m,name:g.rail.stops[id][0],xy:g.rail.stops[id].slice(1,3),walk:walkMinutes(m)}));}
export async function trains(into,out,now){
 const g=await graph(),part=tpParts(now);return railSearch(g.rail,into,out,now).filter(x=>Number.isFinite(x.total)).map(x=>({from:x.legs[0].from,to:x.legs.at(-1).to,total:x.total,changes:x.legs.length-1,lines:x.legs.map(l=>lineKey(l.route)).join(),
  view(){const v=view(g,x,now);v.legs.forEach((l,i)=>{const from=(i?x.secondDeparture:x.depart)-.01;l.lines=[{name:l.name,toward:l.toward,times:departures(g.rail,x.legs[i],part,from).slice(0,5).map(t=>({at:now.getTime()+t*60000,est:false}))}];});return v;}}));
}
export async function findStops(raw){
 await graph();const phrase=simplify(raw),words=tokens(raw);if(phrase.length<2)return [];
 const rows=getStopDirectory().map(g=>[g,searchScore(g,phrase,words)]).filter(x=>Number.isFinite(x[1])).sort((a,b)=>a[1]-b[1]||a[0].title.length-b[0].title.length||natural.compare(a[0].title,b[0].title));
 const pick=(type,n)=>rows.filter(x=>x[0].type===type).slice(0,n).map(([g,score])=>({label:g.title,xy:g.s.slice(1,3),kind:type,score,sub:type==='rail'?'MRT station':'Bus stop'+(g.routes.size?' · '+[...g.routes].sort(natural.compare).slice(0,5).join(', '):'')}));
 return [...pick('rail',4),...pick('bus',5)];
}
// Every line that stops at one spot, whatever the time of day.
export async function linesAt(xy,rail){
 const g=await graph(),out=new Map(),close=s=>s&&distance(s.slice(1,3),xy)<=(rail?220:45);
 if(rail){for(const p of g.rail.paths){const i=p[2].slice(0,-1).findIndex(id=>close(g.rail.stops[id]));if(i<0)continue;const leg=railLeg(g.rail,p,i,i+1),s=g.rail.stops[leg.from],toward=g.rail.stops[leg.end][0];out.set(lineKey(p[0])+'|'+toward,{...look(leg),toward,stop:s[0],xy:s.slice(1,3),stopId:leg.from});}}
 else for(const [,label,toward,seq] of g.bus.paths){const sid=seq.slice(0,-1).map(String).find(id=>close(g.bus.stops[id]));if(!sid)continue;const s=g.bus.stops[sid];out.set(label+'|'+toward,{kind:'bus',name:label,color:'#22443a',dark:false,toward,stop:s[0],xy:s.slice(1,3),stopId:sid});}
 return [...out.values()];
}
// Every line leaving near a point, one row per line and direction, from its closest stop.
export async function nearbyLines(xy){
 const [g,live]=await Promise.all([graph(),busLive().catch(()=>null)]),now=new Date(),part=tpParts(now),rows=new Map();
 const near=nearby(g.bus.stops,xy,500),stations=nearby(g.rail.stops,xy,1100);
 for(const [n,p] of g.rail.paths.entries()){let best=null;for(let i=0;i<p[2].length-1;i++){const d=stations.get(p[2][i]);if(d!==undefined&&(!best||d<best.d))best={d,i};}if(!best)continue;
  const leg=railLeg(g.rail,p,best.i,best.i+1),s=g.rail.stops[leg.from],times=departures(g.rail,leg,part,0).slice(0,12);if(!times.length)continue;
  const key=lineKey(p[0])+'|'+leg.end;const old=rows.get(key);if(old&&old.distance<=best.d)continue;
  rows.set(key,{...look(leg),toward:g.rail.stops[leg.end][0],stop:s[0],xy:s.slice(1,3),stopId:leg.from,distance:best.d,ref:{rail:true,line:n,from:best.i},times:times.map(x=>now.getTime()+x*60000),live:false});}
 const buses=(near,into)=>{for(const [n,path] of g.bus.paths.entries()){const [id,label,toward,seq]=path;for(const [at,raw] of seq.slice(0,-1).entries()){const sid=String(raw),d=near.get(sid);if(d===undefined)continue;const next=busesAt(g.bus,live,path,at);if(!next.length||next[0].s>3600)continue;
  const key=label+'|'+toward,old=into.get(key),s=g.bus.stops[sid];if(old&&old.distance<=d)continue;
  into.set(key,{kind:'bus',name:label,color:'#22443a',dark:false,toward,stop:s[0],xy:s.slice(1,3),distance:d,ref:{rail:false,line:n,from:at},times:next.slice(0,12).map(b=>now.getTime()+b.s*1000),live:true});}}};
 if(live){buses(near,rows);
  // A line seen one way only: its way back may stop a bit farther off.
  const found=[...rows.values()];if(oneWay(found).size){const wide=new Map();buses(nearby(g.bus.stops,xy,900),wide);for(const r of addReturns(found,[...wide.values()]).slice(found.length))rows.set(r.name+'|'+r.toward,r);}}
 return {rows:[...rows.values()].sort((a,b)=>a.distance-b.distance||a.times[0]-b.times[0]),note:live?'':'Live bus times aren’t coming through right now. MRT times are from the timetable.'};
}
// Where a line near you goes: the stops still ahead, and the road or track in between.
export async function onward(r){
 const g=await graph(),{rail,line,from}=r.ref,data=rail?g.rail:g.bus,seq=data.paths[line][rail?2:3].map(String),stops=seq.slice(from).map((id,k)=>({name:data.stops[id][0],xy:data.stops[id].slice(1,3),at:rail?r.times[0]+railRide(g.rail,seq,from,from+k)*60000:null}));
 return {stops,line:await traced({way:{rail,line,from,to:seq.length-1},stops}).catch(()=>null)};
}
// The next departures from the stop where a ride starts: this line first, then others that go to the same stop.
export async function later(l,after){
 const g=await graph(),{rail,line,from,to}=l.way,data=rail?g.rail:g.bus,ids=data.paths[line][rail?2:3].map(String),a=ids[from],b=ids[to],lines=new Map();
 const add=(v,toward,times)=>{if(!lines.has(v.name))lines.set(v.name,{...v,times:[]});lines.get(v.name).times.push(...times.map(x=>({...x,toward})));};
 let live=null;
 if(rail){
  const name=id=>data.stops[id][0],same=(p,q)=>p===q||name(p)===name(q)&&distance(data.stops[p].slice(1,3),data.stops[q].slice(1,3))<250,now=new Date(after),part=tpParts(now);
  for(const p of data.paths){const i=p[2].findIndex(id=>same(id,a)),j=p[2].findIndex((id,k)=>k>i&&same(id,b));if(i<0||j<0)continue;
   const x=railLeg(data,p,i,j);add(look(x),name(x.end),departures(data,x,part,0,720).slice(0,14).map(t=>({at:now.getTime()+t*60000,arrive:now.getTime()+(t+x.ride)*60000,live:false})));}
 }else{
  const soon=after-Date.now()<36e5;live=(soon?await busLive().catch(()=>null):null)||await busPlan(new Date(after));const now=live?.plan?live.at:Date.now();
  if(live)for(const [p,i,,j] of rides(data,a,b))add({kind:'bus',name:p[1],color:'#22443a',dark:false},p[2],busesAt(data,live,p,i).filter(x=>now+x.s*1000>=after-20000).map(x=>({at:now+x.s*1000,arrive:now+x.s*1000+rideOf(data,live,p,i,j)*60000,live:!live.plan,est:x.est})));
 }
 const rows=[...lines.values()].filter(x=>x.times.length).map(x=>({...x,times:x.times.sort((p,q)=>p.at-q.at).filter((t,i,l)=>!i||t.at-l[i-1].at>45000)}));// some lines are listed twice in the data
 return {times:rows.find(x=>x.name===l.name)?.times||[],others:rows.filter(x=>x.name!==l.name),source:rail||live?.plan?'timetable':live?'live':'none'};
}
export async function board(st){
 const g=await graph(),now=new Date(),out=[];
 if(st.mode==='MRT'){
  const ids=new Set(Object.entries(g.rail.stops).filter(([,v])=>v[0]===st.name&&distance(v.slice(1,3),st.xy)<=140).map(([id])=>id)),part=tpParts(now);
  for(const p of g.rail.paths){const i=p[2].findIndex(id=>ids.has(id));if(i<0||i>=p[2].length-1)continue;const leg=railLeg(g.rail,p,i,i+1);for(const x of departures(g.rail,leg,part,0).slice(0,4))out.push({...look(leg),toward:g.rail.stops[leg.end][0],time:now.getTime()+x*60000,live:false});}
 }else{
  const wanted=new Set(),others=g.cityStops.filter(([name,lat,lon])=>simplify(name)===simplify(st.name)&&distance([lat,lon],st.xy)>0&&distance([lat,lon],st.xy)<=45);
  for(const [sid,s] of Object.entries(g.bus.stops)){if(simplify(s[0])!==simplify(st.name))continue;const d=distance(s.slice(1,3),st.xy);if(d<=18&&!others.some(([,lat,lon])=>distance(s.slice(1,3),[lat,lon])<=d))wanted.add(sid);}
  if(!wanted.size)return [];const live=await busLive();if(!live)return [];
  for(const path of g.bus.paths){const [,label,toward,seq]=path;if(!st.routes.includes(label))continue;for(const [at,sid] of seq.slice(0,-1).entries()){if(!wanted.has(String(sid)))continue;for(const b of busesAt(g.bus,live,path,at))if(b.s<=7200)out.push({kind:'bus',name:label,color:'#22443a',dark:false,toward,time:now.getTime()+b.s*1000,live:true});}}
 }
 return out.sort((a,b)=>a.time-b.time);
}
// Stops and train lines for the map.
export async function mapData(){
 const g=await graph(),serving=new Map(),segments=[],seen=new Set();
 for(const p of g.rail.paths){const k=lineKey(p[0]);p[2].forEach((id,i)=>{const s=g.rail.stops[id];if(!serving.has(s[0]))serving.set(s[0],{name:s[0],xy:s.slice(1,3),rail:true,colors:[]});const at=serving.get(s[0]);if(!at.colors.includes(railColor[k]))at.colors.push(railColor[k]);if(!i)return;const t=g.rail.stops[p[2][i-1]],key=k+[s[0],t[0]].sort().join('|');if(!seen.has(key)){seen.add(key);segments.push({a:t.slice(1,3),b:s.slice(1,3),color:railColor[k],shift:0});}});}
 return {lines:segments,stops:[...serving.values(),...g.cityStops.map(([name,lat,lon])=>({name,xy:[lat,lon],rail:false}))]};
}
export {graph,officialSouth};
