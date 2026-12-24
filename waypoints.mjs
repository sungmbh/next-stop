// Search relevance is shared by local stops, named places and the worldwide geocoder.
export const key=s=>String(s??'').normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').replace(/[.'’]/g,'').replace(/臺/g,'台').replace(/机场/g,'機場').replace(/国际/g,'國際').replace(/台湾/g,'台灣').replace(/航厦/g,'航廈').replace(/车站/g,'車站').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const words=s=>s.split(' ').filter(Boolean);
// Compare complete name tokens first. Distance never turns a partial name into an exact match.
export function nameMatch(label,query){
 const a=key(label),q=key(query);if(!q||!a)return Infinity;if(a===q)return 0;
 if(a.startsWith(q))return .45;
 const need=words(q),have=words(a);
 if(need.length>1&&need.every(x=>have.includes(x)))return 1;
 if(need.length>1&&need.every(x=>have.some(y=>y===x||x.length>=3&&y.startsWith(x))))return 1.3;
 if(q.length>=3&&a.includes(q))return 1.8;
 return Infinity;
}
const airportWord=/\b(?:airport|aerodrome|aeropuerto|aeroporto|aeroport|flughafen|luchthaven|flygplats|havalimani)\b|機場|空港|공항/u;
const transitWord=/\b(?:mrt|metro|subway|train|rail|railway|station|bus stop|shuttle)\b|捷運|地鐵|车站|車站|역$/u;
const facilityWord=/\b(?:parking|hotel|lounge|cargo|hangar|restaurant|museum|viewing|observation|rental|car hire|office)\b|飯店|停車|觀景/u;
const codeQuery=/^[A-Z]{3}$/;
export const airportIntent=s=>airportWord.test(key(s));
export const transitIntent=s=>transitWord.test(key(s));
export const facilityIntent=s=>facilityWord.test(key(s));
const terminalNumber=s=>(key(s).match(/\b(?:terminal\s*|t)([1-9])\b|(?:第)?([一二三四1234])航廈|航廈\s*([1-9])/u)||[]).slice(1).find(Boolean)?.replace(/[一二三四]/u,x=>String('一二三四'.indexOf(x)+1));
const bareAirport=s=>key(s).replace(/\bint(?:l|ernational)\b/g,'international').replace(/\bintl\b/g,'international');
const airportName=s=>bareAirport(s).replace(/\b(?:international|regional|municipal|airport|aerodrome|aeropuerto|aeroporto|aeroport|flughafen|luchthaven|flygplats)\b/g,' ').replace(/國際|機場|空港|공항/g,' ').replace(/ +/g,' ').trim();
const meters=(a,b)=>{if(!b)return 0;const r=Math.PI/180,p=(b[0]-a[0])*r,l=(b[1]-a[1])*r,x=Math.sin(p/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(l/2)**2;return 12742000*Math.asin(Math.sqrt(Math.min(1,x)));};
// Public terminal entrances, rather than a runway, when we have a good access point.
const access={
 TPE:[['Terminal 1',[25.0825323,121.2373371]],['Terminal 2',[25.078382,121.2320507]]],
 TSA:[['Passenger terminal',[25.06387,121.55119]]],
 LAS:[['Terminal 1',[36.08455,-115.14866]],['Terminal 3',[36.08541,-115.13695]]]
};
const aliases={TPE:['Taoyuan Airport','Taipei Taoyuan Airport','Taipei Taoyuan International Airport','Taipei International Airport Taoyuan','台灣桃園國際機場','桃園國際機場','台北桃園機場','桃園機場','台湾桃園国際空港','타오위안 공항'],TSA:['Songshan Airport','Taipei Songshan Airport','Sungshan Airport','松山機場','台北松山機場','台北國際航空站'],SFO:['San Francisco Airport','SF Airport'],LAX:['Los Angeles Airport'],LAS:['Las Vegas Airport','McCarran Airport','McCarran International Airport'],JFK:['JFK Airport','Kennedy Airport','New York JFK Airport'],LHR:['Heathrow','Heathrow Airport'],CDG:['Paris Charles de Gaulle Airport','Charles de Gaulle Airport','Roissy Airport'],HND:['Haneda','Haneda Airport','Tokyo Haneda Airport','羽田空港'],NRT:['Narita Airport','Tokyo Narita Airport','成田空港'],SIN:['Changi','Changi Airport'],ICN:['Seoul Incheon Airport'],DXB:['Dubai Airport']};
const regions=new Intl.DisplayNames(['en'],{type:'region'});
let airportData;
function directory(){return airportData||=fetch('/airports.json?v=1').then(r=>{if(!r.ok)throw Error('Airport index unavailable');return r.json();}).catch(e=>{airportData=null;throw e;});}
export async function findAirports(raw,near,inside=()=>true){
 const q=key(raw),number=terminalNumber(q),plain=number?q.replace(/\b(?:terminal\s*|t)[1-9]\b|(?:第)?[一二三四1234]航廈|航廈\s*[1-9]/gu,'').trim():q;
 const asking=airportIntent(raw)||words(plain).length>1&&/ (?:international|intl|airpor?|airpo)$/.test(plain),code=codeQuery.test(raw.trim()),named=Object.values(aliases).some(l=>l.some(a=>key(a)===plain));
 if((!asking&&!code&&!named&&!number)||transitIntent(raw)||facilityIntent(raw))return [];
 const short=airportName(plain.replace(/ (?:airpor?|airpo)$/,'')),rows=[];if(!plain||!short&&(!asking||!near))return rows;
 for(const [iata,label,lat,lon,city,region,major] of await directory()){
  const xy=[lat,lon],here=inside(xy),d=meters(xy,near),names=[label,...aliases[iata]||[]],t=short?Math.min(...names.map(n=>Math.min(nameMatch(bareAirport(n),bareAirport(plain)),nameMatch(airportName(n),short))),asking&&city&&airportName(city)===short?2.1:Infinity):here?2.4:Infinity;
  const codeMatch=(q===iata.toLowerCase()&&(code||here))||plain===iata.toLowerCase()||plain===iata.toLowerCase()+' airport';
  if(!codeMatch&&(!asking&&!named||!Number.isFinite(t)||(!short&&!near&& !here)|| (t>=2&&!here&&d>3500000)))continue;
  const quality=codeMatch?-.15:t,site=access[iata];
  // Named terminal searches must not silently substitute an airport center or a different terminal.
  if(number&&!site?.some(([n])=>terminalNumber(n)===number))continue;
  const stops=site?site.filter(([n])=>!number||terminalNumber(n)===number):[[null,xy]];
  for(const [terminal,pin] of stops)rows.push({label:label+(terminal?', '+terminal:''),sub:[iata,city,regions.of(region),!terminal?'Airport':''].filter(Boolean).join(' · '),xy:pin,kind:'airport',type:'airport',match:quality,waypoint:'airport',group:iata,terminal:!!terminal,local:inside(pin),distance:d,major});
 }
 return rows.sort((a,b)=>a.match-b.match||Number(b.local)-Number(a.local)||Number(b.major)-Number(a.major)||a.distance-b.distance||a.label.localeCompare(b.label)).slice(0,6);
}
export const landmarks=(q,c)=>c!=='tp'?[]:[
 {label:'Taipei Main Station',aliases:['Taipei Railway Station','台北車站','北車'],xy:[25.047662,121.517069],sub:'Taiwan Rail, HSR and Taipei Metro',kind:'rail',type:'station',waypoint:'station'},
 {label:'Taipei Main Station (Airport MRT A1)',aliases:['Airport MRT Taipei Main Station','A1 Taipei Main Station','Taipei Main Station Airport MRT','機場捷運台北車站'],xy:[25.0486084,121.5135336],sub:'Airport MRT station',kind:'rail',type:'station',waypoint:'station'}
].map(p=>({...p,match:Math.min(...[p.label,...p.aliases].map(n=>nameMatch(n,q)))})).filter(p=>p.match<=1.3);
const station=p=>p.kind==='rail'||p.kind==='bus'||p.type==='station'||p.type==='STOP';
// For airports, venue tags are not authority: the local files contain exact airport names on wrong pins.
// A train, hotel or car park can still be found by asking for it explicitly.
const airportLike=p=>airportIntent(p.label)||airportIntent(p.english)||/^airport\b/i.test(p.type||'');
export function rankWaypoints(raw,rows){
 const askingAirport=airportIntent(raw)&&!transitIntent(raw)&&!facilityIntent(raw),askingStation=transitIntent(raw),q=key(raw);
 const airportQuery=askingAirport||rows.some(p=>p.waypoint==='airport')&&!askingStation&&!facilityIntent(raw);
 const ranked=rows.filter(p=>{
  if(p.waypoint==='airport'||p.waypoint==='station')return true;
  if(askingAirport)return (p.type==='address'||p.type==='intersection')&&p.match===0;
  if(airportQuery&&airportLike(p))return false; // Do not route to an uncorroborated airport pin.
  return true;
 }).map((p,i)=>{
  const exact=Math.min(nameMatch(p.label,q),nameMatch(p.english,q)),addr=(p.type==='address'||p.type==='intersection')&&p.match===0;
  const band=addr?-.5:p.waypoint==='airport'?0:p.waypoint==='station'?1:exact===0?(askingStation&&station(p)?1.8:2):exact<=1.3?3:p.match<=.4?4:5;
  return {p,i,band,exact};
 }).sort((a,b)=>a.band-b.band||(a.band===0?a.i-b.i:a.band===1?a.p.match-b.p.match:a.exact-b.exact||a.i-b.i)||a.i-b.i);
 const kept=[];for(const {p} of ranked){if(kept.some(o=>key(o.label)===key(p.label)&&meters(o.xy,p.xy)<200))continue;kept.push(p);}return kept;
}

// Transitous types are stronger evidence than a stop name or a local venue's airport tag.
export function geocodedAirport(p,q){
 if(p.category!=='aerodrome'||!airportIntent(q)||transitIntent(q)||facilityIntent(q)||terminalNumber(q))return false;
 const a=airportName(p.label),b=airportName(q);
 return !!a&&!!b&&nameMatch(a,b)<=1.3;
}
