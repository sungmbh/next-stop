// Las Vegas: city buses from Transitous, plus the Monorail and the CES shuttles, which it doesn't have.
// Neither publishes exact departure times, only how often they come, so waits are averages.
import * as globe from './globe.mjs?v=146';
import {street} from './street.mjs?v=146';
import {metersApart as apart} from './walk.mjs?v=140';
import * as ces from './ces.mjs?v=31';
const FOOT=1.3/74,MONO='#c2185b',SLOW=1.5;
let job=null,shuttles=true;
export const useShuttles=v=>{shuttles=v;};
const load=()=>job||=fetch('/poi-vegas.bin?v=1').then(r=>{if(!r.ok)throw Error('Vegas data '+r.status);return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();}).then(d=>{
 const stops=new Map(Object.entries(d.stops).map(([id,[name,where,la,lo]])=>[id,{id,name,where,xy:[la,lo]}]));
 const mono=d.monorail.stations.map(([id,name,la,lo])=>({id:'m.'+id,name,where:'Monorail station',xy:[la,lo],rail:true}));for(const s of mono)stops.set(s.id,s);
 const rides=new Map(Object.entries(d.rides).map(([k,[min,m,xy]])=>[k,{min,meters:m,line:xy.reduce((o,v,i)=>(i%2?o.at(-1).push(v/1e5):o.push([v/1e5]),o),[])}]));
 return {stops,mono,lines:d.monorail.lines,rides};
}).catch(e=>{job=null;throw e;});

// ---------- the Monorail ----------
// Minutes from each station to the next, from lvmonorail.com. Trains come every 4 to 8 minutes.
const hops=[2,2,1,4,2,2],closing=[27,24,26,26,26,27,27]; // closing hour by weekday, Sunday first; past 24 is after midnight
const nights=[['2026-12-31','2027-01-02'],['2027-01-09','2027-01-11']]; // open from 7 AM on the first day until 3 AM on the last, without a break
const before=(date,n)=>new Date(Date.parse(date)-n*864e5).toISOString().slice(0,10);
export function monorail(t){
 for(const [a,b] of nights){const from=ces.vegasMoment(a,420),until=ces.vegasMoment(b,180);if(t>=from&&t<until)return {from,until,every:6,open:true};}
 const today=ces.vegasTime(t).date;for(const date of [before(today,1),today]){const from=ces.vegasMoment(date,420),until=ces.vegasMoment(date,closing[new Date(date).getUTCDay()]*60);if(t<until)return {from,until,every:6,open:t>=from};}
 return null;
}

// ---------- the Vegas Loop ----------
// Tesla cars in tunnels, without a timetable. Stations from the CES 2027 transportation flyer and Fontainebleau's opening news.
// Positions are approximate. The LVCC and Encore stations only open for conventions; their CES hours aren't published yet, so these are a guess.
const LOOP='#b5121b';
export const loop=[['south','LVCC South','East end of South Hall, at ground level',36.12842,-115.14650,1],['central','LVCC Central','Underground, outside Central Hall',36.13205,-115.15430,1],['west','LVCC West','Next to West Hall, at ground level',36.13290,-115.15972,1],['riviera','LVCC Riviera','North side of West Hall, near Elvis Presley Blvd',36.13572,-115.15945,1],
 ['resorts','Resorts World','Below ground, by the Convention Center entrance',36.13480,-115.16500,0],['westgate','Westgate','At ground level, across from the main entrance',36.13570,-115.15270,0],['encore','Encore','North side of Encore, just south of Desert Inn Road',36.12917,-115.16224,2],['fontaine','Fontainebleau','South Valet, level V-1',36.13630,-115.16060,0]]
 .map(([id,name,where,la,lo,kind])=>({id:'l.'+id,name:'Vegas Loop, '+name,short:name,where,xy:[la,lo],rail:true,loop:true,kind}));
