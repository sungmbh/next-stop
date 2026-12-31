// Bay Area engine: live departures and trips for every operator from the worldwide planner, with the
// timetables built into the app (Muni, BART, Caltrain) for the map, station lists and when that can't load.
import * as globe from './globe.mjs?v=145';
import * as sf from './sf.mjs?v=142';
import {latestPlan} from './arrive.mjs?v=1';
import {predictions,feedTrip,feedStop} from './live.mjs?v=4';
export const indexes=sf.indexes,findStops=sf.findStops,board=sf.board,linesAt=sf.linesAt,nextRuns=sf.nextRuns,everyLine=sf.everyLine,timetableEnds=sf.timetableEnds,traced=sf.traced,allStops=sf.allStops,stopTimes=sf.stopTimes,directions=sf.directions;
import {withFerries} from './ferries.mjs?v=1';
export const mapData=()=>withFerries(sf.mapData());
// The trip service's answer for a stop can leave out runs (see bothAnswers() in globe.mjs). For Muni, BART and Caltrain
// each stop shown gets its own times, so this also brings them up to date without asking the trip service again.
export async function retime(rows){
 const asks=[];
 for(const r of rows){const names=new Map();let provider=null;for(const id of r.trips||[]){const n=feedTrip(id);if(!n)continue;provider=n[0];names.set(n[1],id);}
  if(provider)for(const x of [r,...r.alts||[]]){const stop=feedStop(x.at);if(stop)asks.push({x,names,provider,stop,trips:[...names.keys()]});}}
 const got=await sf.departures(asks).catch(()=>[]);
 asks.forEach(({x,names},i)=>{const t=got[i];if(!t)return;x.times=[...new Set(t.map(d=>d.at))].slice(0,12);x.live=t[0].live;x.liveTimes=t.filter(d=>d.live).map(d=>d.at);if(x.ref)x.ref={...x.ref,trip:names.get(t[0].trip),at:t[0].at};});
 return rows;
}
// Two questions, so that frequent city buses don't push trains and ferries off the list.
export async function nearbyLines(xy){
 try{
  const [all,rail]=await Promise.all([globe.nearbyLines(xy,{n:120}),globe.nearbyLines(xy,{n:30,radius:900,mode:'RAIL,SUBWAY,SUBURBAN,REGIONAL_RAIL,FERRY'}).catch(()=>({rows:[]}))]);
  const rows=new Map();for(const r of [...all.rows,...rail.rows]){const k=r.name+'|'+r.toward;if(!rows.has(k)||rows.get(k).distance>r.distance)rows.set(k,r);}
  if(!rows.size)return sf.nearbyLines(xy);
  return {rows:(await retime(await globe.returns(xy,[...rows.values()]))).sort((a,b)=>Math.round(a.distance/150)-Math.round(b.distance/150)||a.times[0]-b.times[0]),tz:'America/Los_Angeles',note:'',online:true};
 }catch{const r=await sf.nearbyLines(xy);return {...r,note:'Live departures couldn’t load. These are Muni, BART and Caltrain timetable times.'};}
}
export const onward=r=>r.ref.provider?sf.onward(r):globe.onward(r);
export const later=(l,after)=>l.way?.ids?sf.later(l,after):globe.later(l,after);
export async function plan(from,to,modes,when=null){
 // Live predictions only reach about 90 minutes ahead.
 if((!when||when-Date.now()<54e5)&&await predictions()){
  const [own,far]=await Promise.all([sf.plan(from,to,modes,when).catch(()=>null),globe.plan(from,to,modes,when).catch(()=>null)]);
  // The app's own router runs on the live feed for Muni, BART and Caltrain; the trip service covers the rest.
  if(own?.trips.length)return far?.trips.length?{...far,trips:[...own.trips,...far.trips],wide:true}:own;
  if(far?.trips.length)return {...far,wide:true};
 }
 const far=await globe.plan(from,to,modes,when).catch(()=>null);
 if(far?.trips.length)return {...far,wide:true};
 return sf.plan(from,to,modes,when);
}
export async function planBy(from,to,modes,target){
 const far=await globe.planBy(from,to,modes,target).catch(()=>null);
 if(far?.trips.length)return {...far,wide:true};
 return latestPlan(at=>sf.plan(from,to,modes,at),target);
}
