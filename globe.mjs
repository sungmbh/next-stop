// Trips anywhere in the world, from Transitous (https://transitous.org), a free community service.
// It gets the start and destination of a trip, and nothing else. Inside Taipei the app's own planner does the first or last part.
import * as tp from './tp.mjs?v=16';
import {wayFrom,metersApart as apart} from './walk.mjs?v=21';
const API='https://api.transitous.org/api/',taipei=xy=>xy[0]>24.94&&xy[0]<25.21&&xy[1]>121.36&&xy[1]<121.68;
export const taiwan=xy=>xy[0]>21.8&&xy[0]<25.4&&xy[1]>119.9&&xy[1]<122.1;
async function ask(path,params){
 // The service asks apps to say which site a request comes from. Only the site's address is sent.
 const r=await fetch(API+path+'?'+new URLSearchParams({...params,language:'en'}),{referrerPolicy:'origin',credentials:'omit',signal:AbortSignal.timeout(25000)});if(!r.ok)throw Error('Transitous '+r.status);return r.json();
}
const point=xy=>xy.map(v=>v.toFixed(5)).join(',');
export function decode(text,precision=6){const out=[],f=10**precision;let i=0,a=0,b=0;const next=()=>{let shift=0,n=0,c;do{c=text.charCodeAt(i++)-63;n+=(c&31)*2**shift;shift+=5;}while(c>=32);return n%2?-(n+1)/2:n/2;};while(i<text.length){a+=next();b+=next();out.push([a/f,b/f]);}return out;}
const english={臺北:'Taipei',松山:'Songshan',南港:'Nangang',板橋:'Banqiao',樹林:'Shulin',桃園:'Taoyuan',中壢:'Zhongli',新竹:'Hsinchu',竹南:'Zhunan',苗栗:'Miaoli',豐原:'Fengyuan',臺中:'Taichung',彰化:'Changhua',員林:'Yuanlin',斗六:'Douliu',嘉義:'Chiayi',新營:'Xinying',臺南:'Tainan',新左營:'Xinzuoying',高雄:'Kaohsiung',屏東:'Pingtung',潮州:'Chaozhou',基隆:'Keelung',七堵:'Qidu',八堵:'Badu',瑞芳:'Ruifang',宜蘭:'Yilan',羅東:'Luodong',花蓮:'Hualien',玉里:'Yuli',臺東:'Taitung',岡山:'Gangshan',新烏日:'Xinwuri'};
const label=n=>english[n]?english[n]+' '+n:n||'';
const kindOf=m=>m==='BUS'||m==='COACH'?'bus':'rail',far=new Set(['HIGHSPEED_RAIL','LONG_DISTANCE','NIGHT_RAIL','REGIONAL_RAIL','REGIONAL_FAST_RAIL','COACH','FERRY']);
const plain={HIGHSPEED_RAIL:'High-speed train',LONG_DISTANCE:'Train',NIGHT_RAIL:'Night train',REGIONAL_RAIL:'Train',REGIONAL_FAST_RAIL:'Train',SUBURBAN:'Train',SUBWAY:'Subway',TRAM:'Tram',FERRY:'Ferry',BUS:'Bus',COACH:'Coach',FUNICULAR:'Funicular',AERIAL_LIFT:'Cable car'};
function look(l){
 const kind=kindOf(l.mode),name=l.agencyId==='TRA'?'TRA train':(l.displayName||l.routeShortName||plain[l.mode]||'Transit').slice(0,24),hex=/^[0-9a-f]{6}$/i.test(l.routeColor||'')&&!/^f{6}$/i.test(l.routeColor)?'#'+l.routeColor:kind==='bus'?'#22443a':'#1d4f91';
 const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));return {kind,name,color:hex,dark:r*.299+g*.587+b*.114>165};
}
function ride(l){
 const stops=[l.from,...(l.intermediateStops||[]),l.to].map(s=>({name:label(s.name),xy:[s.lat,s.lon]}));
 return {...look(l),toward:label(l.headsign),from:stops[0],to:stops.at(-1),stops,count:stops.length-1,depart:Date.parse(l.startTime),arrive:Date.parse(l.endTime),live:!!l.realTime,long:far.has(l.mode),track:l.from.track||'',line:l.legGeometry?.points?decode(l.legGeometry.points,l.legGeometry.precision):null};
}
function view(it){
 const legs=[],gaps=[{min:0,taxi:0,parts:[]}];
 for(const l of it.legs){const min=l.duration/60;if(l.mode==='WALK'||l.mode==='CAR'){const g=gaps.at(-1);g.min+=min;if(l.mode==='CAR')g.taxi+=min;g.parts.push(l);}else{legs.push(ride(l));gaps.push({min:0,taxi:0,parts:[]});}}
 if(!legs.length||it.legs.some(l=>l.cancelled))return null;
 const walks=gaps.map(g=>{const pts=g.parts.flatMap(l=>decode(l.legGeometry.points,l.legGeometry.precision));if(pts.length<2)return null;const way=g.taxi?null:wayFrom(g.parts.flatMap(l=>(l.steps||[]).map(s=>({name:s.streetName||'',stairs:s.relativeDirection==='STAIRS',points:decode(s.polyline.points,s.polyline.precision)}))));return {points:pts,way,taxi:g.taxi>0};});
 const on=gaps.map(g=>g.min-g.taxi),inner=gaps.slice(1,-1);
 return {legs,walks,between:gaps.map(g=>g.min),taxiIn:gaps[0].taxi,taxiOut:gaps.at(-1).taxi,walkIn:gaps[0].min,walkOut:gaps.at(-1).min,transferWalk:Math.max(0,...inner.map(g=>g.min)),walk:on.reduce((a,b)=>a+b,0),stops:legs.reduce((a,l)=>a+l.count,0),changes:legs.length-1,arrive:Date.parse(it.endTime),leaveBy:Date.parse(it.startTime),tooSoon:false,live:legs[0].live,tz:it.legs[0].from.tz,endTz:it.legs.at(-1).to.tz};
}
const allowed=modes=>[modes.has('metro')&&'RAIL,TRAM,FERRY,FUNICULAR,AERIAL_LIFT',modes.has('bus')&&'BUS,COACH'].filter(Boolean).join(',');
async function route(from,to,modes,at,n=6,carIn=true,carOut=true){
 const q={fromPlace:point(from),toPlace:point(to),time:new Date(at).toISOString(),numItineraries:n,maxPreTransitTime:1800,maxPostTransitTime:1800,transitModes:allowed(modes)};
 const get=async extra=>((await ask('v6/plan',{...q,...extra})).itineraries||[]).map(view).filter(Boolean);
 // If no station is close enough to walk to, a taxi may do that part.
 let trips=await get({});if(!trips.length&&(carIn||carOut))trips=await get({...(carIn?{preTransitModes:'WALK,CAR'}:{}),...(carOut?{postTransitModes:'WALK,CAR'}:{})});return trips;
}
const stations=[[25.0478,121.5170],[25.0493,121.5779],[25.0532,121.6070],[25.0141,121.4635]],closest=xy=>[...stations].sort((a,b)=>apart(a,xy)-apart(b,xy))[0];
function join(a,b,gap){
 const between=[...a.legs.map((_,i)=>a.between?.[i]??(i?a.transferWalk:a.walkIn)),gap,...b.legs.slice(1).map((_,i)=>b.between?.[i+1]??b.transferWalk),b.walkOut],empty=t=>t.legs.map(()=>null);
 return {...a,legs:[...a.legs,...b.legs],walks:[...(a.walks||[...empty(a),null]).slice(0,-1),null,...(b.walks||[...empty(b),null]).slice(1)],between,taxiOut:b.taxiOut||0,walkOut:b.walkOut,transferWalk:Math.max(gap,a.transferWalk,b.transferWalk),walk:a.walk+b.walk+gap,stops:a.stops+b.stops,changes:a.legs.length+b.legs.length-1,arrive:b.arrive,tz:'Asia/Taipei',endTz:'Asia/Taipei'};
}
const timed=async(a,b,modes,when)=>(await tp.plan(a,b,modes,when).catch(()=>({trips:[]}))).trips.filter(t=>t.legs.length);
// From Taipei: MRT or bus to the train station, then the train. Later trains get their own way there.
async function outOfTaipei(from,to,modes,now,when){
 const hub=closest(from);if(apart(hub,from)<900)return null;
 const first=(await timed(from,hub,modes,when)).filter(t=>t.leaveBy>now-60000).sort((a,b)=>a.arrive-b.arrive)[0];if(!first)return null;
 const trains=(await route(hub,to,modes,first.arrive+240000,5,false,true)).slice(0,5);
 return Promise.all(trains.map(async t=>{const spare=t.legs[0].depart-first.arrive;let way=first;if(spare>15*60000){const later=(await timed(from,hub,new Set(['metro']),first.leaveBy+spare-12*60000)).filter(x=>x.arrive<=t.legs[0].depart-300000).sort((a,b)=>b.leaveBy-a.leaveBy)[0];if(later)way=later;}return join(way,t,Math.max(3,Math.min(8,t.walkIn||5)));}));
}
async function intoTaipei(from,to,modes,now){
 const hub=closest(to);if(apart(hub,to)<900)return null;
 const trains=(await route(from,hub,modes,now,5,true,false)).slice(0,5),out=await Promise.all(trains.map(async t=>{const last=t.legs.at(-1).arrive,next=(await timed(hub,to,new Set(['metro']),last+300000)).sort((a,b)=>a.arrive-b.arrive)[0];return next?join(t,next,5):null;}));
 return out.some(Boolean)?out.filter(Boolean):null;
}
export async function plan(from,to,modes,when=null){
 const now=when||Date.now();let trips=null;
 if(modes.has('metro')&&taiwan(from)&&taiwan(to)){if(taipei(from)&&!taipei(to))trips=await outOfTaipei(from,to,modes,now,when);else if(taipei(to)&&!taipei(from))trips=await intoTaipei(from,to,modes,now);}
 if(!trips?.length)trips=await route(from,to,modes,now,8);
 // The same ride at a later time is listed with the first one.
 const seen=new Map(),kept=[];for(const t of trips.sort((a,b)=>a.leaveBy-b.leaveBy)){const l=t.legs[0],k=t.legs.some(x=>x.long)?null:t.legs.map(x=>[x.name,x.from.name,x.to.name].join('|')).join('>'),old=k&&seen.get(k);if(old){old.legs[0].lines[0].times.push({at:l.depart,live:l.live});continue;}if(k){l.lines=[{name:l.name,times:[{at:l.depart,live:l.live}]}];seen.set(k,t);}kept.push(t);}
 const t=trips[0],away=t&&t.endTz&&t.tz&&t.endTz!==t.tz;
 return {now,trips:kept,untimed:[],tz:t?.tz||null,note:[taiwan(from)&&taiwan(to)?'In Taiwan this covers regular TRA trains. High-speed rail and buses in other cities aren’t included.':'',away?'All times are in the starting point’s time zone.':'',kept.some(x=>x.taxiIn||x.taxiOut)?'Taxi times are for driving only, without waiting.':''].filter(Boolean).join(' ')};
}
const country=new Intl.DisplayNames(['en'],{type:'region'});
// Places anywhere by name. Closer ones come first when several share a name.
export async function lookup(text,near){
 const list=await ask('v1/geocode',{text:text.slice(0,160),...(near?{place:point(near),placeBias:1}:{})}),out=[];
 for(const p of list){const a=(p.areas||[]).filter(x=>x.adminLevel>2),town=a.find(x=>x.default)||a.find(x=>x.unique)||a.at(0);let land='';try{land=p.country?country.of(p.country):'';}catch{}
  const xy=[p.lat,p.lon],name=p.type==='ADDRESS'&&p.street?[p.street,p.houseNumber].filter(Boolean).join(' '):label(p.name);if(!name||out.some(o=>o.label===name&&apart(o.xy,xy)<300))continue;
  out.push({label:name,sub:[p.type==='STOP'?'Stop or station':'',town?.name,land].filter(Boolean).join(' · '),xy,kind:p.type==='STOP'?'rail':'pin'});}
 return out.slice(0,10);
}
export async function nearbyLines(xy){
 const d=await ask('v6/stoptimes',{center:point(xy),radius:500,n:60}),rows=new Map();
 for(const s of d.stopTimes||[]){const p=s.place,at=Date.parse(p.departure||'');if(!at||s.cancelled||p.cancelled||p.pickupType==='NOT_ALLOWED')continue;const v=look(s),k=v.name+'|'+s.headsign,d=apart(xy,[p.lat,p.lon]);let r=rows.get(k);if(!r)rows.set(k,r={...v,toward:label(s.headsign),stop:label(p.name),xy:[p.lat,p.lon],distance:d,times:[],live:!!s.realTime});if(r.times.length<3&&r.stop===label(p.name))r.times.push(at);}
 return {rows:[...rows.values()].sort((a,b)=>Math.round(a.distance/150)-Math.round(b.distance/150)||a.times[0]-b.times[0]),tz:d.stopTimes?.[0]?.place.tz||null,note:''};
}
export const findStops=async()=>[],mapData=async()=>({stops:[],lines:[]}),board=async()=>[];
