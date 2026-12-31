// The one source of walking times, so every screen says the same. Where the phone has a street map, the walk is worked
// out on it, sidewalks and stairs included. It keeps to paths the trip service can miss on hills, where the service sends
// you the long way round. Elsewhere, or if the map has no way there, the trip service is asked.
import {ask} from './globe.mjs?v=146';
import {metersApart} from './walk.mjs?v=140';
const known=new Map(),spot=p=>p[0].toFixed(5)+';'+p[1].toFixed(5),key=(a,b)=>a[0].toFixed(4)+';'+a[1].toFixed(4)+'>'+spot(b),seen=new Map();
// A few steps don't change a walk, so an answer for a point within 25 m still counts while a new one is on its way.
// A number is seconds, null means there is no walking route, undefined means not worked out yet.
export function footSeconds(from,to){
 if(!from)return undefined;const exact=known.get(key(from,to));if(exact!==undefined)return exact;
 return seen.get(spot(to))?.find(o=>metersApart(o.from,from)<25)?.seconds;
}
function keep(from,to,seconds){known.set(key(from,to),seconds);const k=spot(to);seen.set(k,[{from:[...from],seconds},...(seen.get(k)||[])].slice(0,6));}
let streets=null;
export const useStreets=walk=>{streets=walk;};
async function fetchWalks(from,points){
 const want=[...new Map(points.filter(p=>!known.has(key(from,p))&&metersApart(from,p)<2500).map(p=>[spot(p),p])).values()];
 const rest=[];let n=0;
 for(const p of want){let s=null;try{s=await streets?.(from,p)??null;}catch{}if(s===null)rest.push(p);else keep(from,p,s);if(++n%8===0)await new Promise(done=>setTimeout(done));}
 for(let i=0;i<rest.length;i+=100){const part=rest.slice(i,i+100),got=await ask('v1/one-to-many',{one:spot(from),many:part.map(spot).join(','),mode:'WALK',max:3600,maxMatchingDistance:150,arriveBy:false});part.forEach((p,n)=>keep(from,p,got[n]?.duration>=0?got[n].duration:null));}
}
// Never holds a screen back for long.
export const askWalks=(from,points)=>Promise.race([fetchWalks(from,points).catch(()=>{}),new Promise(done=>setTimeout(done,4000))]);
// Screens ask for whatever they're missing. Those questions go out together, and the screen is drawn again when answered.
let waiting=null,redraw=()=>{};
const asked=new Set(),failed=new Map();
export const onWalks=draw=>{redraw=draw;};
// While the first departures are up and their walking times are already on the way, screens don't ask a second time.
let held=false,refused=false;
export function holdWalks(on){held=on;if(!on&&refused){refused=false;redraw();}}
export function walkSoon(from,to){
 if(held){refused=true;return;}
 if(!from||footSeconds(from,to)!==undefined||metersApart(from,to)>=2500)return;const k=key(from,to);
 if(asked.has(k)||Date.now()-(failed.get(k)||0)<30000)return;
 if(!waiting){const batch=waiting={from:[...from],asks:[]};setTimeout(async()=>{waiting=null;let ok=true;try{await fetchWalks(batch.from,batch.asks.map(a=>a.to));}catch{ok=false;}
  for(const a of batch.asks){asked.delete(a.k);if(!ok)failed.set(a.k,Date.now());}redraw();},30);}
 // One question is asked from one place. Anything asked from elsewhere goes in the next one.
 if(metersApart(waiting.from,from)>25)return;asked.add(k);waiting.asks.push({k,to});
}
// No walking time to be had: the service didn't answer, or it knows no route.
export const walkUnknown=(from,to)=>footSeconds(from,to)===null||footSeconds(from,to)===undefined&&failed.has(key(from,to));
// Each row gets its walking time, and moves to another of its line's stops if that one is quicker to reach.
export async function timeRows(from,rows){
 await askWalks(from,rows.flatMap(r=>[r.xy,...(r.alts||[]).map(a=>a.xy)]));
 return rows.map(r=>{let best=r,time=footSeconds(from,r.xy);for(const a of r.alts||[]){const s=footSeconds(from,a.xy);if(typeof s==='number'&&(typeof time!=='number'||s<time-30)){best=a;time=s;}}return {...r,...best,alts:r.alts,foot:time};});
}
