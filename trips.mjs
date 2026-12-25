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
export function sensible(trips,now=Date.now()){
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
