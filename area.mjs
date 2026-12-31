// Named places all over the world, searched on the phone. They come in thousands of small files, one per area,
// so only the ones around you, or around the city you name, are loaded. What you type stays on the phone.
import {openPlaces,searchPlaces,apart} from './venues.mjs?v=145';
import {findCities} from './world.mjs?v=20';
import {rankWaypoints,nameMatch,key} from './waypoints.mjs?v=145';
import {findHoods,nextDoor,middle,isStop,knownHere,bordered,EDGE} from './hoods.mjs?v=146';
import {loadFar} from './marks.mjs?v=143';
import {otherBrand} from './brands.mjs?v=145';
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
 const found=await Promise.all(tries.map(async([c,rest])=>{const name=c.join(' '),all=name.length>1?(await findCities(name)).filter(t=>t.exact):[],here=all.find(t=>at&&t.people>=15&&apart(t.xy,at)<100000),t=here||all[0];
  // SoMa in San Francisco isn't the town of Soma in Turkey. Venice in Italy, with all its sights, stays one in Los Angeles too.
  if(t&&!here&&at&&t.people<200&&await knownHere(name,at).catch(()=>false)&&(await loadFar().catch(()=>[])).filter(m=>m.fame>=15&&apart(m.xy,t.xy)<8000).length<3)return null;return t&&{town:t,rest:rest.join(' '),words:c.length};}));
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
export const closestTo=(list,xy,most=8000,gap=p=>apart(p.xy,xy))=>list.filter(p=>p.type!=='address'&&p.type!=='intersection'&&p.match<=1.6).map(p=>({...p,gap:gap(p)})).filter(p=>p.gap<=most).map(p=>({p,at:p.gap+(p.match>.6?1500:0)+(p.loose?700:0)})).sort((a,b)=>a.at-b.at).slice(0,8).map(x=>x.p);
// Places in Taiwan often have only a Chinese name in the lists. "Tamsui Old Street" is on the sign as 淡水老街.
const signs={'old street':'老街','night market':'夜市',hospital:'醫院',library:'圖書館','sports center':'運動中心','district office':'區公所','elementary school':'國小','junior high school':'國中','high school':'高中','senior high school':'高中','post office':'郵局',market:'市場',park:'公園','fishing harbor':'漁港',waterfall:'瀑布'};
// "Ichiran Shibuya": look for Ichiran inside Shibuya. "named" is a city in the same text: "Balthazar Soho New York".
// "look" searches another list, for the five cities. "far" also tries famous neighborhoods anywhere in the world.
export async function inHoods(text,at,{far=false,named=null,look=null,allow=()=>true}={}){
 // Henderson and Berkeley are towns, not neighborhoods. "Costco Henderson" still means the one there.
 const town=look&&at?await inCity(text,at).catch(()=>null):null,near=town&&apart(town.town.xy,at)<60000?town:null;
 const inTown=named?(await findHoods(named.rest,named.town.xy,false)).map(h=>({...h,score:h.score+6,town:true})):[];let all=[...inTown,...await findHoods(text,at,far)];
 if(near){const t=near.town,i=key(text).indexOf(key(t.label)),h={hood:{name:t.label,xy:t.xy,km:Math.min(9,Math.max(2,Math.sqrt(t.people/6.3))),rank:6,keys:[key(t.label)]},rest:near.rest,area:key(t.label),last:i>0,city:true,score:6+near.words*3-apart(t.xy,at)/6000};const own=all.find(o=>!o.part&&o.rest===h.rest&&apart(o.hood.xy,t.xy)<6000);
  // Spring Valley is a town of 215,000 and also on file as a small neighborhood in the middle of it.
  if(!own)all.push(h);else if(own.hood.km<h.hood.km)Object.assign(own,{hood:{...own.hood,name:own.hood.name.includes('|')?own.hood.name:t.label,km:h.hood.km,of:own.hood},city:true});}
 all=all.filter(h=>allow(h.hood.xy)).sort((a,b)=>b.score-a.score);
 let whole=all.filter(h=>!h.part);const tried=(whole.length?whole:all.slice(0,1)).slice(0,far?2:3);
 const latin=/[A-Za-z]/.test(text),title=s=>/^[a-z]/.test(s)?s.replace(/(^| )[a-z]/g,c=>c.toUpperCase()):s,called=h=>latin?h.name.split('|').pop():h.name.split('|')[0],search=look||(async(rest,xy)=>{const s=around(xy,700);await s.all.catch(()=>{});return searchPlaces(s.list.map(f=>f.places).filter(Boolean),rest,xy,s.stars);});
 // The storage and office side of a chain. Nobody takes a bus to its distribution center by asking for the store.
 const strays=/^.{2,8}(基隆|桃園|新竹|苗栗|台中|臺中|彰化|南投|雲林|嘉義|台南|臺南|高雄|屏東|宜蘭|花蓮|台東|臺東).{0,8}(?:店|門市)$/u,HOMES={基隆:[25.13,121.74],桃園:[24.97,121.25],台中:[24.18,120.68],臺中:[24.18,120.68],彰化:[24.03,120.5]};
 // "全聯基隆東明店" in the middle of Taipei: the pin went to the Xinyi District of the wrong city.
 const stray=p=>{const m=strays.exec(p.label);return !!m&&apart(p.xy,HOMES[m[1]]||[0,0])>(m[1]==='基隆'?12000:26000);};
 const backroom=p=>/distribution|warehouse|corporate|(?:support|regional) office|head ?quarters|\bhq\b|money transfer/i.test(p.label+' '+(/club/i.test(p.type||'')?'':p.type||''));
 const got=await Promise.all(tried.map(async h=>{
  h={...h,hood:await bordered(h.hood).then(x=>x.border?x:middle(x)).catch(()=>h.hood)};const edge=h.hood.border;const place=isStop(h.hood)&&h.area&&!h.part?title(h.area):called(h.hood),from=h.city&&latin&&!edge?'central '+place:place;
  const reach=Math.max(h.hood.km*1000,400)+300,word=look&&latin&&/^\p{Script=Han}{2,}/u.test(h.hood.name)?signs[key(h.rest)]:null,gapOf=p=>edge?edge.off(p.xy):apart(p.xy,h.hood.xy),far6=p=>gapOf(p)<=(edge?300:6000),
   [plainOnes,signed]=await Promise.all([search(h.rest,h.hood.xy).catch(()=>null),word?search(h.hood.name.match(/^\p{Script=Han}+/u)[0].replace(/[區鄉鎮市]$/u,'')+word,h.hood.xy).catch(()=>null):null]);
  let all=[...(signed||[]).map(p=>({...p,signed:true,cost:p.cost-4})),...(plainOnes||[])].filter(p=>p.match<=1.6&&p.type!=='address'&&!stray(p));
  // "Target Mission" is the store, not "Targetright Marketing" in the Mission.
  if(all.some(p=>p.match<=.6&&!p.loose&&far6(p)))all=all.filter(p=>p.match<=.6||p.known);const doorTo=edge?await nextDoor(h.hood):()=>null,within=m=>all.filter(p=>gapOf(p)<=(!edge?m:m<=reach?EDGE:Math.max(250,Math.min(900,h.hood.km*150))));
  // "Whole Foods Market" is the chain, "Whole Foods MRT Distribution Center" isn't a store you'd ask for.
  const often=new Map();for(const p of all)often.set(key(p.label),(often.get(key(p.label))||0)+1);const chain=[...often].sort((a,b)=>b[1]-a[1])[0],wantsBack=backroom({label:h.rest}),name=chain?.[1]>2&&chain[0].replace(/^the /,'').startsWith(key(h.rest))?chain[0]:null,twin=key(otherBrand(h.rest)?.name||'')||null,
   // "全聯 PX mart" and "全聯 永福店" are branches as much as plain "全聯". "Costco Pharmacy" is only the counter inside one.
   main=p=>!backroom(p)&&(p.match===0||key(p.label)===name||p.match<=.6&&(!!twin&&key(p.label).includes(twin)||/(?:店|門市)$/u.test(p.label)&&key(p.label).startsWith(key(h.rest))));
  // A Carrefour Market is a Carrefour too. The pharmacy or the gas pumps of a store aren't the store.
  const sister=p=>p.match<=.6&&!p.loose&&!backroom(p)&&often.get(key(p.label))>2&&!/pharmacy|optical|eyewear|optometr|gas|fuel|parking|photo|bakery/i.test(p.label+' '+(p.type||''));
  // Sizes aren't exact, so just outside is fine when there's none inside.
  let list=within(reach),out=0;if(!list.length){
   // None there at all: the closest ones, with how far from there they are. "Trader Joe's Castro" has one a mile off.
   const next=look&&h.last&&!h.part&&!h.far?closestTo(all.some(main)?all.filter(p=>main(p)&&!p.loose):all.filter(p=>p.match<=.4&&!p.loose&&(wantsBack||!backroom(p))),h.hood.xy,h.city?15000:8000,gapOf).slice(0,4):[];
   if(next.length)return {hood:h.hood,score:h.score-(next[0].gap<(edge?900:reach*1.6)?3:12),rest:h.rest,last:true,near:!h.town,closest:true,list:next.map(p=>{const o=edge&&doorTo(p.xy);return {...p,from,...(o?{area:called(o)}:{})};})};
   list=within(reach*1.6);out=3;}
  if(!list.length)return null;
  if(name)list=list.map(p=>main(p)?p:{...p,cost:p.cost+1.5});if(!wantsBack)list=list.map(p=>backroom(p)?{...p,cost:p.cost+3}:p);
  // Only "Target Optical" inside, and a Target just past the edge: that's the one that was meant.
  if(!out&&all.some(main)&&!list.some(main))list.push(...within(reach*1.6).filter(main).map(p=>({...p,cost:p.cost-3})));
  // One branch may be on file as "Pret", the rest as "Pret A Manger". They're the same chain, so only the spot counts.
  const exact=new Set(list.filter(p=>p.match===0).map(p=>key(p.label))),door=edge?doorTo:h.city?()=>null:await nextDoor(h.hood),best=Math.min(...list.map(p=>p.match+(p.loose?.8:0)));
  list=list.map(p=>{const other=door(p.xy),deep=o=>apart(p.xy,o.xy)/o.km/1000;return {p,other,cost:p.cost-(main(p)||exact.has(key(p.label))?p.match*2.2:0)+(edge&&edge.off(p.xy)>0?.45:0)+(other?.7+reach*.00035*(.5+Math.min(2,Math.max(0,deep(h.hood)-deep(other)))):0),far:apart(p.xy,h.hood.xy)+(other?150*Math.max(0,deep(h.hood)-deep(other)):0)};}).sort((a,b)=>a.cost-b.cost);
  // Every one of them is next door: say so, with how far that is. "Philz Mission" has none in the Mission itself.
  if(look&&h.last&&!h.part&&!h.far&&!word&&(list.some(x=>main(x.p))?list.filter(x=>main(x.p)||sister(x.p)):list).every(x=>x.other||(edge?gapOf(x.p)>EDGE:gapOf(x.p)>reach))){const l=list.filter(x=>x.p.match<=.6&&!x.p.loose&&(main(x.p)||!list.some(y=>main(y.p))&&(wantsBack||!backroom(x.p))));if(l.length)return {hood:h.hood,score:h.score-best*3-out-1,rest:h.rest,last:true,near:!h.town,closest:true,list:l.sort((a,b)=>a.far-b.far).slice(0,5).map(({p,other})=>({...p,gap:gapOf(p),from,area:other?called(other):''}))};}
  if(list.some(x=>!x.other)||word)list=list.filter(x=>!x.other||x.p.match<=.9||x.p.signed);if(!list.length)return null;
  // Sizes are guesses, and a town's more than most. No name is better than the wrong town.
  return {hood:h.hood,score:h.score-best*3-out,rest:h.rest,last:h.last,near:!h.far&&!h.town,list:list.slice(0,6).map(({p,other})=>{const o=other||h.hood,name=(o.border?o.border.off(p.xy)>EDGE:apart(p.xy,o.xy)/o.km/1000>(o.km>4?.7:1.3))?'':other?called(other):place;return {...p,sub:[p.sub,p.sub?.includes(name)?'':name].filter(Boolean).join(' · ')};})};
 }));
 let good=got.filter(Boolean).sort((a,b)=>b.score-a.score);if(!good.length)return null;const twins=(a,b)=>a.hood.keys.some(k=>b.hood.keys.includes(k));
 // The neighborhood by that name in your city has none inside, and one 40 km away does: still yours, with the closest ones.
 const inside=good.filter(g=>!g.closest),yours=at&&inside.length&&good.find(g=>g.closest&&g.near&&inside.every(o=>twins(o,g)&&apart(o.hood.xy,at)>apart(g.hood.xy,at)+20000));
 if(yours)good=[yours];else if(inside.length)good=inside;
 // On file twice, as a district and as its middle: go by the one the stores are closest to.
 else{const [g]=good,same=good.filter(o=>o===g||twins(o,g)&&apart(o.hood.xy,g.hood.xy)<Math.max(o.hood.km,g.hood.km)*1000).sort((a,b)=>a.list[0].gap-b.list[0].gap);good=[same[0],...good.filter(o=>!twins(o,g))];}
 // Koreatown is the one in your city. The one 40 km out only counts when yours has nothing.
 if(at&&good.length>1&&!good[0].closest)good=good.filter((g,i)=>!i||apart(g.hood.xy,at)<apart(good[0].hood.xy,at)+8000||!twins(g,good[0]));const list=[];
 good.forEach((g,i)=>{for(const p of g.list.slice(0,i?2:6))if(!list.some(o=>apart(o.xy,p.xy)<200&&key(o.label)===key(p.label)))list.push(p);});
 return {list:list.slice(0,8),near:good[0].near,rest:good[0].rest,last:good[0].last,closest:!!good[0].closest};
}
