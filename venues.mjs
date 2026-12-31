// Restaurants, cafés, shops and other named venues, searched on the device.
import {places,crossStreet,hanName as onSign} from './entry.mjs?v=139';
import {trad,otherSpelling} from './waypoints.mjs?v=147';
import {loadMarks,loadFar,matchMarks,judge,borrowed,fold as plain} from './marks.mjs?v=147';
import {townAt} from './names.mjs?v=139';
import {moreFiles} from './more.mjs?v=148';
import {otherBrand} from './brands.mjs?v=147';
const cache=new Map();
const fold=s=>trad(s.normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').replace(/臺/g,'台')).replace(/['’.]/g,'');
export const norm=s=>fold(String(s)).replace(/[^\p{L}\p{N}]+/gu,' ').trim();
// Hundreds of thousands of names stay as one long text per file, which is quick to search and light on memory.
const index=text=>{const hay='\n '+fold(text).replace(/[^\p{L}\p{N}\n]+/gu,' ').replace(/ ?\n ?/g,' \n ')+' \n';return index1(hay);};
const index1=hay=>{const at=[];for(let i=hay.indexOf('\n');i>=0;i=hay.indexOf('\n',i+1))at.push(i);return {hay,at:Int32Array.from(at)};};
// Words that start like w with one letter wrong, missing, extra or swapped after the first.
const typo=w=>{const L='[^ \\n]',o=new Set();for(let i=1;i<w.length;i++){const a=w.slice(0,i),b=w.slice(i+1);o.add(a+L+b);o.add(a+b);o.add(a+L+w.slice(i));if(i<w.length-1)o.add(a+w[i+1]+w[i]+w.slice(i+2));}return new RegExp(' (?:'+[...o].join('|')+')','g');};
const lineAt=(at,p)=>{let a=0,b=at.length-1;while(a<b){const m=(a+b+1)>>1;at[m]<=p?a=m:b=m-1;}return a;};
// "3150 S Paradise Rd." and "3150 Paradise Road" are the same address.
const roadWord={street:'st',avenue:'ave',boulevard:'blvd',road:'rd',drive:'dr',lane:'ln',parkway:'pkwy',highway:'hwy',place:'pl',court:'ct',circle:'cir',south:'s',north:'n',east:'e',west:'w'};
// The compass letter goes last and unit numbers go away: "3355 S Las Vegas Blvd # 9" is "3355 las vegas blvd s".
export const road=s=>{const w=norm(String(s).replace(/(?:#|\b(?:suite|ste|unit|apt)\b).*$/i,'')).split(' ').map(x=>roadWord[x]||x),at=w.findIndex((x,i)=>i&&/^[nsew]$/.test(x));return (at>0?[...w.slice(0,at),...w.slice(at+1),w[at]]:w).join(' ');};
// Street addresses, from the addresses of the places there.
function byAddress(all,raw,near){
 const q=road(raw),no=q.split(' ')[0],out=new Map();if(!/^\d+[a-z]? \S{2}/.test(q))return [];
 for(const p of all)if(p.street)for(let i=0;i<p.size;i++){const s=p.street[i];if(!s||!s.startsWith(no)||s[no.length]!==' ')continue;const k=road(s);if(k!==q&&!k.startsWith(q))continue;const o=out.get(k)||{label:s.replace(/\s*(?:#|\b(?:suite|ste|unit|apt)\b).*$/i,''),xs:[],full:k===q,part:k.replace(/ [nsew]$/,'')===q};o.xs.push([p.lat[i],p.lon[i]]);out.set(k,o);}
 const half=[...out.values()].filter(o=>o.part);if(half.length===1)half[0].full=true;
 const mid=l=>l.sort((a,b)=>a-b)[l.length>>1];
 return [...out.values()].map(o=>{const xy=[mid(o.xs.map(x=>x[0])),mid(o.xs.map(x=>x[1]))];return {label:o.label,xy,kind:'pin',type:'address',address:o.label,match:o.full?0:1,cost:(o.full?-1:1)+Math.min(12,apart(xy,near)/1000)*.05};}).sort((a,b)=>a.cost-b.cost).slice(0,4);
}
const lineText=(x,i)=>x.hay.slice(x.at[i]+1,x.at[i+1]).trim();
async function part(city,n){
 const r=await fetch(`/poi-places-${city}-${n}.bin?v=5`);if(!r.ok||!r.body)throw Error();return openPlaces(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json());
}
export function openPlaces(d){
 const size=d.lat.length,lat=new Float64Array(size),lon=new Float64Array(size);let la=0,lo=0;for(let i=0;i<size;i++){lat[i]=(la+=d.lat[i])/1e5;lon[i]=(lo+=d.lon[i])/1e5;}
 return {size,lat,lon,names:d.names.split('\n'),english:d.english.split('\n'),kind:d.kind,kinds:d.kinds,kindKeys:d.kinds.map(norm),weak:d.weak,street:d.street?d.street.split('\n'):null,text:[index(d.names),index(d.english)]};
}
// Restaurants, hotels and sights are in the first file; shops and services follow in the second.
function files(city){if(!cache.has(city)){const x={done:[],first:null,all:null};const get=n=>part(city,n).then(p=>{x.done.push(p);return p;});x.first=get(1);x.all=Promise.all([x.first,get(2)]);x.all.catch(()=>cache.delete(city));cache.set(city,x);}return cache.get(city);}
export const loadVenues=city=>files(city).all;
// Brings the lists to the phone without opening them, for searching without a signal (sw.js keeps them).
export const fetchVenues=async city=>{for(const n of [1,2])await fetch(`/poi-places-${city}-${n}.bin?v=5`).then(r=>r.arrayBuffer());};
const words={coffee:['Café','Coffee roastery'],cafe:['Café'],cafes:['Café'],restaurants:['Restaurant'],food:['Restaurant','Fast food','Food court'],drinks:['Bar','Pub'],bars:['Bar','Pub'],drugstore:['Drugstore','Pharmacy'],pharmacy:['Pharmacy','Drugstore'],grocery:['Supermarket'],groceries:['Supermarket'],gym:['Gym'],hotels:['Hotel'],church:['Church'],doctor:['Doctor','Clinic'],bakery:['Bakery'],movies:['Cinema'],'餐廳':['Restaurant'],'咖啡':['Café'],'咖啡廳':['Café'],'藥局':['Pharmacy'],'便利商店':['Convenience store'],'超市':['Supermarket'],'飯店':['Hotel']};
const solid=/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
const tier=(name,q,parts)=>rung(name.startsWith('the ')&&!q.startsWith('the ')?name.slice(4):name,q,parts);
const rung=(key,q,parts)=>key===q?0:key.startsWith(q)?(key[q.length]===' '?.4:1):(' '+key).includes(' '+q)?1.4:solid.test(q)&&key.includes(q)?1.6:parts.every(w=>(' '+key).includes(' '+w))?2:q.length>3&&key.includes(q)?3:Infinity;
// Flat is close enough nearby. Far away it isn't: Taipei to San Francisco goes over the Pacific, not around the other side.
const round=(a,b)=>{const r=Math.PI/180,x=Math.sin((b[0]-a[0])*r/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin((b[1]-a[1])*r/2)**2;return 12742000*Math.asin(Math.sqrt(Math.min(1,x)));};
export const apart=(a,b)=>Math.abs(a[1]-b[1])<3&&Math.abs(a[0]-b[0])<3?Math.hypot((a[0]-b[0])*111195,(a[1]-b[1])*111195*Math.cos(a[0]*Math.PI/180)):round(a,b);
// One wrong, missing, extra or swapped letter, for a word that may still be half typed.
function near1(a,b){
 if(b.startsWith(a))return true;let i=0;while(i<a.length&&a[i]===b[i])i++;const x=a.slice(i),y=b.slice(i);
 return y.slice(1).startsWith(x.slice(1))||y.startsWith(x.slice(1))||y.slice(1).startsWith(x)||x.length>1&&y.length>1&&x[0]===y[1]&&x[1]===y[0]&&y.slice(2).startsWith(x.slice(2));
}
function searchPart(p,q,parts,kinds,near,cost,loose){
 const best=new Map(),keep=(i,t)=>{if(t<(best.get(i)??Infinity))best.set(i,t);},longest=parts.reduce((a,b)=>b.length>a.length?b:a,'');
 for(const x of p.text){if(!loose){let last=-1;for(let at=x.hay.indexOf(longest);at>=0;at=x.hay.indexOf(longest,at+1)){const i=lineAt(x.at,at);if(i===last||i>=p.size)continue;last=i;const t=tier(lineText(x,i),q,parts);if(t<Infinity)keep(i,t);}continue;}
  // Second try: ignore spaces ("dintaifung"), then forgive one typo in each longer word.
  const tight=parts.join('');if(tight.length>3){x.tight??=index1(x.hay.replace(/ /g,''));for(let at=x.tight.hay.indexOf(tight);at>=0;at=x.tight.hay.indexOf(tight,at+1)){const i=lineAt(x.tight.at,at);if(i<p.size)keep(i,2.4);}}
  if(longest.length>4)for(const m of x.hay.matchAll(typo(longest))){const i=lineAt(x.at,m.index);if(i>=p.size||best.has(i))continue;const w=lineText(x,i).split(' ');if(parts.every(a=>w.some(b=>a.length>3?b[0]===a[0]&&near1(a,b):b.startsWith(a))))keep(i,2.8);}}
 if(!loose){const ids=new Map();p.kinds.forEach((k,i)=>{if(kinds.includes(k))ids.set(i,.35);else if(q.length>3&&(' '+p.kindKeys[i]).includes(' '+q))ids.set(i,p.kindKeys[i].startsWith(q)?.6:.9);});if(ids.size)for(let i=0;i<p.size;i++){const t=ids.get(p.kind[i]);if(t!==undefined&&!(best.get(i)<=1))keep(i,t);}}
 const out=[];for(const [i,t] of best){const xy=[p.lat[i],p.lon[i]];out.push({i,t,cost:cost(t,xy)+(p.weak[i]==='1'?1:p.weak[i]==='2'?.3:0),loose:p.weak[i]!=='0'});}
 return out.sort((a,b)=>a.cost-b.cost).slice(0,60).map(({i,t,cost,loose})=>{const name=p.names[i],en=p.english[i],latin=en&&/\p{Script=Han}/u.test(name)&&!/\p{Script=Han}/u.test(q)&&!/\p{Script=Han}/u.test(en);return {label:latin?en:name,english:latin?name:en,address:p.street?.[i]||'',xy:[p.lat[i],p.lon[i]],kind:'venue',type:p.kinds[p.kind[i]],match:t,cost,loose};});
}
// The rest of the region's places come over the network. What's on the phone doesn't wait for them: when they're late and
// hold a real match, the search runs again.
let late=null;export const onLate=fn=>{late=fn;};
function onItsWay(job,fits){
 let missed=false;const got=job.catch(()=>[]);got.then(l=>{if(missed&&l.some(fits))late?.();});
 return ms=>{missed=false;return Promise.race([got,new Promise(done=>setTimeout(()=>{missed=true;done([]);},ms))]).then(l=>{if(l.length)missed=false;return l;});};
}
// Good name matches first, and the closest branch first when several match equally well.
// Landmarks and airports were checked by hand, so they beat other pins with the same name.
const checked=p=>p.kind==='landmark'||p.kind==='airport',sure=p=>checked(p)&&p.score===0;
// One of a kind: the exact name counts more than how far away it is.
const landmarkType=/park|historic|geographic|beach|museum|stadium|zoo|aquarium|college|university|education|hospital|hotel|resort|casino|shopping mall|^arts|theat|music venue|library|monument|pier|travel|transport|station|terminal|attraction|viewpoint|marina|campus|event|garden|sports and recreation|government|civic|community|airport|^place$|landmark|plaza|bridge/i,single=new Set(['attraction','museum','university','college','stadium','station','zoo','theme_park','hospital','theatre','townhall','arts_centre','aquarium','ferry_terminal','monument','mall','hotel']);
// A listing with no street address, named like a well-known landmark that is somewhere else.
// "Golden Gate Bridge, San Francisco, California" and "Santa Monica Pier Los Angeles" borrow the name the same way,
// and so does a "pier" or "attraction" far from the pier whose name it starts with.
const regionEnd=/ (?:ca|calif|california|usa|united states|los angeles|san francisco|las vegas)$/,sightType=/pier|beach|attraction|landmark|amusement park|historic|monument|viewpoint/i;
const famousEnough=(m,n)=>m.fame>=20||m.fame>=10&&n.includes(' ');
export const wrongPin=(marked,p)=>{
 const full=norm(p.label);let bare=full;while(regionEnd.test(bare))bare=bare.replace(regionEnd,'');
 const names=[full,norm(p.label.split(',')[0]),bare],same=marked.filter(m=>m.names.some(n=>names.includes(n)&&famousEnough(m,n)));
 if(same.length)return same.every(m=>apart(m.xy,p.xy)>2500);
 return sightType.test(p.type||'')&&marked.some(m=>m.names.some(n=>n.includes(' ')&&famousEnough(m,n)&&full.startsWith(n+' '))&&apart(m.xy,p.xy)>5000);
};
// What people in Taipei and Taichung call a hospital or school whose sign says something longer. Every full name is in the landmark list.
const shortNames={tp:{'台大醫院':'國立臺灣大學醫學院附設醫院','榮總':'臺北榮民總醫院','北榮':'臺北榮民總醫院','台北榮總':'臺北榮民總醫院','三總':'三軍總醫院','北醫':'臺北醫學大學附設醫院','北醫附醫':'臺北醫學大學附設醫院','北醫附設醫院':'臺北醫學大學附設醫院','林口長庚':'林口長庚紀念醫院','林口長庚醫院':'林口長庚紀念醫院','馬偕':'馬偕紀念醫院','國泰醫院':'國泰醫院總院','雙和醫院':'衛生福利部雙和醫院','台北慈濟':'佛教慈濟綜合醫院台北院區','台北慈濟醫院':'佛教慈濟綜合醫院台北院區','和信醫院':'和信治癌中心醫院','淡大':'淡江大學','文大':'中國文化大學'},
 tc:{'中榮':'臺中榮民總醫院','榮總':'臺中榮民總醫院','中國附醫':'中國醫藥大學附設醫院','中國醫':'中國醫藥大學附設醫院','中山附醫':'中山醫學大學附設醫院(大慶院區)','台中慈濟':'臺中慈濟醫院','中興大學':'國立中興大學','興大':'國立中興大學','科博館':'國立自然科學博物館','歌劇院':'臺中國家歌劇院','勤美':'勤美誠品綠園道'}};
// Names for a kind of place that aren't its everyday word.
const kindNames={usps:['Post office'],'us post office':['Post office'],'united states postal service':['Post office'],'us postal service':['Post office']};
// What people call a place when the maps spell it out.
const nicknames={'sf state':'san francisco state university','sfsu':'san francisco state university','sf state university':'san francisco state university'};
export async function findPlaces(city,raw,near,addressSearch){
 raw=nicknames[norm(raw)]||raw;const q=norm(raw),parts=q.split(' ');if(q.length<1)return [];
 const generic=!!words[q],cost=(t,xy)=>t*2.2+Math.min(12,apart(xy,near)/1000)*.35,number=/^\d+[a-z]? \S/i.test(raw.trim()),fits=p=>searchPart(p,q,parts,[],near,cost,false).some(x=>x.match<=1.6),
  rest=generic?null:onItsWay(moreFiles(city,number?road(raw):raw),fits),[known,held,marked,extra]=await Promise.all([places(city,trad(raw),addressSearch).catch(()=>null),files(city).first.then(()=>files(city).done,()=>null),loadMarks(city),rest?rest(number?900:80):[]]),stars=await Promise.race([loadFar(),new Promise(done=>setTimeout(done,600,[]))]);if(!known&&!held)throw Error('Search unavailable');
 const all=held||extra.length?[...held||[],...extra]:null,more=new Set(extra),add=async how=>{const got=(await(how?onItsWay(moreFiles(city,raw,how),fits)(900):rest(900))).filter(p=>!more.has(p));for(const p of got)more.add(p);return got;};
 const out=[];
 for(const p of known||[]){const xy=[p.lat,p.lon],street=p.kind==='address'||p.kind==='intersection';out.push({label:p.label,xy,kind:'pin',type:p.kind==='landmark'?'':p.kind,address:p.address||'',cross:p.cross,match:street?(p.score<1?0:2):p.score,known:!street&&(checked(p)||single.has(p.kind)||p.kind==='park'),cost:street&&p.score<1?-1:sure(p)?-.6:checked(p)&&p.score<=1&&q.length>3?.2:p.score===0&&single.has(p.kind)?Math.min(.4,cost(0,xy)):cost(p.score+(p.kind==='address'?1:0),xy)});}
 // A name typed in full always counts. A part of one only for places that are widely known or close by, and never
 // for a word like "coffee" that asks for a kind of place.
 const famous=matchMarks(marked,trad(raw)).filter(m=>!m.score||!words[q]&&(m.fame>=15||apart(m.xy,near)<3000||q.length>=10&&(m.head||m.score>1)));// Typed in Chinese: show the place's Chinese name, so it ranks as the name you typed.
 const hanName=m=>{if(!/\p{Script=Han}/u.test(raw)||/\p{Script=Han}/u.test(m.label))return null;const typed=norm(trad(raw)).replace(/臺/g,'台');return m.names.find(x=>x===typed)||m.names.find(x=>/\p{Script=Han}/u.test(x)&&x.includes(typed))?.replace(/^捷運/,'')||null;};
 // "Fremont Street" is the Fremont Street Experience, not a casino listing that carries the street's name.
 if(/ (street|st|avenue|ave|boulevard|blvd|road|rd)$/.test(q))for(const m of famous)if(m.score===1&&/^(Attraction|District|Shopping area|Pedestrian)$/.test(m.type)&&m.names[0].startsWith(q+' '))m.score=0;
 const full=shortNames[city]?.[q],own1=full&&marked.find(m=>m.names.includes(plain(full)));if(own1){const at=famous.findIndex(m=>m.label===own1.label);if(at>=0)famous.splice(at,1);out.push({label:full,english:own1.label,xy:own1.xy,kind:'pin',type:own1.type,mark:true,address:'',match:0,known:true,weak:false,cost:-1});}
 for(const m of famous)out.push({label:hanName(m)||m.label,english:hanName(m)?m.label:undefined,xy:m.xy,kind:'pin',type:m.type,mark:true,address:'',match:m.score>1?2.5:m.score,known:true,weak:m.score>0&&m.fame<15&&apart(m.xy,near)>=3000,cost:(m.score>1?.6:m.score?.2:-.7)-Math.min(.3,m.fame/400)+Math.min(12,apart(m.xy,near)/1000)*.004});
 out.push(...byAddress(all||[],raw,near));const kinds=words[q]||kindNames[q]||[];
 const look=(p,q,parts,kinds,loose)=>{for(const x of searchPart(p,q,parts,kinds,near,cost,loose)){if(kindNames[q]&&/fed ?ex|\bups\b|dhl/i.test(x.label))continue;if(more.has(p))x.more=true;out.push(x);}};
 for(const p of all||[])look(p,q,parts,kinds,false);
 const other=otherSpelling(q);if(other!==q)for(const p of all||[])look(p,other,other.split(' '),[],false);
 // Signs in Taiwan: 迪化街商圈 is what people mean by 迪化街, and a road's night market goes by its Chinese name.
 if(city==='tp'||city==='tc'){const sign=onSign(raw);if(sign)for(const p of all||[])look(p,sign,[sign],[],false);for(const p of out)if(norm(p.label)===q+'商圈')Object.assign(p,{match:0,known:true,cost:-.8});}
 // A chain's branches here can be on file in the other language.
 const twin=city==='tp'||city==='tc'?otherBrand(raw):null;
 if(twin){const k=norm(trad(twin.name)),had=new Set(out.map(p=>p.xy.join())),from=out.length;for(const p of all||[])look(p,k,k.split(' '),[],false);
  for(const p of out.splice(from))if(!had.has(p.xy.join())){if(norm(p.label)===k)Object.assign(p,{label:twin.typed,english:p.label});else if(!p.english)p.english=twin.typed;out.push(p);}}
 // Nothing here has the name: now the wait is worth it.
 if(rest&&!extra.length&&!out.some(p=>p.match<=1.4))for(const p of await add())look(p,q,parts,[],false);
 // "powells books" is Powell's City of Books: no name has it in one piece, so look up its rarest word.
 if(!generic&&parts.length>1&&!/^\d/.test(q)&&!out.some(p=>p.match<=1.4))for(const p of await add('words'))look(p,q,parts,[],false);
 if(!/^\d/.test(q)&&!out.some(p=>p.match<=2)){for(const p of [...held||[],...more])look(p,q,parts,kinds,true);if(!generic&&!out.some(p=>p.match<=2.8))for(const p of await add('loose'))look(p,q,parts,[],true);}
 // "cheese board berkeley": the last word is often an area, so try once more without it.
 if(!out.length&&parts.length>1&&!/^\d/.test(q)){const left=parts.slice(0,-1);while(left.length>1&&/^(to|in|at|on|of|the|and|near|from|by)$/.test(left.at(-1)))left.pop();const shorter=(await findPlaces(city,left.join(' '),near,addressSearch)).map(p=>({...p,match:Math.max(p.match,2)}));await famousFar(shorter,raw,near);return shorter;}
 for(const p of out)if(p.kind==='venue'&&judge(marked,p.label,p.xy,p.type,apart)==='unchecked')p.cost+=1;
 // A far, little-known place matched only by part of its name ranks below results that start with what was typed.
 if(out.some(p=>!p.weak&&(norm(p.label)+' ').startsWith(q+' ')))for(const p of out)if(p.weak)p.cost+=1.5;
 out.sort((a,b)=>a.cost-b.cost||a.label.length-b.label.length);const kept=[],marks=(known||[]).filter(sure).map(p=>({name:norm(p.label),xy:[p.lat,p.lon]})),one=(known||[]).filter(p=>p.score===0&&single.has(p.kind)),only=one.length&&one.every(p=>apart([p.lat,p.lon],[one[0].lat,one[0].lon])<1200)?norm(one[0].label):null,near1k=(known||[]).filter(checked).map(p=>({name:norm(p.label),xy:[p.lat,p.lon]}));
 for(const p of out){if(p.kind==='venue'){const verdict=judge(marked,p.label,p.xy,p.type,apart);if(verdict==='wrong'||!p.address&&wrongPin(marked,p)||borrowed(marked,p,apart)||borrowed(stars,p,apart)||famous.some(m=>m.names.includes(norm(p.label))&&apart(m.xy,p.xy)<2500))continue;}if(!p.mark&&famous.some(m=>norm(m.label)===norm(p.label)&&apart(m.xy,p.xy)<600))continue;if(only&&p.kind==='venue'&&(norm(p.label)===only||norm(p.label)===q||p.english&&norm(p.english)===only)&&landmarkType.test(p.type))continue;if(p.kind==='venue'&&marks.some(m=>(norm(p.label)===q||norm(p.label)===m.name)&&(marks.length===1||p.type==='Airport'||apart(m.xy,p.xy)<600))||p.kind==='venue'&&near1k.some(m=>norm(p.label)===m.name&&apart(m.xy,p.xy)<1200))continue;if(kept.some(k=>apart(k.xy,p.xy)<120&&(norm(k.label)===norm(p.label)||p.english&&norm(k.label)===norm(p.english)||k.english&&norm(k.english)===norm(p.label))))continue;kept.push(p);if(kept.length===20)break;}
 for(const p of kept){const by=p.kind==='venue'||p.mark?await crossStreet(city,p.xy).catch(()=>null):p.cross;
  p.sub=p.mark?[p.type,by&&'near '+by].filter(Boolean).join(' · '):p.kind==='venue'?[p.english,p.type,p.address,by?'near '+by:p.more?await townAt(p.xy).then(t=>t&&'near '+t,()=>''):''].filter(Boolean).join(' · '):p.type==='intersection'?'Intersection':[p.address!==p.label&&p.address,by&&'near '+by].filter(Boolean).join(' · ')||(p.type==='address'?'Address':'');p.away=apart(p.xy,near);}
 await famousFar(kept,raw,near);
 // "City Hall" in San Francisco means San Francisco City Hall.
 const own={sf:'san francisco',la:'los angeles',lv:'las vegas'}[city],main=own?kept.findIndex(p=>norm(p.label)===own+' '+q):-1;if(main>=0){const [p]=kept.splice(main,1);kept.unshift({...p,match:0,cost:-1,known:true,mark:true});}
 return kept;
}
// "Space Needle" typed in San Francisco means the one in Seattle, unless a place near you has that very name.
async function famousFar(kept,raw,near){
 const q=plain(raw).replace(/^the /,'');if(q.length<6||/^\d+ /.test(q))return;
 const all=await loadFar(),bare=n=>n.replace(/^the /,''),main=all.find(m=>bare(plain(m.label))===q),named=all.filter(m=>m.names.some(n=>bare(n)===q)),m=main||named[0];if(!m||apart(m.xy,near)<50000||kept.some(p=>apart(p.xy,m.xy)<3000&&plain(p.label).includes(q)))return;
 // Another name for a far place ("City Hall" for Linnahall in Tallinn) never outranks what's near you with those words in its name.
 // Nor does a name several famous places share (Union Station is in Toronto, Chicago and Washington).
 if((!main||named.length>1)&&kept.some(p=>apart(p.xy,near)<50000&&(' '+plain(p.label)+' ').includes(' '+q+' ')))return;
 let at=0;kept.forEach((p,i)=>{if(plain(p.label).replace(/^the /,'')===q&&apart(p.xy,near)<30000)at=i+1;});
 const town=await townAt(m.xy).catch(()=>'');
 kept.splice(at,0,{label:m.label,xy:m.xy,kind:'pin',type:m.type,sub:[m.type,town&&'near '+town].filter(Boolean).join(' · '),address:'',match:0,known:true,mark:true,world:true,lead:!at,cost:-1,away:apart(m.xy,near)});
}
// The same search in any set of files, for places outside the five cities.
export function searchPlaces(all,raw,near,stars=[]){
 const q=norm(raw),parts=q.split(' '),kinds=words[q]||[],out=[],kept=[],cost=(t,xy)=>t*2.2+Math.min(12,apart(xy,near)/1000)*.35;if(!q)return [];
 for(const p of all)out.push(...searchPart(p,q,parts,kinds,near,cost,false));
 // "Joe's Pizza Carmine": the name first, then the street it's on.
 if(!out.some(p=>p.match<=1.3))for(let n=parts.length-1;n;n--){const head=parts.slice(0,n),tail=parts.slice(n);if(head.join('').length<3||tail.join('').length<3)continue;
  for(const p of all)for(const x of searchPart(p,head.join(' '),head,[],near,cost,false)){const on=norm(x.address).split(' ');if(x.match<=1.3&&tail.every(w=>on.some(a=>a.startsWith(w))))out.push({...x,match:.5,cost:x.cost+1});}
 }
 if(!/^\d/.test(q)&&!out.some(p=>p.match<=2))for(const p of all)out.push(...searchPart(p,q,parts,kinds,near,cost,true));
 out.sort((a,b)=>a.cost-b.cost||a.label.length-b.label.length);
 for(const p of out){if(borrowed(stars,p,apart)||kept.some(k=>apart(k.xy,p.xy)<120&&norm(k.label)===norm(p.label)))continue;p.sub=[p.english,p.type,p.address].filter(Boolean).join(' · ');p.away=apart(p.xy,near);kept.push(p);if(kept.length===20)break;}
 return kept;
}
// Turns a calendar location or a pasted address into search attempts, most exact first.
export function readLocation(text){
 const raw=String(text||'').slice(0,600).trim();if(!raw)return {tries:[]};
 const at=raw.match(/@(-?\d{1,2}\.\d{3,}),(-?\d{1,3}\.\d{3,})/)||raw.match(/[?&](?:q|ll|query|destination|daddr)=(?:loc:)?(-?\d{1,2}\.\d{3,})(?:,|%2C)\s*(-?\d{1,3}\.\d{3,})/i)||raw.match(/^\(?\s*(-?\d{1,2}\.\d{3,})\s*,\s*(-?\d{1,3}\.\d{3,})\s*\)?$/);
 const xy=at?[+at[1],+at[2]]:null;
 const city=/san francisco|\bCA(?:lifornia)?\b,?\s*94\d{3}|舊金山/i.test(raw)?'sf':/las vegas|\bNV\b,?\s*89[01]\d{2}|henderson,? nv/i.test(raw)?'lv':/los angeles|santa monica|santa barbara|beverly hills|anaheim|\birvine\b|long beach,? ca|pasadena,? ca|(west |north )?hollywood,? ca|costa mesa|(newport|huntington|laguna) beach|malibu|\bventura,? ca|\bCA(?:lifornia)?\b,?\s*(?:90\d|91[0-8]|92[678]|93[01])\d{2}/i.test(raw)?'la':/taichung|[台臺]中/i.test(raw)?'tc':/taipei|[台臺]北|新北/i.test(raw)?'tp':null;
 const online=/zoom\.us|teams\.microsoft|meet\.google|webex|microsoft teams|^(online|virtual|zoom|phone|call)\b/i.test(raw);
 const clean=raw.replace(/https?:\/\/\S+/g,' ').replace(/[()（）]/g,',').split(/[\n,;，、|]+/).map(s=>s.trim()).filter(Boolean);
 const tries=[],add=s=>{s=s.replace(/\s+/g,' ').replace(/(\d\S* (?:\S+ )*?)av\b\.?/i,'$1Ave').trim();if(s.length>1&&!tries.includes(s))tries.push(s);};
 const junk=/^(u\.?\s?s\.?(\s?a\.?)?|(the )?united states( of america)?|america|taiwan( \d+)?|台灣|臺灣|r\.?o\.?c\.?|ca|california|san francisco|las vegas|los angeles|santa monica|santa barbara|anaheim|irvine|long beach|pasadena|beverly hills|costa mesa|newport beach|huntington beach|nv|nevada|(nv|nevada)\s*\d{5}(-\d{4})?|taipei( city)?|new taipei( city)?|taichung( city)?|\d{3,6}|(ca|california)\s*\d{5}(-\d{4})?|.*\bdist(rict|\.)?|.*\bcounty|(suite|ste|unit|floor|fl|room|rm|apt|#)\.?\s*\S*|\d+\s*(f|fl|floor|樓)|b\d+)$/i;
 const cut=clean.filter(s=>!junk.test(s)),han=cut.map(s=>s.replace(/^\d{3,6}\s*/,'').replace(/^(台灣|臺灣)/,'').replace(/^\d{3,6}/,'')).find(s=>/\p{Script=Han}.*\d+(?:[-之]\d+)?\s*號/u.test(s));
 if(han)add(han.match(/^.*?\d+(?:[-之]\d+)?\s*號/u)[0].replace(/^[台臺新][北中]市/u,''));
 cut.forEach((s,i)=>{const no=s.match(/^(?:no\.?\s*)?(\d+[a-z]?(?:-\d+)?)$/i);if(no){const next=cut.slice(i+1,i+5),road=next.find(x=>/[a-z]{3}/i.test(x)&&/\b(rd|road|st|street|ave|avenue|blvd|boulevard|dr|way)\b/i.test(x)),bits=next.slice(0,next.indexOf(road)+1).filter(x=>!/^(ln|lane|aly|alley)\b/i.test(x)||x===road);if(road)add(no[1]+' '+bits.join(' '));}
  else if(/^(?:no\.?\s*)?\d+[a-z]?(?:-\d+)?\s+\S*[a-z]/i.test(s))add(s.replace(/^no\.?\s*/i,'').replace(/\s+(#|suite|ste|unit|apt|floor|fl)\b.*$/i,''));});
 const address=tries.length;const first=cut.find(s=>!/^\d/.test(s)&&!/號/.test(s)&&!/\b(rd|road|st|street|ave|av|avenue|blvd|boulevard|dr|drive|way|lane|ln|pl|place|ct|court)\.?$/i.test(s)&&!/^(no\.?\s*\d|sec(tion|\.)?\s*\d|ln|lane)/i.test(s));if(first)add(first);
 return {xy,city,online:online&&!address&&!xy,tries,address,name:first||''};
}
// "Section 5" and "Lane 5" are different places, so an address only counts as exact when those parts agree too.
export function sameAddress(query,p){
 if(p.type!=='address'||p.match!==0)return false;if(p.tc)return true;if(/\p{Script=Han}/u.test(query))return !/巷|弄/.test(query)||/lane|alley|ln\b/i.test(p.label);
 const part=(s,re)=>(s.match(re)||[])[1]||'',sec=/\bsec(?:tion|\.)?\s*(\d+)/i,lane=/\b(?:lane|ln\.?)\s*(\d+)/i,alley=/\b(?:alley|aly\.?)\s*(\d+)/i;
 return [sec,lane,alley].every(re=>part(query,re)===part(p.label,re));
}
