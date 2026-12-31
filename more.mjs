// The rest of a region's places: all of Taiwan, the whole Bay Area, greater Los Angeles and Las Vegas. The city lists are
// loaded in full and hold the best-known places. These come in small files sorted by every word a name can be searched
// from, so a search only downloads the one or two that can hold it. Built by tools/places/12 and 13.
import {openPlaces,norm} from './venues.mjs?v=145';
const region={tp:'tw',tc:'tw',sf:'sf',la:'la',lv:'lv'};
const han=/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
// Every spot in a name where a search can start, written without spaces. The build uses this too.
export function starts(name){
 const words=norm(name).split(' ').filter(Boolean),out=[];let n=0;
 for(let w=0;w<words.length&&n<7;w++){
  const rest=words.slice(w+1).join(''),letters=[...words[w]];
  for(let i=0;i<letters.length&&n<7;i++){if(i&&!han.test(letters[i])&&!han.test(letters[i-1]))continue;const k=(letters.slice(i).join('')+rest).slice(0,40);if(k.length>=3||!out.length){out.push(k);n++;}}
 }
 return [...new Set(out)];
}
const unzip=async u=>{const r=await fetch(u);if(!r.ok||!r.body)throw Error('Places '+r.status);return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();};
const index=new Map(),files=new Map(),KEEP=40;
const load=r=>{if(!index.has(r))index.set(r,unzip(`/poi-m-${r}.bin?v=138`).catch(e=>{index.delete(r);throw e;}));return index.get(r);};
function file(r,n,v){
 const id=r+'-'+n;let f=files.get(id);if(f)files.delete(id);else f=unzip(`/poi-w-m-${id}.bin?v=${v}`).then(openPlaces).catch(e=>{files.delete(id);throw e;});
 files.set(id,f);while(files.size>KEEP)files.delete(files.keys().next().value);return f;
}
// The files that hold names starting with this text.
function range(first,k){
 let a=0,b=first.length;while(a<b){const m=(a+b)>>1;first[m]<=k?a=m+1:b=m;}const from=Math.max(0,a-1);let to=a;while(to<first.length&&first[to].startsWith(k))to++;return [from,to];
}
const enough=k=>k.length>=(han.test(k)?2:4);
// text: as typed. more: the whole text as one piece. words: only its rarest word, for "powells books" (Powell's City of Books).
export async function moreFiles(city,text,how='whole'){
 const r=city==='st'?'st':region[city];if(!r)return [];const q=norm(text),whole=q.replaceAll(' ',''),{v,first}=await load(r);if(!enough(whole))return [];
 let at=null;
 if(how==='whole'){at=range(first,whole);if(at[1]-at[0]>5)return [];}
 else{
  // One letter may be wrong, so the first four are enough to look in the right place.
  const parts=q.split(' ').filter(enough).map(w=>how==='loose'&&!han.test(w)?w.slice(0,Math.max(4,Math.min(6,w.length-2))):w).map(w=>range(first,w)).filter(([a,b])=>b-a<=6).sort((x,y)=>x[1]-x[0]-y[1]+y[0]);
  at=parts[0];if(!at)return [];
 }
 return Promise.all(Array.from({length:at[1]-at[0]},(_,i)=>file(r,at[0]+i,v)));
}
