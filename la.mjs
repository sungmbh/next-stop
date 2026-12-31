// Los Angeles engine: the worldwide planner (live where the operator sends live data), plus the
// operators it lacks from their published timetables.
import * as globe from './globe.mjs?v=147';
import * as local from './local.mjs?v=147';
import {latest} from './arrive.mjs?v=1';
import {withFerries} from './ferries.mjs?v=1';
export const mapData=()=>withFerries(globe.mapData());
export const findStops=globe.findStops,board=globe.board;
export async function nearbyLines(xy,_,early){
 const [far,near]=await Promise.all([globe.nearbyLines(xy,null,early).catch(e=>e),local.nearbyLines(xy).catch(()=>({rows:[],operators:[]}))]);
 if(far instanceof Error&&!near.rows.length)throw far;
 const rows=[...(far.rows||[]),...near.rows].sort((a,b)=>Math.round(a.distance/150)-Math.round(b.distance/150)||a.times[0]-b.times[0]);
 return {rows,tz:'America/Los_Angeles',note:[far instanceof Error?'Live departures couldn’t load.':'',near.operators.length?'Published timetable, not live: '+near.operators.join(', ')+'.':''].filter(Boolean).join(' ')};
}
export const onward=r=>r.ref.local?local.onward(r):globe.onward(r);
export const later=(l,after)=>l.way?.local?local.later(l,after):globe.later(l,after);
const both=async(far,near,now)=>{
 [far,near]=await Promise.all([far.catch(e=>e),near.catch(()=>[])]);
 if(far instanceof Error){if(!near.length)throw far;return {now,trips:near,untimed:[],tz:'America/Los_Angeles',note:'Only published bus timetables loaded just now.'};}
 return {...far,trips:[...far.trips,...near]};
};
export const plan=(from,to,modes,when=null)=>both(globe.plan(from,to,modes,when),local.plan(from,to,modes,when),when||Date.now());
export const planBy=(from,to,modes,target)=>both(globe.planBy(from,to,modes,target),latest(at=>local.plan(from,to,modes,at),target),Date.now());
