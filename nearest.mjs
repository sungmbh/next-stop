// "Caltrain station", "捷運站", "U-Bahnhof": a kind of station and no name. What's wanted is the closest one, so these
// come sorted by distance: from the timetables the app already has, and otherwise from the trip service's list of stops.
import {norm,apart} from './venues.mjs?v=147';
import {otherName} from './stations.mjs?v=147';
import * as globe from './globe.mjs?v=147';
// "sta", "stati": the word is still being typed.
const typed='(?: (?:train |metro |rail |subway )?sta(?:t(?:i(?:o(?:ns?)?)?)?)?| stops?)',half='(?: s(?:t(?:op?)?)?)';
// bare: the name alone already means its stations. "Subway" alone is a sandwich, "metro" alone a supermarket.
const kinds=[
 ['caltrain','cal ?train',true],['bart','bart',true],['muni','muni(?: metro)?|muni rail'],
 ['hsr','(?:t?hsr|high ?speed (?:rail|train|railway)|bullet train|shinkansen)',true],['hsr','(?:高鐵|高速鐵路|新幹線)(?:車?站|駅)?|ktx ?역?|고속철도역',true,true],
 ['tra','tra|taiwan railways?'],['tra','台鐵(?:車?站)?',true,true],['amtrak','amtrak',true],['metrolink','metrolink',true],['path','path(?: train)?'],['lirr','lirr|long island rail ?road',true],
 ['monorail','monorail',true],['loop','(?:vegas |tesla )loop',true],
 ['sbahn','s ?bahn',true],['sbahn','s ?bahn(?:hof|hofe| ?station| ?haltestelle)',true,true],['metro','u ?bahn',true],['metro','u ?bahn(?:hof|hofe| ?station| ?haltestelle)',true,true],
 ['metro','mrt',true],['metro','metro|subway|underground|tube|metro rail'],['metro','(?:捷運|地鐵|地下鉄)(?:車?站|駅)?|지하철역?|전철역?|(?:estacion|station|stazione) (?:de|del|della|di) metro|metrostation',true,true],
 ['tram','tram|streetcar|light rail|trolley'],['tram','輕軌站?|tram ?haltestelle|strassenbahn ?haltestelle',true,true],
 ['train','train|railway|railroad|rail|commuter rail|regional rail'],['train','火車站|火車|車站|電車駅|最寄り駅|기차역|bahnhof|gare|gare sncf|estacion(?: de)? tren(?:es)?|stazione(?: ferroviaria| dei treni)?|train ?station',true,true]
].map(([id,name,bare,whole])=>({id,bare:!!bare,re:new RegExp(`^(?:${name})${whole?'':bare?`(?:${typed}|${half})?`:typed}$`,'u')}));
const lead=/^(?:(?:the|a|nearest|closest|next|nachste[rs]?|nachstgelegene[rs]?) )+|^(?:離我)?最近的? ?|^(?:가장 )?가까운 ?/u;
export function stationKind(text){
 const q=norm(text).normalize('NFC').replace(lead,'');if(q.length<2)return null;const k=kinds.find(k=>k.re.test(q));
 // asked: a whole question for a station, not the first letters of "Bartlett".
 return k?{id:k.id,asked:!k.bare||/ s| ?(?:hof|haltestelle)|站|駅|역$|^(?:estacion|stazione|station|nachste) /u.test(q)}:null;
}
const rail=/RAIL|LONG_DISTANCE|SUBURBAN/;
// What the trip service calls each kind. A stop's id starts with the name of the agency's feed.
const wanted={
 metro:(m,id,l)=>/SUBWAY/.test(m)||/TRAM/.test(m)&&(/^us-.*(?:rail|metro|subway)/i.test(id)||!l.some(s=>/SUBWAY/.test(s.modes))),
 train:m=>rail.test(m),hsr:m=>/HIGHSPEED/.test(m),sbahn:m=>/SUBURBAN/.test(m),tram:m=>/TRAM/.test(m),tra:(m,id)=>/_TRA_/.test(id),
 amtrak:(m,id)=>/amtrak/i.test(id)&&rail.test(m),metrolink:(m,id)=>/metrolink/i.test(id)&&rail.test(m),path:(m,id)=>/-PATH_/.test(id),lirr:(m,id)=>/LIRR/.test(id)
};
const called={metro:'Metro station',train:'Train station',hsr:'High-speed rail station',sbahn:'S-Bahn station',tram:'Tram stop',tra:'Train station',amtrak:'Amtrak station',metrolink:'Metrolink station',path:'PATH station',lirr:'LIRR station'};
const asia=xy=>xy[1]>95&&xy[1]<150,native=/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
const tidy=(n,id)=>{let s=String(n||'').replace(/\s+/g,' ').trim();if(/^de-VBB/.test(id))s=s.replace(/ \(Berlin\)$/,'');s=s.replace(/ \[[^\]]*\]$/,'').replace(/ \((?:tief|hoch|FlixTrain|Berlin)\)$/i,'').replace(/(?<=\p{Script=Hangul})\(.*\)$/u,'');return /[A-Z]{4}/.test(s)&&s===s.toUpperCase()?s.toLowerCase().replace(/(^|[\s\-/(])\p{L}/gu,c=>c.toUpperCase()):s;};
const plain=s=>norm(s).replace(/\b(?:station|bart|caltrain|metro|bhf|bahnhof|hbf|hauptbahnhof|s|u|su)\b/g,' ').replace(/ +/g,' ').trim();
// Platforms, doors and agencies all list the same station. "14 St" in New York is a different one on every avenue, though.
const once=(list,close)=>{const kept=[];for(const p of list){const name=plain(p.label),same=/\d/.test(name)?150:700;if(!kept.some(o=>{const m=apart(o.xy,p.xy);return m<close||m<same&&plain(o.label)===name;}))kept.push(p);}return kept;};
const boxes=new Map();
function stopsIn(at,half){
 const step=half/4,mid=at.map(v=>Math.round(v/step)*step),k=mid.map(v=>v.toFixed(4)).join()+half,old=boxes.get(k);if(old&&Date.now()-old.at<1800000)return old.job;
 const job=globe.stopsWithin(mid,half*1.25);boxes.set(k,{at:Date.now(),job});job.catch(()=>boxes.delete(k));while(boxes.size>12)boxes.delete(boxes.keys().next().value);return job;
}
async function served(id,at,han){
 const fits=wanted[id];if(!fits)return [];const dense=/^(?:metro|tram|path)$/.test(id),close=dense?90:350;let out=[];
 // A small area first. A wider one only when there's hardly anything in it.
 const start=Date.now();for(const half of [.02,.05,.11]){
  const l=await Promise.race([stopsIn(at,half).catch(()=>null),new Promise(done=>setTimeout(done,5000,null))]);if(!Array.isArray(l))break;
  out=once(l.filter(s=>fits((s.modes||[]).join(),s.stopId||'',l)).sort((a,b)=>(b.importance||0)-(a.importance||0)).map(s=>({label:tidy(s.name,s.stopId||''),xy:[s.lat,s.lon],fast:/HIGHSPEED/.test(s.modes)})).filter(p=>p.label),close).sort((a,b)=>apart(a.xy,at)-apart(b.xy,at));
  if(out.filter(p=>apart(p.xy,at)<half*100000).length>=(dense?4:2)||out.length&&Date.now()-start>3000)break;
 }
 return Promise.all(out.slice(0,6).map(async p=>{
  // "Los Angeles" and "49 St" are how agencies there write it. On its own that reads like the city or the street.
  if(p.xy[1]<-50)return {label:/station|terminal|hall$/i.test(p.label)?p.label.replace(/^Ny /,'NY ').replace(/ At /g,' at '):p.label.replace(/ (?:amtrak|metrolink)$/i,'')+(id==='amtrak'?' Amtrak':id==='metrolink'?' Metrolink':'')+' Station',sub:called[id],xy:p.xy,kind:'rail',type:'station',far:true};
  const own=native.test(p.label)?p.label:'',en=own?await otherName(own,p.xy).catch(()=>''):'',show=!han&&en?en:p.label,named=/station|terminal|bahnhof|hbf|gare|站|駅|역$/iu.test(show);
  return {label:named||!asia(p.xy)?show:native.test(show)?/\p{Script=Hangul}/u.test(show)?show+'역':/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(show)?show+'駅':show+'站':show+' Station',sub:[own&&show!==own?own:'',called[id]].filter(Boolean).join(' · '),xy:p.xy,kind:'rail',type:'station',far:true};
 }));
}
const first=(list,row)=>{const by=new Map();for(const s of list)if(!by.has(s.name))by.set(s.name,row(s));return [...by.values()];};
// The stations each city's own timetables have.
async function own(c,id,engine,at){
 if((c==='tp'||c==='tc'||globe.taiwan(at))&&id==='hsr')return (await globe.hsrStations()).map(([en,zh,la,lo])=>({label:en+' HSR Station',sub:`高鐵${zh}站 · High-speed rail station`,xy:[la,lo],kind:'rail',type:'station'}));
 if((c==='tp'||c==='tc')&&id==='metro')return first((await engine.mapData()).stops.filter(s=>s.rail),s=>({label:s.name,sub:'MRT station',xy:s.xy,kind:'rail',type:'station'}));
 if(c==='lv'&&(id==='monorail'||id==='metro'||id==='train'||id==='loop'))return (await engine.findStops(id==='loop'?'loop':'monorail')).filter(s=>/monorail/i.test(s.sub+s.label)===(id!=='loop')).map(s=>({...s,type:'station'}));
 if(c!=='sf')return [];
 const out=[];for(const {provider,index} of await engine.indexes()){
  const all=Object.values(index.stops).map(s=>({name:s[0].replace(/ \(.*\)$/,''),xy:s.slice(1,3)}));
  if(provider==='BA'&&/^(?:bart|metro|train)$/.test(id))out.push(...first(all.filter(s=>!/ OAC$/.test(s.name)),s=>({label:s.name.replace(/ Station$/,'')+' BART',sub:'BART station',xy:s.xy})));
  if(provider==='CT'&&/^(?:caltrain|train)$/.test(id))out.push(...first(all,s=>({label:s.name==='San Francisco Caltrain'?'San Francisco Caltrain (4th & King)':s.name,sub:'Caltrain station',xy:s.xy})));
  if(provider==='SF'&&/^(?:muni|metro)$/.test(id))out.push(...first(all.filter(s=>/station/i.test(s.name)&&!/bart|caltrain|glen park/i.test(s.name)).map(s=>({...s,name:s.name.replace(/^Metro /,'').replace(/(?:\/| )(?:Downtown|Downtn|Outbound|Outbd|Inbound|Northbound|Southbound)$/,'')})),s=>({label:s.name,sub:'Muni Metro station',xy:s.xy})));
 }
 // BART and Muni Metro share the stations on Market Street.
 const both=id==='metro'?out.filter(p=>{const twin=p.sub==='BART station'&&out.find(o=>o.sub.includes('Muni')&&apart(o.xy,p.xy)<250);if(twin)twin.sub='BART and Muni Metro station';return !twin;}):out;
 return both.map(p=>({...p,kind:'rail',type:'station'}));
}
// Up to six, closest first. Empty when there's no such station around here.
export async function nearestStations(c,kind,at,engine,text=''){
 const near=l=>l.map(p=>({...p,match:0,nearest:true,gap:apart(p.xy,at)})).sort((a,b)=>a.gap-b.gap),mine=near(await own(c,kind.id,engine,at).catch(()=>[]));
 // Its own list is enough where it covers the kind. Around the Bay, "train station" also means Amtrak, SMART and ACE.
 const extra=c==='sf'&&kind.id==='train',more=mine.length&&!extra?[]:await Promise.race([served(kind.id,at,native.test(text)).catch(()=>[]),...(mine.length?[new Promise(done=>setTimeout(done,1800,[]))]:[])]);
 return near(once([...mine,...more],kind.id==='train'?300:120)).slice(0,6);
}
// Rows a list of the closest stations replaces: the same stations again, under whatever name someone gave them.
export const stationRow=p=>p.kind==='rail'||p.kind==='bus'||!!p.station||/station$|^stop$|^Travel and transportation$/i.test(p.type||'')||/\b(?:station|stop|mrt)\b|站|駅|역$/iu.test(p.label);
