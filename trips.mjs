// Rules for every city's list of trips. Nobody should be told to get off a bus and wait for the same one
// again, or to change when one ride leaves later and gets there just as early.
const names=l=>[l.name,...(l.lines||[]).map(x=>x.name)],MIN=60000;
// Lines that do ride a and a later ride b as well, so you could simply stay on.
const through=(a,b)=>a.kind!==b.kind||a.kind==='bike'||a.long||b.long?[]:names(a).filter(n=>names(b).includes(n));
const pairs=t=>t.legs.flatMap((a,i)=>t.legs.slice(i+1).map(b=>[a,b]));
// The same bus twice, such as riding to the last stop and back. Trains can need it where a line splits, so those only count in the same direction.
const twice=t=>!t.walkOnly&&pairs(t).some(([a,b])=>a.name===b.name&&a.kind===b.kind&&a.kind!=='bike'&&!a.long&&(a.kind==='bus'||a.toward===b.toward));
const special=t=>t.bike||t.taxiIn||t.taxiOut||t.legs.some(l=>l.long||l.fare&&l.fare!=='Free');
// A direct ride also counts with its later buses, not only with the first one.
const chances=u=>[[u.leaveBy,u.arrive],...(u.legs.length===1?(u.legs[0].lines||[]).flatMap(x=>x.times).filter(x=>x.at>u.legs[0].depart).map(x=>[u.leaveBy+x.at-u.legs[0].depart,u.arrive+x.at-u.legs[0].depart]):[])];
// Can the first ride still be made? Hurrying (100 m a minute against the planner's 74) helps on foot, never in a taxi.
export const catchable=(t,now=Date.now())=>!!t.walkOnly||t.leaveBy+Math.max(0,(t.walkIn||0)-(t.taxiIn||0))*MIN*(1-74/100)>=now-MIN;
// A trip that can't happen as written: a ride that ends before it starts, or one boarded before you get there.
export const broken=t=>!t.walkOnly&&!t.flex&&(!t.legs?.length||t.arrive<t.leaveBy||t.legs.some((l,i)=>l.arrive<l.depart-MIN||i&&!l.every&&l.depart<t.legs[i-1].arrive-MIN)||t.arrive<t.legs.at(-1).arrive-MIN);
const cab=t=>!!(t.taxiIn||t.taxiOut);
// A taxi is only offered when going on foot to the ride would get you there much later, or not at all.
const needless=(t,trips)=>cab(t)&&trips.some(u=>u!==t&&!cab(u)&&!broken(u)&&u.arrive<=t.arrive+120*MIN);
// The first `room` of a sorted list, except that a ride with no change arriving within half an hour of the
// earliest is never left out for one more way with a change.
export function withDirect(sorted,room){
 const top=sorted.slice(0,room),first=Math.min(...top.map(t=>t.arrive)),lone=t=>!t.walkOnly&&t.legs?.length===1;
 for(const t of sorted.slice(room)){if(!lone(t)||t.arrive-first>30*MIN)continue;let i=top.length-1;while(i>0&&(lone(top[i])||top[i].walkOnly))i--;if(i>0)top[i]=t;}
 return top.sort((a,b)=>sorted.indexOf(a)-sorted.indexOf(b));
}
// A ride so short you'd be there on foot before the doors close: one stop, less than 200 m.
const far=(a,b)=>Math.hypot((a[0]-b[0])*111195,(a[1]-b[1])*111195*Math.cos(a[0]*Math.PI/180));
const hop=t=>!t.walkOnly&&t.legs?.some(l=>l.kind!=='bike'&&!l.every&&l.from?.xy&&l.to?.xy&&far(l.from.xy,l.to.xy)<200);
// A taxi to a ride of less than a kilometer: you'd stay in the taxi. A ferry may be the only way across.
const cabHop=t=>cab(t)&&!t.legs.some(l=>l.ferry||l.kind==='bike')&&t.legs.reduce((m,l)=>m+far(l.from.xy,l.to.xy),0)<1000;
export function sensible(trips,now=Date.now()){
 // Half an hour in a taxi just to reach a bus or train is no transit route.
 trips=trips.filter(t=>!broken(t)&&!cabHop(t)&&(t.taxiIn||0)+(t.taxiOut||0)<=30);trips=trips.filter(t=>!needless(t,trips));trips=trips.filter(t=>!hop(t)||!trips.some(u=>!hop(u)&&u.arrive<=t.arrive+20*MIN));
 const open=trips.filter(t=>!t.walkOnly&&t.legs?.length&&(t.flex||t.leaveBy>=now-MIN));
 const pointless=t=>{
  if(t.walkOnly||t.legs.length<2)return false;
  if(twice(t)&&trips.some(u=>u.arrive<=t.arrive+10*MIN&&u.walk<=t.walk+2&&!twice(u)&&(u.walkOnly||open.includes(u))))return true;
  const same=new Set(pairs(t).flatMap(([a,b])=>through(a,b)));
  return open.some(u=>u.legs.length<t.legs.length&&(
   // The line you'd change to (or from) already runs the whole way.
   !u.bike&&u.legs.some(l=>names(l).some(n=>same.has(n)))&&u.arrive<=t.arrive+5*MIN&&u.walk<=t.walk+2||
   // Fewer changes, no more walking, leaves no earlier and arrives as early.
   !special(t)&&!special(u)&&u.walk<=t.walk+2&&chances(u).some(([leave,arrive])=>arrive<=t.arrive+MIN&&leave>=t.leaveBy-MIN)));
 };
 const kept=trips.filter(t=>!pointless(t));
 // Where a change is still worth it, no line is offered for both rides.
 for(const t of kept)if(!t.walkOnly)for(const [a,b] of pairs(t))for(const n of through(a,b)){const x=n!==a.name?a:n!==b.name?b:null;if(x?.lines)x.lines=x.lines.filter(l=>l.name!==n);}
 return kept;
}
