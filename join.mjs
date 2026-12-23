// Join a live trip to the same trip ID in the provider's static feed. Never
// take arrival and departure from separate vehicles or mix feed ID domains.
export function runningTrip(index,live){
 const trip=index.tripIndex[live.id];if(!trip)return null;
 const [patternIndex,,sequences]=trip;
 const pattern=index.patterns[patternIndex], [route,direction,headsign,stops]=pattern;
 if(live.route&&route!==live.route)return null;
 const bySeq=new Map(sequences.map((s,i)=>[s,i])),events=new Map();
 for(const e of live.events){let i=e.seq!==null?bySeq.get(e.seq):undefined;
  if(i===undefined&&e.stop){const hits=stops.flatMap(([stop],ix)=>stop===e.stop?[ix]:[]);if(hits.length===1)i=hits[0];}
  if(i===undefined||(e.stop&&stops[i]?.[0]!==e.stop))continue;
  events.set(i,e);
 }
 return {route,direction,headsign,stops,events};
}
