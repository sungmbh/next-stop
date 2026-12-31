// Well-known places (universities, airports, stadiums, museums, parks, malls, hospitals and so on) with the position
// OpenStreetMap gives them, kept only where Wikidata knows the place too. The bulk business listings are anyone's pins,
// so for these places this list decides where they are. Built from OpenStreetMap (ODbL) and Wikidata (CC0).
const cache=new Map();
export const fold=s=>String(s??'').normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').replace(/臺/g,'台').replace(/['’.]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const kinds={university:'University',college:'College',aerodrome:'Airport',place_of_worship:'Place of worship',arts_centre:'Arts centre',townhall:'City hall',ferry_terminal:'Ferry terminal',conference_centre:'Convention center',exhibition_centre:'Convention center',events_venue:'Event venue',theme_park:'Theme park',department_store:'Department store',train_station:'Station',retail:'Shopping area'};
export const openMarks=rows=>rows.map(([label,also,lat,lon,type,fame])=>({label,names:[label,...also].map(fold).filter(Boolean),/* UCSF, LACMA, SFMOMA */short:fame>=20&&/univ|college|museum|airport|aerodrome|conference|exhibition|gallery/.test(type)?also.filter(a=>/^[A-Z]{3,}$/.test(a)).map(fold):[],xy:[lat,lon],type:kinds[type]||(type&&type!=='yes'?type[0].toUpperCase()+type.slice(1).replace(/_/g,' '):''),fame}));
export function loadMarks(city){
 if(city==='w')return Promise.resolve([]); // the world's are in loadFar()
 if(!cache.has(city))cache.set(city,fetch(`/poi-marks-${city}.bin?v=1`).then(r=>{if(!r.ok||!r.body)throw Error();return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();}).then(openMarks).catch(()=>{cache.delete(city);return [];}));
 return cache.get(city);
}
// World-famous places, so their full name finds them from anywhere.
let far=null;
export function loadFar(){
 return far||=fetch('/poi-far.bin?v=1').then(r=>{if(!r.ok||!r.body)throw Error();return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();}).then(openMarks).catch(()=>{far=null;return [];});
}
// One wrong, missing, extra or swapped letter between what was typed and the whole name.
function slip(a,b){
 if(Math.abs(a.length-b.length)>1)return false;let i=0;while(i<a.length&&a[i]===b[i])i++;const x=a.slice(i),y=b.slice(i);
 return x.slice(1)===y.slice(1)||x.slice(1)===y||x===y.slice(1)||x[0]===y[1]&&x[1]===y[0]&&x.slice(2)===y.slice(2);
}
// 0: that is its name. 1: its name starts that way, or holds every word typed. 2: its full name with one slip.
export function matchMarks(marks,text){
 const q=fold(text),words=q.split(' '),han=/\p{Script=Han}/u.test(q);if(q.length<(han?2:3))return [];
 const out=[];for(const m of marks){let score=9;for(const n of m.names){if(n===q){score=0;break;}
  // "忠孝復興" is the station 捷運忠孝復興站. A place that carries the name itself still goes first (動物園 is the zoo).
  if(han&&m.type==='Station'&&n.replace(/^捷運/,'').replace(/(?<!車)站$/,'')===q)score=.5;if(score>1&&q.length>3&&(n.startsWith(q)||words.every(w=>(' '+n).includes(' '+w))||han&&n.includes(q)))score=1;}if(score>2&&!han&&q.length>=8&&m.names.some(n=>slip(q,n)))score=2;if(score<9)out.push({...m,score,head:m.names.some(n=>n.startsWith(q))});}
 // "Cedars Sinai" is the Cedars-Sinai Medical Center, when nothing better known starts that way.
 if(words.length>1&&!out.some(m=>!m.score)){const top=out.filter(m=>m.head).sort((a,b)=>b.fame-a.fame)[0];if(top&&top.fame>=5&&top.type==='Hospital'&&!/ (county|city)$/.test(q)&&top.names.some(n=>n.replace(/ (medical center|hospital)$/,'')===q))top.score=0;}
 const own=out.some(m=>!m.score);for(const m of out)if(m.score===.5)m.score=own?1:0;
 return out.sort((a,b)=>a.score-b.score||b.fame-a.fame).slice(0,6);
}
// Is this the place's own name? Its main one, a longer other one, or the capital letters everyone uses for it.
export function called(marks,text){
 const q=fold(text).replace(/^the /,'');return marks.filter(m=>m.short.includes(q)||m.names.some((n,i)=>(!i||n.includes(' ')||/\p{Script=Han}/u.test(n))&&n.replace(/^the /,'')===q)).concat(matchMarks(marks,text).filter(m=>!m.score&&m.type==='Hospital'));
}
// A listing that carries a well-known place's name, or the name and a town, but sits somewhere else is a wrong pin.
const big=/universit|college|airport|stadium|museum|zoo|aquarium|shopping (mall|center)|^education$/i;
export const bigType=type=>big.test(type||'');
export function judge(marks,label,xy,type,apart){
 if(!bigType(type))return 'ok';const names=[fold(label),fold(String(label).split(',')[0])],same=marks.filter(m=>m.names.some(n=>names.includes(n)));
 if(same.length)return same.some(m=>apart(m.xy,xy)<=2500)?'ok':'wrong';
 return 'unchecked';
}
// The same for sights: 24 pins in and around Paris are called "Eiffel Tower". One that sits away from the real one is
// a wrong pin, unless it's a business of that name (a pub, a restaurant) or a copy in another part of the world.
// Churches are left out where a name belongs to a whole congregation. Names many places share, like "National Museum" or "Royal Palace", say nothing unless the place is world-famous.
const common=new Set('a of and in at de la le du des national museum gallery art arts modern contemporary fine history historical natural science sciences technology city town state county royal imperial grand great old new palace castle stadium arena olympic central opera house theatre theater concert hall library cathedral church temple shrine mosque basilica zoo zoological aquarium botanical garden gardens park square plaza market monument memorial statue tower bridge gate arch observatory planetarium university college station railway terminal airport beach pier north south east west upper lower st saint independence victory liberty freedom republic people peoples war military maritime naval transport archaeological archaeology ethnographic folk municipal metropolitan public hotel hotels casino resort inn'.split(' '));
const families=[
 [/^(Tower|Skyscraper|Arch|Statue|Bridge|Landmark|Attraction|Monument|Pier|Historic building|Viewpoint)$/i,/^place$|attraction|landmark|histor|monument|tower|viewpoint|museum|bridge|pier|beach|arts and entertainment|travel|tour|government|geographic|public fountain|amusement|^park$|skate park|observatory|church|worship|religious/i],
 [/^(Museum|Palace|Castle|Archaeological site|Observatory|Arts centre|Library)$/i,/^place$|attraction|landmark|histor|monument|museum|gallery|palace|castle|arts and entertainment|travel|tour|government|observatory|library/i],
 [/^(Stadium|Opera house|Theatre|Concert hall|Events? venue)$/i,/^place$|stadium|arena|theat|opera|concert|music venue|event venue|arts and entertainment|histor|landmark|attraction|monument|travel|tour|sports and recreation/i],
 [/^(Zoo|Aquarium|Theme park|Amusement park)$/i,/^place$|zoo|aquarium|amusement|theme park|water park|^mountain$|attraction|landmark|arts and entertainment|travel|tour|geographic/i],
 [/^(Cathedral|Temple|Shrine|Basilica)$/i,/^place$|worship|church|cathedral|temple|shrine|histor|landmark|attraction|monument|tour|travel/i],
 [/^(Casino|Hotel)$/i,/hotel|casino|resort|lodging/i]];
