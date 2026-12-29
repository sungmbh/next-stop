// YouBike and the MRT in one trip: a ride to the station, a ride from the station, or both.
import * as tp from './tp.mjs?v=140';
import * as bikes from './bikes.mjs?v=140';
import {street} from './street.mjs?v=141';
import {metersApart as apart} from './walk.mjs?v=140';
const UNLOCK=1.5,DOCK=1,REACH=3800,COLOR='#e07a00';
const roads=new Map();
// The ride on real streets. Each pair of racks is only looked up once.
function road(p){const k=p.from.id+'>'+p.to.id;if(!roads.has(k)){if(roads.size>80)roads.clear();roads.set(k,street('BIKE',p.from.xy,p.to.xy,'tp').catch(()=>{roads.delete(k);return null;}));}return roads.get(k);}
// The best pair of racks between two spots. Without counts, every rack is taken to be fine.
function pair(near,far,live){
 let top=null;for(const s of near)for(const t of far){if(s.id===t.id||bikes.area(s.id)!==bikes.area(t.id))continue;let extra=0;
  if(live){const a=bikes.current(s.id),b=bikes.current(t.id);if(!a?.open||!b?.open||a.bikes<1||b.docks<1)continue;extra=(a.bikes<3?3:0)+(b.docks<3?3:0);}
  const walkIn=s.m*bikes.FOOT,walkOut=t.m*bikes.FOOT,ride=apart(s.xy,t.xy)*bikes.RIDE,min=walkIn+UNLOCK+ride+DOCK+walkOut;if(ride<2)continue;if(!top||min+extra<top.cost)top={from:s,to:t,walkIn,walkOut,ride,min,cost:min+extra};}
 return top;
}
const legOf=(p,start)=>{const end=s=>({name:s.name,xy:s.xy,id:s.id});return {kind:'bike',name:'YouBike',color:COLOR,dark:false,toward:'',from:end(p.from),to:end(p.to),stops:[end(p.from),end(p.to)],count:0,minutes:p.ride,meters:p.way?.meters??apart(p.from.xy,p.to.xy)*1.25,street:p.way||null,line:p.way?.points||null,depart:start,arrive:start+p.ride*60000,live:false};};
export async function mixed(a,b,now=new Date()){
 const [sa,sb,[ra,rb]]=await Promise.all([tp.stationsNear(a,REACH),tp.stationsNear(b,REACH),bikes.nearest([a,b],650,8)]);if(!sa.length||!sb.length||!ra.length&&!rb.length)return [];
 const names=[...new Map([...sa,...sb].map(s=>[s.name,s.xy]))],lists=await bikes.nearest(names.map(x=>x[1]),280,3),racks=new Map(names.map((x,i)=>[x[0],lists[i]]));
 // Cycling has to save real time over walking to the same station.
 const ways=(stations,out,live)=>{const seen=new Map(),m=new Map();for(const s of stations){if(!seen.has(s.name))seen.set(s.name,out?pair(racks.get(s.name),rb,live):pair(ra,racks.get(s.name),live));const p=seen.get(s.name);if(p&&p.min<s.walk-3)m.set(s.id,p);}return m;};
 const feet=(l,max)=>new Map(l.filter(s=>s.m<=max).map(s=>[s.id,s.walk])),footIn=feet(sa,1150),footOut=feet(sb,1050),mins=m=>new Map([...m].map(([k,p])=>[k,p.min]));
 const search=async(I,O)=>{const [i,o]=[mins(I),mins(O)],all=await Promise.all([[i,footOut,1,0],[footIn,o,0,1],[i,o,1,1]].map(async([x,y,bi,bo])=>x.size&&y.size?(await tp.trains(x,y,now)).map(t=>({t,in:bi?I.get(t.from):null,out:bo?O.get(t.to):null})):[]));
  return all.flat().sort((x,y)=>score(x)-score(y));};
 const score=x=>x.t.total+3*x.t.changes+3*(!!x.in+!!x.out);
 // First a rough pass to see which stations matter, then live counts for the racks there only.
 const rough=(await search(ways(sa,false,false),ways(sb,true,false))).slice(0,14);if(!rough.length)return [];
 const goIn=new Set(rough.filter(x=>x.in).map(x=>x.t.from)),goOut=new Set(rough.filter(x=>x.out).map(x=>x.t.to)),keepIn=sa.filter(s=>goIn.has(s.id)),keepOut=sb.filter(s=>goOut.has(s.id));
 await bikes.refresh([...ra,...rb,...[...new Set([...keepIn,...keepOut].map(s=>s.name))].flatMap(n=>racks.get(n))].map(s=>s.id));
 // One of each kind: which lines, and at which end you ride.
 const picked=[],seen=new Set();for(const x of await search(ways(keepIn,false,true),ways(keepOut,true,true))){const k=[!!x.in,x.t.lines,!!x.out].join();if(seen.has(k))continue;seen.add(k);picked.push(x);if(picked.length===3)break;}
 const whole=apart(a,b)<9000?pair(ra,rb,true)?.min??Infinity:Infinity;
 // Then the real streets, and the train that ride can actually catch.
 const done=await Promise.all(picked.map(async x=>{
  const real=async p=>{if(!p)return null;const r=await road(p);return r?{...p,way:r.way,ride:r.minutes,min:p.min-p.ride+r.minutes}:p;},[i,o]=await Promise.all([real(x.in),real(x.out)]);
  const t=(await tp.trains(new Map([[x.t.from,i?i.min:footIn.get(x.t.from)]]),new Map([[x.t.to,o?o.min:footOut.get(x.t.to)]]),now))[0];if(!t)return null;
  const v=t.view(),legs=[...v.legs],between=[0,...v.legs.slice(1).map(()=>v.transferWalk)];let walkIn=v.walkIn,walkOut=v.walkOut,walk=v.legs.length>1?v.transferWalk:0;
  if(i){walkIn=i.walkIn;legs.unshift(legOf(i,v.leaveBy+(i.walkIn+UNLOCK)*60000));between[0]=Math.max(1,i.walkOut);between.unshift(0);walk+=i.walkOut;}
  if(o){const last=v.legs.at(-1);walkOut=o.walkOut;legs.push(legOf(o,last.arrive+(o.walkIn+UNLOCK)*60000));between.push(Math.max(1,o.walkIn));walk+=o.walkIn;}
  return {...v,legs,between,walkIn,walkOut,walk:walk+walkIn+walkOut,changes:legs.length-1,bike:true,live:false};
 }));
 // Cycling the whole way is its own option, so a mix has to be quicker than that.
 return done.filter(t=>t&&(t.arrive-t.leaveBy)/60000<whole).sort((x,y)=>x.arrive-y.arrive);
}
// Only worth showing when it saves a few minutes over the ordinary trips, or takes about as long with far less walking.
export function worthIt(list,plain){
 const rides=plain.filter(t=>!t.bike),fastest=Math.min(...rides.map(t=>t.arrive)),same=rides.filter(t=>t.arrive<=fastest+240000&&!t.walkOnly),feet=Math.min(...same.map(t=>t.walk));
 return list.filter(t=>t.arrive<fastest-180000||t.arrive<=fastest+300000&&t.walk<=feet-5);
}
