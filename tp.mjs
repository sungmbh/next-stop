// Taipei transit engine: data loading, stop search, routing and departures. No screen code here.
let dataset=null,load=null;
const rad=x=>x*Math.PI/180;
const distance=(a,b)=>{const q=Math.sin(rad(b[0]-a[0])/2)**2+Math.cos(rad(a[0]))*Math.cos(rad(b[0]))*Math.sin(rad(b[1]-a[1])/2)**2;return Math.round(12742000*Math.asin(Math.sqrt(Math.min(1,q))));};
const walkMinutes=m=>m<32?0:Math.max(1,Math.ceil(m*1.24/74));
function graph(){ if(dataset)return Promise.resolve(dataset);if(!load)load=fetch('/taipei.bin?v=4').then(r=>{if(!r.ok)throw 0;return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()}).then(d=>(dataset=d)).catch(e=>{load=null;throw e});return load;}
const streetWords=new Set(['and','intersection','junction','crossing','road','rd','street','st','avenue','ave','section','sec','lane','ln','the','of']);
const simplify=v=>v.normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').replace(/['’]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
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
const busRide=(meters,segments)=>Math.max(2,meters*1.21/270+segments*0.34);
const busSpan=(data,seq)=>{const span=[0];for(let i=1;i<seq.length;i++)span[i]=span[i-1]+distance(data.stops[seq[i-1]].slice(1),data.stops[seq[i]].slice(1));return span;};
const canBoard=(eta,walkIn)=>Number.isFinite(eta)&&eta/60>=walkIn+(walkIn?0.5:0)&&eta/60<=90;
function busOptions(data,a,b,live){
const o=nearby(data.stops,a,680),d=nearby(data.stops,b,630),routes=new Map(),walking=new Map();
for(const p of data.paths){let best=null,least=null;const [id,label,toward,seq]=p,span=busSpan(data,seq);
for(let j=0;j<seq.length-1;j++){
 const from=String(seq[j]),approach=o.get(from);if(approach===undefined)continue;
 for(let k=j+1;k<seq.length;k++){
  const to=String(seq[k]),exit=d.get(to);if(exit===undefined)continue;
  const eta=live?.stops?.[id+':'+from],walkIn=walkMinutes(approach),walkOut=walkMinutes(exit);
  // The city supplies a next-vehicle ETA per stop, not a per-vehicle arrival at both ends. Do not subtract independent ETAs.
  const ride=busRide(span[k]-span[j],k-j);
  const tooSoon=Number.isFinite(eta)&&eta/60<walkIn+(walkIn?0.5:0);
  const ready=canBoard(eta,walkIn);
  const wait=ready?Math.max(0,eta/60-walkIn):null;
  const total=ready?walkIn+wait+ride+walkOut:null;
  const rank=total??(1000+walkIn+ride+walkOut+(Number.isFinite(eta)?eta/60/10:12));
  const candidate={label,toward,id,from,to,approach,exit,eta,ready,tooSoon,rank,total,walkIn,walkOut,wait,ride,mode:'bus',stopsRidden:k-j};if(!best||rank<best.rank)best=candidate;
  if(ready&&(!least||walkIn+walkOut<least.walkIn+least.walkOut||walkIn+walkOut===least.walkIn+least.walkOut&&rank<least.rank))least=candidate;
 }
}
if(best){const key=label+'|'+toward;const other=routes.get(key);if(!other||best.rank<other.rank)routes.set(key,best);if(least){const prev=walking.get(key);if(!prev||tripWalk(least)<tripWalk(prev)||tripWalk(least)===tripWalk(prev)&&least.rank<prev.rank)walking.set(key,least);}}
}
return [...new Set([...routes.values(),...walking.values()])].sort((x,y)=>x.rank-y.rank);}
function tpParts(date){const p=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Taipei',weekday:'short',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(date);const m=Object.fromEntries(p.map(x=>[x.type,x.value]));return {day:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].indexOf(m.weekday),minutes:+m.hour*60+ +m.minute+ +m.second/60};}
const timeIndex=new WeakMap();
function departures(graph,leg,part,earliest){
 let idx=timeIndex.get(graph);if(!idx){idx=new Map();for(const [key,times] of Object.entries(graph.times)){const i=key.lastIndexOf('|'),p=key.slice(0,i),flags=key.slice(i+1),old=idx.get(p)||[];old.push([flags,times]);idx.set(p,old);}timeIndex.set(graph,idx);}
 const rows=idx.get([leg.route,leg.dir,leg.from,leg.end].join('|'))||[], found=new Set();
 const origDay=part.day;for(const [flags,t] of rows)for(const off of [-1,0,1]){if(flags[(origDay+off+7)%7]!=='1')continue;for(const x of t){const minute=x+off*1440-part.minutes;if(minute>=earliest&&minute<=120)found.add(minute);}}
 return [...found].sort((a,b)=>a-b);
}
function shownTime(parts,delta){const t=(Math.round(parts.minutes+delta)+1440)%1440;return `${String(Math.floor(t/60)).padStart(2,'0')}:${String(t%60).padStart(2,'0')}`;}
function railRide(graph,ids,i,j){let sum=0;for(let x=i;x<j;x++){const a=ids[x],b=ids[x+1],official=graph.ride?.[a+'|'+b];sum+=Number.isFinite(official)?official:Math.max(75,distance(graph.stops[a].slice(1,3),graph.stops[b].slice(1,3))*0.10+37);}return sum/60;}
function railLeg(graph,p,i,j){return {route:p[0],dir:p[1],from:p[2][i],to:p[2][j],end:p[2].at(-1),ride:railRide(graph,p[2],i,j),mode:'rail',stopsRidden:j-i};}
function railOptions(graph,a,b,now,far=0){
const o=nearby(graph.stops,a,far||1150),d=nearby(graph.stops,b,far||1050),stop=graph.stops,part=tpParts(now),choices=new Map(),transfers=graph.transfer||{};
const leg=(p,i,j)=>railLeg(graph,p,i,j);
function save(legs,approach,exit){
 const k=legs.map(t=>t.route.split('-')[0]+t.dir).join('/')+'|'+stop[legs[0].from][0]+'|'+stop[legs.at(-1).to][0];
 const walkIn=walkMinutes(approach),walkOut=walkMinutes(exit),access=1.5;const first=departures(graph,legs[0],part,walkIn+access), depart=first[0];
 let total=null,ride=legs.reduce((v,l)=>v+l.ride,0),change=0,transferWalk=0,wait=null,secondDeparture=null;
 if(depart!==undefined){wait=depart-walkIn;let arrive=depart+legs[0].ride;
  if(legs.length===2){const inside=(transfers[legs[1].from]||transfers[legs[0].to]||4);transferWalk=inside;const onward=departures(graph,legs[1],part,arrive+inside+0.75)[0];if(onward!==undefined){secondDeparture=onward;change=onward-arrive;arrive=onward+legs[1].ride;}else arrive=null;}
  if(arrive!==null)total=arrive+walkOut;
 }
 const x={legs,approach,exit,walkIn,walkOut,wait,ride,change,transferWalk,depart,secondDeparture,total,mode:'rail',rank:total??(1000+walkIn+ride+walkOut+(legs.length-1)*8),schedule:first.slice(0,3).map(v=>shownTime(part,v))};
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
 function add(first,second,walkIn,walkOut,start,secondStart,transferWalk){const ride=first.ride+second.ride,wait=Math.max(0,start-walkIn),change=secondStart-(start+first.ride),total=secondStart+second.ride+walkOut;if(total>125||change>30||change<0)return;
  const family=l=>l.label||l.route.split('-')[0];const k=[first.mode,family(first),first.from,family(second),second.from,second.to].join('|');const value={mode:'mixed',first,second,walkIn,walkOut,wait,change,transferWalk,depart:start,secondDeparture:secondStart,ride,total,rank:total};const old=candidates.get(k);if(!old||total<old.total)candidates.set(k,value);
 }
 for(const path of bus.paths){const [id,label,toward,seq]=path;const starts=seq.map((sid,i)=>bos.has(String(sid))?i:-1).filter(i=>i>=0),ends=seq.map((sid,i)=>bds.has(String(sid))?i:-1).filter(i=>i>=0);if(!starts.length&&!ends.length)continue;
 const span=busSpan(bus,seq), busLeg=(i,j)=>({mode:'bus',id,label,toward,from:String(seq[i]),to:String(seq[j]),ride:busRide(span[j]-span[i],j-i),stopsRidden:j-i});
 for(const i of starts){const sid=String(seq[i]),walkIn=walkMinutes(bos.get(sid)),eta=live.stops?.[id+':'+sid];if(!canBoard(eta,walkIn))continue;const start=eta/60;
  for(let j=i+1;j<seq.length;j++)for(const [station,transferWalk] of railNear(String(seq[j]))){const options=railOut.get(station);if(!options)continue;const first=busLeg(i,j),arrive=start+first.ride;
   for(const option of options){const secondStart=departures(rail,option.leg,part,arrive+transferWalk+3)[0];if(secondStart!==undefined)add(first,option.leg,walkIn,option.walkOut,start,secondStart,transferWalk);}}
 }
 for(const j of ends){const walkOut=walkMinutes(bds.get(String(seq[j])));for(let i=0;i<j;i++){const sid=String(seq[i]),eta=live.stops?.[id+':'+sid];if(!Number.isFinite(eta)||eta/60>90)continue;const secondStart=eta/60;
  for(const [station,transferWalk] of railNear(sid)){const options=railInto.get(station);if(!options)continue;const second=busLeg(i,j);for(const option of options){if(secondStart>=option.arrive+transferWalk+2)add(option.leg,second,option.walkIn,walkOut,option.start,secondStart,transferWalk);}}}
 }
 }
 return [...candidates.values()].sort((x,y)=>x.total-y.total);
}
const tripWalk=x=>x.walkIn+x.walkOut+(x.transferWalk||0);
async function busLive(){
 const r=await fetch('https://tcgbusfs.blob.core.windows.net/blobbus/GetEstimateTime.gz',{signal:AbortSignal.timeout(9500)});if(!r.ok)throw Error('Bus feed unavailable');
 const raw=await r.arrayBuffer();if(raw.byteLength>5e6)throw Error('Large response');const bytes=new Uint8Array(raw);
 const obj=await (bytes[0]===31&&bytes[1]===139?new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))):new Response(raw)).json();
 const at=obj.EssentialInfo?.UpdateTime;const ts=Date.parse(String(at).replaceAll('/','-').replace(' ','T')+'+08:00');const age=(Date.now()-ts)/1000;
 if(!Number.isFinite(age)||age>100||age< -15)return null; const stops={};
 for(const v of obj.BusInfo||[]){const val=Number(v.EstimateTime),rid=Number(v.RouteID),sid=Number(v.StopID);if(!Number.isInteger(val)||val<0||val>10800||!Number.isInteger(rid)||!Number.isInteger(sid))continue;const key=rid+':'+sid,a=Math.max(0,Math.round(val-Math.max(0,age)));if(stops[key]===undefined||stops[key]>a)stops[key]=a;}
 return {at,stops};
}


