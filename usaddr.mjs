// US street addresses with house numbers, from the US Census Bureau's public geocoder. It doesn't let web pages ask it
// directly, so the app's own relay (/api/geo in _worker.js) passes the typed address on. Nothing else is sent.
const state='AL|AK|AZ|AR|CA|CO|CT|DE|DC|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY';
const house=/^\s*\d+[a-z]?\s+(?=\S*[a-z])/i;
// The Census needs a town or ZIP code, so it isn't asked before one is typed.
const zip=/\S\s+.*\b\d{5}(-\d{4})?(\s*,?\s*(USA|US|United States))?\s*$/i,stated=new RegExp('(,\\s*|\\s)('+state+')\\.?(\\s*,?\\s*(USA|US|United States))?\\s*$','i'),
 town=/,\s*[a-z][a-z .'-]{2,}/i,after=/\b(st|street|ave?|avenue|rd|road|dr|drive|blvd|boulevard|ln|lane|ct|court|way|pl|place|ter|terrace|cir|circle|pkwy|parkway|hwy|highway|broadway)\b\.?\s+(?!(n|s|e|w|ne|nw|se|sw)\b)[a-z][a-z .'-]{2,}/i;
export const startsWithNumber=q=>house.test(q);
// Outside the US (the Taipei and Taichung screens) only an address that names a state or ZIP code is sent.
export const usAddress=(q,abroad=false)=>house.test(q)&&q.length<=160&&(zip.test(q)||stated.test(q)&&q.trim().split(/\s+/).length>3||!abroad&&(town.test(q)||after.test(q)));
const title=t=>t.toLowerCase().replace(/(^|[\s\-\/])([a-z])/g,(m,a,b)=>a+b.toUpperCase()).replace(/\b(Ne|Nw|Se|Sw)\b/g,m=>m.toUpperCase());
export function places(matches){
 return (matches||[]).slice(0,4).flatMap(m=>{
  const [street,city,st,code]=String(m.matchedAddress||'').split(',').map(x=>x.trim()),xy=[m.coordinates?.y,m.coordinates?.x];
  if(!street||!city||!xy.every(Number.isFinite))return [];
  return [{label:title(street),sub:[title(city),[st,code].filter(Boolean).join(' ')].filter(Boolean).join(', '),xy,kind:'pin',type:'address',match:0,exact:true,us:true,number:street.split(' ')[0],street:title(street.replace(/^\S+\s+/,''))}];
 });
}
const asked=new Map();
export async function usAddresses(q,abroad=false){
 if(!usAddress(q,abroad))return [];const key=q.trim().replace(/\s+/g,' ').toLowerCase();
 if(!asked.has(key)){
  if(asked.size>40)asked.clear();
  asked.set(key,fetch('/api/geo',{method:'POST',body:key,signal:AbortSignal.timeout(9000)}).then(r=>{if(!r.ok)throw Error('geo '+r.status);return r.json();}).then(d=>places(d.matches)).catch(()=>{asked.delete(key);return [];}));
 }
 return asked.get(key);
}
