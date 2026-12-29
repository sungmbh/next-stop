// Well-known places (universities, airports, stadiums, museums, parks, malls, hospitals and so on) with the position
// OpenStreetMap gives them, kept only where Wikidata knows the place too. The bulk business listings are anyone's pins,
// so for these places this list decides where they are. Built from OpenStreetMap (ODbL) and Wikidata (CC0).
const cache=new Map();
export const fold=s=>String(s??'').normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').replace(/臺/g,'台').replace(/['’.]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const kinds={university:'University',college:'College',aerodrome:'Airport',place_of_worship:'Place of worship',arts_centre:'Arts centre',townhall:'City hall',ferry_terminal:'Ferry terminal',conference_centre:'Convention center',exhibition_centre:'Convention center',events_venue:'Event venue',theme_park:'Theme park',department_store:'Department store',train_station:'Station',retail:'Shopping area'};
export const openMarks=rows=>rows.map(([label,also,lat,lon,type,fame])=>({label,names:[label,...also].map(fold).filter(Boolean),/* UCSF, LACMA, SFMOMA */short:fame>=20&&/univ|college|museum|airport|aerodrome|conference|exhibition|gallery/.test(type)?also.filter(a=>/^[A-Z]{3,}$/.test(a)).map(fold):[],xy:[lat,lon],type:kinds[type]||(type&&type!=='yes'?type[0].toUpperCase()+type.slice(1).replace(/_/g,' '):''),fame}));
export function loadMarks(city){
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
