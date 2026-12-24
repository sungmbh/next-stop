// Following a ride: where you are between the stops, and when to get off. No screen code here.
const E=111195,rad=Math.PI/180,flat=(a,b)=>Math.hypot((a[0]-b[0])*E,(a[1]-b[1])*E*Math.cos(a[0]*rad));
// The line from your stop to the one where you get off, with each stop's distance along it.
export function track(points,stops){
 if(!points||points.length<2)points=stops.map(s=>s.xy);
 const cum=[0];for(let i=1;i<points.length;i++)cum.push(cum[i-1]+flat(points[i-1],points[i]));
 const at=[];let from=0;
 stops.forEach((s,k)=>{
  if(!k){at.push(0);return;}if(k===stops.length-1){at.push(cum.at(-1));return;}
  const reach=from+flat(stops[k-1].xy,s.xy)*2+600;let best=null;
  for(let i=1;i<points.length&&cum[i-1]<=reach;i++){if(cum[i]<from)continue;const p=nearest(points,cum,i,s.xy);if(p.done>=from-1&&(!best||p.off<best.off-3))best=p;}
  from=Math.max(from,Math.min(cum.at(-1),best?best.done:from));at.push(from);
 });
 return {points,cum,at,total:cum.at(-1)};
}
function nearest(points,cum,i,xy){const cos=Math.cos(xy[0]*rad),a=points[i-1],b=points[i],dx=(b[1]-a[1])*cos,dy=b[0]-a[0],t=Math.max(0,Math.min(1,((xy[1]-a[1])*cos*dx+(xy[0]-a[0])*dy)/(dx*dx+dy*dy||1)));return {off:flat(xy,[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]),done:cum[i-1]+(cum[i]-cum[i-1])*t};}
// How far along you are. A street that's driven twice counts as the part nearest to where you were last.
export function along(t,xy,last=null){
 let best=null;for(let i=1;i<t.points.length;i++){const p=nearest(t.points,t.cum,i,xy),cost=p.off+(last===null?0:Math.max(0,Math.abs(p.done-last)-400)*.12);if(!best||cost<best.cost)best={...p,cost};}return best;
}
export function pointAt(t,done){let i=1;while(i<t.cum.length-1&&t.cum[i]<done)i++;const f=Math.max(0,Math.min(1,(done-t.cum[i-1])/(t.cum[i]-t.cum[i-1]||1))),a=t.points[i-1],b=t.points[i];return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];}
// The last stop you've been at, how far you are toward the next one (0 to 1), and how many are left.
export function between(t,done){
 const n=t.at.length;let i=0;while(i<n-1&&done>=t.at[i+1]-45)i++;
 const next=Math.min(n-1,i+1),gap=t.at[next]-t.at[i];return {i,next,part:i>=n-1?0:Math.max(0,Math.min(.92,(done-t.at[i])/(gap||1))),left:n-1-i,toNext:Math.max(0,t.at[next]-done),toEnd:Math.max(0,t.total-done)};
}
// Which spoken alert is due. told is a Set of the ones already given.
export function alert(told,b,{name,kind,what}){
 const say=(k,t)=>told.has(k)?null:(told.add(k),{key:k,text:t});
 if(b.left===0||b.left===1&&b.toEnd<(kind==='rail'?160:130)){told.add('next');told.add('two');return say('off','Get off here: '+name+'.');}
 if(b.left===1){told.add('two');return say('next','Get ready. The next stop is '+name+'. Get off there.');}
 if(b.left===2)return say('two','Two stops to go. Get off at '+name+'.');
 return say('on','You’re on '+what+'. Get off at '+name+', in '+b.left+' stops.');
}