export function loopHours(t,show=true){
 const v=ces.vegasTime(t),days=show?v.date>='2027-01-05'&&v.date<='2027-01-09':true,[a,b]=show?[450,1110]:[420,1260];if(!days||v.min>=b)return null;
 return {from:ces.vegasMoment(v.date,a),until:ces.vegasMoment(v.date,b),every:10,open:v.min>=a};
}
const loopRides=loop.flatMap(a=>loop.filter(b=>b!==a).map(b=>{const show=!!(a.kind||b.kind)&&!(a.id==='l.riviera'&&!b.kind||b.id==='l.riviera'&&!a.kind);
 return {from:a,to:b,kind:'rail',name:'Vegas Loop',color:LOOP,min:a.kind===1&&b.kind===1?3:4,line:[a.xy,b.xy],toward:b.short,at:t=>loopHours(t,show),loop:true,fare:a.kind===1&&b.kind===1?'Free':a.id==='l.fontaine'||b.id==='l.fontaine'?'Reported free for Fontainebleau guests; others may pay':'About $4.75, less with a day pass. Buy at vegasloop.com'};}));

// ---------- rides at time t ----------
const hotelStops=[...new Map(ces.hotels.map(h=>[h.stop,h.route]))];
function edges(d,modes){
 const out=[];
 if(modes.has('metro'))d.mono.forEach((a,i)=>d.mono.forEach((b,j)=>{if(i===j)return;const [x,y]=[Math.min(i,j),Math.max(i,j)],line=d.lines.slice(x,y).flat();
  out.push({from:a,to:b,kind:'rail',name:'Monorail',color:MONO,min:hops.slice(x,y).reduce((p,q)=>p+q,0),line:i<j?line:[...line].reverse(),stops:i<j?d.mono.slice(i,j+1):d.mono.slice(j,i+1).reverse(),toward:(i<j?d.mono.at(-1):d.mono[0]).name,at:monorail});}));
 if(modes.has('metro'))out.push(...loopRides);
 if(modes.has('bus')&&shuttles){
  const add=(a,b,route,dir,name,toward,extra)=>{const r=d.rides.get(a+'>'+b);if(r)out.push({from:d.stops.get(a),to:d.stops.get(b),kind:'bus',name,color:ces.colors[route]||'#5b4a00',min:Math.round(r.min*SLOW+2),line:r.line,toward,ces:true,at:t=>ces.service(route,dir,t,30),...extra});};
  for(const [stop,route] of hotelStops)for(const v of ['south','west',...(ces.toExpo(route)?['expo']:[])]){add(stop,v,route,'in','CES '+route,v==='expo'?'Venetian Expo':'LVCC');add(v,stop,route,'out','CES '+route,'the hotels');}
  add('plaza','sands',9,'in','Tech Express','Venetian Expo');add('sands','plaza',9,'in','Tech Express','LVCC');
  for(const v of ['south','expo'])add(v,'las','air','in','Airport shuttle','Harry Reid Airport',{fare:'$10 one way'});
 }
 return out;
}
// Get on at time t: when the bus comes on average, or null if none runs.
const board=(e,t)=>{const s=e.at(t);if(!s||!s.open&&s.from-t>30*60000)return null;const on=Math.max(t,s.from)+(s.open?s.every/2:1)*60000;return on<s.until+60000?{on,...s}:null;};
const leg=(e,b)=>({kind:e.kind,name:e.name,color:e.color,dark:false,toward:e.toward,from:e.from,to:e.to,stops:e.stops||[e.from,e.to],count:(e.stops?.length||2)-1,line:e.line,depart:b.on,arrive:b.on+e.min*60000,live:false,every:b.every,until:b.until,opens:b.open?0:b.from,minutes:e.min,ces:!!e.ces,loop:!!e.loop,often:e.loop?'few':e.kind==='rail'?'4 to 8':String(b.every),where:e.ces||e.loop?e.from.where:'',fare:e.fare||(e.kind==='rail'?'$6.25 a ride at the station':'')});
const paths=new Map();
const walk=(a,b)=>{if(apart(a,b)<30)return Promise.resolve(null);const k=JSON.stringify([a,b].map(p=>p.map(v=>v.toFixed(4))));if(!paths.has(k)){if(paths.size>80)paths.clear();paths.set(k,street('WALK',a,b).catch(()=>{paths.delete(k);return null;}));}return paths.get(k);};
function options(d,a,b,modes,t0){
 const all=edges(d,modes),near=(xy,s)=>{const m=apart(xy,s.xy)*FOOT;return m<=22?m:null;},found=[];
 const direct=apart(a,b)*FOOT;
 for(const e of all){const wi=near(a,e.from);if(wi===null)continue;const p=board(e,t0+wi*60000);if(!p)continue;const at=p.on+e.min*60000,wo=near(b,e.to);
  if(wo!==null)found.push({es:[e],walks:[wi,wo],arrive:at+wo*60000});
  for(const f of all){if(f.name===e.name||f.to===e.from)continue;const m=apart(e.to.xy,f.from.xy)*FOOT,wx=m<=11?m:null;if(wx===null)continue;const q=near(b,f.to);if(q===null)continue;const r=board(f,at+wx*60000);if(r)found.push({es:[e,f],walks:[wi,wx,q],arrive:r.on+(f.min+q)*60000});}
 }
 // One of each combination of lines, and only if it beats walking.
 const cost=x=>(x.arrive-t0)/60000+.75*x.walks.reduce((p,q)=>p+q,0)+4*(x.es.length-1),kept=[],seen=new Set();
 for(const x of found.sort((p,q)=>cost(p)-cost(q))){const k=x.es.map(e=>e.name).join('>');if(seen.has(k)||(x.arrive-t0)/60000>direct+(x.es.some(e=>e.ces)?8:-3))continue;if(kept.some(y=>y.es.length<x.es.length&&y.arrive<=x.arrive+180000&&y.es.every(e=>x.es.some(g=>g.name===e.name))))continue;seen.add(k);kept.push(x);if(kept.length===3)break;}
 const best=kept[0]?cost(kept[0]):0;return kept.filter(x=>cost(x)<best+25);
}
// A rough time between two places for planning a day, worked out on the phone: walking, Monorail and shuttles, or a taxi.
export async function quick(a,b,t){
 const m=apart(a,b),walk=Math.max(1,Math.ceil(m*FOOT));if(walk<=15)return {min:walk,by:'walk'};
 const d=await load().catch(()=>null),x=d&&options(d,a,b,new Set(['bus','metro']),t)[0],ride=x?{min:Math.ceil((x.arrive-t)/60000),by:'ride',name:x.es.map(e=>e.name).join(' + ')}:null,car={min:Math.round(m*1.4/420)+10,by:'taxi'};
 if(ride&&ride.min<=walk&&ride.min<=car.min+20)return ride;return walk<=30&&walk<=car.min+12?{min:walk,by:'walk'}:car;
}
// The closest places to get on a CES shuttle or the Monorail.
export async function boarding(xy){
 const d=await load(),far=s=>Math.ceil(apart(xy,s.xy)*FOOT);
 return {shuttles:hotelStops.map(([id,route])=>({...d.stops.get(id),route,walk:far(d.stops.get(id))})).sort((p,q)=>p.walk-q.walk),mono:d.mono.map(s=>({...s,walk:far(s)})).sort((p,q)=>p.walk-q.walk)[0]};
}
async function local(a,b,modes,t0){
 const d=await load();
 return (await Promise.all(options(d,a,b,modes,t0).map(async x=>{
  // Real walking paths, then the times again with those.
  const ends=[a,...x.es.flatMap(e=>[e.from.xy,e.to.xy]),b],real=await Promise.all(x.walks.map((_,i)=>walk(ends[2*i],ends[2*i+1]))),mins=x.walks.map((m,i)=>real[i]?.minutes??Math.max(m,.5));
  let t=t0;const legs=[];for(const [i,e] of x.es.entries()){const p=board(e,t+mins[i]*60000);if(!p)return null;legs.push(leg(e,p));t=legs.at(-1).arrive;}
  const leaveBy=Math.max(t0,legs[0].opens?legs[0].depart-60000-mins[0]*60000:t0),arrive=t+mins.at(-1)*60000,inner=mins.slice(1,-1);
  return {legs,walks:real.map(r=>r?{points:r.points,way:r.way,taxi:false}:null),between:mins,walkIn:mins[0],walkOut:mins.at(-1),transferWalk:Math.max(0,...inner),walk:mins.reduce((p,q)=>p+q,0),stops:legs.reduce((p,l)=>p+l.count,0),changes:legs.length-1,arrive,leaveBy,flex:true,live:false,tooSoon:false,tz:'America/Los_Angeles',endTz:'America/Los_Angeles'};
 }))).filter(Boolean);
}
export async function plan(from,to,modes,when=null){
 const now=when||Date.now(),mine=local(from,to,modes,now).catch(()=>[]);let far=null,failed=null;try{far=await globe.plan(from,to,modes,when);}catch(e){failed=e;}
 const own=await mine;if(!far&&!own.length)throw failed;const trips=[...own,...(far?.trips||[])];
 return {now,untimed:[],...(far||{}),trips,tz:'America/Los_Angeles',note:[far?.note,failed?'City buses couldn’t load, so they’re missing here.':'',own.some(t=>t.legs.some(l=>l.ces))?'Shuttle times are estimates: about half the usual wait, and driving time plus half again for show traffic. You need your CES badge to board.':'',own.some(t=>t.legs.some(l=>l.loop))?'The Vegas Loop has no live times. This counts on a 5-minute wait, but lines can add 15 to 20 minutes when halls open and close. CES opening hours for its stations aren’t published yet, so check the signs.':'',modes.has('bus')&&shuttles?ces.gap(now):''].filter(Boolean).join(' ')};
}

