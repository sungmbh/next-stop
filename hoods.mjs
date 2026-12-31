// "Ichiran Shibuya", "鼎泰豐信義", "coffee in Kreuzberg": which part of town, and what's left to look for there.
// Neighborhoods, districts, small towns and stations come in small files, one per area. What you type stays on the phone.
import {key} from './waypoints.mjs?v=147';
import {bordersAt} from './borders.mjs?v=147';
const unzip=async u=>{const r=await fetch(u);if(!r.ok||!r.body)throw Error('Neighborhoods '+r.status);return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();};
const apart=(a,b)=>Math.hypot((a[0]-b[0])*111195,(a[1]-b[1])*111195*Math.cos(a[0]*Math.PI/180));
// "Xinyi District", "Gangnam-gu", "the Mission" and "渋谷駅" are Xinyi, Gangnam, Mission and 渋谷.
const front=/^(?:the|le|la|les|el|los|las|colonia|col|barrio(?: de(?: la| los)?)?|bairro(?: d[aeo])?|quartier(?: d(?:e la|es|e|u))?) (?=.{3})/,back=/(?<=.{3}) (?:district|neighbou?rhood|ward|borough|area|quarter|gu|dong|ku|(?:(?:metro|subway|mrt|bts|mtr|railway|train|light rail|underground|tube) )?station|bahnhof|mrt|bts)$/;
export function bare(s){let k=key(s);for(let i=0;i<2;i++)k=k.replace(front,'').replace(back,'');return k.replace(/^(?:捷運|地鐵)(?=.{2})/u,'').replace(/(?<=[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]{2})(?:捷運站|地鐵站|車站|區|구|동|역|駅|站|里)$/u,'');}
export const readHoods=d=>{let a=0,b=0;const names=d.n.split('\n'),at=new Map(),list=d.k.split('\n').map((k,i)=>({name:names[i],xy:[(a+=d.y[i])/1e3,(b+=d.x[i])/1e3],km:d.r[i]/10,rank:d.w[i],keys:k.split('|')}));for(const h of list)for(const k of h.keys)at.set(k,[...at.get(k)||[],h]);return {list,at};};
let index=null,famous=null;const files=new Map();
const areas=()=>index||=unzip('/poi-h.bin?v=1').catch(e=>{index=null;throw e;});
const known=()=>famous||=unzip('/poi-h-top.bin?v=1').then(readHoods).catch(e=>{famous=null;throw e;});
const file=(n,v)=>{if(!files.has(n)){files.set(n,unzip(`/poi-h-${n}.bin?v=${v}`).then(readHoods).catch(e=>{files.delete(n);throw e;}));if(files.size>60)files.delete(files.keys().next().value);}return files.get(n);};
async function around(at,reach=30000,most=24){
 const d=await areas(),near=[];
 for(let i=0;i<d.s.length;i++){const s=d.s[i]/1e3,w=d.w[i]/1e3,y=Math.max(s-at[0],0,at[0]-s-d.t[i]/1e3),x=Math.min(...[-360,0,360].map(o=>Math.max(w-at[1]-o,0,at[1]+o-w-d.l[i]/1e3))),m=Math.hypot(y*111195,x*111195*Math.cos(at[0]*Math.PI/180));if(m<reach)near.push([m,i]);}
 const got=await Promise.allSettled(near.sort((a,b)=>a[0]-b[0]).slice(0,most).map(([,i])=>file(i,d.v)));if(near.length&&!got.some(g=>g.value))throw Error('Neighborhoods');return got.map(g=>g.value).filter(Boolean);
}
// Transit stops are in the files too, for "coffee Church and 24th". Nobody lives in "MUNI F Line Market - Duboce", though.
export const isStop=h=>/\b(?:station|stop|muni|elevator|bart|caltrain)\b|\/.*, ?SF$|plaza no|廣場|喫煙|[站駅역]$/iu.test(h.name)||h.km===.8&&h.rank<2;
const village=h=>/[里村](?:\||$)| village$/iu.test(h.name);
// A neighborhood with its real outline, where there is one: the one of that name it lies in, or right beside.
// Bigger ones than towns aren't in the files, and a 里 has the name of its district without being it.
export async function bordered(h){
 if(isStop(h)||village(h))return h;const l=await bordersAt(h.xy).catch(()=>[]);let best=null;
 for(const b of l){b.keys??=[...new Set(b.names.map(bare))];if(!b.keys.some(k=>h.keys.includes(k)))continue;const off=b.off(h.xy);if(off<2500&&(!best||off<best.off-200||off<=best.off+200&&b.area>best.b.area))best={b,off};}
 if(!best)return h;// A town's own center is its downtown. A neighborhood's can be anywhere: Summerlin's is miles north of most of it.
 const {b}=best,xy=b.rank===4&&b.has(h.xy)||!b.has(b.mid)?h.xy:b.mid;
 return {...h,xy,km:Math.max(.4,b.reach(xy)/1000),border:b,of:h};
}
// Pins sit on the sidewalk or in the middle of the road, and the border often runs right there.
export const EDGE=60;
// Summerlin's center on file is miles north of most of it. Its own parts (Centre, North, South, West) say where it is.
export async function middle(h){
 if(h.km<=4)return h;const parts=[];
 for(const f of await around(h.xy,h.km*1000,12).catch(()=>[]))for(const o of f.list)if(o!==h&&o.km<h.km&&apart(o.xy,h.xy)<h.km*1300&&o.keys.some(k=>h.keys.some(x=>k.startsWith(x+' ')&&/^(?:north|south|east|west|centre|center|central)$/.test(k.slice(x.length+1))))&&!parts.some(p=>p.keys[0]===o.keys[0]))parts.push(o);
 if(parts.length<3)return h;const xy=[0,1].map(i=>parts.reduce((s,p)=>s+p.xy[i],0)/parts.length);return {...h,xy,km:Math.min(h.km,Math.max(...parts.map(p=>apart(p.xy,xy)))/1000+1),of:h};
}
// Is there a neighborhood of this name around here? Then "SoMa" isn't the town in Turkey.
export async function knownHere(name,at){const k=bare(name);if(k.length<3)return false;for(const f of await around(at).catch(()=>[]))for(const h of f.at.get(k)||[])if(h.rank>1&&!isStop(h)&&apart(h.xy,at)<45000)return true;return false;}
// Outside the five cities there are only centers and sizes. A place that sits deeper in a neighborhood of about the same
// size next door belongs there: the Pret at Westfield is in Shepherd's Bush, not in Notting Hill.
const district=h=>/區(?:\||$)/u.test(h.name),small1=h=>/[里村](?:\||$)|廣場|plaza/iu.test(h.name);
export async function nextDoor(h){
 if(h.border){
  // A neighborhood says more than the town it's in, and a town more than nothing. The one you asked about, or a part of it, is no neighbor.
  const l=(await bordersAt(h.xy).catch(()=>[])).filter(b=>b!==h.border),order={2:0,3:1,1:2,4:3};
  return xy=>{if(h.border.off(xy)<=EDGE)return null;const b=l.filter(b=>b.has(xy)&&!(b.rank===4&&b.has(h.xy))).sort((a,b)=>order[a.rank]-order[b.rank]||a.area-b.area)[0];
   return b?{name:b.name,xy:b.mid,km:b.reach(b.mid)/1000,keys:b.keys??=[...new Set(b.names.map(bare))],border:b}:{name:'',xy:h.xy,km:h.km,keys:[]};};
 }
 // Much smaller or bigger ones count when they're beside it, like the Castro and the Mission. When one lies in the other
 // they don't. In the big districts of Taipei or Berlin, everything small does.
 const beside=o=>h.km<=2.5&&o.rank>1&&o.km>=h.km*.4&&o.km<=h.km*2.5&&!small1(o)&&apart(o.xy,h.xy)>=650*Math.max(o.km,h.km),fits=o=>district(h)?district(o)||o.rank>1&&!small1(o)&&o.km>=h.km*.6&&o.km<=h.km*1.7:o.km>=h.km*.6&&o.km<=h.km*1.7&&o.rank>1||beside(o);
 const peers=[];for(const f of await around(h.xy,h.km*2000+1500,8).catch(()=>[]))for(const o of f.list)if(o!==h&&o!==h.of&&!isStop(o)&&fits(o)&&!o.keys.some(k=>h.keys.some(x=>k===x||k.startsWith(x+' ')||x.startsWith(k+' ')))&&apart(o.xy,h.xy)<h.km*2000+3000&&apart(o.xy,h.xy)>400)peers.push(o);
 return xy=>{let best=null,least=apart(xy,h.xy)/h.km*.9;for(const o of peers){const d=apart(xy,o.xy)/o.km;if(d<least){least=d;best=o;}}return best;};
}
// Words that say what kind of thing it is. "Xinyi Road" isn't a place called Road in Xinyi.
const plain=new Set('road rd street st avenue ave boulevard blvd lane drive way highway square station mrt metro subway bus stop airport river bridge city town county north south east west central center centre district village park the of de la 路 街 大道 站 車站 區 里 市 店'.split(' '));
const small=/ (?:in|at|near|around|by|en|im|in der|bei|am)$|^(?:in(?! (?:n|and) out\b)|at|near|around|by) /,solid=/^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}ー]+$/u;
// Every way to cut the text into a neighborhood and the rest.
export function cuts(text){
 const w=text.replace(/[,，、@]+/g,' ').trim().split(/\s+/),out=[],add=(area,rest,words,last)=>{const r=rest.replace(small,'').trim(),k=bare(area),full=key(area);if(k.length>1&&!plain.has(k)&&r.length>1&&!key(r).split(' ').every(x=>plain.has(x)))out.push({k,rest:r,words,last,full});};
 if(!w[0]||w.length>12||/^\d+\p{L}?$/u.test(w[0]))return out;
 for(let n=Math.min(4,w.length-1);n;n--){add(w.slice(-n).join(' '),w.slice(0,-n).join(' '),n,true);add(w.slice(0,n).join(' '),w.slice(n).join(' '),n-.5);}
 // Chinese, Japanese and Korean are often typed without a space: 一蘭渋谷店.
 const t=w.join('');if(solid.test(t)&&t.length>3&&t.length<16){const s=t.replace(/(?:分店|門市|門店|店|점)$/u,'');for(let n=Math.min(6,s.length-2);n>1;n--){add(s.slice(-n),s.slice(0,-n),n/3,true);add(s.slice(0,n),s.slice(n),n/3-.1);}}
 return out;
}
// The best few neighborhoods for this text around a spot, then the famous ones anywhere.
export async function findHoods(text,at,far=true){
 const c=cuts(text);if(!c.length)return [];const out=[],own=h=>h.name.split('|')[0],
 // "Safeway Richmond District" isn't in the city of Richmond.
 called=(h,x)=>x.full!==x.k&&/ (?:district|heights|village|town)$/.test(x.full)&&h.name.split('|').some(n=>key(n)===x.full),put=(h,x,part,d)=>{
  // A district can be on file twice: its busy middle, 400 m wide, and all of it. It's one place, as big as the big one.
  const two=out.find(o=>o.hood!==h&&o.rest===x.rest&&!o.part===!part&&own(o.hood)===own(h)&&!isStop(h)&&apart(o.hood.xy,h.xy)<Math.max(o.hood.km,h.km)*1000&&Math.max(o.hood.km,h.km)>Math.min(o.hood.km,h.km)*1.5);
  if(two){const [big,mid]=two.hood.km>h.km?[two.hood,h]:[h,two.hood],m=apart(big.xy,mid.xy)/1000;two.hood={...mid,rank:Math.max(big.rank,mid.rank),keys:[...new Set([...mid.keys,...big.keys])],km:Math.max(mid.km,Math.min(big.km,big.km*.8+m*.3)),of:mid};two.score=Math.max(two.score,two.hood.rank+x.words*3-(part?5:0)-d/6000);return;}
  const o=out.find(o=>o.hood===h||o.rest===x.rest&&apart(o.hood.xy,h.xy)<800),made={hood:h,rest:x.rest,area:x.k,last:!!x.last,part,score:h.rank+x.words*3-(part?5:0)-d/6000+(called(h,x)?4:0)};if(!o)out.push(made);
  // Mission Bay the neighborhood, rather than the stop named after it.
  else if(!part&&isStop(o.hood)&&!isStop(h))Object.assign(o,made,{score:Math.max(o.score,made.score)});};
 for(const f of at?await around(at).catch(()=>[]):[])for(const x of c){
  for(const h of f.at.get(x.k)||[]){const d=apart(h.xy,at);if(d<45000)put(h,x,false,d);}
  // Still typing ("ichiran shibu"), or a name with more to it: Gion is Gion-Shijo on the map.
  if(x.k.length>(solid.test(x.k)?1:3)&&!solid.test(text.trim()))for(const [k,l] of f.at)if(k.startsWith(x.k)&&k!==x.k)for(const h of l){const d=apart(h.xy,at);if(d<25000)put(h,x,true,d);}
 }
 out.sort((a,b)=>b.score-a.score);if(out.length>5)out.length=5;
 if(far){const top=await known().catch(()=>null),more=[];if(top)for(const x of c)for(const h of top.at.get(x.k)||[])if(!at||apart(h.xy,at)>=45000)more.push({hood:h,rest:x.rest,last:!!x.last,score:h.rank+x.words*3,far:true});more.sort((a,b)=>b.score-a.score);out.push(...more.slice(0,3));}
 return out;
}
