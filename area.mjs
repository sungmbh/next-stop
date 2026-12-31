// Named places all over the world, searched on the phone. They come in thousands of small files, one per area,
// so only the ones around you, or around the city you name, are loaded. What you type stays on the phone.
import {openPlaces,searchPlaces,apart} from './venues.mjs?v=143';
import {findCities} from './world.mjs?v=20';
import {rankWaypoints,nameMatch,key} from './waypoints.mjs?v=143';
import {findHoods,nextDoor} from './hoods.mjs?v=143';
import {loadFar} from './marks.mjs?v=143';
const unzip=async u=>{const r=await fetch(u);if(!r.ok||!r.body)throw Error('Places '+r.status);return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();};
let index=null;
// Where each file is. "first" has places people travel to. "more" has shops, services and offices.
const areas=()=>index||=unzip('/poi-w.bin?v=2').then(d=>{for(const t of [d.first,d.more]){let n=0;t.south=t.south.map(v=>n+=v);n=0;t.west=t.west.map(v=>n+=v);}return d;}).catch(e=>{index=null;throw e;});
// Meters from a point to the closest edge of an area. 0 inside it.
const gap=(t,i,[la,lo])=>{const s=t.south[i]/1e3,w=t.west[i]/1e3,n=s+t.tall[i]/1e3,e=w+t.wide[i]/1e3,x=Math.min(...[lo-360,lo,lo+360].map(v=>Math.max(w-v,0,v-e)));return Math.hypot(Math.max(s-la,0,la-n)*111195,x*111195*Math.cos(la*Math.PI/180));};
function closest(t,at,kb,reach){const all=[];for(let i=0;i<t.kb.length;i++){const d=gap(t,i,at);if(d<=reach)all.push([d,i]);}all.sort((a,b)=>a[0]-b[0]);const out=[];let sum=0;for(const [,i] of all){if(out.length&&sum+t.kb[i]>kb)break;sum+=t.kb[i];out.push(t.from+i);}return out;}
const files=new Map(),KEEP=60;
function file(n,v){
 let f=files.get(n);if(f)files.delete(n);else{f={};f.job=unzip(`/poi-w-${n}.bin?v=${v}`).then(d=>f.places=openPlaces(d)).catch(e=>{files.delete(n);throw e;});}
 files.set(n,f);while(files.size>KEEP)files.delete(files.keys().next().value);return f;
}
// Everything around one spot: the closest files first, shops and offices after that.
let spots=[];
export function around(at,kb=2400){
 const old=spots.find(s=>s.kb>=kb&&apart(s.at,at)<1500);if(old)return old;
 const s={at,kb,list:[],failed:false};spots=[s,...spots].slice(0,8);
 const load=async(t,kb,reach,v)=>{const l=closest(t,at,kb,reach).map(n=>file(n,v));s.list.push(...l);const got=await Promise.allSettled(l.map(f=>f.job));if(got.some(g=>g.status==='rejected'))s.failed=true;};
 s.first=Promise.all([areas().then(d=>load(d.first,kb,80000,d.v)),Promise.race([loadFar().then(l=>{s.stars=l;}),new Promise(done=>setTimeout(done,1500))])]);s.all=s.first.then(()=>areas()).then(d=>load(d.more,kb*.6,40000,d.v)).then(()=>{if(s.failed)throw Error('Some places are missing');});
 s.all.then(()=>s.done=true,()=>{spots=spots.filter(x=>x!==s);});return s;
}
export const searchAround=(s,q)=>searchPlaces(s.list.map(f=>f.places).filter(Boolean),q,s.at,s.stars);
// "Hotel Adlon Berlin" or "Berlin, Hotel Adlon": which city, and what's left to look for there?
// "Santa Clara" typed in the Bay Area is the one here, not the bigger one in Cuba: a town of that name near you comes first.
export async function inCity(text,at=null){
 const w=text.replace(/[,，、]+/g,' ').trim().split(/\s+/);if(w.length<2||w.length>12)return null;const tries=[];
 for(let n=Math.min(3,w.length-1);n;n--)tries.push([w.slice(-n),w.slice(0,-n)],[w.slice(0,n),w.slice(n)]);
 const found=await Promise.all(tries.map(async([c,rest])=>{const name=c.join(' '),all=name.length>1?(await findCities(name)).filter(t=>t.exact):[],t=all.find(t=>at&&t.people>=15&&apart(t.xy,at)<100000)||all[0];return t&&{town:t,rest:rest.join(' '),words:c.length};}));
 // "University of San Francisco" is one name, not "University of" in a town.
 return found.filter(f=>f&&f.rest.length>1&&f.town.people>=15&&!/(^| )(of|the|at|de|and|&)$/i.test(f.rest)).sort((a,b)=>b.words-a.words||b.town.people-a.town.people)[0]||null;
}
// What was found in the city someone named. The whole text can be the name ("Taipei 101") or have the city added to it.
// "others" are matches from the map service. They only confirm a place that has exactly the name.
export function cityHits(named,spot,text,others=[]){
 const {town,rest}=named,near=p=>apart(p.xy,town.xy)<25000,fits=(p,q)=>Math.min(nameMatch(p.label,q),nameMatch(p.english,q)),rank=(q,more)=>rankWaypoints(q,[...more,...searchAround(spot,q)].filter(near),town.xy);
 // If the map service knows this exact name around that city, that's the one: Disneyland Paris is 32 km from Paris.
 const known=others.filter(p=>key(p.label)===key(text)&&apart(p.xy,town.xy)<100000),whole=known.length?known.slice(0,4):rank(text,others).filter(p=>!p.loose&&fits(p,text)<=.9).slice(0,4),part=rank(rest,others.filter(p=>key(p.label)===key(rest))),strong=!!whole.length||!!part[0]&&fits(part[0],rest)<=1.3;
 const list=[...whole,...part.filter(p=>!whole.some(o=>apart(o.xy,p.xy)<200&&key(o.label)===key(p.label)))].slice(0,7).map(p=>({...p,sub:[p.sub,p.sub?.includes(town.label)?'':town.label].filter(Boolean).join(' · ')}));
 return {list,strong,whole:!!whole.length&&fits(whole[0],text)===0};
}
// "Coffee near Union Square", "coffee near me": what to look for, and the place it should be near.
export function askedNear(text){
 const t=text.trim(),m=/^(.{2,}?)[\s,]+(?:near(?:by| to)?|close to|next to|across from|opposite|in der nähe von|nahe|neben|gegenüber)\s+(?:the\s+)?(.{2,})$/i.exec(t);if(m)return {rest:m[1],name:m[2]};
 const zh=/^(.{2,}?)(?:附近|旁邊|旁边|對面|对面)的?\s*(.{1,})$/u.exec(t)||/^(.{2,}?)\s*(?:근처|옆|맞은편)(?:의|에 있는)?\s+(.{1,})$/u.exec(t);return zh?{rest:zh[2],name:zh[1]}:null;
}
export const nearMe=text=>text.replace(/[\s,]+(?:near(?:by| me| here)|around (?:me|here)|close (?:by|to me)|in der nähe|in meiner nähe)$/i,'').replace(/^(?:附近|我附近)的?\s*(?=.{2})/u,'').replace(/^(?:내 )?근처\s+(?=.{2})/u,'');
// What the results of a search are worth when the question was "near this spot": the name first, then how close.
export const closestTo=(list,xy,most=8000)=>list.filter(p=>p.type!=='address'&&p.type!=='intersection'&&p.match<=1.6).map(p=>({...p,gap:apart(p.xy,xy)})).filter(p=>p.gap<=most).map(p=>({p,at:p.gap+(p.match>.6?1500:0)+(p.loose?700:0)})).sort((a,b)=>a.at-b.at).slice(0,8).map(x=>x.p);
// Places in Taiwan often have only a Chinese name in the lists. "Tamsui Old Street" is on the sign as 淡水老街.
const signs={'old street':'老街','night market':'夜市',hospital:'醫院',library:'圖書館','sports center':'運動中心','district office':'區公所','elementary school':'國小','junior high school':'國中','high school':'高中','senior high school':'高中','post office':'郵局',market:'市場',park:'公園','fishing harbor':'漁港',waterfall:'瀑布'};
// "Ichiran Shibuya": look for Ichiran inside Shibuya. "named" is a city in the same text: "Balthazar Soho New York".
// "look" searches another list, for the five cities. "far" also tries famous neighborhoods anywhere in the world.
export async function inHoods(text,at,{far=false,named=null,look=null,allow=()=>true}={}){
 const inTown=named?(await findHoods(named.rest,named.town.xy,false)).map(h=>({...h,score:h.score+6,town:true})):[],all=[...inTown,...await findHoods(text,at,far)].filter(h=>allow(h.hood.xy)).sort((a,b)=>b.score-a.score);
 let whole=all.filter(h=>!h.part);const tried=(whole.length?whole:all.slice(0,1)).slice(0,far?2:3);
 const latin=/[A-Za-z]/.test(text),called=h=>latin?h.name.split('|').pop():h.name.split('|')[0],search=look||(async(rest,xy)=>{const s=around(xy,700);await s.all.catch(()=>{});return searchPlaces(s.list.map(f=>f.places).filter(Boolean),rest,xy,s.stars);});
 const got=await Promise.all(tried.map(async h=>{
  const reach=Math.max(h.hood.km*1000,400)+300,word=look&&latin&&/^\p{Script=Han}{2,}/u.test(h.hood.name)?signs[key(h.rest)]:null,far6=p=>apart(p.xy,h.hood.xy)<=6000,
   [plainOnes,signed]=await Promise.all([search(h.rest,h.hood.xy).catch(()=>null),word?search(h.hood.name.split('|')[0].replace(/[區鄉鎮市]$/u,'')+word,h.hood.xy).catch(()=>null):null]);
  let all=[...(signed||[]).map(p=>({...p,signed:true,cost:p.cost-4})),...(plainOnes||[])].filter(p=>p.match<=1.6&&p.type!=='address');
  // "Target Mission" is the store, not "Targetright Marketing" in the Mission.
  if(all.some(p=>p.match<=.6&&!p.loose&&far6(p)))all=all.filter(p=>p.match<=.6||p.known);const within=m=>all.filter(p=>apart(p.xy,h.hood.xy)<=m);
  // Sizes aren't exact, so just outside is fine when there's none inside.
  let list=within(reach),out=0;if(!list.length){
   // None there at all: the closest ones, with how far from there they are. "Trader Joe's Castro" has one a mile off.
   const next=look&&h.last&&!h.part&&!h.far?closestTo(all.filter(p=>p.match<=.4&&!p.loose),h.hood.xy,6000).slice(0,4):[];
   if(next.length)return {score:h.score-(next[0].gap<reach*1.6?3:12),rest:h.rest,last:true,near:!h.town,closest:true,list:next.map(p=>({...p,from:called(h.hood)}))};
   list=within(reach*1.6);out=3;}
  if(!list.length)return null;
  // "Whole Foods Market" is the chain, "Whole Foods MRT Distribution Center" isn't a store you'd ask for.
  const often=new Map();for(const p of all)often.set(key(p.label),(often.get(key(p.label))||0)+1);const chain=[...often].sort((a,b)=>b[1]-a[1])[0];if(chain?.[1]>2&&chain[0].startsWith(key(h.rest)))list=list.map(p=>key(p.label)===chain[0]?p:{...p,cost:p.cost+1.5});
  // One branch may be on file as "Pret", the rest as "Pret A Manger". They're the same chain, so only the spot counts.
  const exact=new Set(list.filter(p=>p.match===0).map(p=>key(p.label))),door=await nextDoor(h.hood),best=Math.min(...list.map(p=>p.match+(p.loose?.8:0)));
  list=list.map(p=>{const other=door(p.xy);return {p,other,cost:p.cost-(exact.has(key(p.label))?p.match*2.2:0)+(other?.7+reach*.00035:0)};}).sort((a,b)=>a.cost-b.cost);
  if(list.some(x=>!x.other)||word)list=list.filter(x=>!x.other||x.p.match<=.9||x.p.signed);if(!list.length)return null;
  return {score:h.score-best*3-out,rest:h.rest,last:h.last,near:!h.far&&!h.town,list:list.slice(0,6).map(({p,other})=>{const name=called(other||h.hood);return {...p,sub:[p.sub,p.sub?.includes(name)?'':name].filter(Boolean).join(' · ')};})};
 }));
 let good=got.filter(Boolean).sort((a,b)=>b.score-a.score);if(!good.length)return null;if(good.some(g=>!g.closest))good=good.filter(g=>!g.closest);const list=[];
 good.forEach((g,i)=>{for(const p of g.list.slice(0,i?2:6))if(!list.some(o=>apart(o.xy,p.xy)<200&&key(o.label)===key(p.label)))list.push(p);});
 return {list:list.slice(0,8),near:good[0].near,rest:good[0].rest,last:good[0].last,closest:!!good[0].closest};
}
