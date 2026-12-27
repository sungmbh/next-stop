// The last good way home tonight. No screen code here.
// plan(at) answers with the trips found when setting off at that time: [{leaveBy, arrive, walk}], times in ms, walk in minutes.
const HALF=18e5;
export async function lastGood(plan,start,end){
 const samples=[];for(let at=start;at<=end;at+=HALF)samples.push({at,trips:(await plan(at)).filter(t=>t.leaveBy>=at-60000)});
 const all=samples.flatMap(s=>s.trips.map(t=>({t,door:t.arrive-s.at})));if(!all.length)return {none:true};
 // Good: not much slower from door to door, and not much more walking, than the best of the evening.
 const door=Math.min(...all.map(x=>x.door))+35*60000,walk=Math.max(20,Math.min(...all.map(x=>x.t.walk))+10);
 const good=(t,at)=>t.arrive-at<=door&&t.walk<=walk;
 let last=null,misses=0;
 for(const s of samples){
  const ok=s.trips.filter(t=>good(t,s.at));
  if(ok.length){misses=0;for(const t of ok)if(!last||t.leaveBy>last.leaveBy)last=t;}else if(++misses===2)break;
 }
 if(!last)return {none:true};
 if(!misses&&samples.at(-1).trips.some(t=>good(t,samples.at(-1).at)))return {allNight:true};
 // Half-hour steps can jump over later departures, so look just past the last one found.
 for(let i=0;i<10;i++){
  const at=last.leaveBy+60000,later=(await plan(at)).filter(t=>t.leaveBy>last.leaveBy&&good(t,at));if(!later.length)break;
  last=later.reduce((a,t)=>t.leaveBy>a.leaveBy?t:a);
 }
 // Still going close to the end of the night: there's no last one to warn about.
 if(last.leaveBy>=end-2*HALF)return {allNight:true};
 return {leaveBy:last.leaveBy,arrive:last.arrive,line:last.legs?.[0]?.name||''};
}
