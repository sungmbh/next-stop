// Muni, BART and Caltrain live predictions, and how they replace timetable times. No screen code here.
let held=null,asked=0,job=null;
// The relay's answer, or null when there is none or it's too old to trust.
export async function predictions(now=Date.now()){
 if(now-asked>25000){asked=now;job=fetch('/api/rt',{cache:'no-store',signal:AbortSignal.timeout(8000)}).then(r=>r.ok?r.json():null).then(d=>{held=d?.at?d:null;}).catch(()=>{});}
 await job;return held&&now/1000-held.at<240?held:null;
}
// How old the feed's own times are, in seconds, or null when none are in use.
export const feedAt=(now=Date.now())=>held&&now/1000-held.at<240?held.at*1000:null;
// A run that's due soon on a line the feed is following, but that the feed doesn't list, isn't coming:
// the agency's own stop signs don't show it either. Further ahead, runs may just not be listed yet.
export const SOON=1800;
// One trip's live times by position in its stop list, or null when it has no prediction.
// A stop behind the vehicle gets null: it has left. A stop ahead without its own prediction keeps the last delay.
// sched(i,k) is the timetable time (k 0 arrival, 1 departure) on the service day being looked at.
export function liveTimes(updates,stopIds,seqs,sched){
 const own=new Map();
 for(const [seq,stop,arr,dep] of updates){if(!arr&&!dep)continue;let i=seq?seqs.indexOf(seq):-1;if(i<0||stopIds[i]!==stop)i=stopIds.indexOf(stop);if(i>=0)own.set(i,[arr||dep,dep||arr]);}
 if(!own.size)return null;
 const first=Math.min(...own.keys()),[a,d]=own.get(first),s=sched(first,a?0:1);
 // A prediction hours away from the timetable belongs to another day's run.
 if((a||d)&&Number.isFinite(s)&&Math.abs((a||d)-s)>5400)return null;
 let delay=0;
 return stopIds.map((_,i)=>{
  if(i<first)return null;const e=own.get(i);
  if(e){if(e[0]<0)return null;const t=sched(i,1);if(Number.isFinite(t))delay=e[1]-t;return e;}
  const x=sched(i,0),y=sched(i,1);return [Number.isFinite(x)?x+delay:null,Number.isFinite(y)?y+delay:null];
 });
}

