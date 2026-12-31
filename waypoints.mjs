// Search relevance is shared by local stops, named places and the worldwide geocoder.
// Simplified and traditional spellings of a name are the same name.
import {shared,readings} from './marks.mjs?v=147';
const simple='园圆机场国际湾车厦东华楼馆医学体图书观乐动门龙桥岛县区广庙剧艺术历爱宝陆义关兴万丰兰罗荣应头铁运长汉阳阴农会乡镇复庆宁诚达进远连桦发莲圣维纪纳标准办处银总务剑显树红绿蓝黄鱼鸟马凤鹤鸡猪饭汤面锅烧烤丽凯济团购业产东乌龟谷边过还这双号码对点灵异丹麦韩泰荷兰卫视电影戏院码头湖滨叶宾仓库经贸劳赛馆贝钢纺织纸张伟杰强',full='園圓機場國際灣車廈東華樓館醫學體圖書觀樂動門龍橋島縣區廣廟劇藝術歷愛寶陸義關興萬豐蘭羅榮應頭鐵運長漢陽陰農會鄉鎮復慶寧誠達進遠連樺發蓮聖維紀納標準辦處銀總務劍顯樹紅綠藍黃魚鳥馬鳳鶴雞豬飯湯麵鍋燒烤麗凱濟團購業產東烏龜谷邊過還這雙號碼對點靈異丹麥韓泰荷蘭衛視電影戲院碼頭湖濱葉賓倉庫經貿勞賽館貝鋼紡織紙張偉傑強';
const pairs=new Map([...simple].map((c,i)=>[c,[...full][i]]).filter(([a,b])=>a!==b)),anySimple=new RegExp('['+[...pairs.keys()].join('')+']','g');
export const trad=s=>s.replace(anySimple,c=>pairs.get(c));
export const key=s=>trad(String(s??'').normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').replace(/[.'’]/g,'').replace(/臺/g,'台')).replace(/[^\p{L}\p{N}]+/gu,' ').trim();
// Short and long ways to write the same word. "Salt and Straw" is also "Salt & Straw", which reads as "salt straw".
const longShort={mr:'mister',mister:'mr',sf:'san francisco',mt:'mount',mount:'mt',ft:'fort',fort:'ft'};
export const otherSpelling=s=>s.replace(/(?<=\S) and (?=\S)/g,' ').split(' ').map(w=>longShort[w]||w).join(' ');
const words=s=>s.split(' ').filter(Boolean);
// Compare complete name tokens first. Distance never turns a partial name into an exact match.
export function nameMatch(label,query){
 const a=key(label),q=key(query),other=otherSpelling(q);return other===q?match(a,q):Math.min(match(a,q),match(a,other));
}
function match(a,q){
 if(!q||!a)return Infinity;if(a===q)return 0;
 // "UPS Store" is The UPS Store.
 if(a.startsWith('the ')&&!q.startsWith('the '))a=a.slice(4);if(a===q)return 0;
 if(a.startsWith(q)&&(q.length>3||a[q.length]===' '||/[^a-z0-9 ]/.test(q)))return .45;
 if(q.length>4&&(' '+a).includes(' '+q))return .9;
 const need=words(q),have=words(a);
 if(need.length>1&&need.every(x=>have.includes(x)))return 1;
 if(need.length>1&&need.every(x=>have.some(y=>y===x||x.length>=3&&y.startsWith(x))))return 1.3;
 if(q.length>=3&&a.includes(q))return 1.8;
 return Infinity;
}
const airportWord=/\b(?:airport|aerodrome|aeropuerto|aeroporto|aeroport|flughafen|luchthaven|flygplats|havalimani)\b|機場|空港|공항/u;
const transitWord=/\b(?:mrt|metro|bart|caltrain|subway|train|rail|railway|station|bus stop|shuttle)\b|捷運|地鐵|車站|역$/u;
const facilityWord=/\b(?:parking|hotel|lounge|cargo|hangar|restaurant|museum|viewing|observation|rental|car hire|office)\b|飯店|停車|觀景/u;
export const airportIntent=s=>airportWord.test(key(s));
export const transitIntent=s=>transitWord.test(key(s));
export const facilityIntent=s=>facilityWord.test(key(s));
const hall='(?:航廈|航站(?:樓)?)';
const terminalWord=new RegExp('\\b(?:terminal\\s*|t)([1-9])\\b|(?:第)?([一二三四1234])'+hall+'|'+hall+'\\s*([1-9])','gu');
const terminalNumber=s=>([...key(s).matchAll(terminalWord)][0]||[]).slice(1).find(Boolean)?.replace(/[一二三四]/u,x=>String('一二三四'.indexOf(x)+1));
const bareAirport=s=>key(s).replace(/\bint(?:l|ernational)\b/g,'international').replace(/\bintl\b/g,'international');
const airportName=s=>bareAirport(s).replace(/\b(?:international|regional|municipal|airport|aerodrome|aeropuerto|aeroporto|aeroport|flughafen|luchthaven|flygplats)\b/g,' ').replace(/國際|機場|空港|공항/g,' ').replace(/ +/g,' ').trim();
const meters=(a,b)=>{if(!b)return 0;const r=Math.PI/180,p=(b[0]-a[0])*r,l=(b[1]-a[1])*r,x=Math.sin(p/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(l/2)**2;return 12742000*Math.asin(Math.sqrt(Math.min(1,x)));};
// Public terminal entrances, rather than a runway, when we have a good access point.
const access={
 TPE:[['Terminal 1',[25.0825323,121.2373371]],['Terminal 2',[25.078382,121.2320507]]],
 TSA:[['Passenger terminal',[25.06387,121.55119]]],
 LAS:[['Terminal 1',[36.08455,-115.14866]],['Terminal 3',[36.08541,-115.13695]]],
 RMQ:[[null,[24.25432,120.59965]]],
 SFO:[[null,[37.61594,-122.3913]]],OAK:[[null,[37.71285,-122.21263]]],SJC:[[null,[37.3669,-121.9268]]],
 LAX:[['Terminals',[33.9437,-118.4025]],['Metro Transit Center',[33.95008,-118.37866]]],
 SNA:[[null,[33.67943,-117.86153]]],BUR:[[null,[34.19435,-118.3537]]],SBA:[[null,[34.42587,-119.8367]]],LGB:[[null,[33.8166,-118.142]]],ONT:[[null,[34.0607,-117.5935]]]
};
const aliases={
 TPE:['Taoyuan Airport','Taipei Taoyuan Airport','Taipei Taoyuan International Airport','Taipei International Airport Taoyuan','台灣桃園國際機場','桃園國際機場','台北桃園機場','桃園機場','桃園空港','Taipei Airport','台北機場','台湾桃園国際空港','타오위안 공항'],
 TSA:['Songshan Airport','Taipei Songshan Airport','Sungshan Airport','松山機場','台北松山機場','松山空港','Taipei Airport','台北機場','台北國際航空站','쑹산 공항'],
 RMQ:['Taichung Airport','台中機場','台中國際機場','清泉崗機場','台中清泉崗機場'],KHH:['Kaohsiung Airport','高雄機場','高雄國際機場','小港機場','高雄小港機場'],TNN:['Tainan Airport','台南機場'],HUN:['Hualien Airport','花蓮機場'],TTT:['Taitung Airport','台東機場'],MZG:['Magong Airport','Penghu Airport','澎湖機場','馬公機場'],KNH:['Kinmen Airport','金門機場'],
 SFO:['San Francisco Airport','SF Airport','舊金山機場','舊金山國際機場','샌프란시스코 공항'],OAK:['Oakland Airport','奧克蘭機場'],SJC:['San Jose Airport','San Jose International Airport','聖荷西機場'],LAX:['Los Angeles Airport','LA Airport','洛杉磯機場','洛杉磯國際機場','로스앤젤레스 공항'],BUR:['Burbank Airport','Hollywood Burbank Airport','Bob Hope Airport'],SNA:['John Wayne Airport','Orange County Airport','Santa Ana Airport'],LGB:['Long Beach Airport'],SBA:['Santa Barbara Airport'],
 LAS:['Las Vegas Airport','Harry Reid Airport','McCarran Airport','McCarran International Airport','拉斯維加斯機場','라스베이거스 공항'],
 JFK:['JFK Airport','Kennedy Airport','New York JFK Airport'],LHR:['Heathrow','Heathrow Airport'],CDG:['Paris Charles de Gaulle Airport','Charles de Gaulle Airport','Roissy Airport'],
 HND:['Haneda','Haneda Airport','Tokyo Haneda Airport','羽田空港','羽田機場','東京羽田機場','하네다 공항'],NRT:['Narita Airport','Tokyo Narita Airport','成田空港','成田機場','成田國際機場','東京成田機場','나리타 공항'],KIX:['Kansai Airport','Osaka Kansai Airport','関西空港','關西機場','關西國際機場','간사이 공항'],
 SIN:['Changi','Changi Airport','樟宜機場','新加坡樟宜機場'],ICN:['Seoul Incheon Airport','Incheon Airport','仁川機場','仁川國際機場','인천공항','인천국제공항'],GMP:['Gimpo Airport','金浦機場','김포공항','김포국제공항'],HKG:['Hong Kong Airport','香港機場','香港國際機場','赤鱲角機場','홍콩 공항'],MFM:['澳門機場','澳門國際機場'],
 PVG:['Shanghai Pudong Airport','Pudong Airport','浦東機場','上海浦東機場'],SHA:['Hongqiao Airport','虹橋機場','上海虹橋機場'],PEK:['Beijing Capital Airport','首都機場','北京首都機場'],PKX:['Beijing Daxing Airport','大興機場','北京大興機場'],LGW:['Gatwick'],STN:['Stansted'],AMS:['Schiphol'],ORD:['O’Hare'],LGA:['LaGuardia','La Guardia'],IAD:['Dulles'],ARN:['Arlanda'],MXP:['Malpensa'],LIN:['Linate'],FCO:['Fiumicino'],DMK:['Don Mueang'],
 BKK:['Suvarnabhumi','Suvarnabhumi Airport','Bangkok Airport','素萬那普機場'],
 DXB:['Dubai Airport'],MUC:['Flughafen München'],FRA:['Flughafen Frankfurt'],BER:['Flughafen Berlin'],VIE:['Flughafen Wien'],ZRH:['Flughafen Zürich'],CGN:['Flughafen Köln/Bonn','Flughafen Köln'],DUS:['Flughafen Düsseldorf'],GVA:['Flughafen Genf']
};
// The Metro station for LAX is 2 km from the terminals, with a free shuttle in between that no timetable feed lists.
export const laxStation=xy=>meters(xy,access.LAX[0][1])<1500?{label:'Los Angeles International Airport, Metro Transit Center',sub:'LAX · Los Angeles',xy:access.LAX[1][1]}:null;
const regions=new Intl.DisplayNames(['en'],{type:'region'});
let airportData;
function directory(){return airportData||=fetch('/airports.json?v=1').then(r=>{if(!r.ok)throw Error('Airport index unavailable');return r.json();}).catch(e=>{airportData=null;throw e;});}
// "taoyuan air" and "taoyuan int" are on their way to "airport" and "international".
const halfTyped=w=>w.length>1&&w.at(-1).length>2&&('airport'.startsWith(w.at(-1))||'international'.startsWith(w.at(-1))||w.at(-1)==='intl');
export const wantsAirport=s=>(airportIntent(s)||halfTyped(words(key(s).replace(terminalWord,'').trim())))&&!transitIntent(s)&&!facilityIntent(s);
// asked: the search is about an airport. Otherwise a name like "taoyuan" or "narita" also brings up its airport, below what was asked for.
export async function findAirports(raw,near,inside=()=>true){
 if(transitIntent(raw)||facilityIntent(raw))return [];
 const q=key(raw),number=terminalNumber(q),plain=number?q.replace(terminalWord,'').replace(/ +/g,' ').trim():q,asking=airportIntent(raw),short=airportName(halfTyped(words(plain))?words(plain).slice(0,-1).join(' '):plain),rows=[];
 const han=/[\u3400-\u9fff\uac00-\ud7af]/.test(short),enough=short.length>=(han?2:4);if(!plain&&!number||!short&&!near)return rows;
 for(const [iata,label,lat,lon,city,region,major] of await directory()){
  const xy=[lat,lon],here=inside(xy)||!!access[iata]?.some(([,p])=>inside(p)),d=near?meters(xy,near):null,code=iata.toLowerCase(),names=[label,...aliases[iata]||[]];
  const codeMatch=plain===code||plain===code+' airport',upper=raw.trim()===iata||plain!==code;let t=Infinity,asked=asking||!!number||here&&halfTyped(words(plain));
  // Heathrow, Haneda and the like: the name on its own means the airport.
  if(names.slice(1).some(n=>key(n)===plain))asked=true;
  if(codeMatch){t=-.15;asked=asked||here||upper;}
  else if(!short)t=(asking||number)&&here?2.4:Infinity;
  else{
   t=Math.min(...names.map(n=>Math.min(nameMatch(bareAirport(n),bareAirport(plain)),nameMatch(airportName(n),short))),(asking||number)&&city&&key(city)===short?2.1:Infinity);
   if(!asking&&!number&&(!enough||t>(here?.9:.45)||!here&&(!major||short.length<(han?2:5))))t=Infinity;
  }
  if(!Number.isFinite(t)||t>=2&&!here&&(d===null||d>3500000)||codeMatch&&!asked&&!major)continue;
  // Named terminal searches must not silently substitute an airport center or a different terminal.
  const site=access[iata],pinned=!number||!!site?.some(([n])=>terminalNumber(n||'')===number);if(!pinned&&!codeMatch)continue;
  const stops=!pinned?[[null,site?site[0][1]:xy]]:site?site.filter(([n])=>!number||terminalNumber(n||'')===number):[[null,xy]];
  stops.forEach(([terminal,pin],order)=>rows.push({order,label:label+(terminal?', '+terminal:''),sub:[iata,city,regions.of(region),!pinned?'Whole airport, no separate pin for Terminal '+number:!terminal?'Airport':''].filter(Boolean).join(' · '),xy:pin,kind:'airport',type:'airport',match:t,asked,waypoint:'airport',group:iata,terminal:!!terminal,air:site?'':iata,local:inside(pin),distance:d??0,major}));
 }
 // The airport of this name that's around here beats one of the same name on another continent.
 const close=p=>p.local&&p.match<=1.3;if(rows.some(p=>p.local&&p.match<=.9))rows.splice(0,rows.length,...rows.filter(close));
 rows.sort((a,b)=>Number(close(b))-Number(close(a))||a.match-b.match||Number(b.major)-Number(a.major)||a.distance-b.distance||a.order-b.order||a.label.localeCompare(b.label));
 const far=new Set();return rows.filter(p=>p.asked||p.local||(far.add(p.group),far.size<2||[...far][0]===p.group)).slice(0,6);
}
// Is this an airport's name on a spot that isn't that airport?
export async function misplaced(p){
 if(!p?.label||!p.xy||!wantsAirport(p.label))return false;const rows=await findAirports(p.label,p.xy).catch(()=>[]);return rows.length>0&&rows.every(x=>meters(x.xy,p.xy)>5000);
}
export const landmarks=(q,c)=>c!=='tp'?[]:[
 {label:'Taipei Main Station',aliases:['Taipei Railway Station','台北車站','北車'],xy:[25.047662,121.517069],sub:'Taiwan Rail, HSR and Taipei Metro',kind:'rail',type:'station',waypoint:'station'},
 {label:'Taipei Main Station (Airport MRT A1)',aliases:['Airport MRT Taipei Main Station','A1 Taipei Main Station','Taipei Main Station Airport MRT','機場捷運台北車站'],xy:[25.0486084,121.5135336],sub:'Airport MRT station',kind:'rail',type:'station',waypoint:'station'}
].map(p=>({...p,match:Math.min(...[p.label,...p.aliases].map(n=>nameMatch(n,q)))})).filter(p=>p.match<=1.3);
const station=p=>p.kind==='rail'||p.kind==='bus'||p.type==='station'||p.type==='STOP';
// For airports, venue tags are not authority: people drop pins with an airport's name all over a city.
// A train, hotel or car park can still be found by asking for it explicitly.
const airportLike=p=>airportIntent(p.label)||airportIntent(p.english)||/^airport\b/i.test(p.type||'');
// Of several exact matches, the city's own station comes first, since trips start and end there. Then a place that's on the map under this name.
const sure=p=>p.kind==='rail'?2:p.known?1:0;
// near: only for the worldwide search, where a namesake on another continent mustn't beat the place around the corner.
export function rankWaypoints(raw,rows,near=null){
 const found=rows.some(p=>p.waypoint==='airport'),asking=wantsAirport(raw)||rows.some(p=>p.waypoint==='airport'&&p.asked),askingStation=transitIntent(raw),q=key(raw);
 const exactAddress=p=>(p.type==='address'||p.type==='intersection')&&p.match===0;
 // One name, several pins: people put "Eiffel Tower" on shops, photos and their own homes. An unconfirmed pin goes
 // after one that's confirmed by OpenStreetMap or by the list's own sources. A confirmed pin only does so when the
 // name has at most three spots here and OpenStreetMap has it at another, so chains keep their
 // closest branch first. Many unconfirmed pins and hardly any confirmed ones also means a landmark.
 const stray=new Set(),fake=new Set(),namesake=new Set(),sightseeing=/^(?:place|attraction|landmark.*|histor.*|monument|tower|bridge|viewpoint|travel service|travel and transportation|tour operator|sightseeing.*|arts and entertainment|public fountain|community and government)$/i,sight=/^(.*\b(park|garden|zoo|museum|monument|beach)|stadium arena|.* stadium|landmark.*|plaza)$/i,here=near?rows.filter(p=>p.kind!=='airport'&&meters(p.xy,near)<30000).map(p=>({p,k:key(p.label)})):[],star=rows.find(p=>p.star);
 // A world-famous place shows once, first, whatever else carries its name.
 if(star)for(const p of rows)if(p!==star&&p.waypoint!=='airport'&&meters(p.xy,star.xy)<700&&readings(p.label).includes(readings(star.label)[0]))fake.add(p);
 for(const {p:v,k} of here){if(v.kind!=='venue')continue;const same=here.filter(o=>o.k===k).map(o=>o.p),by=l=>l.length&&!l.some(p=>meters(p.xy,v.xy)<500),spots=[];
  for(const p of same)if(p.kind==='venue'&&!spots.some(o=>meters(o.xy,p.xy)<400))spots.push(p);const seen=same.filter(p=>p.kind!=='venue'),unsure=spots.filter(p=>p.loose).length;
  if(v.loose?by(same.filter(p=>p.kind!=='venue'||!p.loose)):(spots.length<=3||unsure>3&&unsure>=2*(spots.length-unsure))&&by(seen))stray.add(v);
  // OpenStreetMap has the one Checkpoint Charlie. A "sight" of that name elsewhere in town is a wrong pin, not a second one.
  if(sightseeing.test(v.type||'Place')&&!fake.has(v)){const names=readings(v.label).filter(n=>n.includes(' ')&&!shared(n)),real=names.length?here.filter(o=>o.p.kind!=='venue'&&names.includes(o.k)).map(o=>o.p):[];if(real.length&&real.every(p=>meters(p.xy,real[0].xy)<700)&&!real.some(p=>meters(p.xy,v.xy)<700))fake.add(v);}
  // The park itself goes before the bike rental next to it that has the same name.
  if(!sight.test(v.type)&&same.some(p=>p.kind==='venue'&&!p.loose&&sight.test(p.type)))namesake.add(v);}
 const ranked=rows.filter(p=>{
  if(fake.has(p))return false;
  if(p.waypoint==='airport')return true;
  if(asking&&found)return exactAddress(p)||!airportIntent(raw)&&p.waypoint!=='station'&&!airportLike(p);
  // A small airfield without passenger flights isn't in the directory. Its own pin is all there is.
  if(airportIntent(raw)&&asking)return p.waypoint!=='station'&&!station(p);
  if(found&&!askingStation&&!facilityIntent(raw)&&airportLike(p))return transitIntent(p.label)||transitIntent(p.english);
  return true;
 }).map((p,i)=>{
  const exact=p.known&&p.match===0?0:Math.min(nameMatch(p.label,q),nameMatch(p.english,q));
  const band=exactAddress(p)?-.5:p.waypoint==='airport'?(p.asked?0:p.local?2.5:3.5):p.waypoint==='station'?1:found&&airportLike(p)?6:askingStation&&station(p)&&exact<=1.3?(exact?1.9:1.8):exact===0?2:exact<=1.3?3:p.match<=.4?4:5;
  if(p.star&&band>=0)return {p,i,exact,band:meters(p.xy,near)>100000?3.1:1.9,later:0};
  if(near&&!p.waypoint&&band>=0){
   const far=meters(p.xy,near)>100000,rail=p.kind==='rail'&&!askingStation;
   return {p,i,exact,band:(exact>1.3?(p.kind==='venue'&&p.match<=.6?2.8:5):far?(exact===0?3.2:4.2):exact===0?(p.kind==='venue'&&meters(p.xy,near)>25000?2.75:2):exact<=.9?2.7:3)+(p.minor?.4:0),later:far?0:(rail?3000:0)+(stray.has(p)?14000:0)+(p.loose?1000:0)+(namesake.has(p)?3000:0)+(exact===0?meters(p.xy,near):0)};
  }
  return {p,i,band,exact};
 }).sort((a,b)=>a.band-b.band||(a.p.waypoint==='airport'?a.i-b.i:a.band===1?a.p.match-b.p.match:a.exact-b.exact||near&&Math.round(((a.later||0)-(b.later||0))/300)||(!near&&a.exact===0?sure(b.p)-sure(a.p):0)||a.i-b.i)||a.i-b.i);
 const kept=[];for(const {p} of ranked){
  const twin=kept.findIndex(o=>key(o.label)===key(p.label)&&meters(o.xy,p.xy)<(o.kind==='rail'||p.kind==='rail'?450:200));if(twin<0)kept.push(p);else if(p.kind==='rail'&&kept[twin].kind!=='rail')kept[twin]=p;
 }return kept;
}
// Everything one search shows, in order. An airport you asked for comes before trade show booths and events.
export function arrange(q,first,rows){
 const list=rankWaypoints(q,rows);let n=0;while(list[n]?.waypoint==='airport'&&list[n].asked)n++;
 return [...list.slice(0,n),...first,...list.slice(n)];
}

// Transitous types are stronger evidence than a stop name or a local venue's airport tag.
export function geocodedAirport(p,q){
 if(p.category!=='aerodrome'||!wantsAirport(q)||terminalNumber(q))return false;
 const a=airportName(p.label),b=airportName(q);
 return !!a&&!!b&&nameMatch(a,b)<=1.3;
}
