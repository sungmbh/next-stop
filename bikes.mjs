// YouBike stations across Taiwan (from a list kept in the app) with the bikes and empty docks they have right now.
// Counts come from YouBike's own service, which only gets the station numbers. If it fails, Taipei City's open data is the backup.
import {metersApart as apart} from './walk.mjs?v=110';
const LIVE='https://apis.youbike.com.tw/tw2/parkingInfo',FEED='https://tcgbusfs.blob.core.windows.net/dotapp/youbike/v2/youbike_immediate.json',PAGE=20,OLD=60000;
let places=null;const counts=new Map();
const load=()=>places||=fetch('/poi-bikes.bin?v=1').then(r=>{if(!r.ok)throw Error('Stations unavailable');return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();}).then(d=>new Map(d.stations.map(([id,name,sign,la,lo])=>[id,{id,name,sign,xy:[la/1e5,lo/1e5]}]))).catch(e=>{places=null;throw e;});
let known=new Map();
async function ask(ids){
 const r=await fetch(LIVE,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({station_no:ids}),cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('YouBike '+r.status);
 const list=(await r.json())?.retVal?.data;if(!Array.isArray(list)||!list.length)throw Error('YouBike empty');
 for(const s of list){const bikes=+s.available_spaces,docks=+s.empty_spaces;if(Number.isFinite(bikes)&&Number.isFinite(docks))counts.set(String(s.station_no),{bikes,docks,electric:+s.available_spaces_detail?.eyb||0,open:+s.status===1,at:Date.now()});}
}
async function backup(){
 const r=await fetch(FEED,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('YouBike '+r.status);
 for(const s of await r.json()){const bikes=+s.available_rent_bikes,docks=+s.available_return_bikes;if(Number.isFinite(bikes)&&Number.isFinite(docks))counts.set(String(s.sno),{bikes,docks,electric:0,open:String(s.act)==='1',at:Date.now()});}
}
const stale=(id,max)=>Date.now()-(counts.get(id)?.at||0)>max;
// Gets new counts for these stations, unless the ones here are recent enough.
export async function refresh(ids,max=OLD){
 const want=[...new Set(ids)].filter(id=>stale(id,max));if(!want.length)return;
 const parts=[];for(let i=0;i<want.length;i+=PAGE)parts.push(want.slice(i,i+PAGE));
 try{await Promise.all(parts.map(ask));}catch(e){if(!want.some(id=>id.startsWith('5001')))throw e;await backup();}
}
export const isOld=(ids,max=OLD)=>ids.some(id=>stale(id,max));
export const current=id=>{const s=known.get(id),c=counts.get(id);return s&&c?{...s,...c}:null;};
// The stations nearest to each of these spots, without counts.
export async function nearest(spots,reach,each=10){known=await load();const all=[...known.values()];return spots.map(xy=>all.map(s=>({...s,m:apart(s.xy,xy)})).filter(s=>s.m<=reach).sort((a,b)=>a.m-b.m).slice(0,each));}
// The same, only open ones, with live counts.
export async function around(spots,reach,each=10){
 const near=await nearest(spots,reach,each);
 await refresh(near.flat().map(s=>s.id));return near.map(l=>l.map(s=>({...s,...counts.get(s.id)})).filter(s=>s.open));
}
export const FOOT=1.24/74,RIDE=1.25/230;
// Each area has its own fleet. Taipei and New Taipei work as one.
export const area=id=>id.slice(0,4).replace('5002','5001');
// The quickest pair of stations: one with a bike near the start, one with an empty dock near the end.
export async function best(a,b,reach=1200){
 const [go,end]=await around([a,b],reach);let top=null;
 // The last bike or dock may be gone on arrival, so a fuller station wins when it's nearly as quick.
 for(const s of go)for(const t of end){if(s.id===t.id||s.bikes<1||t.docks<1)continue;const walkIn=s.m*FOOT,walkOut=t.m*FOOT,ride=apart(s.xy,t.xy)*RIDE+1.5,min=walkIn+ride+walkOut,cost=min+(s.bikes<3?3:0)+(t.docks<3?3:0);if(!top||cost<top.cost)top={from:s,to:t,walkIn,walkOut,ride,min,cost};}
 return top;
}
