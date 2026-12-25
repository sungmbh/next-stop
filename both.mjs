// A line near you is shown both ways. These find the lines seen in one direction only, and add the
// way back from a second look a bit farther out.
const line=r=>r.line||r.kind+'|'+r.name,way=r=>r.dir??r.toward;
export function oneWay(rows){
 const seen=new Map();for(const r of rows){if(!seen.has(line(r)))seen.set(line(r),new Set());seen.get(line(r)).add(way(r));}
 return new Map([...seen].filter(([,ways])=>ways.size===1).map(([k,ways])=>[k,[...ways][0]]));
}
export function addReturns(rows,farther){
 const lone=oneWay(rows);return [...rows,...farther.filter(r=>lone.has(line(r))&&way(r)!==lone.get(line(r)))];
}