// Meters a pin may be off. A zoo has gates far from its middle, a bridge has two ends, and a street of stars is long.
const reach=m=>/^(Bridge|Palace|Zoo|Theme park|Amusement park|Archaeological site)$/i.test(m.type)||/\b(walk|street|strip|boulevard|avenue|drive|beach|coast)\b/.test(m.names[0])?3000:1000;
const the=n=>n.replace(/^the /,'');
export const shared=n=>n.split(' ').every(w=>common.has(w)||/^\d+$/.test(w));
const byName=new WeakMap();
function known(marks){
 let by=byName.get(marks);if(by)return by;byName.set(marks,by=new Map());
 for(const m of marks){const family=families.findIndex(([kind])=>kind.test(m.type));if(family<0||m.fame<10)continue;const first=the(m.names[0]);
  m.names.forEach((name,i)=>{const n=the(name),long=n.includes(' ')||/\p{Script=Han}{3}/u.test(n);if(!long&&(i||m.fame<20)||shared(n)&&m.fame<60)return;
   // Another name counts when it's clearly this place: "Louvre Museum", "Brandenburger Tor", not "Olympia".
   const own=!i||n.includes(first)||n.split(' ').length>2||/\p{Script=Han}/u.test(n)||n.split(' ').some(w=>w.length>4&&!common.has(w)&&first.includes(w.slice(0,5)));if(!own)return;
   if(!by.has(n))by.set(n,[]);by.get(n).push({m,family,main:!i});});}
 return by;
}
// "Louvre Museum in Paris France", "Tower Bridge, London, England": the name, then where it is.
const where=/ (?:in |at |of )?(?:paris|france|london|england|uk|united kingdom|berlin|germany|deutschland|rome|roma|italy|italia|tokyo|japan|new york|nyc|ny|manhattan|usa|us|united states|america|sydney|australia|nsw|barcelona|madrid|spain|amsterdam|netherlands|vienna|austria|prague|san francisco|sf|los angeles|la|las vegas|california|ca|calif|nevada|nv|taipei|taichung|taiwan|singapore|hong kong|seoul|korea|vatican city|vatican|bangkok|thailand|dubai|uae|istanbul|turkey|台灣|台北|台中)$/,ahead=/^(?:the|le|la|il|paris|london|berlin|rome|roma|tokyo|new york|nyc|sydney|barcelona|madrid|amsterdam|vienna|san francisco|sf|los angeles|la|las vegas) /;
// "Trevi Fountain, Rome" and "Paris Louvre Museum": every way to read a listing's name without the town in it.
export function readings(raw){
 const text=String(raw??''),han=(text.match(/\p{Script=Han}+/gu)||[]).join(''),out=[the(fold(text)),the(fold(text.split(/,|\s[-–|]\s/)[0]))];
 // "彩虹眷村 Rainbow Village" is both of its names.
 if(han.length>2&&/[A-Za-z]{3}/.test(text))out.push(fold(han),the(fold(text.replace(/\p{Script=Han}+/gu,' '))));
 for(let bare=out[0],n=0;n<6;n++){const next=where.test(bare)?bare.replace(where,''):bare.replace(ahead,'');if(next===bare||next.length<5)break;out.push(bare=next);}
 return [...new Set(out.filter(Boolean))];
}
export function borrowed(marks,p,apart){
 if(p.kind&&p.kind!=='venue')return false;const by=known(marks),type=p.type||'Place';
 for(const raw of [p.label,p.english]){
  if(!raw)continue;
  for(const n of readings(raw)){const all=by.get(n);if(!all)continue;
   const near=all.map(x=>({...x,far:apart(x.m.xy,p.xy)})).filter(x=>x.far<100000);if(!near.length)continue;if(near.some(x=>x.far<=reach(x.m)))return false;
   // A pin with a street address can be a branch (the Museo Nazionale Romano has four), so there the place has to be
   // world-famous. Zoos, theme parks, hotels and casinos have no branches under the very same name.
   // "St. Peter's" and "Fort Clinton" can be another church and another fort: a second name needs a pin of the same kind.
   if(near.some(x=>families[x.family][1].test(type)&&(!p.address||x.family===3||x.family===5||x.m.fame>=(x.family===1?45:30))&&(x.main||!/church|worship|religious/i.test(type)&&(x.m.fame>=60||x.family!==3))))return true;
  }
 }
 return false;
}
