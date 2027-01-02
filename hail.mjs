// Uber and transit in one trip, in the Bay Area: Uber to a BART or Caltrain station and ride from there, or ride and
// take Uber for the last part. The cheapest and the fastest are picked. No screen code here.
// Transit fares: BART's own fare service (bart-fares.json), Muni https://www.sfmta.com/notices/muni-fare-changes-effective-jan-4-2027
// and Caltrain https://www.caltrain.com/media/36271 (adult fares, checked January 2, 2027).
// Uber gives apps like this no price. The range is worked out from UberX rate figures that other sites publish:
// https://getridewise.com/us/california/san-francisco and https://calculatetaxifare.com/uber-fare-calculator/san-francisco/
import {metersApart as apart} from './walk.mjs?v=140';
const WAIT=5,SFO=[37.605,37.640,-122.405,-122.365];
const atSfo=([a,o])=>a>SFO[0]&&a<SFO[1]&&o>SFO[2]&&o<SFO[3];
export function uberPrice(a,b,meters,minutes){
 const mi=meters/1609.344,fee=atSfo(a)||atSfo(b)?6:0;
 return {low:Math.round(Math.max(7.5,2.2+1.55*mi+.3*minutes+2.45)+fee),high:Math.round(Math.max(8.6,2.2+1.54*mi+.35*minutes+3.55)+fee)};
}
let fares=null;
export const loadFares=()=>fares||=fetch('/bart-fares.json?v=1').then(r=>r.ok?r.json():Promise.reject()).catch(()=>{fares=null;return null;});
const bartFare=(d,a,b)=>{const at=xy=>{let best=-1,m=700;d.stations.forEach(([,y,x],i)=>{const n=apart([y,x],xy);if(n<m){m=n;best=i;}});return best;},i=at(a),j=at(b);return i<0||j<0||i===j?null:d.fares[Math.min(i,j)][Math.abs(i-j)-1]/100;};
const ZONES=[['south san francisco','san bruno','san francisco','22nd street','bayshore'],['millbrae','broadway','burlingame','san mateo','hayward park','hillsdale','belmont','san carlos','redwood city'],['menlo park','palo alto','stanford','california av','san antonio','mountain view','sunnyvale'],['lawrence','santa clara','college park','diridon','tamien'],['capitol','blossom hill'],['morgan hill','san martin','gilroy']];
const zone=name=>ZONES.findIndex(z=>z.some(s=>name.toLowerCase().includes(s)));
const CALTRAIN=[4,6.5,9,11.5,14,16.5];
// Live trips don't say who runs a bus. A Muni-style line name with both stops inside San Francisco is Muni.
const inCity=([a,o])=>a>37.705&&a<37.835&&o>-122.52&&o<-122.355;
const muni=l=>!/cable|california st|powell/i.test(l.name)&&/^(\d{1,2}[A-Z]{0,2}|[FJKLMNT]([ -].*)?)$/.test(l.name)&&inCity(l.from.xy)&&inCity(l.to.xy);
const agency=l=>/^BART\b/.test(l.name)?'BART':/^Caltrain\b/.test(l.name)?'Caltrain':muni(l)?'Muni':null;
// What the transit part costs, by operator. null when any ride's fare isn't known.
export function fare(legs,d){
 const parts=[];
 for(let i=0;i<legs.length;i++){const who=agency(legs[i]);if(!who)return null;let j=i;while(who!=='Muni'&&legs[j+1]&&agency(legs[j+1])===who)j++;
  let cost=null;
  if(who==='Muni'){if(!parts.some(p=>p.who==='Muni'))parts.push({who,cost:3});continue;}
  if(who==='BART')cost=d?bartFare(d,legs[i].from.xy,legs[j].to.xy):null;else{const a=zone(legs[i].from.name),b=zone(legs[j].to.name);if(a>=0&&b>=0)cost=CALTRAIN[Math.abs(a-b)];}
  if(cost===null)return null;parts.push({who,cost});i=j;}
 return {parts,total:parts.reduce((s,p)=>s+p.cost,0)};
}
// The stations worth an Uber ride from here: the closest few, with at least one of each railway.
export function hubs(stations,xy,n){
 const near=stations.map(s=>({...s,m:apart(s.xy,xy)})).filter(s=>s.m>700&&s.m<16000).sort((a,b)=>a.m-b.m),list=near.slice(0,n);
 for(const p of ['BA','CT']){const s=near.find(s=>s.provider===p);if(s&&!list.some(o=>o.provider===p))list.push(s);}
 return list;
}
const station=s=>/BART|Caltrain/i.test(s.name)?s.name:s.name+(s.provider==='BA'?' BART':' Caltrain');
// One transit trip with an Uber ride before it (start) or after it. Times in ms, ride minutes include the wait.
function join(t,ride,start,price,hub,paid,from,to){
 const car={taxi:true,points:ride.points},min=ride.minutes+WAIT,walks=[...Array(t.legs.length+1)].map((_,i)=>i===(start?0:t.legs.length)?car:t.walks?.[i]||null),between=t.legs.map((_,i)=>i?t.between?.[i]??t.transferWalk??0:0);
 const own=start?t.walkIn:t.walkOut,walk=Math.max(0,(t.walk||0)-(own||0)),first=t.legs[0],last=t.legs.at(-1);
 const out={...t,walks,walk,between:t.legs.map((_,i)=>between[i]),flex:false,walkOnly:false};
 if(start){out.walkIn=out.taxiIn=min;out.taxiOut=0;out.leaveBy=first.depart-(min+2)*60000;}
 else{out.walkOut=out.taxiOut=min;out.taxiIn=0;out.arrive=last.arrive+min*60000;}
 out.hail={start,hub,price,paid,ride:min,meters:ride.meters,from,to,low:price.low+(paid?.total||0),high:price.high+(paid?.total||0)};
 return out;
}
const span=(t,now)=>t.arrive-now;
// The free map service sometimes turns a request away when several arrive together. Ask again after a pause.
const again=async(get,waits=[1500,4000])=>{try{return await get();}catch(e){if(!waits.length)throw e;await new Promise(r=>setTimeout(r,waits[0]));return again(get,waits.slice(1));}};
// drive(a,b) gives {minutes,meters,points}. plan(a,b,at) gives transit trips leaving a at the time `at`.
export async function options({a,b,now,stations,drive,plan,names}){
 const [d,direct]=await Promise.all([loadFares(),again(()=>drive(a,b))]);if(!direct)return null;
 const asks=[...hubs(stations,a,2).map(s=>[s,true]),...hubs(stations,b,1).map(s=>[s,false])];
 const rides=[],ask=([s,start])=>again(()=>start?drive(a,s.xy):drive(s.xy,b)).catch(()=>null);
 for(let n=0;n<asks.length;n+=2)rides.push(...await Promise.all(asks.slice(n,n+2).map(ask)));
 const one=async([s,start],n)=>{
  const ride=rides[n];
  // A ride that covers most of the way is just an Uber trip.
  if(!ride||ride.meters>direct.meters*.75)return [];
  const at=start?now+(ride.minutes+WAIT+1)*60000:now,got=await again(()=>plan(start?s.xy:a,start?b:s.xy,at)).catch(()=>[]);
  const hub=station(s),price=uberPrice(start?a:s.xy,start?s.xy:b,ride.meters,ride.minutes);
  return got.filter(t=>t.legs?.length&&!t.walkOnly&&!t.taxiIn&&!t.taxiOut&&(start?t.walkIn<=7&&t.legs[0].depart>=at-60000:t.walkOut<=7&&t.legs[0].depart-t.walkIn*60000>=now-60000))
   .map(t=>join(t,ride,start,price,hub,fare(t.legs,d),start?names[0]:hub,start?hub:names[1]));
 };
 // Two trips are looked up at a time, to go easy on the free trip service.
 const all=[];for(let n=0;n<asks.length;n+=2)all.push(...(await Promise.all(asks.slice(n,n+2).map((x,i)=>one(x,n+i)))).flat());
 const mid=t=>(t.hail.low+t.hail.high)/2,priced=all.filter(t=>t.hail.paid);
 const cheapest=priced.sort((x,y)=>mid(x)-mid(y)||span(x,now)-span(y,now)||x.legs.length-y.legs.length)[0]||null;
 const fastest=[...all].sort((x,y)=>span(x,now)-span(y,now)||x.legs.length-y.legs.length||mid(x)-mid(y))[0]||null;
 const uber={minutes:direct.minutes+WAIT,meters:direct.meters,price:uberPrice(a,b,direct.meters,direct.minutes)};
 return {cheapest,fastest,uber,fares:d};
}
