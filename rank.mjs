import {runningTrip} from './join.mjs';
const radians=x=>x*Math.PI/180;
const distance=(a,b)=>{const y=radians(b[0]-a[0]),x=radians(b[1]-a[1]);return 12742000*Math.asin(Math.sqrt(Math.sin(y/2)**2+Math.cos(radians(a[0]))*Math.cos(radians(b[0]))*Math.sin(x/2)**2));};
const walk=m=>Math.ceil(m*1.22/1.28);
const nearby=(stops,xy,max)=>new Map(Object.entries(stops).map(([id,s])=>[id,distance(xy,s.slice(1,3))]).filter(([,m])=>m<=max).map(([id,m])=>[id,walk(m)]));
export function optionsForSF(sources,origin,destination,now,accept=()=>true){
 const result=[],arrivals=[],departures=[],byMode=new Set();
 for(const {provider,index,feed} of sources){
  if(!provider||!index||!feed||feed.snapshot<now-180||feed.snapshot>now+30)continue;
  const start=nearby(index.stops,origin,850),finish=nearby(index.stops,destination,850);
  for(const trip of feed.entries){const live=runningTrip(index,trip);if(!live)continue;
   const [label,mode]=index.routes[live.route];byMode.add(`${provider}:${mode}`);
   const leg=(i,j,s,e)=>({provider,label,mode,headsign:live.headsign,stopsRidden:j-i,start:s,end:e,board:index.stops[live.stops[i][0]],alight:index.stops[live.stops[j][0]]});
   for(const [i,e] of live.events){const [sid,canBoard]=live.stops[i];if(!canBoard||e.departure===null||e.departure<now||e.departure>now+5400)continue;
    for(const [j,f] of live.events){const [tid,,canExit]=live.stops[j];if(!canExit||i>=j||f.arrival===null||f.arrival<=e.departure||f.arrival>now+7200)continue;
     const wi=start.get(sid),wo=finish.get(tid),canCatch=wi!==undefined&&e.departure>=now+wi+30;
     if(!canCatch&&wo===undefined)continue;
     const l=leg(i,j,e.departure,f.arrival);
     if(canCatch){if(wo!==undefined)result.push({legs:[l],walkIn:wi,walkOut:wo,transferWalk:0,walk:wi+wo,seconds:l.end+wo-now,changes:0});arrivals.push({l,wi,trip:trip.id});}
     if(wo!==undefined)departures.push({l,wo,trip:trip.id});
    }
   }
  }
 }
 // This first SF version considers one transfer. Both departures and arrivals
 // must be valid live times from their own trip, with enough time to change.
 arrivals.sort((a,b)=>a.l.end-b.l.end);departures.sort((a,b)=>a.l.start-b.l.start);let first=0;
 for(const a of arrivals){while(first<departures.length&&departures[first].l.start<a.l.end+150)first++;for(let i=first;i<departures.length&&departures[i].l.start<=a.l.end+25*60;i++){const b=departures[i];
  if(a.l.provider===b.l.provider&&a.trip===b.trip)continue;
  if(b.l.start<a.l.end||b.l.start-a.l.end>25*60)continue;
  const dist=distance(a.l.alight.slice(1,3),b.l.board.slice(1,3));if(dist>280)continue;
  const w=walk(dist);if(b.l.start<a.l.end+w+150)continue;
  result.push({legs:[a.l,b.l],walkIn:a.wi,walkOut:b.wo,transferWalk:w,walk:a.wi+w+b.wo,seconds:b.l.end+b.wo-now,changes:1});
 }}
 const seen=new Set(),unique=result.filter(accept).sort((a,b)=>a.seconds-b.seconds||a.walk-b.walk||a.changes-b.changes).filter(r=>{const k=r.legs.map(l=>[l.provider,l.label,l.board[0],l.alight[0]].join('|')).join(';');if(seen.has(k))return false;seen.add(k);return true;});
 const fastest=unique[0]||null;
 const recommended=fastest?unique.filter(x=>x.seconds-fastest.seconds<=180).sort((a,b)=>(a.seconds+.75*a.walk+60*a.changes)-(b.seconds+.75*b.walk+60*b.changes))[0]:null;
 const leastWalking=fastest?[...unique].sort((a,b)=>a.walk-b.walk||a.seconds-b.seconds)[0]:null;
 const fewestStops=fastest?[...unique].sort((a,b)=>a.legs.reduce((n,l)=>n+l.stopsRidden,0)-b.legs.reduce((n,l)=>n+l.stopsRidden,0)||a.seconds-b.seconds)[0]:null;
 return {fastest,recommended,leastWalking,fewestStops,alternatives:unique.slice(0,12),seenModes:[...byMode]};
}
