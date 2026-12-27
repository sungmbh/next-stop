import {liveTimes,SOON} from './live.mjs?v=4';
// The lines the live feed is following right now.
const followed=new WeakMap();
function tracked(index,rt){let set=followed.get(rt);if(!set)followed.set(rt,set=new Set(Object.keys(rt).map(id=>index.patterns[index.tripIndex[id]?.[0]]?.[0])));return set;}
const tz='America/Los_Angeles';const part=new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
const weekdays=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
const parse=t=>Object.fromEntries(part.formatToParts(new Date(t*1000)).map(x=>[x.type,Number(x.value)]));
const epoch=(y,m,d,h=0,mm=0,ss=0)=>Date.UTC(y,m-1,d,h,mm,ss)/1000;
const key=d=>String(d.getUTCFullYear())+String(d.getUTCMonth()+1).padStart(2,'0')+String(d.getUTCDate()).padStart(2,'0');
export function serviceDays(t){const a=parse(t);return [-1,0,1].map(off=>{const d=new Date((epoch(a.year,a.month,a.day)+off*86400)*1000),y=d.getUTCFullYear(),m=d.getUTCMonth()+1,j=d.getUTCDate();const noon=epoch(y,m,j,12),local=parse(noon),adjust=noon-epoch(local.year,local.month,local.day,local.hour,local.minute,local.second);return {date:key(d),weekday:weekdays[d.getUTCDay()],base:noon+adjust-43200};});}
export function runs(index,id,d){const ex=index.exceptions?.[id]?.[d.date];if(ex!==undefined)return ex===1;const row=index.calendar?.[id];return Boolean(row&&row[1]<=d.date&&row[2]>=d.date&&row[0][d.weekday]);}
// The times of one trip on one service day: live ones where the vehicle has a prediction, else the timetable.
export function tripTimes(index,id,day,rt,keep){
 const [p,,seq,first,offset]=index.tripIndex[id],pat=index.patterns[p],base=day.base+first;
 const sched=(i,k)=>offset[i*2+k]===null?NaN:base+offset[i*2+k],updates=rt?.[id];
 if(updates===0)return null;
 const live=updates&&liveTimes(updates,pat[3].map(x=>x[0]),seq,sched);
 // On a followed line, a run without a prediction that should be here soon isn't running.
 const unlisted=!live&&rt&&tracked(index,rt).has(pat[0]),until=Date.now()/1000+SOON;
 // keep: the lists still show those runs, marked as scheduled and not tracked.
 return {pat,seq,live:!!live,untracked:!!unlisted,at:live?(i,k)=>live[i]?.[k]??NaN:unlisted&&!keep?(i,k)=>sched(i,k)<until?NaN:sched(i,k):sched};
}
export function timetableFeed(index,now,rt){const entries=[], days=serviceDays(now);
 for(const [id,[p,service,seq,first,offset]] of Object.entries(index.tripIndex)){
  if(!Number.isFinite(first)||!offset||!index.patterns[p])continue;
  for(const d of days){if(!runs(index,service,d))continue;const start=d.base+first,end=start+Math.max(offset.at(-1)??0,offset.at(-2)??0);
   // A late vehicle is still coming after its timetable time, so look further when it has a prediction.
   const slack=rt?.[id]!==undefined?3600:0;if(start>now+5400+slack||end<now-slack)continue;
   const t=tripTimes(index,id,d,rt);if(!t)continue;const events=[];
   for(let i=0;i<seq.length;i++){const ar=t.at(i,0),dep=t.at(i,1);if(!Number.isFinite(ar)&&!Number.isFinite(dep))continue;events.push({stop:t.pat[3][i][0],seq:seq[i],arrival:Number.isFinite(ar)?ar:null,departure:Number.isFinite(dep)?dep:null});}
   if(events.length>1)entries.push({id,route:t.pat[0],day:d.date,live:t.live,events});
  }
 }
 return {snapshot:now,entries};
}