const railName={R:'Red Line',G:'Green Line',BL:'Blue Line',BR:'Brown Line',O:'Orange Line',Y:'Circular Line'};
const railColor={R:'#d90023',G:'#00754a',BL:'#0067b3',BR:'#94641c',O:'#f5a81c',Y:'#ffdb00'};
const darkText=new Set(['O','Y']);
const lineKey=route=>route.split('-')[0];
function look(leg){if(leg.mode==='rail'){const k=lineKey(leg.route);return {kind:'rail',name:railName[k]||k,color:railColor[k]||'#444',dark:darkText.has(k)};}return {kind:'bus',name:leg.label,color:'#22443a',dark:false};}
// One shape for every trip, so the screens don't care which city or mode it came from.
function legView(g,leg,start,ride,now,live){
 const data=leg.mode==='rail'?g.rail:g.bus,at=id=>data.stops[id];
 const path=leg.mode==='rail'?data.paths.find(p=>p[0]===leg.route&&p[1]===leg.dir&&p[2].at(-1)===leg.end&&p[2].includes(leg.from)&&p[2].includes(leg.to))?.[2]:data.paths.find(p=>p[0]===leg.id&&p[1]===leg.label&&p[3].some(x=>String(x)===leg.to))?.[3];
 let ids=[leg.from,leg.to];
 if(path){const seq=path.map(String),to=seq.lastIndexOf(String(leg.to)),from=seq.lastIndexOf(String(leg.from),to);if(from>=0&&to>from)ids=seq.slice(from,to+1);}
 const stops=ids.map(id=>({name:at(id)[0],xy:at(id).slice(1,3)}));
 const depart=Number.isFinite(start)?now.getTime()+start*60000:null;
 return {...look(leg),toward:leg.mode==='rail'?at(leg.end)[0]:leg.toward,from:stops[0],to:stops.at(-1),stops,count:leg.stopsRidden,depart,arrive:depart===null?null:depart+ride*60000,live:live&&leg.mode==='bus'};
}
function view(g,x,now){
 const legs=x.mode==='mixed'?[x.first,x.second]:x.mode==='rail'?x.legs:[{...x,mode:'bus'}];
 const start=x.mode==='bus'?(Number.isFinite(x.eta)?x.eta/60:NaN):x.depart;
 const views=legs.map((l,i)=>legView(g,l,i?x.secondDeparture:start,l.ride,now,true));
 const timed=Number.isFinite(x.total);
 return {legs:views,walkIn:x.walkIn,walkOut:x.walkOut,transferWalk:x.transferWalk||0,walk:tripWalk(x),stops:views.reduce((a,l)=>a+l.count,0),changes:views.length-1,
  arrive:timed?now.getTime()+x.total*60000:null,leaveBy:Number.isFinite(start)?now.getTime()+(start-x.walkIn-(legs[0].mode==='rail'?1.5:.5))*60000:null,tooSoon:!!x.tooSoon,live:views.some(l=>l.live)&&timed};
}
export async function plan(from,to,modes,when=null){
 const [g,live]=await Promise.all([graph(),modes.has('bus')&&!when?busLive().catch(()=>null):null]),now=when?new Date(when):new Date();
 const bus=modes.has('bus')?busOptions(g.bus,from,to,live):[],rail=modes.has('metro')?railOptions(g.rail,from,to,now):[],mixed=modes.has('bus')&&modes.has('metro')?mixedOptions(g,from,to,now,live):[];
 // Nothing within an easy walk: accept a longer walk to the MRT rather than show no route at all.
 if(modes.has('metro')&&!bus.length&&!rail.length&&!mixed.length)rail.push(...railOptions(g.rail,from,to,now,1800));
 const all=[...bus,...rail,...mixed];
 return {now:now.getTime(),trips:all.filter(x=>Number.isFinite(x.total)).map(x=>view(g,x,now)),untimed:[...bus,...rail].filter(x=>!Number.isFinite(x.total)).slice(0,6).map(x=>view(g,x,now)),
  note:modes.has('bus')&&when?'Live bus times only cover right now, so buses can’t be timed for a later trip. MRT is from the timetable.':modes.has('bus')&&!live?'Live bus times aren’t coming through right now, so buses are listed without times.':''};
}
export async function findStops(raw){
 await graph();const phrase=simplify(raw),words=tokens(raw);if(phrase.length<2)return [];
 const rows=getStopDirectory().map(g=>[g,searchScore(g,phrase,words)]).filter(x=>Number.isFinite(x[1])).sort((a,b)=>a[1]-b[1]||a[0].title.length-b[0].title.length||natural.compare(a[0].title,b[0].title));
 const pick=(type,n)=>rows.filter(x=>x[0].type===type).slice(0,n).map(([g,score])=>({label:g.title,xy:g.s.slice(1,3),kind:type,score,sub:type==='rail'?'MRT station':'Bus stop'+(g.routes.size?' · '+[...g.routes].sort(natural.compare).slice(0,5).join(', '):'')}));
 return [...pick('rail',4),...pick('bus',5)];
}
// Every line leaving near a point, one row per line and direction, from its closest stop.
export async function nearbyLines(xy){
 const [g,live]=await Promise.all([graph(),busLive().catch(()=>null)]),now=new Date(),part=tpParts(now),rows=new Map();
 const near=nearby(g.bus.stops,xy,500),stations=nearby(g.rail.stops,xy,1100);
 for(const p of g.rail.paths){let best=null;for(let i=0;i<p[2].length-1;i++){const d=stations.get(p[2][i]);if(d!==undefined&&(!best||d<best.d))best={d,i};}if(!best)continue;
  const leg=railLeg(g.rail,p,best.i,best.i+1),s=g.rail.stops[leg.from],times=departures(g.rail,leg,part,0).slice(0,3);if(!times.length)continue;
  const key=lineKey(p[0])+'|'+leg.end;const old=rows.get(key);if(old&&old.distance<=best.d)continue;
  rows.set(key,{...look(leg),toward:g.rail.stops[leg.end][0],stop:s[0],xy:s.slice(1,3),stopId:leg.from,distance:best.d,times:times.map(x=>now.getTime()+x*60000),live:false});}
 if(live)for(const [id,label,toward,seq] of g.bus.paths){for(const raw of seq.slice(0,-1)){const sid=String(raw),d=near.get(sid);if(d===undefined)continue;const eta=live.stops[id+':'+sid];if(!Number.isFinite(eta)||eta>3600)continue;
  const key=label+'|'+toward,old=rows.get(key),s=g.bus.stops[sid];if(old&&old.distance<=d)continue;
  rows.set(key,{kind:'bus',name:label,color:'#22443a',dark:false,toward,stop:s[0],xy:s.slice(1,3),distance:d,times:[now.getTime()+eta*1000],live:true});}}
 return {rows:[...rows.values()].sort((a,b)=>a.distance-b.distance||a.times[0]-b.times[0]),note:live?'':'Live bus times aren’t coming through right now. MRT times are from the timetable.'};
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
  for(const [id,label,toward,seq] of g.bus.paths){if(!st.routes.includes(label))continue;for(const sid of seq.slice(0,-1)){if(!wanted.has(String(sid)))continue;const sec=live.stops[id+':'+sid];if(Number.isFinite(sec)&&sec<=7200)out.push({kind:'bus',name:label,color:'#22443a',dark:false,toward,time:now.getTime()+sec*1000,live:true});}}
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
