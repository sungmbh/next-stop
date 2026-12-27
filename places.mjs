const cached=new Map(), natural=new Intl.Collator('en',{numeric:true,sensitivity:'base'}), hex=/^[a-z0-9]$/;
const url=(name)=>'/'+name+'?v=1';
function load(name){if(!cached.has(name))cached.set(name,fetch(url(name)).then(r=>{if(!r.ok)throw Error('Data is not available');return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()}).catch(e=>{cached.delete(name);throw e}));return cached.get(name)}
const normalize=s=>s.normalize('NFKD').normalize('NFKC').toLowerCase().replace(/[.']/g,'').replace(/[^\p{L}\p{N}-]+/gu,' ').trim();
const ign=new Set(['st','street','rd','road','ave','avenue','blvd','boulevard','ln','lane','alley','section','sec','dr','drive','ct','court','pl','place','way','no','sf','taipei']);
const leading=new Set(['no','section','sec','lane','ln','alley','sf','taipei']);
const directional={n:'north',e:'east',s:'south',w:'west'};
const spelled={first:'1st',second:'2nd',third:'3rd',fourth:'4th',fifth:'5th',sixth:'6th',seventh:'7th',eighth:'8th',ninth:'9th',tenth:'10th'};
// Street data writes 3rd Street as "03Rd St".
export const tidy=s=>s.replace(/ Section 1, (?=Sec\. \d)/,', ').replace(/\b0?(\d+)(St|Nd|Rd|Th)\b/g,(_,n,x)=>n+x.toLowerCase()).replace(/\bMc([a-z])/g,(_,x)=>'Mc'+x.toUpperCase());
const wordset=s=>normalize(s).split(' ').map(w=>directional[w]||spelled[w]||w.replace(/^0+(?=\d)/,'')).filter((w,i)=>w&&!(i?ign:leading).has(w));
function parse(raw,sf=false){
 let s=normalize(raw).replace(/^(san francisco|taipei city|taipei)\s+/, '').replace(/^(臺北市|台北市)/u,'').replace(/(\b(?:st|street|ave|avenue|blvd|boulevard|rd|road|dr|drive|way|pl|place|ct|court|ln|lane|francisco)) (?:san francisco )?(?:ca|california)(?: \d{5})?$/,'$1').replace(/ san francisco$/,'').trim();
 const han=/\p{Script=Han}/u.test(s);
 if(han){const m=s.match(/(\d+(?:[-之]\d+)?)\s*號?$/);if(!m)return null;const lead=s.slice(0,m.index).replace(/^.*區\s*/u,'').trim();return lead.length>=2?{number:m[1].replace('之','-'),lead,words:[lead],key:'c'+(lead.codePointAt(0)%12),han:true}:null;}
 const m=s.match(/^(?:no\s+)?(\d{1,7}(?:-[0-9]+|[a-z])?)\s+(?=[a-z]|\d+(?:st|nd|rd|th)\b)/i);let number, street;
 if(m){number=m[1];street=s.slice(m[0].length);}else{const end=s.match(/^(.*?[a-z])\s+(\d{1,7}(?:-[0-9]+|[a-z])?)$/i);if(!end)return null;street=end[1];number=end[2];}
 const words=wordset(street);let first=words.find(w=>/^[a-z]/.test(w));const ordinal=/^(\d+)(st|nd|rd|th)$/.exec(words[0]||'');if(sf&&ordinal)first=ordinal[1].padStart(2,'0');if(!first||first.length<1||!hex.test(first[0]))return null;
 return {number,words,key:first[0],han:false};
}
// A full Taipei address as people paste it: postal code, city, district, floor and country are dropped before the search.
export function taipeiStreet(raw){
 const s=String(raw).normalize('NFKC').trim();
 // A leading postal code is only dropped from Chinese text. In English the first number is the house.
 return (/^\d{3,6}\s*[台臺]/.test(s)?s.replace(/^\d{3,6}\s*/,''):s).replace(/^(台灣|臺灣)(\d{3,6}\s*)?/,'').replace(/^(臺北市|台北市)/,'').replace(/號.*(樓|室|F)\s*$/i,'號')
  .replace(/\(?r\.\s?o\.\s?c\.?\)?/i,'').replace(/[,\s]+taiwan\b.*$/i,'').replace(/,?\s*\b(\d{1,3}\s*f|\d{1,2}(st|nd|rd|th) floor)\b\.?(?=\s*(,|$))/i,'')
  .replace(/,\s*taipei( city)?(\s+\d{3,6})?(?=\s*(,|$))/gi,'').replace(/\s+taipei city(\s+\d{3,6})?\s*$/i,'').replace(/,\s*[a-z'’-]+\s+(district\b|dist\b\.?)/gi,'').replace(/,\s*\d{3,6}(?=\s*(,|$))/g,'').replace(/[,\s]+$/,'');
}
export async function addresses(city,raw){
 // The list covers Taipei City only. A New Taipei address must not land on a street of the same name.
 if(city==='tp'){if(/新北|new taipei/i.test(raw))return [];raw=taipeiStreet(raw);}
 const q=parse(raw,city==='sf');if(!q)return [];const section=/\bsec(?:tion|\.)?\s*(\d)\b/i.exec(raw)?.[1];
 let rows;try{rows=await load(`places-${city}-${q.key}.bin`);}catch(err){if(q.han&&city==='sf')return [];throw err;}
 const out=[];
 for(const [name,alias,points] of rows){
  const parts=wordset(name), queryText=q.words.filter(w=>/^[a-z]+$/.test(w)).join(''), joinedText=parts.filter(w=>/^[a-z]+$/.test(w)).join('');
  const splitMatch=queryText.length>=3&&joinedText.startsWith(queryText)&&q.words.filter(w=>/^\d/.test(w)).every(w=>parts.includes(w));
  if(q.han?!alias.startsWith(q.lead):!splitMatch&&!q.words.every(w=>parts.some(t=>/^\d/.test(w)?t===w:t.startsWith(w))))continue;
  let pref=(q.han?alias===q.lead:q.words.every(w=>parts.includes(w)))?0:1;
  // "Section 5" is not "Lane 5".
  if(section&&city==='tp'&&!name.includes('Sec. '+section))pref+=2;
  for(const [n,la,lo,area] of points){const a=n.toLowerCase();if(a!==q.number&&!a.startsWith(q.number))continue;
    out.push({label:tidy(n+' '+name),area,lat:la/100000,lon:lo/100000,score:(a===q.number?0:20)+pref,name,zh:alias});
  }
 }
 out.sort((a,b)=>a.score-b.score||a.name.length-b.name.length||natural.compare(a.label,b.label));
 const seen=new Set();return out.filter(x=>{const label=x.label.toLowerCase()+'|'+x.area+'|'+x.lat.toFixed(3)+'|'+x.lon.toFixed(3);if(seen.has(label))return false;seen.add(label);return true;}).slice(0,7);
}
const sfMemo=new WeakMap();
export function sfLocations(indexes){
 if(sfMemo.has(indexes))return sfMemo.get(indexes);
 const places=[];
 for(const {provider,index} of indexes){
  const routeStops=new Map();
  for(const [route,,headsign,stops] of index.patterns){const [short,mode]=index.routes[route]||[route,''];for(const [sid,on] of stops){if(!on)continue;let p=routeStops.get(sid);if(!p)routeStops.set(sid,p=new Set());p.add(short);}}
  for(const [sid,rs] of routeStops){const x=index.stops[sid];if(!x)continue;places.push({id:sid,name:x[0],xy:x.slice(1,3),routes:[...rs],mode:provider==='BA'?'BART':provider==='CT'?'Caltrain':'Muni'});}
 }
 sfMemo.set(indexes,places);return places;
}
const mrtLines={BR:'Wenhu Line',R:'Tamsui-Xinyi Line',G:'Songshan-Xindian Line',O:'Zhonghe-Xinlu Line',BL:'Bannan Line',Y:'Circular Line',AIR:'Airport MRT Express'};
export function taipeiLocations(g){const serving=new Map();for(const [line,,stops] of g.rail.paths){const label=mrtLines[line.split('-')[0]];if(!label)continue;for(const i of stops){if(!serving.has(i))serving.set(i,new Set());serving.get(i).add(label);}}return [
 ...g.cityStops.map(([name,lat,lon,bearing,routes,,special])=>({name,xy:[lat,lon],routes,mode:'Bus',bearing,special})),
 ...Object.entries(g.rail.stops).map(([id,x])=>({id,name:x[0],xy:x.slice(1,3),routes:[...(serving.get(id)||[])],mode:'MRT'}))
];}