// ---------- map, search and stops ----------
export async function mapData(){
 const d=await load(),stops=d.mono.map(s=>({name:s.name,xy:s.xy,rail:true,colors:[MONO]})).concat(loop.map(s=>({name:s.name,xy:s.xy,rail:true,colors:[LOOP]}))),lines=d.lines.flatMap(l=>l.slice(1).map((b,i)=>({a:l[i],b,color:MONO,shift:0})));
 if(shuttles&&ces.on(Date.now()))for(const s of d.stops.values())if(s.id!=='las')stops.push({name:signOf(s),xy:s.xy,rail:false,sign:'CES'});
 return {stops,lines};
}
const signOf=s=>'CES shuttle, '+s.name.replace(/^Venetian Expo, Sands Ave$/,'Sands Ave');
export async function findStops(raw){
 const q=raw.trim().toLowerCase();if(q.length<2)return [];const d=await load().catch(()=>null);if(!d)return [];
 const tunnel=loop.map(s=>({label:s.name,xy:s.xy,kind:'rail',sub:s.where,score:/^(vegas )?loop|^tesla/.test(q)?1:q.length>3&&s.short.toLowerCase().includes(q)?3:9})).filter(s=>s.score<9);
 return d.mono.map(s=>({label:s.name+' Monorail station',xy:s.xy,kind:'rail',sub:'Las Vegas Monorail',score:s.name.toLowerCase().startsWith(q)?2:'monorail'.startsWith(q)?1:s.name.toLowerCase().includes(q)?3:9})).filter(s=>s.score<9).concat(tunnel).sort((a,b)=>a.score-b.score).slice(0,q.startsWith('mono')?7:tunnel[0]?.score===1?8:3);
}
// Lines at a Monorail station or a shuttle stop, for its page.
export async function stopInfo(p){
 const car=p.kind==='rail'&&loop.find(x=>apart(x.xy,p.xy)<25);if(car){const near=loopRides.filter(e=>e.from===car),now=Date.now(),o=loopHours(now,!!car.kind);return {where:car.where,rail:true,loop:true,open:o,rides:near.map(e=>({to:e.toward,min:Math.round(e.min),fare:e.fare,free:e.fare==='Free'}))};}
 const d=await load(),s=[...d.stops.values()].find(x=>apart(x.xy,p.xy)<25&&(x.rail?p.kind==='rail':p.kind!=='rail'));if(!s)return null;
 if(s.rail)return {where:'Trains both ways every 4 to 8 minutes',rail:true,open:monorail(Date.now())};
 const routes=s.id==='plaza'||s.id==='sands'?[9]:hotelStops.filter(([id])=>id===s.id).map(x=>x[1]),hall=['south','west','expo'].includes(s.id);
 return {where:s.where,hall,routes:hall?[1,2,3,4,5,6,7,8].filter(r=>s.id!=='expo'||ces.toExpo(r)):routes,stop:s.id};
}
export const onward=globe.onward,later=globe.later;
export async function nearbyLines(xy,_,early){
 const got=await globe.nearbyLines(xy,null,early),d=await load().catch(()=>null);if(!d)return got;const now=Date.now(),extra=[];
 const m=[...d.mono].sort((a,b)=>apart(xy,a.xy)-apart(xy,b.xy))[0],o=monorail(now);if(o?.open&&apart(xy,m.xy)<900)extra.push({kind:'rail',name:'Monorail',color:MONO,dark:false,toward:m===d.mono[0]?'SAHARA':m===d.mono.at(-1)?'MGM Grand':'SAHARA and MGM Grand',stop:m.name,xy:m.xy,distance:apart(xy,m.xy),every:'4–8',until:o.until,times:[]});
 for(const s of loop){const far=apart(xy,s.xy),w=loopHours(now,!!s.kind);if(far<700&&w?.open)extra.push({kind:'rail',name:'Vegas Loop',color:LOOP,dark:false,toward:s.kind===1?'the other halls and resorts':'the LVCC and other resorts',stop:s.name,xy:s.xy,distance:far,every:'few',until:w.until,times:[]});}
 if(shuttles)for(const s of d.stops.values()){const far=apart(xy,s.xy);if(far>700||s.id==='las')continue;const i=s.id==='plaza'||s.id==='sands'?[[9,'in']]:['south','west','expo'].includes(s.id)?[]:hotelStops.filter(([id])=>id===s.id).map(([,r])=>[r,'in']);
  for(const [r,dir] of i){const w=ces.service(r,dir,now);if(w)extra.push({kind:'bus',name:r===9?'Tech Express':'CES '+r,color:ces.colors[r],dark:false,toward:r===9?(s.id==='plaza'?'Venetian Expo':'LVCC'):ces.toExpo(r)?'LVCC or Venetian Expo':'LVCC',stop:signOf(s),xy:s.xy,distance:far,every:String(w.every),until:w.until,times:[]});}
  if(['south','west','expo'].includes(s.id)){const go=[1,2,3,4,5,6,7,8].filter(r=>s.id!=='expo'||ces.toExpo(r)).map(r=>[r,ces.service(r,'out',now)]).filter(x=>x[1]);
   if(go.length)extra.push({kind:'bus',name:go.length>1?'CES '+go[0][0]+'–'+go.at(-1)[0]:'CES '+go[0][0],color:ces.colors[go[0][0]],dark:false,toward:go.length>1?'the hotels':'ARIA',stop:signOf(s),xy:s.xy,distance:far,every:String(go[0][1].every),until:go[0][1].until,times:[]});}}
 return {...got,tz:'America/Los_Angeles',rows:[...extra.sort((a,b)=>a.distance-b.distance),...got.rows]};
}
