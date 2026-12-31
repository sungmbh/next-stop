// Trips anywhere in the world, from Transitous (https://transitous.org), a free community service.
// It gets the start and destination of a trip, and nothing else. Inside Taipei the app's own planner does the first or last part.
import {askWalks,footSeconds} from './foot.mjs?v=146';
import {oneWay,addReturns} from './both.mjs?v=1';
import {latestPlan} from './arrive.mjs?v=1';
import {geocodedAirport,rankWaypoints} from './waypoints.mjs?v=145';
import {predictions,fix} from './live.mjs?v=4';
import {usAddresses} from './usaddr.mjs?v=2';
import * as tp from './tp.mjs?v=146';
import {wayFrom,metersApart as apart} from './walk.mjs?v=140';
const API='https://api.transitous.org/api/',taipei=xy=>xy[0]>24.94&&xy[0]<25.21&&xy[1]>121.36&&xy[1]<121.68;
export const taiwan=xy=>xy[0]>21.8&&xy[0]<25.4&&xy[1]>119.9&&xy[1]<122.1;
export async function ask(path,params){
 // The service asks apps to say which site a request comes from. Only the site's address is sent.
 const r=await fetch(API+path+'?'+new URLSearchParams({...params,language:'en'}),{referrerPolicy:'origin',credentials:'omit',signal:AbortSignal.timeout(25000)});if(!r.ok)throw Error('Transitous '+r.status);const data=await r.json();
 // Around the Bay, the agencies' own live feed overrides the trip service's times.
 return /stoptimes|plan|trip/.test(path)&&JSON.stringify(data).includes('us-ca-SF')?fix(data,await predictions()):data;
}
const point=xy=>xy.map(v=>v.toFixed(5)).join(',');
export function decode(text,precision=6){const out=[],f=10**precision;let i=0,a=0,b=0;const next=()=>{let shift=0,n=0,c;do{c=text.charCodeAt(i++)-63;n+=(c&31)*2**shift;shift+=5;}while(c>=32);return n%2?-(n+1)/2:n/2;};while(i<text.length){a+=next();b+=next();out.push([a/f,b/f]);}return out;}
const english={臺北:'Taipei',松山:'Songshan',南港:'Nangang',板橋:'Banqiao',樹林:'Shulin',桃園:'Taoyuan',中壢:'Zhongli',新竹:'Hsinchu',竹南:'Zhunan',苗栗:'Miaoli',豐原:'Fengyuan',臺中:'Taichung',彰化:'Changhua',員林:'Yuanlin',斗六:'Douliu',嘉義:'Chiayi',新營:'Xinying',臺南:'Tainan',新左營:'Xinzuoying',高雄:'Kaohsiung',屏東:'Pingtung',潮州:'Chaozhou',基隆:'Keelung',七堵:'Qidu',八堵:'Badu',瑞芳:'Ruifang',宜蘭:'Yilan',羅東:'Luodong',花蓮:'Hualien',玉里:'Yuli',臺東:'Taitung',岡山:'Gangshan',新烏日:'Xinwuri'};
const label=n=>english[n]?english[n]+' '+n:n||'';
const kindOf=m=>m==='BUS'||m==='COACH'?'bus':'rail',far=new Set(['HIGHSPEED_RAIL','LONG_DISTANCE','NIGHT_RAIL','REGIONAL_RAIL','REGIONAL_FAST_RAIL','COACH','FERRY']);
const plain={HIGHSPEED_RAIL:'High-speed train',LONG_DISTANCE:'Train',NIGHT_RAIL:'Night train',REGIONAL_RAIL:'Train',REGIONAL_FAST_RAIL:'Train',SUBURBAN:'Train',SUBWAY:'Subway',TRAM:'Tram',FERRY:'Ferry',BUS:'Bus',COACH:'Coach',FUNICULAR:'Funicular',AERIAL_LIFT:'Cable car'};
// Boat route codes like "OA" or "SSSF" mean nothing to a rider, so the operator is named instead.
const boats={'San Francisco Bay Ferry':'Bay Ferry','Golden Gate Ferry':'Golden Gate Ferry','Treasure Island Ferry':'Treasure Isl. Ferry','Angel Island Tiburon Ferry':'Angel Isl. Ferry','Catalina Express':'Catalina Express'};
function look(l){
 const kind=kindOf(l.mode),short=l.displayName||l.routeShortName||plain[l.mode]||'Transit',name=l.agencyId==='TRA'?'TRA train':(l.agencyName==='Bay Area Rapid Transit'?'BART '+short.replace(/-[NSEW]$/,''):l.agencyName==='Caltrain'?'Caltrain '+short.replace(/ (Weekday|Weekend)$/,''):short).slice(0,24),hex=/^[0-9a-f]{6}$/i.test(l.routeColor||'')&&!/^f{6}$/i.test(l.routeColor)?'#'+l.routeColor:kind==='bus'?'#22443a':'#1d4f91';
 const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));return {kind,name:l.mode==='FERRY'?boats[l.agencyName]||'Ferry':name,color:hex,dark:r*.299+g*.587+b*.114>165,...(l.mode==='FERRY'?{ferry:true}:{})};
}
// The trip service sometimes squashes the stops ahead of an early vehicle onto one time, which makes rides
// look instant and connections look possible when they aren't. Such a ride can't be trusted at all: the
// timetable is no substitute, because the vehicle is not running to it.
export function squashed(l){
 const at=(s,k)=>Date.parse(s[k]||''),stops=[[at(l,'startTime'),at(l,'scheduledStartTime')],...(l.intermediateStops||[]).map(s=>[at(s,'arrival'),at(s,'scheduledArrival')]),[at(l,'endTime'),at(l,'scheduledEndTime')]].filter(x=>x.every(Number.isFinite));
 if(stops.length<2)return false;
 for(let i=0;i<stops.length;i++)for(let j=i+1;j<stops.length;j++)if(stops[j][0]<=stops[i][0]&&stops[j][1]-stops[i][1]>=120000)return true;
 const took=stops.at(-1)[0]-stops[0][0],due=stops.at(-1)[1]-stops[0][1];return took<due-Math.max(150000,due/2);
}
function ride(l){
 const stops=[l.from,...(l.intermediateStops||[]),l.to].map(s=>({name:label(s.name),xy:[s.lat,s.lon]}));
 return {...look(l),toward:label(l.headsign),from:stops[0],to:stops.at(-1),stops,count:stops.length-1,depart:Date.parse(l.startTime),/* Timetables in whole minutes can make a short ride take none. */arrive:Math.max(Date.parse(l.endTime),Date.parse(l.startTime)+60000),live:!!l.realTime,long:far.has(l.mode),mode:l.mode,stop:[l.from.stopId||'',l.to.stopId||''],track:l.from.track||'',line:l.legGeometry?.points?decode(l.legGeometry.points,l.legGeometry.precision):null};
}
function view(it){
 const legs=[],gaps=[{min:0,taxi:0,parts:[]}];
 for(const l of it.legs){const min=l.duration/60;if(l.mode==='WALK'||l.mode==='CAR'){const g=gaps.at(-1);g.min+=min;if(l.mode==='CAR')g.taxi+=min;g.parts.push(l);}else{legs.push(ride(l));gaps.push({min:0,taxi:0,parts:[]});}}
 if(!legs.length||it.legs.some(l=>l.cancelled||l.mode!=='WALK'&&l.mode!=='CAR'&&squashed(l)))return null;
 const walks=gaps.map(g=>{const pts=g.parts.flatMap(l=>decode(l.legGeometry.points,l.legGeometry.precision));if(pts.length<2)return null;const way=g.taxi?null:wayFrom(g.parts.flatMap(l=>(l.steps||[]).map(s=>({name:s.streetName||'',stairs:s.relativeDirection==='STAIRS',points:decode(s.polyline.points,s.polyline.precision)}))));return {points:pts,way,taxi:g.taxi>0};});
 const on=gaps.map(g=>g.min-g.taxi),inner=gaps.slice(1,-1);
 return {legs,walks,between:gaps.map(g=>g.min),taxiIn:gaps[0].taxi,taxiOut:gaps.at(-1).taxi,walkIn:gaps[0].min,walkOut:gaps.at(-1).min,transferWalk:Math.max(0,...inner.map(g=>g.min)),walk:on.reduce((a,b)=>a+b,0),stops:legs.reduce((a,l)=>a+l.count,0),changes:legs.length-1,arrive:Date.parse(it.endTime),leaveBy:Date.parse(it.startTime),tooSoon:false,live:legs[0].live,tz:it.legs[0].from.tz,endTz:it.legs.at(-1).to.tz};
}
const allowed=modes=>[modes.has('metro')&&'RAIL,TRAM,FERRY,FUNICULAR,AERIAL_LIFT',modes.has('bus')&&'BUS,COACH'].filter(Boolean).join(',');
async function route(from,to,modes,at,n=6,carIn=true,carOut=true,arriveBy=false){
 const q={fromPlace:point(from),toPlace:point(to),time:new Date(at).toISOString(),numItineraries:n,maxPreTransitTime:1800,maxPostTransitTime:1800,transitModes:allowed(modes),...(arriveBy?{arriveBy:true}:{})};
 const get=async extra=>((await ask('v6/plan',{...q,...extra})).itineraries||[]).map(view).filter(Boolean);
 // If no station is close enough to walk to, a taxi may do that part.
 let trips=await get({});
 // Before any taxi: a longer walk, or a later departure, such as the first train of a Sunday.
 if(!trips.length)trips=await get({searchWindow:14400,maxPreTransitTime:2700,maxPostTransitTime:2700}).catch(()=>[]);
 if(!trips.length&&(carIn||carOut))trips=await get({...(carIn?{preTransitModes:'WALK,CAR'}:{}),...(carOut?{postTransitModes:'WALK,CAR'}:{})});return trips;
}
const stations=[[25.0478,121.5170],[25.0493,121.5779],[25.0532,121.6070],[25.0141,121.4635]],closest=xy=>[...stations].sort((a,b)=>apart(a,xy)-apart(b,xy))[0];
function join(a,b,gap){
 const between=[...a.legs.map((_,i)=>a.between?.[i]??(i?a.transferWalk:a.walkIn)),gap,...b.legs.slice(1).map((_,i)=>b.between?.[i+1]??b.transferWalk),b.walkOut],empty=t=>t.legs.map(()=>null);
 // The walk out of a and the walk into b are the same change of trains, so it's counted once. Taxi minutes aren't walking.
 const walks=[...(a.walks||[...empty(a),null]).slice(0,-1),null,...(b.walks||[...empty(b),null]).slice(1)],walk=between.reduce((sum,m,i)=>sum+(walks[i]?.taxi?0:m||0),0);
 return {...a,legs:[...a.legs,...b.legs],walks,between,taxiOut:b.taxiOut||0,walkOut:b.walkOut,transferWalk:Math.max(gap,a.transferWalk,b.transferWalk),walk,stops:a.stops+b.stops,changes:a.legs.length+b.legs.length-1,arrive:b.arrive,tz:'Asia/Taipei',endTz:'Asia/Taipei'};
}
// Taipei's own planner, for getting to a train (end 'out') or on from one (end 'in'). The walk between the MRT or bus and
// the train station is the real one along the streets: a straight-line guess can be 5 minutes for a 14-minute walk.
async function timed(a,b,modes,when,end){
 const ways=(await tp.plan(a,b,modes,when).catch(()=>({trips:[]}))).trips.filter(t=>t.legs.length),out=end==='out',stop=w=>out?w.legs.at(-1).to.xy:w.legs[0].from.xy;
 if(out)await Promise.all([...new Map(ways.map(w=>[stop(w).join(),stop(w)])).values()].map(xy=>askWalks(xy,[b])));else await askWalks(a,ways.map(stop));
 return ways.map(w=>{const s=out?footSeconds(stop(w),b):footSeconds(a,stop(w));if(typeof s!=='number')return w;const more=s/60-(out?w.walkOut:w.walkIn),walk=w.walk+more;
  return out?{...w,walk,walkOut:s/60,arrive:w.arrive+more*60000}:{...w,walk,walkIn:s/60,leaveBy:w.leaveBy-more*60000};});
}
// Of the ways that make the train, take the one that leaves latest, with walking and changes counted the way the list does.
// A bus counts as 8 minutes more: it can get stuck in traffic, and there's a train to catch.
const busy=w=>w.legs.filter(l=>l.kind==='bus').length;
const makes=(ways,by)=>{const cost=w=>-w.leaveBy/60000+.75*w.walk+3*w.legs.length+8*busy(w);return ways.filter(w=>w.arrive<=by).sort((a,b)=>cost(a)-cost(b))[0]||null;};
// From Taipei: MRT or bus to the train station, then the train. Later trains get their own way there.
async function outOfTaipei(from,to,modes,now,when){
 const hub=closest(from);if(apart(hub,from)<900)return null;
 const ways=(await timed(from,hub,modes,when,'out')).filter(t=>t.leaveBy>now-60000).sort((a,b)=>a.arrive-b.arrive),first=ways[0];if(!first)return null;
 const trains=(await route(hub,to,modes,first.arrive+240000,5,false,true)).slice(0,5);
 return Promise.all(trains.map(async t=>{const spare=t.legs[0].depart-first.arrive;let way=makes(ways,t.legs[0].depart-300000)||first;if(spare>15*60000){const later=(await timed(from,hub,new Set(['metro']),first.leaveBy+spare-12*60000,'out')).filter(x=>x.arrive<=t.legs[0].depart-300000).sort((a,b)=>b.leaveBy-a.leaveBy)[0];if(later)way=later;}return join(way,t,Math.max(3,Math.min(8,t.walkIn||5),way.walkOut));}));
}
async function intoTaipei(from,to,modes,now){
 const hub=closest(to);if(apart(hub,to)<900)return null;
 const trains=(await route(from,hub,modes,now,5,true,false)).slice(0,5),out=await Promise.all(trains.map(async t=>{const last=t.legs.at(-1).arrive,next=(await timed(hub,to,new Set(['metro']),last+300000,'in')).filter(w=>w.leaveBy>=last+60000).sort((a,b)=>a.arrive-b.arrive)[0];return next?join(t,next,Math.max(5,next.walkIn)):null;}));
 return out.some(Boolean)?out.filter(Boolean):null;
}
// ---------- Taiwan High Speed Rail, from its own timetable on this device ----------
let hsr=null;
const loadHsr=()=>hsr||=fetch('/poi-hsr.bin?v=3').then(r=>{if(!r.ok)throw Error('Timetable unavailable');return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();}).catch(e=>{hsr=null;throw e;});
const DAY=864e5,TW=288e5,place=s=>({name:s[0]+' HSR '+s[1],xy:[s[2],s[3]]});
// Trains between two stations after a time. Anything another train overtakes is left out.
// Dates with an exact timetable (holiday weeks have extra trains) use that; any other day uses the normal week.
const dayKey=t=>new Date(t+TW).toISOString().slice(0,10).replaceAll('-',''),exactOn=(d,t)=>{const k=dayKey(t);return !!d.exact&&k>=d.exact.from&&k<=d.exact.to;};
function fastTrains(d,a,b,after,n){
 const out=[];for(let day=0;day<2&&out.length<n*3;day++){const zero=Math.floor((after+TW)/DAY)*DAY-TW+day*DAY,bit=1<<new Date(zero+TW).getUTCDay();
  for(const [no,days,at] of exactOn(d,zero)?d.exact.trains:d.trains){if(!(days&bit))continue;let i=-1,j=-1;for(let k=0;k<at.length;k+=3){if(at[k]===a)i=k;if(at[k]===b)j=k;}if(i<0||j<=i)continue;const depart=zero+at[i+2]*60000,arrive=zero+at[j+1]*60000;if(depart>=after)out.push({no,at,i,j,depart,arrive});}}
 out.sort((x,y)=>x.depart-y.depart);return out.filter(x=>!out.some(y=>y!==x&&y.depart>=x.depart&&y.arrive<=x.arrive&&(y.depart>x.depart||y.arrive<x.arrive))).slice(0,n);
}
function fastLeg(d,t){const stops=[];for(let k=t.i;k<=t.j;k+=3)stops.push(place(d.stations[t.at[k]]));const end=d.stations[t.at.at(-3)];return {kind:'rail',name:'HSR '+(+t.no),color:'#c4500c',dark:false,toward:end[0]+' '+end[1],from:stops[0],to:stops.at(-1),stops,count:stops.length-1,depart:t.depart,arrive:t.arrive,live:false,long:true,track:'',line:null};}
const onFoot=(a,b)=>Math.max(1,Math.ceil(apart(a,b)*1.24/74));
async function drive(a,b,at){const d=await ask('v6/plan',{fromPlace:point(a),toPlace:point(b),time:new Date(at).toISOString(),directModes:'CAR',maxDirectTime:5400,numItineraries:1}).catch(()=>null),i=d?.direct?.find(x=>x.legs.some(l=>l.mode==='CAR'));return i?i.duration/60:null;}
// Taichung's high-speed rail hall leads straight into the MRT and Xinwuri train stations, through an indoor passage the
// trip service doesn't know: it sends you 1.5 km around the outside. Trains there are also looked up from Xinwuri itself.
// The 412 m are the length of that passage in walk.mjs, so every screen gives the same time.
const passages=[[[24.112484,120.615967],[24.10937,120.61421],412]],through=xy=>passages.find(([hall])=>apart(hall,xy)<150);
const longer=(w,first,last)=>({...w,between:w.between.map((m,i,l)=>m+(i?0:first)+(i===l.length-1?last:0)),walks:w.walks.map((x,i,l)=>first&&!i||last&&i===l.length-1?null:x),walkIn:w.walkIn+first,walkOut:w.walkOut+last,walk:w.walk+first+last,leaveBy:w.leaveBy-first*60000,arrive:w.arrive+last*60000});
async function inside(a,b,modes,at){
 const out=through(a),into=through(b);if(!modes.has('metro')||!out&&!into||out&&into)return [];const min=(out||into)[2]/74;
 return (await route(out?out[1]:a,into?into[1]:b,new Set(['metro']),out?at+min*60000:at,6,false,false).catch(()=>[])).map(w=>longer(w,out?min:0,into?min:0));
}
// Getting between a place and a station: on foot, by the app's own planner in Taipei, by train or bus elsewhere, or by taxi.
async function link(a,b,modes,at,when,end){
 if(apart(a,b)<900)return {walk:onFoot(a,b)};
 if(taipei(a)&&taipei(b)){const ways=await timed(a,b,modes,when,end);return ways.length?{ways}:{taxi:await drive(a,b,at)};}
 const [ways,taxi,short]=await Promise.all([route(a,b,modes,at,6,false,false).catch(()=>[]),drive(a,b,at),inside(a,b,modes,at)]);return {ways:[...short,...ways],taxi};
}
async function fast(from,to,modes,now,when){
 const d=await loadHsr(),near=xy=>d.stations.map((s,i)=>[apart([s[2],s[3]],xy),i]).sort((x,y)=>x[0]-y[0])[0],[da,a]=near(from),[db,b]=near(to),A=place(d.stations[a]).xy,B=place(d.stations[b]).xy;
 if(a===b||da>45000||db>45000||apart(A,B)<25000)return [];
 const go=await link(from,A,modes,now,when,'out'),reach=[go.walk,go.taxi].filter(Number.isFinite).map(m=>now+m*60000),ways=(go.ways||[]).filter(w=>w.leaveBy>now-60000);
 const ready=Math.min(...reach,...ways.map(w=>w.arrive))+480000;if(!Number.isFinite(ready))return [];
 const trains=fastTrains(d,a,b,ready,5);if(!trains.length)return [];
 const off=await link(B,to,modes,trains[0].arrive+360000,taipei(B)&&taipei(to)?trains[0].arrive+360000:when,'in');
 return (await Promise.all(trains.map(async t=>{
  const by=t.depart-480000,alone=(walkIn,taxiIn,walkOut,taxiOut)=>({legs:[fastLeg(d,t)],walks:[taxiIn?{taxi:true}:null,taxiOut?{taxi:true}:null],between:[walkIn,walkOut],taxiIn,taxiOut,walkIn,walkOut,transferWalk:0,walk:(taxiIn?0:walkIn)+(taxiOut?0:walkOut),stops:t.j/3-t.i/3,changes:0,arrive:t.arrive+walkOut*60000,leaveBy:t.depart-(walkIn+5)*60000,tooSoon:false,live:false,tz:'Asia/Taipei',endTz:'Asia/Taipei'});
  let way=makes(ways,by);
  // For a later train, leave later.
  if(way&&by-way.arrive>900000&&taipei(from)){const later=makes(await timed(from,A,new Set(['metro']),way.leaveBy+by-way.arrive-600000,'out'),by);if(later&&later.leaveBy>way.leaveBy)way=later;}
  if(!way&&go.walk===undefined&&!go.taxi)return null;
  let rest=null;if(off.walk===undefined){let list=off.ways||[];if(taipei(B)&&taipei(to)&&t!==trains[0])list=await timed(B,to,new Set(['metro']),t.arrive+360000,'in');rest=list.filter(w=>w.leaveBy>=t.arrive+180000).sort((x,y)=>x.arrive-y.arrive)[0]||null;}
  // Local trains can take far longer than a taxi for the last part, so both are offered.
  const ends=[];if(off.walk!==undefined)ends.push(['walk']);if(rest)ends.push(['ride']);if(off.taxi&&(!rest||rest.arrive-t.arrive>(off.taxi+20)*60000))ends.push(['taxi']);
  return ends.map(([k])=>{const out=k==='walk'?off.walk:k==='taxi'?off.taxi:0,mid=alone(way?0:go.walk??go.taxi,way||go.walk!==undefined?0:go.taxi,out,k==='taxi'?out:0),one=way?join(way,mid,Math.max(8,way.walkOut)):mid;return k==='ride'?join(one,rest,Math.max(rest.walks?3:5,rest.walkIn)):one;});
 }))).flat().filter(Boolean);
}
// Trips that get there by a time, the latest departure first. Taiwan's rail connections are only searched forwards.
export async function planBy(from,to,modes,target){
 if(taiwan(from)&&taiwan(to))return latestPlan(at=>plan(from,to,modes,at),target);
 const got=await plan(from,to,modes,target,true);
 return {...got,now:Date.now(),trips:got.trips.filter(t=>t.arrive<=target&&t.leaveBy>=Date.now()-60000)};
}
function together(trips,arriveBy){
 // The same ride at a later time is listed with the first one, which hands over to it in next once it has left.
 // next can't be enumerated, so it isn't stored with a saved trip.
 const seen=new Map(),kept=[];for(const t of trips.sort((a,b)=>arriveBy?b.leaveBy-a.leaveBy:a.leaveBy-b.leaveBy)){const l=t.legs[0],k=t.legs.some(x=>x.long)?null:t.legs.map(x=>[x.name,x.from.name,x.to.name].join('|')).join('>'),old=k&&seen.get(k);if(old){if(!old.legs[0].lines[0].times.some(x=>x.at===l.depart))old.legs[0].lines[0].times.push({at:l.depart,live:l.live});old.next.push(t);continue;}if(k){l.lines=[{name:l.name,times:[{at:l.depart,live:l.live}]}];seen.set(k,t);Object.defineProperty(t,'next',{value:[],writable:true});}kept.push(t);}
 if(arriveBy)for(const t of kept)t.legs[0].lines?.[0].times.sort((a,b)=>a.at-b.at);
 return kept;
}
// The trip service ranks routes by time and changes, never by walking, so one that walks far less but
// gets there later is left out of its answer. Asking again for short walks only brings those in: short
// at both ends first, then short at one end where the other has no stop close by.
export async function shortWalks(from,to,modes,when=null,arriveBy=false){
 const q={fromPlace:point(from),toPlace:point(to),time:new Date(when||Date.now()).toISOString(),numItineraries:8,transitModes:allowed(modes),...(arriveBy?{arriveBy:true}:{})};
 const got=await Promise.all([[240,240],[240,900],[900,240],[600,600]].map(([a,b])=>ask('v6/plan',{...q,maxPreTransitTime:a,maxPostTransitTime:b}).then(d=>d.itineraries||[],()=>null)));
 if(got.every(x=>!x))throw Error('Transitous');
 return together(got.flatMap(x=>x||[]).map(view).filter(Boolean),arriveBy);
}
export async function plan(from,to,modes,when=null,arriveBy=false){
 const now=when||Date.now();let trips=null;const both=modes.has('metro')&&taiwan(from)&&taiwan(to),quick=both?fast(from,to,modes,now,when).catch(()=>null):null;
 if(modes.has('metro')&&taiwan(from)&&taiwan(to)){if(taipei(from)&&!taipei(to))trips=await outOfTaipei(from,to,modes,now,when);else if(taipei(to)&&!taipei(from))trips=await intoTaipei(from,to,modes,now);}
 if(!trips?.length)trips=await route(from,to,modes,now,8,true,true,arriveBy).catch(e=>{if(quick)return [];throw e;});
 const speedy=await quick;if(speedy?.length){const best=Math.min(...speedy.map(t=>t.arrive-t.leaveBy));trips=[...trips.filter(t=>t.arrive-t.leaveBy<best*2.5),...speedy];}
 const kept=together(trips,arriveBy);
 const t=trips[0],away=t&&t.endTz&&t.tz&&t.endTz!==t.tz;
 return {now,trips:kept,untimed:[],tz:t?.tz||null,note:[speedy?.length?await hsrNote(speedy):'',taiwan(from)&&taiwan(to)?'City buses and metros outside Taipei aren’t included.':'',away?'All times are in the starting point’s time zone.':'',kept.some(x=>x.taxiIn||x.taxiOut)?'Taxi times are for driving only, without waiting.':''].filter(Boolean).join(' ')};
}
const hsrNote=async trips=>{const d=await loadHsr(),f=x=>new Date(Date.UTC(+x.slice(0,4),x.slice(4,6)-1,+x.slice(6))).toLocaleDateString('en',{month:'short',day:'numeric',timeZone:'UTC'}),span=x=>f(x.from)+'–'+f(x.to)+', '+x.to.slice(0,4);
 return trips.every(t=>t.legs.every(l=>!l.name.startsWith('HSR ')||exactOn(d,l.depart)))?'HSR times are the official timetable for '+span(d.exact)+'. Check for changes before you buy a ticket.':'HSR times are the normal weekly timetable from '+span(d)+'. Holidays such as New Year can differ, so check before you buy a ticket.';};