// The trip service names a Bay Area trip "..._us-ca-SF-bayarea_AC:9529010" or "..._us-ca-SFMTA_12110376", and its
// stops the same way. These give the names the live feed uses.
const tripOf=id=>{const m=/us-ca-SF-bayarea_([A-Z0-9]{2}):(.+)$/.exec(id||'')||/us-ca-(SFMTA)_(.+)$/.exec(id||'');return m&&[m[1]==='SFMTA'?'SF':m[1],m[2]];};
export const feedTrip=id=>tripOf(id),feedStop=id=>stopOf(id);
const stopOf=id=>/us-ca-(?:SF-bayarea|SFMTA)_(.+)$/.exec(id||'')?.[1];
// These agencies list every stop still ahead, so a stop that's missing has been passed.
const whole=new Set(['SF','AC','SC','SM','BA','CT']);
const iso=s=>new Date(s*1000).toISOString();
// What the live feed says about one trip at these stops, in riding order. null: nothing to say.
function at(rt,tripId,stopIds,due){
 const name=tripOf(tripId);if(!name)return null;const updates=rt.trips[name[0]]?.[name[1]];
 if(updates===0)return {cancelled:true};if(!updates?.length)return null;
 // Loops call at the same stop twice, so stops are matched in riding order, starting at the call nearest the timetable.
 let from=-1,best=Infinity;updates.forEach(([,stop,arr,dep],i)=>{if(stop!==stopOf(stopIds[0]))return;const off=Math.abs((dep||arr)-(due||0));if(off<best){best=off;from=i;}});
 let last=from;const times=stopIds.map((id,n)=>{const i=n?updates.findIndex((u,k)=>k>last&&u[1]===stopOf(id)):from;if(i<0)return null;last=i;const [,,arr,dep]=updates[i];return arr||dep?[arr||dep,dep||arr]:null;});
 const some=times.some(Boolean),passed=!times[0]&&(some||whole.has(name[0]));
 // A stop the vehicle will skip can't be used to get on or off.
 return {times,passed,cancelled:times[0]?.[0]<0||times.at(-1)?.[0]<0};
}
const set=(o,key,t)=>{if(t)o[key]=iso(t);};
function missing(rt,tripId,route,due){
 const name=tripOf(tripId);return !!name&&whole.has(name[0])&&rt.trips[name[0]]?.[name[1]]===undefined&&!!rt.routes?.[name[0]]?.[route]&&Date.parse(due)<Date.now()+SOON*1000;
}
function fixLeg(l,rt){
 if(!l.tripId)return;if(missing(rt,l.tripId,l.routeShortName,l.scheduledStartTime)){l.cancelled=true;return;}const stops=[l.from,...(l.intermediateStops||[]),l.to],got=at(rt,l.tripId,stops.map(s=>s.stopId));if(!got)return;
 if(got.cancelled||got.passed){l.cancelled=true;return;}
 const last=stops.length-1;if(!got.times[0]||!got.times[last])return;
 // A stop in between without its own prediction keeps the delay of the one before it.
 let delay=0;
 stops.forEach((s,i)=>{const t=got.times[i]?.[0]>0?got.times[i]:null,due=Date.parse((i?s.scheduledArrival:s.scheduledDeparture)||s.scheduledDeparture||s.scheduledArrival||(i?l.scheduledEndTime:l.scheduledStartTime))/1000;
  if(t){if(due)delay=t[i?0:1]-due;set(s,'arrival',t[0]);set(s,'departure',t[1]);}else if(due){set(s,'arrival',due+delay);set(s,'departure',due+delay);}});
 l.startTime=iso(got.times[0][1]);l.endTime=iso(got.times[last][0]);l.duration=got.times[last][0]-got.times[0][1];l.realTime=true;l.fromFeed=true;
}
// An itinerary whose times changed must still connect: each ride has to leave after the one before it gets in.
function fixItinerary(it,rt){
 it.legs.forEach(l=>{if(l.mode!=='WALK'&&l.mode!=='CAR')fixLeg(l,rt);});
 if(!it.legs.some(l=>l.fromFeed))return;
 let ready=null,walked=0,before=0;const rides=[];
 for(const l of it.legs){if(l.mode==='WALK'||l.mode==='CAR'){walked+=l.duration;continue;}
  const start=Date.parse(l.startTime);if(ready!==null&&start<ready+walked*1000-45000)it.missed=true;if(!rides.length)before=walked;rides.push(l);ready=Date.parse(l.endTime);walked=0;}
 if(!rides.length)return;it.startTime=new Date(Date.parse(rides[0].startTime)-before*1000).toISOString();it.endTime=new Date(ready+walked*1000).toISOString();
}
// Puts the live feed's times into an answer from the trip service, before anything reads it.
export function fix(data,rt){
 if(!rt||!data)return data;
 if(data.itineraries){data.itineraries.forEach(it=>fixItinerary(it,rt));data.itineraries=data.itineraries.filter(it=>!it.missed);}
 else if(data.legs)data.legs.forEach(l=>{if(l.mode!=='WALK'&&!l.cancelled){const c=l.cancelled;fixLeg(l,rt);l.cancelled=c;}});
 for(const s of data.stopTimes||[]){
  if(missing(rt,s.tripId,s.routeShortName,s.place?.scheduledDeparture)){s.cancelled=true;continue;}
  const next=s.nextStops||[],got=at(rt,s.tripId,[s.place?.stopId,...next.map(n=>n.stopId)],Date.parse(s.place?.scheduledDeparture)/1000);if(!got)continue;
  if(got.cancelled||got.passed){s.cancelled=true;continue;}
  if(got.times[0]?.[0]>0){set(s.place,'departure',got.times[0][1]);set(s.place,'arrival',got.times[0][0]);s.realTime=true;}
  next.forEach((n,i)=>{const t=got.times[i+1];if(t?.[0]>0){set(n,'arrival',t[0]);set(n,'departure',t[1]);}});
 }
 return data;
}
