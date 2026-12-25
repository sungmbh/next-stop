// "Arrive by" for planners that only search forwards: ask for earlier departures, then step
// later until nothing new gets there in time.
const key=t=>t.legs.map(l=>l.name+l.depart).join('>')+'|'+t.arrive;
export async function latest(trips,target,now=Date.now()){
 const all=new Map();
 const run=async at=>(await trips(at)).filter(t=>t.arrive<=target&&t.leaveBy>=now-60000);
 let found=[],at=0;
 for(const back of [75,180,360]){const next=Math.max(now,target-back*60000);if(next===at)break;at=next;found=await run(at);if(found.length)break;}
 for(let i=0;found.length;i++){
  const fresh=found.filter(t=>!all.has(key(t)));for(const t of fresh)all.set(key(t),t);
  const next=Math.max(...found.map(t=>t.leaveBy))+60000;
  if(i>=8||!fresh.length||next<=at||next>=target)break;at=next;found=await run(at);
 }
 return [...all.values()];
}
// The same, for a planner that returns {trips, untimed, note}.
export async function latestPlan(plan,target){
 let last=null;const trips=await latest(async at=>{last=await plan(at);return last.trips;},target);
 return {...last,now:Date.now(),trips};
}
