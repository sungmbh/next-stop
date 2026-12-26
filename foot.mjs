// Walking time along real streets, from the trip service. One question covers every stop on screen.
// Until an answer is in, or without one, the screens fall back to a straight-line estimate.
import {ask} from './globe.mjs?v=63';
import {metersApart} from './walk.mjs?v=63';
const known=new Map(),spot=p=>p[0].toFixed(5)+';'+p[1].toFixed(5),key=(a,b)=>a[0].toFixed(4)+';'+a[1].toFixed(4)+'>'+spot(b);
export const footSeconds=(from,to)=>from?known.get(key(from,to))??null:null;
async function fetchWalks(from,points){
 const want=[...new Map(points.filter(p=>!known.has(key(from,p))&&metersApart(from,p)<2500).map(p=>[spot(p),p])).values()];
 for(let i=0;i<want.length;i+=100){const part=want.slice(i,i+100),got=await ask('v1/one-to-many',{one:spot(from),many:part.map(spot).join(','),mode:'WALK',max:3600,maxMatchingDistance:150,arriveBy:false});part.forEach((p,n)=>known.set(key(from,p),got[n]?.duration>=0?got[n].duration:null));}
}
// Never holds a screen back for long.
export const askWalks=(from,points)=>Promise.race([fetchWalks(from,points).catch(()=>{}),new Promise(done=>setTimeout(done,4000))]);
// Each row gets its walking time, and moves to another of its line's stops if that one is quicker to reach.
export async function timeRows(from,rows){
 await askWalks(from,rows.flatMap(r=>[r.xy,...(r.alts||[]).map(a=>a.xy)]));
 return rows.map(r=>{let best=r,time=footSeconds(from,r.xy);for(const a of r.alts||[]){const s=footSeconds(from,a.xy);if(s!==null&&time!==null&&s<time-30){best=a;time=s;}}return {...r,...best,alts:r.alts,foot:time};});
}