const country=new Intl.DisplayNames(['en'],{type:'region'});
// Parts of a place, listed under its name.
const minor=/^(parking|caravan|drinking_water|artwork|map|ticket|entrance|toilets|atm|bicycle|information|post_box|bench|charging|fuel)/;
// Places anywhere by name. Closer ones come first when several share a name.
export async function lookup(text,near){
 // One question for the whole world and one that leans towards where you are. Either can miss what the other finds.
 const us=usAddresses(text),find=extra=>ask('v1/geocode',{text:text.slice(0,160),...extra}),[wide,close]=await Promise.all([find(near?{place:point(near),placeBias:1}:{}).catch(async e=>{if((await us).length)return [];throw e;}),near?find({place:point(near),placeBias:3}).catch(()=>[]):[]]),seen=new Set(),out=[];
 const list=[...wide,...close].filter(p=>{const k=p.type+p.name+p.lat+p.lon;return !seen.has(k)&&seen.add(k);});
 for(const p of list){const a=(p.areas||[]).filter(x=>x.adminLevel>2),town=a.find(x=>x.default)||a.find(x=>x.unique)||a.at(0);let land='';try{land=p.country?country.of(p.country):'';}catch{}
  const xy=[p.lat,p.lon],name=p.type==='ADDRESS'&&p.street?(/^(US|CA|GB|AU|NZ|IE|FR)$/.test(p.country||'')?[p.houseNumber,p.street]:[p.street,p.houseNumber]).filter(Boolean).join(' '):label(p.name);if(!name||!xy.every(Number.isFinite))continue;
  const air=geocodedAirport({category:p.category,label:name},text);
  out.push({label:name,...(air?{waypoint:'airport',match:1.3}:{}),sub:[p.type==='STOP'?'Stop or station':'',town?.name,land].filter(Boolean).join(' · '),xy,kind:air?'airport':p.type==='STOP'?'rail':'pin',...(minor.test(p.category||'')?{minor:true}:{}),exact:p.type==='ADDRESS'&&!!p.houseNumber,number:p.houseNumber||'',street:p.street||''});}
 // A US address the Census knows goes first. Streets without the house number would only mislead then.
 const exact=await us,ranked=rankWaypoints(text,exact.length?out.filter(p=>p.exact||p.kind!=='pin'):out,near);
 return [...exact,...ranked].slice(0,10);
}
// Every stop in an area, with the kinds of vehicle that stop there.
export const stopsWithin=([a,b],half)=>{const w=half/Math.max(.2,Math.cos(a*Math.PI/180));return ask('v1/map/stops',{min:point([a-half,b-w]),max:point([a+half,b+w])});};
export const hsrStations=async()=>(await loadHsr()).stations;
// The airport directory points at the airfield, often a runway. Trips have to end where trains and buses stop, so this finds that place.
const atAirport=/airport|a[eé]roport|flughafen|luchthaven|lufthavn|flygplats|lentoasema|letišt|lotnisko|repülőtér|havaliman|空港|공항|机场|機場|t[eé]rminal|ターミナル|터미널|航站|航廈|สนามบิน|ท่าอากาศยาน/i;
const notDoor=/park(ing|platz| & |\+)|p\+r|cargo|fracht|hotel|rental|employee|long.term|economy|hangar|car hire|maintenance|post|school|police|fire|industr|business|logist|office|bldg|building|service rd|貨|화물|주차|駐車|停車|staff|personal|depot|garage|former|blvd|street|avenue|\bave\b|\bst\b|\brd\b|road/i;
const onRails=/TRAM|SUBWAY|METRO|RAIL|LONG_DISTANCE|SUBURBAN|MONORAIL|OTHER/;
export async function airportDoor(xy,code){
 const [a,b]=xy,list=await ask('v1/map/stops',{min:point([a-.035,b-.045]),max:point([a+.035,b+.045])}),iata=new RegExp('\\b'+code+'\\b');let best=null;
 for(const s of list||[]){const way=(s.modes||[]).join(),far=apart(xy,[s.lat,s.lon]);if(far>4200||!way||way==='AIRPLANE')continue;const named=atAirport.test(s.name)||iata.test(s.name),odd=notDoor.test(s.name),
  score=(named?3:0)-(odd?3:0)+(named&&onRails.test(way)?1.2:0)+Math.min(1.5,Math.log10(1+(s.importance||0)*1e5)*.7)-far/2200;if(named&&(!odd||/terminal/i.test(s.name))&&score>-1&&(!best||score>best.score))best={score,name:label(s.name),xy:[s.lat,s.lon]};}
 return best&&{name:best.name,xy:best.xy};
}
// Some signs only say "202 Flamingo Westbound". Then the last stop tells you more.
function heading(s){
 const way=/\b(north|south|east|west)bound$/i.exec(s.headsign||''),last=s.tripTo?.name;if(!way||!last)return label(s.headsign);
 return last.replace(/^(NB|SB|EB|WB)\s+/,'').replace(/\s+(after|before|at)\s+(the\s+)?/i,' & ').replace(/\s+Bay \w+$/i,'')+' ('+way[0].toLowerCase()+')';
}
// Each direction is shown at its closest stop, with that stop's times. Its other stops close by are
// kept too, because the closest in a straight line is not always the quickest to walk to.
const byNearest=stops=>{const [first,...rest]=[...stops].sort((a,b)=>a.distance-b.distance);return {...first,alts:rest.filter(a=>a.distance<first.distance*1.7+450).slice(0,5).map(a=>({xy:a.xy,stop:a.stop,at:a.at,distance:a.distance,times:a.times,ref:a.ref,live:a.live}))};};
// Some agencies mark every trip with the same direction, and at a terminal trains can leave both ways under one mark.
// When trips under one mark end on opposite sides of the stop, it says nothing about the way they go: drop it, and the
// destination alone tells them apart.
function plainWays(rows){
 const lines=new Map();for(const r of rows){if(!lines.has(r.line))lines.set(r.line,[]);lines.get(r.line).push(r);}
 for(const list of lines.values()){
  if(list.length<2||new Set(list.filter(r=>r.dir!=null).map(r=>String(r.dir))).size>1)continue;
  const ways=list.filter(r=>r.to&&apart(r.xy,r.to)>800).map(r=>Math.atan2((r.to[1]-r.xy[1])*Math.cos(r.xy[0]*Math.PI/180),r.to[0]-r.xy[0]));
  if(ways.some((a,i)=>ways.slice(i+1).some(b=>Math.cos(a-b)<-.2)))for(const r of list)r.dir=null;
 }
 return rows;
}
function nearRows(xy,stopTimes){
 const lines=new Map(),runs=new Map();
 for(const s of stopTimes||[]){const p=s.place,at=Date.parse(p.departure||'');if(!at||s.cancelled||p.cancelled||p.pickupType==='NOT_ALLOWED')continue;const v=look(s),k=v.name+'|'+s.headsign,here=p.lat+','+p.lon;if(!lines.has(k))lines.set(k,new Map());const stops=lines.get(k);if(!runs.has(k))runs.set(k,new Set());if(s.tripId)runs.get(k).add(s.tripId);let r=stops.get(here);if(!r)stops.set(here,r={...v,line:(s.agencyId||'')+'|'+v.name,dir:s.directionId,to:s.tripTo?.lat?[s.tripTo.lat,s.tripTo.lon]:null,toward:heading(s),stop:label(p.name),xy:[p.lat,p.lon],at:p.stopId||'',trips:runs.get(k),distance:apart(xy,[p.lat,p.lon]),ref:s.tripId?{trip:s.tripId,at,end:s.tripTo?.stopId||null}:null,times:[],live:!!s.realTime});if(r.times.length<12&&!r.times.includes(at))r.times.push(at);}
 return plainWays([...lines.values()].map(stops=>byNearest(stops.values())));
}
const nearOrder=(a,b)=>Math.round(a.distance/150)-Math.round(b.distance/150)||a.times[0]-b.times[0];
// The same stop from two answers. The service lists a run at only one of two stops it calls at in the same minute,
// so either answer can be missing times that the other has.
function bothAnswers(x,y){
 const times=[...x.times,...y.times.filter(t=>!x.times.some(u=>Math.abs(u-t)<=60000))].sort((a,b)=>a-b).slice(0,12),early=y.times[0]<x.times[0]-60000?y:x;
 return {...x,times,ref:early.ref,live:early.live,trips:new Set([...x.trips||[],...y.trips||[]])};
}
// A second look a bit farther out: the way back for lines seen in one direction, and every line's other stops.
export async function returns(xy,rows){
 if(!rows.length)return rows;
 // Trains are asked for on their own too: among frequent buses their way back can be hours down the list.
 const lone=oneWay(rows),more=extra=>ask('v6/stoptimes',{center:point(xy),radius:900,...extra}).then(d=>d.stopTimes||[],()=>[]);
 const train=rows.some(r=>r.kind==='rail'&&lone.has(r.line));
 const found=await Promise.all([more({n:600}),train?more({n:300,mode:'RAIL,SUBWAY,SUBURBAN,REGIONAL_RAIL,FERRY'}):[]]);
 // Both answers can list the same train, so they are put in time order and each time is counted once.
 const far=nearRows(xy,found.flat().sort((a,b)=>Date.parse(a.place.departure||0)-Date.parse(b.place.departure||0))),same=new Map(far.map(r=>[r.name+'|'+r.toward,r]));
 const merged=rows.map(r=>{const f=same.get(r.name+'|'+r.toward);if(!f)return r;const stops=new Map();
  for(const x of [r,...(r.alts||[]).map(a=>({...r,...a})),f,...f.alts.map(a=>({...f,...a}))]){const k=x.xy.join();stops.set(k,stops.has(k)?bothAnswers(stops.get(k),x):x);}
  return byNearest(stops.values());});
 return plainWays(addReturns(merged,far)).sort(nearOrder);
}
// The lines that stop at one spot. The list runs into the coming days, so it isn't empty at night or on a Sunday.
export async function linesAt(xy,rail){
 const d=await ask('v6/stoptimes',{center:point(xy),radius:rail?220:50,n:200,exactRadius:true});
 return nearRows(xy,d.stopTimes||[]).flatMap(r=>[r,...(r.alts||[]).map(a=>({...r,...a}))]).filter(r=>(r.kind==='rail')===rail).map(({name,color,dark,kind,ferry,toward,stop,xy,stopId})=>({name,color,dark,kind,ferry,toward,stop,xy,stopId}));
}
// `early` gets the first answer, before the slower question about each line's way back.
export async function nearbyLines(xy,ask_,early){
 const d=await ask('v6/stoptimes',{center:point(xy),radius:500,n:60,...ask_}),rows=nearRows(xy,d.stopTimes).sort(nearOrder);
 if(!ask_)early?.({rows:rows.map(r=>({...r})),tz:d.stopTimes?.[0]?.place.tz||null,note:''});
 return {rows:ask_?rows:await returns(xy,rows),tz:d.stopTimes?.[0]?.place.tz||null,note:''};
}
// Where a line near you goes: the next one's stops and times, from the stop you'd get on at.
// Some agencies list a bus's whole day as one trip, so this keeps only the run you'd be on.
export async function onward(r){
 const l=(await ask('v6/trip',{tripId:r.ref.trip})).legs.find(l=>l.mode!=='WALK'),all=[l.from,...(l.intermediateStops||[]),l.to],far=all.map(s=>apart(r.xy,[s.lat,s.lon])),near=Math.min(...far)+15;
 const off=s=>Math.abs(Date.parse(s.departure||s.arrival||'')-r.ref.at)||0;let on=-1;far.forEach((d,i)=>{if(d<=near&&i<all.length-1&&(on<0||off(all[i])<off(all[on])))on=i;});if(on<0)on=0;
 let end=r.ref.end?all.findIndex((s,i)=>i>on&&s.stopId===r.ref.end):-1;if(end<0)end=all.length-1;
 const stops=all.slice(on,end+1).map((s,i)=>({name:label(s.name),xy:[s.lat,s.lon],at:Date.parse((i?s.arrival||s.departure:s.departure||s.arrival)||'')||null}));
 let line=l.legGeometry?.points?decode(l.legGeometry.points,l.legGeometry.precision):null;
 if(line?.length>2){
  // Follow the stops along the line in order, so a street driven twice isn't mixed up.
  const at=[];let k=0;for(let i=0;i<=end;i++){const xy=[all[i].lat,all[i].lon],reach=i?apart(xy,[all[i-1].lat,all[i-1].lon])*1.8+900:900;let best=k,b=Infinity,gone=0;for(let q=k;q<line.length&&gone<reach;q++){const d=apart(line[q],xy);if(d<b){b=d;best=q;}if(q+1<line.length)gone+=apart(line[q],line[q+1]);}k=best;at.push(k);}
  line=at[end]-at[on]>1?line.slice(at[on],at[end]+1):null;
 }
 return {stops,line};
}
// The following departures of one line and direction at the stop shown. One request, only when its badge is tapped.
export async function atStop(r){
 const d=await ask('v6/stoptimes',{center:point(r.xy),radius:40,n:100}),seen=new Set(),out=[];
 for(const s of d.stopTimes||[]){const p=s.place,at=Date.parse(p.departure||'');if(!at||s.cancelled||p.cancelled||p.pickupType==='NOT_ALLOWED'||seen.has(at)||look(s).name!==r.name||heading(s)!==r.toward)continue;seen.add(at);out.push({at,live:!!s.realTime,track:p.track||''});}
 return out.sort((a,b)=>a.at-b.at);
}
// The next departures from the stop where a ride starts: this line first, then others that go to the same stop.
// One request when someone asks for it, and more pages only at busy stops where this line hasn't come up yet.
export async function later(l,after){
 if(l.way?.line!==undefined&&taiwan(l.from.xy))return tp.later(l,after);
 if(/^HSR \d/.test(l.name)){const d=await loadHsr(),at=n=>d.stations.findIndex(s=>place(s).name===n),a=at(l.from.name),b=at(l.to.name),v={kind:'rail',color:l.color,dark:false};
  return {times:a<0||b<0?[]:fastTrains(d,a,b,after,12).map(t=>{const x=fastLeg(d,t);return {...v,name:x.name,toward:x.toward,at:t.depart,arrive:t.arrive,live:false};}),others:[],source:'timetable'};}
 const usual=l.arrive-l.depart,q={center:point(l.from.xy),radius:60,n:40,mode:l.long?[...far].join():l.mode||'TRANSIT',time:new Date(after).toISOString(),fetchStops:true,withAlerts:false,...(l.stop?.[0]?{stopId:l.stop[0]}:{})},lines=new Map(),seen=new Set();
 const there=s=>s.stopId&&s.stopId===l.stop?.[1]||apart([s.lat,s.lon],l.to.xy)<(label(s.name)===l.to.name?400:40);let live=false;
 for(let page='',n=0;n<3;n++){
  const d=await ask('v6/stoptimes',{...q,...(page?{pageCursor:page}:{})});
  for(const s of d.stopTimes||[]){const p=s.place,at=Date.parse(p.departure||'');if(!at||at<after-20000||s.cancelled||s.tripCancelled||p.cancelled||p.pickupType==='NOT_ALLOWED'||seen.has(s.tripId+at))continue;seen.add(s.tripId+at);
   const v=look(s),mine=l.long||v.name===l.name,stop=(s.nextStops||[]).find(there),arrive=stop?Date.parse(stop.arrival||'')||null:null;
   // Without a list of stops, the same line with the same sign is taken to go there too. A line that gets there the long way round isn't offered.
   if(s.nextStops?!stop||stop.cancelled||stop.dropoffType==='NOT_ALLOWED'||arrive&&arrive-at>usual*(mine?2.2:1.5)+600000:!mine||label(s.headsign)!==l.toward)continue;
   const key=l.long?l.name:v.name;if(!lines.has(key))lines.set(key,{...v,name:key,times:[]});live||=mine&&!!s.realTime;lines.get(key).times.push({...(l.long?v:{}),at,arrive:arrive||at+usual,toward:label(s.headsign),track:p.track||'',live:!!s.realTime});}
  page=d.nextPageCursor;if(!page||!d.stopTimes?.length||(lines.get(l.name)?.times.length||0)>=5)break;
 }
 const rows=[...lines.values()].map(x=>({...x,times:x.times.sort((a,b)=>a.at-b.at)}));
 return {times:rows.find(x=>x.name===l.name)?.times||[],others:rows.filter(x=>x.name!==l.name),source:live?'some':'timetable',online:true};
}
export const findStops=async()=>[],mapData=async()=>({stops:[],lines:[]}),board=async()=>[];
