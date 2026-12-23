// YouBike stations with the bikes and empty docks they have right now, from Taipei City's open data.
import {metersApart as apart} from './walk.mjs?v=26';
const FEED='https://tcgbusfs.blob.core.windows.net/dotapp/youbike/v2/youbike_immediate.json';
let list=null,at=0,busy=null;
const clean=s=>String(s||'').replace(/^YouBike\s*2\.0E?_/i,'').replace(/，\s*/g,', ').trim();
export function read(rows){
 return rows.map(s=>({id:String(s.sno),name:clean(s.snaen)||clean(s.sna),sign:clean(s.sna),xy:[+(s.latitude??s.lat),+(s.longitude??s.lng)],bikes:+(s.available_rent_bikes??s.sbi),docks:+(s.available_return_bikes??s.bemp),open:String(s.act??1)==='1'}))
  .filter(s=>s.open&&s.xy.every(Number.isFinite)&&s.xy[0]>20&&Number.isFinite(s.bikes)&&Number.isFinite(s.docks));
}
export const age=()=>Date.now()-at;
// max: how old the counts may be, in milliseconds.
export function stations(max=60000){
 if(list&&age()<max)return Promise.resolve(list);
 return busy||=fetch(FEED,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(15000)}).then(r=>{if(!r.ok)throw Error('YouBike '+r.status);return r.json();}).then(d=>{const got=read(Array.isArray(d)?d:d.data||[]);if(!got.length)throw Error('YouBike empty');list=got;at=Date.now();return got;}).finally(()=>{busy=null;});
}
export const current=id=>list?.find(s=>s.id===id)||null;
export const near=(all,xy,max=700)=>all.map(s=>({...s,m:apart(s.xy,xy)})).filter(s=>s.m<=max).sort((a,b)=>a.m-b.m);
const FOOT=1.24/74,RIDE=1.25/230;
// The quickest pair of stations: one with a bike near the start, one with an empty dock near the end.
export function best(all,a,b,reach=1200){
 const go=near(all,a,reach).filter(s=>s.bikes>0).slice(0,10),end=near(all,b,reach).filter(s=>s.docks>0).slice(0,10);let top=null;
 // The last bike or dock may be gone on arrival, so a fuller station wins when it's nearly as quick.
 for(const s of go)for(const t of end){if(s.id===t.id)continue;const walkIn=s.m*FOOT,walkOut=t.m*FOOT,ride=apart(s.xy,t.xy)*RIDE+1.5,min=walkIn+ride+walkOut,cost=min+(s.bikes<3?3:0)+(t.docks<3?3:0);if(!top||cost<top.cost)top={from:s,to:t,walkIn,walkOut,ride,min,cost};}
 return top;
}
