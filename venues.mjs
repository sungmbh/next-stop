// Restaurants, cafés, shops and other named venues, searched on the device.
import {places,crossStreet} from './entry.mjs?v=12';
const cache=new Map();
const norm=s=>String(s).normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').replace(/['’.]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
export function loadVenues(city){if(!cache.has(city))cache.set(city,fetch(`/poi-venues-${city}.bin?v=1`).then(r=>{if(!r.ok||!r.body)throw Error();return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();}).then(d=>{const names=d.names.split('\n'),english=d.english.split('\n');let la=0,lo=0;return names.map((name,i)=>{la+=d.lat[i];lo+=d.lon[i];const a=norm(name),b=english[i]?norm(english[i]):'';return {name,english:english[i],keys:b?[a,b]:[a],lat:la/1e5,lon:lo/1e5,kind:d.kinds[d.kind[i]]};});}).catch(e=>{cache.delete(city);throw e;}));return cache.get(city);}
const words={coffee:['Café'],cafe:['Café'],cafes:['Café'],restaurants:['Restaurant'],food:['Restaurant','Fast food','Food court'],drinks:['Bar','Pub'],bars:['Bar','Pub'],drugstore:['Drugstore','Pharmacy'],pharmacy:['Pharmacy','Drugstore'],grocery:['Supermarket'],groceries:['Supermarket'],gym:['Gym'],hotels:['Hotel'],church:['Church'],doctor:['Doctor','Clinic'],bakery:['Bakery'],movies:['Cinema'],'餐廳':['Restaurant'],'咖啡':['Café'],'咖啡廳':['Café'],'藥局':['Pharmacy'],'便利商店':['Convenience store'],'超市':['Supermarket'],'飯店':['Hotel']};
const tier=(key,q,parts)=>key===q?0:key.startsWith(q)?(key[q.length]===' '?.4:1):(' '+key).includes(' '+q)?1.4:/\p{Script=Han}/u.test(q)&&key.includes(q)?1.6:parts.every(w=>(' '+key).includes(' '+w))?2:q.length>3&&key.includes(q)?3:Infinity;
export const apart=(a,b)=>Math.hypot((a[0]-b[0])*111195,(a[1]-b[1])*111195*Math.cos(a[0]*Math.PI/180));
// Good name matches first, and the closest branch first when several match equally well.
export async function findPlaces(city,raw,near,addressSearch){
 const q=norm(raw),parts=q.split(' ');if(q.length<1)return [];
 const [known,all]=await Promise.all([places(city,raw,addressSearch).catch(()=>null),loadVenues(city).catch(()=>null)]);if(!known&&!all)throw Error('Search unavailable');
 const cost=(t,xy)=>t*2.2+Math.min(12,apart(xy,near)/1000)*.35,out=[];
 for(const p of known||[]){const xy=[p.lat,p.lon],street=p.kind==='address'||p.kind==='intersection';out.push({label:p.label,xy,kind:'pin',type:p.kind,address:p.address||'',cross:p.cross,match:street?(p.score<1?0:2):p.score,cost:street&&p.score<1?-1:cost(p.score+(p.kind==='address'?1:0),xy)});}
 const kinds=words[q]||[];
 for(const v of all||[]){let t=Infinity;for(const k of v.keys)t=Math.min(t,tier(k,q,parts));if(t>1&&(kinds.includes(v.kind)||q.length>3&&norm(v.kind).startsWith(q)))t=Math.min(t,kinds.includes(v.kind)?.35:.9);if(t===Infinity)continue;const xy=[v.lat,v.lon];const latin=v.english&&/\p{Script=Han}/u.test(v.name)&&!/\p{Script=Han}/u.test(q);out.push({label:latin?v.english:v.name,english:latin?v.name:v.english,xy,kind:'venue',type:v.kind,match:t,cost:cost(t,xy)});}
 out.sort((a,b)=>a.cost-b.cost||a.label.length-b.label.length);const kept=[];
 for(const p of out){if(kept.some(k=>apart(k.xy,p.xy)<120&&(norm(k.label)===norm(p.label)||p.english&&norm(k.label)===norm(p.english)||k.english&&norm(k.english)===norm(p.label))))continue;kept.push(p);if(kept.length===14)break;}
 for(const p of kept){const by=p.kind==='venue'?await crossStreet(city,p.xy).catch(()=>null):p.cross;
  p.sub=p.kind==='venue'?[p.english,p.type,by&&'near '+by].filter(Boolean).join(' · '):p.type==='intersection'?'Intersection':[p.address!==p.label&&p.address,by&&'near '+by].filter(Boolean).join(' · ')||(p.type==='address'?'Address':'');p.away=apart(p.xy,near);}
 return kept;
}
// Turns a calendar location or a pasted address into search attempts, most exact first.
export function readLocation(text){
 const raw=String(text||'').slice(0,600).trim();if(!raw)return {tries:[]};
 const at=raw.match(/@(-?\d{1,2}\.\d{3,}),(-?\d{1,3}\.\d{3,})/)||raw.match(/[?&](?:q|ll|query|destination|daddr)=(?:loc:)?(-?\d{1,2}\.\d{3,})(?:,|%2C)\s*(-?\d{1,3}\.\d{3,})/i)||raw.match(/^\(?\s*(-?\d{1,2}\.\d{3,})\s*,\s*(-?\d{1,3}\.\d{3,})\s*\)?$/);
 const xy=at?[+at[1],+at[2]]:null;
 const city=/san francisco|\bCA\b\s*9\d{4}|舊金山/i.test(raw)?'sf':/taichung|[台臺]中/i.test(raw)?'tc':/taipei|[台臺]北|新北/i.test(raw)?'tp':null;
 const online=/zoom\.us|teams\.microsoft|meet\.google|webex|microsoft teams|^(online|virtual|zoom|phone|call)\b/i.test(raw);
 const clean=raw.replace(/https?:\/\/\S+/g,' ').replace(/[()（）]/g,',').split(/[\n,;，、|]+/).map(s=>s.trim()).filter(Boolean);
 const tries=[],add=s=>{s=s.replace(/\s+/g,' ').trim();if(s.length>1&&!tries.includes(s))tries.push(s);};
 const junk=/^(usa|united states|us|taiwan( \d+)?|台灣|臺灣|r\.?o\.?c\.?|ca|california|san francisco|taipei( city)?|new taipei( city)?|taichung( city)?|\d{3,6}|(ca|california)\s*\d{5}(-\d{4})?|.*\bdist(rict|\.)?|.*\bcounty|(suite|ste|unit|floor|fl|room|rm|apt|#)\.?\s*\S*|\d+\s*(f|fl|floor|樓)|b\d+)$/i;
 const cut=clean.filter(s=>!junk.test(s)),han=cut.map(s=>s.replace(/^\d{3,6}\s*/,'').replace(/^(台灣|臺灣)/,'').replace(/^\d{3,6}/,'')).find(s=>/\p{Script=Han}.*\d+(?:[-之]\d+)?\s*號/u.test(s));
 if(han)add(han.match(/^.*?\d+(?:[-之]\d+)?\s*號/u)[0].replace(/^[台臺新][北中]市/u,''));
 cut.forEach((s,i)=>{const no=s.match(/^(?:no\.?\s*)?(\d+[a-z]?(?:-\d+)?)$/i);if(no){const next=cut.slice(i+1,i+5),road=next.find(x=>/[a-z]{3}/i.test(x)&&/\b(rd|road|st|street|ave|avenue|blvd|boulevard|dr|way)\b/i.test(x)),bits=next.slice(0,next.indexOf(road)+1).filter(x=>!/^(ln|lane|aly|alley)\b/i.test(x)||x===road);if(road)add(no[1]+' '+bits.join(' '));}
  else if(/^(?:no\.?\s*)?\d+[a-z]?(?:-\d+)?\s+\S*[a-z]/i.test(s))add(s.replace(/^no\.?\s*/i,'').replace(/\s+(#|suite|ste|unit|apt|floor|fl)\b.*$/i,''));});
 const address=tries.length;const first=cut.find(s=>!/^\d/.test(s)&&!/號/.test(s)&&!/\b(rd|road|st|street|ave|avenue|blvd|boulevard|dr|drive|way|lane|ln|pl|place|ct|court)\.?$/i.test(s)&&!/^(no\.?\s*\d|sec(tion|\.)?\s*\d|ln|lane)/i.test(s));if(first)add(first);
 return {xy,city,online:online&&!address&&!xy,tries,address,name:first||''};
}
// "Section 5" and "Lane 5" are different places, so an address only counts as exact when those parts agree too.
export function sameAddress(query,p){
 if(p.type!=='address'||p.match!==0)return false;if(/\p{Script=Han}/u.test(query))return !/巷|弄/.test(query)||/lane|alley|ln\b/i.test(p.label);
 const part=(s,re)=>(s.match(re)||[])[1]||'',sec=/\bsec(?:tion|\.)?\s*(\d+)/i,lane=/\b(?:lane|ln\.?)\s*(\d+)/i,alley=/\b(?:alley|aly\.?)\s*(\d+)/i;
 return [sec,lane,alley].every(re=>part(query,re)===part(p.label,re));
}
