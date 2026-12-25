// Los Angeles engine: the worldwide planner (live where the operator sends live data), plus the
// operators it lacks from their published timetables.
import * as globe from './globe.mjs?v=49';
import * as local from './local.mjs?v=1';
export const findStops=globe.findStops,mapData=globe.mapData,board=globe.board;
export async function nearbyLines(xy){
 const [far,near]=await Promise.all([globe.nearbyLines(xy).catch(e=>e),local.nearbyLines(xy).catch(()=>({rows:[],operators:[]}))]);
 if(far instanceof Error&&!near.rows.length)throw far;
 const rows=[...(far.rows||[]),...near.rows].sort((a,b)=>Math.round(a.distance/150)-Math.round(b.distance/150)||a.times[0]-b.times[0]);
 return {rows,tz:'America/Los_Angeles',note:[far instanceof Error?'Live departures couldn’t load.':'',near.operators.length?'Published timetable, not live: '+near.operators.join(', ')+'.':''].filter(Boolean).join(' ')};
}
export const onward=r=>r.ref.local?local.onward(r):globe.onward(r);
export const later=(l,after)=>l.way?.local?local.later(l,after):globe.later(l,after);
export async function plan(from,to,modes,when=null){
 const [far,near]=await Promise.all([globe.plan(from,to,modes,when).catch(e=>e),local.plan(from,to,modes,when).catch(()=>[])]);
 if(far instanceof Error){if(!near.length)throw far;return {now:when||Date.now(),trips:near,untimed:[],tz:'America/Los_Angeles',note:'Only published bus timetables loaded just now.'};}
 return {...far,trips:[...far.trips,...near]};
}
