import {runningTrip} from './join.mjs?v=147';
const radians=x=>x*Math.PI/180;
const distance=(a,b)=>{const y=radians(b[0]-a[0]),x=radians(b[1]-a[1]);return 12742000*Math.asin(Math.sqrt(Math.sin(y/2)**2+Math.cos(radians(a[0]))*Math.cos(radians(b[0]))*Math.sin(x/2)**2));};
const walk=m=>Math.ceil(m*1.22/1.28);
const nearby=(stops,xy,max)=>new Map(Object.entries(stops).map(([id,s])=>[id,distance(xy,s.slice(1,3))]).filter(([,m])=>m<=max).map(([id,m])=>[id,walk(m)]));
// The list is short, so what goes in it matters. A ride with no change is its own way to go, not one more variant:
// every one that arrives within half an hour of the best is in. Changes that start on the same line share three
// places until there is room to spare, so they can't push everything else out.
export function shortList(rides,fastest,room=12){
 const direct=rides.filter(r=>r.legs.length===1&&r.seconds-fastest.seconds<=1800).slice(0,room),picked=[],spare=[],starts=new Map();
 for(const r of rides){if(direct.includes(r))continue;const k=r.legs[0].provider+'|'+r.legs[0].label,n=starts.get(k)||0;starts.set(k,n+1);(n<3?picked:spare).push(r);}
 return [...direct,...picked,...spare].slice(0,room);
}
export function optionsForSF(sources,origin,destination,now,accept=()=>true,maxWalk=850){
 const best=new Map(),arrivals=[],departures=[],byMode=new Set();
 // Keep only the best version of each distinct route.
 const names=new Map(),nameOf=l=>{let k=names.get(l);if(!k)names.set(l,k=[l.provider,l.label,l.board[0],l.alight[0]].join('|'));return k;};
 function keep(r){const k=r.legs.map(nameOf).join(';'),old=best.get(k);if(old&&(old.seconds-r.seconds||old.walk-r.walk||old.changes-r.changes)<=0)return;if(accept(r))best.set(k,r);}
 for(const {provider,index,feed} of sources){
  if(!provider||!index||!feed||feed.snapshot<now-180||feed.snapshot>now+30)continue;
  const start=nearby(index.stops,origin,maxWalk),finish=nearby(index.stops,destination,maxWalk);
  for(const trip of feed.entries){const live=runningTrip(index,trip);if(!live)continue;
   const [label,mode]=index.routes[live.route];byMode.add(`${provider}:${mode}`);
   const leg=(i,j,s,e)=>({provider,trip:trip.id,i,j,from:live.stops[i][0],to:live.stops[j][0],label,mode,headsign:live.headsign,stopsRidden:j-i,start:s,end:e,board:index.stops[live.stops[i][0]],alight:index.stops[live.stops[j][0]]});
   for(const [i,e] of live.events){const [sid,canBoard]=live.stops[i];if(!canBoard||e.departure===null||e.departure<now||e.departure>now+5400)continue;
    for(const [j,f] of live.events){const [tid,,canExit]=live.stops[j];if(!canExit||i>=j||f.arrival===null||f.arrival<=e.departure||f.arrival>now+7200)continue;
     // Standing at the stop, the one pulling out within the minute is still yours to board.
     const wi=start.get(sid),wo=finish.get(tid),canCatch=wi!==undefined&&e.departure>=now+(wi<=45?0:wi+30);
     if(!canCatch&&wo===undefined)continue;
     const l=leg(i,j,e.departure,f.arrival);
     if(canCatch){if(wo!==undefined)keep({legs:[l],walkIn:wi,walkOut:wo,transferWalk:0,walk:wi+wo,seconds:l.end+wo-now,changes:0});arrivals.push({l,wi,trip:trip.id});}
     if(wo!==undefined)departures.push({l,wo,trip:trip.id});
    }
   }
  }
 }
 // One transfer at most. Both rides must be valid times from their own trip,
 // with enough time to change. Departures are grouped by stop, so each arrival
 // is only compared with stops close enough to walk to.
 const groups=new Map(),reach=new Map();
 for(const d of departures){const k=d.l.provider+d.l.from;let g=groups.get(k);if(!g)groups.set(k,g={xy:d.l.board.slice(1,3),rows:[]});g.rows.push(d);}
 for(const g of groups.values())g.rows.sort((a,b)=>a.l.start-b.l.start);
 const changesAt=l=>{const k=l.provider+l.to;let out=reach.get(k);if(!out){out=[];for(const g of groups.values()){const m=distance(l.alight.slice(1,3),g.xy);if(m<=280)out.push([walk(m),g.rows]);}reach.set(k,out);}return out;};
 for(const a of arrivals)for(const [w,rows] of changesAt(a.l)){const earliest=a.l.end+w+150,latest=a.l.end+25*60;let lo=0,hi=rows.length;while(lo<hi){const mid=lo+hi>>1;if(rows[mid].l.start<earliest)lo=mid+1;else hi=mid;}
  for(let i=lo;i<rows.length&&rows[i].l.start<=latest;i++){const b=rows[i];if(a.l.provider===b.l.provider&&a.trip===b.trip)continue;
   keep({legs:[a.l,b.l],walkIn:a.wi,walkOut:b.wo,transferWalk:w,walk:a.wi+w+b.wo,seconds:b.l.end+b.wo-now,changes:1});}
 }
 const order=(a,b)=>a.seconds-b.seconds||a.walk-b.walk||a.changes-b.changes,unique=[...best.values()].sort(order);
 // One answer for each set of lines. The same two lines from other nearby stops would otherwise fill the
 // whole list, and a line a few minutes behind (the M after the 48) would never be seen.
 const byLines=new Map(),score=r=>r.seconds+.75*r.walk,lineSet=r=>r.legs.map(l=>l.provider+'|'+l.label).join(';');
 // unique is earliest first: a later way of riding the same lines only wins if it is close behind and saves walking.
 for(const r of unique){const k=lineSet(r),old=byLines.get(k);if(!old)byLines.set(k,{first:r.seconds,r});else if(r.seconds-old.first<=120&&score(r)<score(old.r))old.r=r;}
 // Lines that share both stops on the last ride, such as K, L and M from Castro to Civic Center, are one choice:
 // the first to arrive leads and the others are named with it.
 const rides=[],shared=new Map();
 for(const r of [...byLines.values()].map(x=>x.r).sort(order)){const ride=r.legs.at(-1),before=r.legs.length>1?r.legs[0]:null;
  // The F runs on the street, not through the subway, so it is never named together with another line.
  const k=[before&&[before.provider,before.label,before.from,before.to],ride.provider,ride.mode,ride.from,ride.to,ride.provider==='SF'&&ride.label==='F'?'F':''].join('|'),at=shared.get(k);
  if(at===undefined){shared.set(k,rides.length);rides.push(r);continue;}
  const head=rides[at];if(r.seconds-head.seconds>180){rides.push(r);continue;}
  const last=head.legs.at(-1);rides[at]={...head,legs:[...head.legs.slice(0,-1),{...last,also:[...last.also||[],ride]}]};}
 // The earliest arrival and the shortest walk are always offered, merged with their lines when nothing is lost by it.
 const same=(r,by)=>rides.find(x=>lineSet(x)===lineSet(r)&&x[by]<=r[by])||r;
 const fastest=unique.length?same(unique[0],'seconds'):null;
 const recommended=fastest?[fastest,...rides].filter(x=>x.seconds-fastest.seconds<=180).sort((a,b)=>(a.seconds+.75*a.walk+60*a.changes)-(b.seconds+.75*b.walk+60*b.changes))[0]:null;
 const leastWalking=fastest?same([...unique].sort((a,b)=>a.walk-b.walk||a.seconds-b.seconds)[0],'walk'):null;
 const fewestStops=fastest?[...rides].sort((a,b)=>a.legs.reduce((n,l)=>n+l.stopsRidden,0)-b.legs.reduce((n,l)=>n+l.stopsRidden,0)||a.seconds-b.seconds)[0]:null;
 // Nothing within an easy walk: accept a longer one rather than show no route at all.
 if(!fastest&&maxWalk===850)return optionsForSF(sources,origin,destination,now,accept,1800);
 return {fastest,recommended,leastWalking,fewestStops,alternatives:fastest?shortList(rides,fastest).sort(order):[],seenModes:[...byMode]};
}
