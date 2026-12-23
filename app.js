import {areaPanel,addresses,taipeiLocations,departureControl} from './places.mjs?v=10';
import {richField,modePanel,modeSet,routeMetrics,stopDictation} from './entry.mjs?v=10';
import {openSF,invalidateSF} from './sf.mjs?v=10';
'use strict';
const $=id=>document.getElementById(id),el=(name,text,cls)=>{const n=document.createElement(name);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const cityData={tc:{title:'Taichung',tz:'Asia/Taipei',bounds:[24.00,24.48,120.40,121.40],places:{}},tp:{title:'Taipei',tz:'Asia/Taipei',bounds:[24.74,25.32,121.27,121.86],places:{home:['Home'],office:['Office'],ximen:['Ximending','Ximen Station',25.042025,121.508175],xinyi:['Xinyi','Taipei City Hall',25.041135,121.565685]}},sf:{title:'San Francisco',tz:'America/Los_Angeles',bounds:[37.36,38.16,-123,-121.5],places:{}}};
const store={get(k){try{return JSON.parse(localStorage.getItem('nextstop.'+k))}catch{return null}},put(k,v){try{localStorage.setItem('nextstop.'+k,JSON.stringify(v));return true}catch{return false}}};
let city=Object.hasOwn(cityData,store.get('city'))?store.get('city'):'tp',origin=null,dest=null,dataset=null,load=null,draw=0,pickMode='origin',liveTimer=null,tripPreference='best';
const within=(xy,c)=>{const b=cityData[c].bounds;return xy.length===2&&xy.every(Number.isFinite)&&xy[0]>=b[0]&&xy[0]<=b[1]&&xy[1]>=b[2]&&xy[1]<=b[3];};
try{const p=new URLSearchParams(location.hash.slice(1)); const h=p.get('home');if(h){const data=JSON.parse(atob(h));for(const c of ['tp','sf'])if(Array.isArray(data[c])&&within(data[c],c))store.put('home.'+c,['Home','Saved on this device',...data[c]]);history.replaceState(null,'',location.pathname+location.search);}}catch{history.replaceState(null,'',location.pathname+location.search);}
function clock(){ $('clock').textContent=new Intl.DateTimeFormat('en-US',{timeZone:cityData[city].tz,hour:'numeric',minute:'2-digit',hour12:true}).format(new Date())+' '+(city==='sf'?'SF':city==='tc'?'TXG':'TPE');}setInterval(clock,30000);
const rad=x=>x*Math.PI/180;
const distance=(a,b)=>{const q=Math.sin(rad(b[0]-a[0])/2)**2+Math.cos(rad(a[0]))*Math.cos(rad(b[0]))*Math.sin(rad(b[1]-a[1])/2)**2;return Math.round(12742000*Math.asin(Math.sqrt(Math.min(1,q))));};
const walkMinutes=m=>m<32?0:Math.max(1,Math.ceil(m*1.24/74));
const walk=m=>walkMinutes(m)===0?'at stop':`~${walkMinutes(m)} min walk`;
function getPlace(key){if(key==='custom'&&city==='tp')return customPlace;return (key==='home'||key==='office')?(store.get(key+'.'+city)||cityData[city].places[key]):cityData[city].places[key];}
function button(text,f,cls){const b=el('button',text,cls);b.type='button';b.onclick=f;return b;}
function link(text,u){const a=el('a',text);a.href=u;a.target='_blank';a.rel='noopener noreferrer';return a;}
function note(msg,cls='note'){return el('p',msg,cls);}
function placeholder(message){$('results').classList.remove('journey-trip-results');const n=el('div',undefined,'placeholder');n.append(el('span','NEXT STOP','badge muted'),note(message));$('results').replaceChildren(n);}
function placeButtons(){const box=$('destinations');box.replaceChildren();for(const k of Object.keys(cityData[city].places)){const p=getPlace(k),b=button('',()=>select(k),'place'),t=el('span');t.append(el('strong',p[0]));if(p[1])t.append(el('small',p[1]));else if(k==='home'||k==='office')t.append(el('small','Set once'));b.append(t,el('span','↗','chev'));b.setAttribute('aria-pressed',String(dest===k));box.append(b);}}
function setCity(c){stopDictation();invalidateSF();tpModes=modeSet('tp');syncTpModes();document.querySelector('[data-journey-tabs]').hidden=false;document.querySelector('.journey-intro').hidden=false;tcView=null;customPlace=null;$('tp-to').value='';$('tp-to-address').replaceChildren();$('tp-to-stops').replaceChildren();++draw;clearTimeout(liveTimer);stopBoardActive=false;taipeiArea.clear();city=c;store.put('city',c);origin=null;dest=null;tripPreference='best';$('origin').hidden=true;$('lookup').hidden=true;document.querySelector('main').classList.remove('tp-picker-open');$('edit').hidden=c!=='tp';$('gps').hidden=c!=='tp';$('startsection').hidden=c!=='tp';$('destsection').hidden=c!=='tp';$('railsection').hidden=c==='sf';$('pick').textContent=c==='tp'?'Find a stop or address':'Find an official stop';$('sources').href=c==='tp'?'https://data.taipei/':c==='tc'?'https://citybus.taichung.gov.tw/cms/en/':'https://511.org/open-data/transit';document.querySelectorAll('[data-city]').forEach(n=>n.setAttribute('aria-pressed',String(n.dataset.city===c)));clock();placeButtons();$('results').classList.remove('journey-trip-results');if(c==='sf'){setView('map',{prepare:false});showSF();}else if(c==='tc'){setView('map',{prepare:false});showTaichung();}else{placeholder('Your fastest estimated trip and departure options will appear here.');setView('map');}}
for(const b of document.querySelectorAll('[data-city]')) b.onclick=()=>setCity(b.dataset.city);
function graph(){ if(dataset)return Promise.resolve(dataset);if(!load)load=fetch('/taipei.bin?v=4').then(r=>{if(!r.ok)throw 0;return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()}).then(d=>(dataset=d)).catch(e=>{load=null;throw e});return load;}
let lastOriginInfo=0;
let tpModes=modeSet('tp'),tcView=null;
function setOrigin(label,xy,confirm=false){if(!within(xy,city)){status('That location is outside the supported city. Switch cities or pick a local stop.');return;}const old=$('results');if(uiView==='nearby'&&old.querySelector('.stop-summary'))placeholder('Choose an address or stop.');const n=$('origin');if(confirm){n.hidden=false;n.replaceChildren(el('div',label),el('div',undefined,'origin-controls'));n.lastChild.append(button('Use this location',()=>setOrigin('Current location',xy),'strong'),button('Pick a stop',()=>openPicker('origin')));return;}stopBoardActive=false;origin={label,xy};$('lookup').hidden=true;document.querySelector('main').classList.remove('tp-picker-open');if(label==='Current location')taipeiArea.choose(label,xy);const stamp=++lastOriginInfo, msg='Starting at: '+label;status(msg+' · finding nearby stops…');graph().then(g=>{if(stamp!==lastOriginInfo||city!=='tp'||!origin)return;const bs=new Set,rs=new Set;for(const [id,m] of nearby(g.bus.stops,xy,680)){const s=g.bus.stops[id];bs.add(s[0]+'|'+s[1].toFixed(4)+'|'+s[2].toFixed(4));}for(const [id,m] of nearby(g.rail.stops,xy,1150))rs.add(g.rail.stops[id][0]);const counts=[];if(bs.size)counts.push(bs.size+' bus '+(bs.size===1?'stop':'stops'));if(rs.size)counts.push(rs.size+' MRT '+(rs.size===1?'station':'stations'));status(msg+' · '+(counts.join(' and ')||'no stops')+' nearby');}).catch(()=>{if(stamp===lastOriginInfo&&city==='tp')status(msg);});if(dest&&uiView==='trip')run();}
function status(text){const o=$('origin');o.hidden=false;o.textContent=text;}
$('gps').onclick=()=>{if(!navigator.geolocation){status('Location is not available. Pick a stop instead.');return;}status('Finding your location…');const c=city;navigator.geolocation.getCurrentPosition(p=>{if(city===c){const xy=[p.coords.latitude,p.coords.longitude];if(p.coords.accuracy<=120)setOrigin('Current location',xy);else setOrigin('Approximate location. Accuracy about '+Math.round(p.coords.accuracy)+' m.',xy,true)}},()=>{if(city===c)status('Location was unavailable. Pick a stop instead.');},{timeout:12000,maximumAge:15000,enableHighAccuracy:true});};
$('pick').onclick=()=>{if(city==='sf'){showSF();$('results').scrollIntoView({block:'nearest'});}else openPicker('origin');};
$('edit').onclick=()=>openPicker('home');$('edit-office').onclick=()=>openPicker('office');
async function openPicker(mode,focus=true){if(mode==='origin'&&uiView==='nearby'&&stopBoardActive){stopBoardActive=false;placeholder('Choose a location to see nearby stops.');}pickMode=mode;const p=$('lookup');p.hidden=false;document.querySelector('main').classList.add('tp-picker-open');p.querySelector('label').textContent=mode==='home'||mode==='office'?'Set '+(mode==='office'?'Office':'Home')+' to a nearby public stop or station':uiView==='trip'?'Search a place or stop':'Search a landmark, address, cross streets or stop';clearTaipeiAddress();$('search').value='';resultsLimit=10;if(focus)$('search').focus();$('matches').replaceChildren(note('Loading stops…'));try{await graph();if(city==='tp'&&!p.hidden)matches();}catch{$('matches').replaceChildren(note('Stop list is not available. Please retry.'));}}
$('search').oninput=()=>{resultsLimit=10;matches();};
const streetWords=new Set(['and','intersection','junction','crossing','road','rd','street','st','avenue','ave','section','sec','lane','ln','the','of']);
const simplify=v=>v.normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').replace(/['’]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const tokens=v=>simplify(v).split(/\s+/).filter(w=>w&&!streetWords.has(w));
const natural=new Intl.Collator('en',{numeric:true,sensitivity:'base'});
const compass={N:'Northbound',NE:'Northeastbound',E:'Eastbound',SE:'Southeastbound',S:'Southbound',SW:'Southwestbound',W:'Westbound',NW:'Northwestbound'};
let stopDirectory, stopBoardActive=false, resultsLimit=10;
function getStopDirectory(){
 if(stopDirectory)return stopDirectory;
 const groups=new Map(),famous=new Set(['Taipei Main Station','Ximen','Taipei City Hall','Taipei Arena','Daan Park','Dongmen']);
 const rails=[];
 for(const s of Object.values(dataset.rail.stops))if(!rails.some(x=>x.title===s[0]))rails.push({title:s[0],type:'rail',s,keys:[s[0]],default:famous.has(s[0])});
 for(const item of dataset.cityStops){
  const [title,lat,lon,,routes,aliases]=item,k=simplify(title),sub=groups.get(k)||[];
  let group=sub.find(g=>distance(g.s.slice(1,3),[lat,lon])<=375);
  if(!group){group={title,type:'bus',s:[title,lat,lon],items:[],keys:new Set([title]),routes:new Set()};sub.push(group);groups.set(k,sub);}
  group.items.push(item);for(const a of aliases)group.keys.add(a);for(const r of routes)group.routes.add(r);
 }
 const buses=[...groups.values()].flat();
 for(const sub of groups.values())if(sub.length>1)for(const g of sub)g.disambiguate=true;
 return stopDirectory=[...rails,...buses].map(g=>({...g,variants:[...g.keys].map(v=>[simplify(v),tokens(v)])}));
}
function searchScore(stop,phrase,words){
 let best=Infinity;
 for(const [name,parts] of stop.variants){
  if(name===phrase)best=0;
  else if(words.length&&words.length===parts.length&&words.every(w=>parts.includes(w)))best=Math.min(best,1);
  else if(name.startsWith(phrase))best=Math.min(best,2);
  else if(words.length&&words.every(w=>parts.includes(w)))best=Math.min(best,3);
  else if(words.length&&words.every(w=>parts.some(s=>s.startsWith(w))))best=Math.min(best,4);
  else if(name.includes(phrase))best=Math.min(best,5);
 }
 return best;
}
const officialSouth='https://ebus.gov.taipei/VirtualStop/1065600340';
function showStop(group){
 clearTimeout(liveTimer);++draw;stopBoardActive=true;$('results').classList.remove('journey-trip-results');$('lookup').hidden=true;document.querySelector('main').classList.remove('tp-picker-open');
 const parent=$('results'), heading=el('h2',group.title);heading.tabIndex=-1;
 const main=el('div',undefined,'route stop-summary');main.append(el('span','TAIPEI BUS STOP','badge schedule'),heading);
 main.append(note(group.items.length+' '+(group.items.length===1?'boarding point':'boarding points')+' · Listed routes, not departure times'));
 const first=[...group.items].sort((a,b)=>b[6]-a[6]||b[4].length-a[4].length||a[3].localeCompare(b[3]));
 const nodes=[main];
 for(const item of first){
  const [name,lat,lon,bearing,routes,,verifiedSouth]=item;
  const platform=el('article',undefined,'route stop-platform');
  platform.append(el('h3',compass[bearing]||'Boarding point'));
  const all=el('ul',undefined,'stop-routes');all.setAttribute('aria-label','City bus routes');
  for(const route of [...routes].sort(natural.compare))all.append(el('li',route));
  platform.append(all);
  if(verifiedSouth){const line=el('p',undefined,'stop-highway');line.append(el('strong','Highway buses: '),el('span','1550A · 1728'));platform.append(line,link('Official live arrivals for this boarding point',officialSouth));}
  platform.append(button('Start trip from here',()=>{stopBoardActive=false;setOrigin(name,[lat,lon]);if(!dest||getPlace(dest)?.length<4)placeholder('Choose a destination above to plan your trip.');moveToPlan();},'stop-start'),departureControl(()=>tpDepartureBoard({mode:'Bus',name,xy:[lat,lon],routes})));
  nodes.push(platform);
 }
 nodes.push(note('City bus directory: Taipei City open data and TDX. Highway routes shown only where listed separately.'));
 parent.replaceChildren(...nodes);heading.focus({preventScroll:true});parent.scrollIntoView({block:'start'});
}
function matches(){
 if(!dataset)return;
 const out=$('matches'),phrase=simplify($('search').value),words=tokens(phrase);
 if(!phrase&&uiView==='trip'&&pickMode==='origin'){out.replaceChildren();return;}
 const rows=getStopDirectory().map(g=>[g,phrase?searchScore(g,phrase,words):(g.default?0:Infinity)]).filter(x=>Number.isFinite(x[1]));
 rows.sort(([a,n],[b,m])=>n-m||+(a.type==='bus')-+(b.type==='bus')||a.title.length-b.title.length||natural.compare(a.title,b.title));
 out.replaceChildren();
 for(const [g] of rows.slice(0,resultsLimit)){
  const s=g.s,b=button(g.title,()=>chooseStop(g),'match');
  let detail=g.type==='rail'?' · MRT':' · bus';
  if(g.disambiguate&&g.items)detail+=' · '+s[1].toFixed(3)+', '+s[2].toFixed(3);
  b.append(el('small',detail));out.append(b);
 }
 if(rows.length>resultsLimit)out.append(button('Show more stops ('+(rows.length-resultsLimit)+' left)',()=>{const last=resultsLimit;resultsLimit+=20;matches();out.children[last]?.focus();},'match-more'));
 
}

function chooseStop(g){const s=g.s;if(pickMode==='home'||pickMode==='office'){const label=pickMode==='office'?'Office':'Home';const ok=store.put(pickMode+'.'+city,[label,s[0],s[1],s[2]]);if(!ok){status('This browser did not allow saving '+label+'.');return;}$('lookup').hidden=true;document.querySelector('main').classList.remove('tp-picker-open');placeButtons();if(dest===pickMode&&origin)run();else status(label+' saved on this device.');}else if(g.type==='bus'&&uiView==='nearby'){taipeiArea.clear();showStop(g);}else {stopBoardActive=false;setOrigin(s[0],[s[1],s[2]]);taipeiArea.choose(s[0],[s[1],s[2]]);}}
function select(k){setView('trip',{prepare:false});stopBoardActive=false;$('results').classList.remove('journey-trip-results');if(dest!==k)tripPreference='best';dest=k;placeButtons();if(city==='sf'){showSF();return;}const p=getPlace(k);if(k!=='custom')$('tp-to').value=p.length>=4?(p[1]||p[0]):'';if(p.length<4){openPicker(k);return;}if(!origin){openPicker('origin');placeholder('Choose a starting point to see trip options.');return;}run();$('results').scrollIntoView({block:'start',behavior:'smooth'});}
function nearby(stops,xy,max){const n=new Map();for(const [id,s] of Object.entries(stops)){const d=distance(xy,s.slice(1,3));if(d<=max)n.set(String(id),d);}return n;}
const busRide=(meters,segments)=>Math.max(2,meters*1.21/270+segments*0.34);
const busSpan=(data,seq)=>{const span=[0];for(let i=1;i<seq.length;i++)span[i]=span[i-1]+distance(data.stops[seq[i-1]].slice(1),data.stops[seq[i]].slice(1));return span;};
const canBoard=(eta,walkIn)=>Number.isFinite(eta)&&eta/60>=walkIn+(walkIn?0.5:0)&&eta/60<=90;
function busOptions(data,a,b,live){
const o=nearby(data.stops,a,680),d=nearby(data.stops,b,630),routes=new Map(),walking=new Map();
for(const p of data.paths){let best=null,least=null;const [id,label,toward,seq]=p,span=busSpan(data,seq);
for(let j=0;j<seq.length-1;j++){
 const from=String(seq[j]),approach=o.get(from);if(approach===undefined)continue;
 for(let k=j+1;k<seq.length;k++){
  const to=String(seq[k]),exit=d.get(to);if(exit===undefined)continue;
  const eta=live?.stops?.[id+':'+from],walkIn=walkMinutes(approach),walkOut=walkMinutes(exit);
  // The city supplies a next-vehicle ETA per stop, not a per-vehicle arrival at both ends. Do not subtract independent ETAs.
  const ride=busRide(span[k]-span[j],k-j);
  const tooSoon=Number.isFinite(eta)&&eta/60<walkIn+(walkIn?0.5:0);
  const ready=canBoard(eta,walkIn);
  const wait=ready?Math.max(0,eta/60-walkIn):null;
  const total=ready?walkIn+wait+ride+walkOut:null;
  const rank=total??(1000+walkIn+ride+walkOut+(Number.isFinite(eta)?eta/60/10:12));
  const candidate={label,toward,id,from,to,approach,exit,eta,ready,tooSoon,rank,total,walkIn,walkOut,wait,ride,mode:'bus',stopsRidden:k-j};if(!best||rank<best.rank)best=candidate;
  if(ready&&(!least||walkIn+walkOut<least.walkIn+least.walkOut||walkIn+walkOut===least.walkIn+least.walkOut&&rank<least.rank))least=candidate;
 }
}
if(best){const key=label+'|'+toward;const other=routes.get(key);if(!other||best.rank<other.rank)routes.set(key,best);if(least){const prev=walking.get(key);if(!prev||tripWalk(least)<tripWalk(prev)||tripWalk(least)===tripWalk(prev)&&least.rank<prev.rank)walking.set(key,least);}}
}
return [...new Set([...routes.values(),...walking.values()])].sort((x,y)=>x.rank-y.rank);}
function tpParts(date){const p=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Taipei',weekday:'short',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(date);const m=Object.fromEntries(p.map(x=>[x.type,x.value]));return {day:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].indexOf(m.weekday),minutes:+m.hour*60+ +m.minute+ +m.second/60};}
const timeIndex=new WeakMap();
function departures(graph,leg,part,earliest){
 let idx=timeIndex.get(graph);if(!idx){idx=new Map();for(const [key,times] of Object.entries(graph.times)){const i=key.lastIndexOf('|'),p=key.slice(0,i),flags=key.slice(i+1),old=idx.get(p)||[];old.push([flags,times]);idx.set(p,old);}timeIndex.set(graph,idx);}
 const rows=idx.get([leg.route,leg.dir,leg.from,leg.end].join('|'))||[], found=new Set();
 const origDay=part.day;for(const [flags,t] of rows)for(const off of [-1,0,1]){if(flags[(origDay+off+7)%7]!=='1')continue;for(const x of t){const minute=x+off*1440-part.minutes;if(minute>=earliest&&minute<=120)found.add(minute);}}
 return [...found].sort((a,b)=>a-b);
}
function shownTime(parts,delta){const t=(Math.round(parts.minutes+delta)+1440)%1440;return `${String(Math.floor(t/60)).padStart(2,'0')}:${String(t%60).padStart(2,'0')}`;}
function railRide(graph,ids,i,j){let sum=0;for(let x=i;x<j;x++){const a=ids[x],b=ids[x+1],official=graph.ride?.[a+'|'+b];sum+=Number.isFinite(official)?official:Math.max(75,distance(graph.stops[a].slice(1,3),graph.stops[b].slice(1,3))*0.10+37);}return sum/60;}
function railLeg(graph,p,i,j){return {route:p[0],dir:p[1],from:p[2][i],to:p[2][j],end:p[2].at(-1),ride:railRide(graph,p[2],i,j),mode:'rail',stopsRidden:j-i};}
function railOptions(graph,a,b,now){
const o=nearby(graph.stops,a,1150),d=nearby(graph.stops,b,1050),stop=graph.stops,part=tpParts(now),choices=new Map(),transfers=graph.transfer||{};
const leg=(p,i,j)=>railLeg(graph,p,i,j);
function save(legs,approach,exit){
 const k=legs.map(t=>t.route.split('-')[0]+t.dir).join('/')+'|'+stop[legs[0].from][0]+'|'+stop[legs.at(-1).to][0];
 const walkIn=walkMinutes(approach),walkOut=walkMinutes(exit),access=1.5;const first=departures(graph,legs[0],part,walkIn+access), depart=first[0];
 let total=null,ride=legs.reduce((v,l)=>v+l.ride,0),change=0,transferWalk=0,wait=null,secondDeparture=null;
 if(depart!==undefined){wait=depart-walkIn;let arrive=depart+legs[0].ride;
  if(legs.length===2){const inside=(transfers[legs[1].from]||transfers[legs[0].to]||4);transferWalk=inside;const onward=departures(graph,legs[1],part,arrive+inside+0.75)[0];if(onward!==undefined){secondDeparture=onward;change=onward-arrive;arrive=onward+legs[1].ride;}else arrive=null;}
  if(arrive!==null)total=arrive+walkOut;
 }
 const x={legs,approach,exit,walkIn,walkOut,wait,ride,change,transferWalk,depart,secondDeparture,total,mode:'rail',rank:total??(1000+walkIn+ride+walkOut+(legs.length-1)*8),schedule:first.slice(0,3).map(v=>shownTime(part,v))};
 const old=choices.get(k);if(!old||x.rank<old.rank)choices.set(k,x);
}
for(const p of graph.paths){const seq=p[2];for(let i=0;i<seq.length-1;i++){const approach=o.get(seq[i]);if(approach===undefined)continue;
 for(let j=i+1;j<seq.length;j++){const id=seq[j];if(d.has(id))save([leg(p,i,j)],approach,d.get(id));const inter=stop[id][3];if(inter.length<2)continue;
 for(const q of graph.paths){if(q[0].split('-')[0]===p[0].split('-')[0])continue;const x=q[2].findIndex(s=>inter.includes(s));if(x<0)continue;
 for(let y=x+1;y<q[2].length;y++){const out=q[2][y];if(d.has(out))save([leg(p,i,j),leg(q,x,y)],approach,d.get(out));}}}}}
return [...choices.values()].sort((x,y)=>x.rank-y.rank);}
const transferCache=new WeakMap();
function mixedOptions(graph,a,b,now,live){
 if(!live?.at)return [];
 const bus=graph.bus,rail=graph.rail,part=tpParts(now),bos=nearby(bus.stops,a,680),bds=nearby(bus.stops,b,630),ros=nearby(rail.stops,a,1150),rds=nearby(rail.stops,b,1050);
 if((!bos.size||!rds.size)&&(!ros.size||!bds.size))return [];
 let cached=transferCache.get(graph);if(!cached){cached=new Map();transferCache.set(graph,cached);}
 function railNear(id){if(!cached.has(id)){const xy=bus.stops[id].slice(1,3), pairs=[];for(const [sid,s] of Object.entries(rail.stops)){const m=distance(xy,s.slice(1,3));if(m<=300)pairs.push([sid,walkMinutes(m)]);}cached.set(id,pairs);}return cached.get(id);}
 const railInto=new Map(),railOut=new Map();
 function append(map,id,value){const rows=map.get(id)||[];rows.push(value);map.set(id,rows);}
 for(const p of rail.paths){const seq=p[2];for(let i=0;i<seq.length-1;i++){
  if(ros.has(seq[i])){const walkIn=walkMinutes(ros.get(seq[i])),head=railLeg(rail,p,i,i+1),start=departures(rail,head,part,walkIn+1.5)[0];if(start!==undefined&&start<=90){for(let j=i+1;j<seq.length;j++){const leg=railLeg(rail,p,i,j);append(railInto,seq[j],{leg,start,arrive:start+leg.ride,walkIn});}}}
  for(let j=i+1;j<seq.length;j++){if(rds.has(seq[j]))append(railOut,seq[i],{leg:railLeg(rail,p,i,j),walkOut:walkMinutes(rds.get(seq[j]))});}
 }}
 const candidates=new Map();
 function add(first,second,walkIn,walkOut,start,secondStart,transferWalk){const ride=first.ride+second.ride,wait=Math.max(0,start-walkIn),change=secondStart-(start+first.ride),total=secondStart+second.ride+walkOut;if(total>125||change>30||change<0)return;
  const family=l=>l.label||l.route.split('-')[0];const k=[first.mode,family(first),first.from,family(second),second.from,second.to].join('|');const value={mode:'mixed',first,second,walkIn,walkOut,wait,change,transferWalk,depart:start,secondDeparture:secondStart,ride,total,rank:total};const old=candidates.get(k);if(!old||total<old.total)candidates.set(k,value);
 }
 for(const path of bus.paths){const [id,label,toward,seq]=path;const starts=seq.map((sid,i)=>bos.has(String(sid))?i:-1).filter(i=>i>=0),ends=seq.map((sid,i)=>bds.has(String(sid))?i:-1).filter(i=>i>=0);if(!starts.length&&!ends.length)continue;
 const span=busSpan(bus,seq), busLeg=(i,j)=>({mode:'bus',label,toward,from:String(seq[i]),to:String(seq[j]),ride:busRide(span[j]-span[i],j-i),stopsRidden:j-i});
 for(const i of starts){const sid=String(seq[i]),walkIn=walkMinutes(bos.get(sid)),eta=live.stops?.[id+':'+sid];if(!canBoard(eta,walkIn))continue;const start=eta/60;
  for(let j=i+1;j<seq.length;j++)for(const [station,transferWalk] of railNear(String(seq[j]))){const options=railOut.get(station);if(!options)continue;const first=busLeg(i,j),arrive=start+first.ride;
   for(const option of options){const secondStart=departures(rail,option.leg,part,arrive+transferWalk+3)[0];if(secondStart!==undefined)add(first,option.leg,walkIn,option.walkOut,start,secondStart,transferWalk);}}
 }
 for(const j of ends){const walkOut=walkMinutes(bds.get(String(seq[j])));for(let i=0;i<j;i++){const sid=String(seq[i]),eta=live.stops?.[id+':'+sid];if(!Number.isFinite(eta)||eta/60>90)continue;const secondStart=eta/60;
  for(const [station,transferWalk] of railNear(sid)){const options=railInto.get(station);if(!options)continue;const second=busLeg(i,j);for(const option of options){if(secondStart>=option.arrive+transferWalk+2)add(option.leg,second,option.walkIn,walkOut,option.start,secondStart,transferWalk);}}}
 }
 }
 return [...candidates.values()].sort((x,y)=>x.total-y.total);
}
const railName={R:'Red Line',G:'Green Line',BL:'Blue Line',BR:'Brown Line',O:'Orange Line'};
function trail(r,k,v){const row=el('div',undefined,'trail');row.append(el('b',k),el('span',v));r.append(row);}
function card(t,toward,state,style){const r=el('article',undefined,'route'),top=el('div',undefined,'linehead'),left=el('h3',t);if(toward)left.append(el('small','Toward '+toward));top.append(left,el('span',state,'badge '+style));r.append(top);return r;}
function heading(x){return el('div',x,'sectiontitle');}
function joinMRT(w){return String(w).normalize('NFD').replace(/[^a-z0-9]/gi,'').toLowerCase();}
function travelLeg(g,l){return l.mode==='rail'?{label:railName[l.route.split('-')[0]]||l.route,from:g.rail.stops[l.from][0],to:g.rail.stops[l.to][0],toward:g.rail.stops[l.end][0]}:{label:'Bus '+l.label,from:g.bus.stops[l.from][0],to:g.bus.stops[l.to][0],toward:l.toward};}
function tripSummary(g,x){if(x.mode==='mixed'){const a=travelLeg(g,x.first),b=travelLeg(g,x.second);return {label:a.label+' → '+b.label,board:a.from,toward:a.toward,off:b.to,change:'Change at '+a.to+' to '+b.label+' from '+b.from+' toward '+b.toward,description:'Live bus prediction and published MRT timetable. Transfer time is estimated.'};}
 if(x.mode==='rail'){const a=travelLeg(g,x.legs[0]),b=x.legs[1]?travelLeg(g,x.legs[1]):null;return {label:a.label,board:a.from,toward:a.toward,off:b?b.to:a.to,change:b?'Change at '+b.from+' to '+b.label+' toward '+b.toward:'',description:'Based on the MRT timetable.'};}
 const a=travelLeg(g,{...x,mode:'bus'});return {label:a.label,board:a.from,toward:a.toward,off:a.to,description:'Uses a live bus prediction and estimated ride time.'};}
const tripWalk=x=>x.walkIn+x.walkOut+(x.transferWalk||0);
const tripStops=x=>x.mode==='mixed'?x.first.stopsRidden+x.second.stopsRidden:x.mode==='rail'?x.legs.reduce((a,l)=>a+l.stopsRidden,0):x.stopsRidden;
const tripChanges=x=>x.mode==='mixed'||x.legs?.length===2?1:0;
function selectTrip(options,pref){const valid=options.filter(x=>Number.isFinite(x.total)).sort((a,b)=>a.total-b.total||tripWalk(a)-tripWalk(b)||tripChanges(a)-tripChanges(b));const fastest=valid[0];if(!fastest)return {};
 const fewer=[...valid].sort((a,b)=>tripStops(a)-tripStops(b)||a.total-b.total)[0];
 const best=valid.filter(x=>x.total-fastest.total<=3).sort((a,b)=>(a.total+.75*tripWalk(a)+tripChanges(a))-(b.total+.75*tripWalk(b)+tripChanges(b))||a.total-b.total)[0];
 const less=valid.sort((a,b)=>tripWalk(a)-tripWalk(b)||a.total-b.total)[0];
 return {fastest,chosen:pref==='fast'?fastest:pref==='walk'?less:pref==='stops'?fewer:best};}
const shownMinutes=(now,min)=>Math.floor((now.getTime()+60000*min)/60000)-Math.floor(now.getTime()/60000);
const localClock=(now,delta,zone='Asia/Taipei')=>new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:zone}).format(new Date(now.getTime()+60000*delta));
function departText(now,delta,mode){return Number.isFinite(delta)?localClock(now,delta)+' · '+(delta<=.5&&mode==='bus'?'due now':'in '+Math.max(1,Math.ceil(delta))+' min')+' · '+(mode==='bus'?'Live prediction':'Timetable'):null;}
function timing(g,trip,now){
 const a=trip.mode==='mixed'?trip.first:trip.mode==='rail'?trip.legs[0]:trip;
 const b=trip.mode==='mixed'?trip.second:trip.mode==='rail'?trip.legs[1]:null;
 const dep=a.mode==='bus'&&trip.mode==='bus'?trip.eta/60:trip.depart;
 return {a,b,waitAtStop:Number.isFinite(dep)?Math.max(0,dep-trip.walkIn):0,first:departText(now,dep,a.mode),second:b?departText(now,trip.secondDeparture,b.mode):null,arrive:Number.isFinite(trip.total)?localClock(now,trip.total):null};
}
function routeTimes(card,time){if(!time.first&&!time.arrive)return; const pair=el('div',undefined,'route-clock-pair'); if(time.first){const box=el('div');box.append(el('b','TRANSIT DEPARTS'),el('span',time.first));pair.append(box);} if(time.arrive){const box=el('div');box.append(el('b','ARRIVE EST.'),el('span',time.arrive));pair.append(box);} card.append(pair);}
function itinerary(g,trip,time){
 const list=el('ol',undefined,'route-steps'), a=travelLeg(g,time.a), b=time.b?travelLeg(g,time.b):null;
 const step=(key,v,kind)=>{const li=el('li',undefined,kind||'');li.append(el('b',key),el('span',v));list.append(li);};
 if(trip.walkIn>0)step(`Walk ~${trip.walkIn} min`,a.from,'on-foot');else step('Start at',a.from,'on-foot');
 if(time.waitAtStop>=1)step(`Wait ~${Math.round(time.waitAtStop)} min`,a.from,'wait-step');
 step(a.label+' toward '+a.toward,'Board at '+a.from+(time.first?' · '+time.first:'')+' · '+time.a.stopsRidden+' stops ridden','ride-step');
 if(b){step('Get off at',a.to);step(trip.transferWalk>0?`Transfer walk ~${Math.ceil(trip.transferWalk)} min`:'Transfer',b.from,'on-foot');step(b.label+' toward '+b.toward,'Board at '+b.from+(time.second?' · '+time.second:'')+' · '+time.b.stopsRidden+' stops ridden','ride-step');}
 step('Get off at',b?b.to:a.to);
 if(trip.walkOut>0)step(`Walk ~${trip.walkOut} min`,'To '+getPlace(dest)[0],'on-foot');
 return list;
}
function topTrip(g,options,direct,now){
 const {fastest,chosen:best}=selectTrip(options,tripPreference);
 if(!best)return note('No reliable trip time yet. Check the options below for stops and schedules.','notice');
 const w=el('section',undefined,'top-trip'),filters=el('div',undefined,'trip-filters');filters.setAttribute('aria-label','Route preference');filters.setAttribute('role','group');
 for(const [k,title] of [['best','Recommended'],['fast','Fastest'],['walk','Less walking'],['stops','Fewer stops']]){const b=button(title,()=>{tripPreference=k;const replacement=topTrip(g,options,direct,now);w.replaceWith(replacement);replacement.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});},'trip-filter');b.setAttribute('aria-pressed',String(tripPreference===k));filters.append(b);}w.append(filters);
 if(direct<550&&walkMinutes(direct)+2<fastest.total&&tripPreference==='best'){const onFoot=el('section',undefined,'fastest');onFoot.append(el('span','WALKING MAY BE FASTER','bestlabel'),el('h3','About '+walkMinutes(direct)+' min on foot'),note('Estimated from distance. Use a walking map for turn-by-turn directions.'));w.append(onFoot);return w;}
 const card=el('section',undefined,'fastest'),t=tripSummary(g,best),minutes=shownMinutes(now,best.total);const comparison=routeMetrics(tripWalk(best),tripStops(best),tripChanges(best));const fasterDelta=Math.ceil(best.total)-Math.ceil(fastest.total),walkSaved=tripWalk(fastest)-tripWalk(best);
 const badge=tripPreference==='stops'?'FEWEST STOPS RIDDEN':tripPreference==='walk'?'LEAST WALKING':best===fastest?'FASTEST ESTIMATED TRIP':'RECOMMENDED TRIP';
 const time=timing(g,best,now);card.append(el('span',badge,'bestlabel'),el('h3',t.label),note('About '+minutes+' min from now, including walking and time before boarding.','route-total'));routeTimes(card,time);const details=el('details',undefined,'journey-steps');details.append(el('summary','Boarding and trip steps'),itinerary(g,best,time),button('See boarding point on map',()=>boardingTP(g,time.a),'nearby-action'));card.append(comparison,details);
 const firstRail=best.mode==='rail'||best.first?.mode==='rail';
 const parts=[[best.walkIn,'walk'],[best.wait,firstRail?'to departure':'wait'],[best.ride,'ride']];
 if(best.change>0)parts.push([best.change,'change']);if(best.walkOut>0)parts.push([best.walkOut,'walk']);
 const mins=parts.map(x=>Math.floor(Math.max(0,x[0])));let remainder=minutes-mins.reduce((a,b)=>a+b,0);for(const i of parts.map((x,i)=>i).sort((i,j)=>(parts[j][0]-mins[j])-(parts[i][0]-mins[i]))){if(remainder--<=0)break;mins[i]++;}
 const breakdown=parts.map((x,i)=>mins[i]+'m '+x[1]);
 card.append(el('p',breakdown.join(' · '),'breakdown'));
 if(best!==fastest){const speed=fasterDelta>0?`${fasterDelta} min longer than fastest`:'Same rounded trip time as fastest';card.append(note((walkSaved>0?`${walkSaved} min less walking · `:'')+speed+'.'));}
 card.append(note(t.description));w.append(card);
 const seen=new Set(), key=x=>{const z=tripSummary(g,x);return [z.label,z.toward,z.board,z.off,z.change].join('|')};seen.add(key(best));
 const valid=options.filter(x=>Number.isFinite(x.total)).sort((a,b)=>a.total-b.total);const smallerWalk=[...valid].sort((a,b)=>tripWalk(a)-tripWalk(b)||a.total-b.total)[0],smallerRide=[...valid].sort((a,b)=>tripStops(a)-tripStops(b)||a.total-b.total)[0];const more=[];
 for(const t of [fastest,smallerWalk,smallerRide,...valid]){if(!t||seen.has(key(t)))continue;seen.add(key(t));more.push(t);if(more.length===3)break;}
 if(more.length){w.append(el('h3','Different ways to get there','journey-alt-heading'));for(const x of more){const t=tripSummary(g,x), times=timing(g,x,now),alt=el('article',undefined,'route trip-alt');alt.append(el('h3',t.label),note('About '+shownMinutes(now,x.total)+' min from now, including walking and time before boarding.','route-total'),note(t.toward?'Toward '+t.toward:''));routeTimes(alt,times);alt.append(routeMetrics(tripWalk(x),tripStops(x),tripChanges(x)));const d=el('details',undefined,'journey-steps');d.append(el('summary','Boarding and trip steps'),itinerary(g,x,times),button('See boarding point on map',()=>boardingTP(g,times.a),'nearby-action'));alt.append(d,note(t.description));w.append(alt);}}
 return w;
}
function syncTpModes(){const box=$('tp-mode-slot');if(box)box.replaceChildren(modePanel('tp',tpModes,()=>{if(origin&&dest)run();}));}
function showTaichung(){const card=el('section',undefined,'route tc-flow'),official=el('div',undefined,'tc-official'),form=el('div',undefined,'place-manual'), opts=modeSet('tc');
 function make(side){const label=el('label',side),i=el('input'),out=el('div');i.type='search';i.placeholder='Landmark or cross streets';i.id='tc-'+side.toLowerCase();label.htmlFor=i.id;form.append(label,i,out);richField(i,out,'tc',p=>{i.value=p.label;out.replaceChildren();});return i;}
 make('From');const to=make('To');form.append(modePanel('tc',opts,()=>{}));
 const area=areaPanel('tc',()=>Promise.resolve([]),()=>{},{onDestination:(label)=>{to.value=label;setView('trip');form.scrollIntoView({block:'start'});}});
 official.append(el('h2','Taichung buses'),note('Live bus information is on the official city site. The public edition does not calculate Taichung trips.'),link('Open Taichung Bus Information','https://citybus.taichung.gov.tw/cms/en/'));
 card.append(area.element,form,official);$('results').replaceChildren(card);tcView=view=>{area.element.hidden=view!=='map';official.hidden=view!=='nearby';if(view==='map')area.open();else area.hide();};tcView(uiView);
}
function render(g,b,r,mixed,live,metro,now){const n=$('results');n.replaceChildren();n.classList.add('journey-trip-results');const h=el('div',undefined,'boardtop');h.append(el('h2','To '+getPlace(dest)[0]),button('Refresh',()=>run()));n.append(h);
const delta=distance(origin.xy,getPlace(dest).slice(2));if(!tpModes.size){n.append(note('Select at least one available transportation mode.','notice'));return;}n.append(topTrip(g,[...b,...r,...mixed],delta,now));
if(tpModes.has('mixed')&&!mixed.length)n.append(note('No usable Bus + MRT option matched this trip and the available predictions.','notice'));
if(mixed.length){n.append(heading('BUS + MRT · ONE TRANSFER'));for(const x of mixed.slice(0,3)){const t=tripSummary(g,x),r=card(t.label,t.toward,'MIXED','schedule');trail(r,'TRIP','About '+Math.ceil(x.total)+' min total');const time=timing(g,x,now);routeTimes(r,time);r.append(itinerary(g,x,time));n.append(r);}n.append(note('A mixed trip combines a live bus prediction and the MRT timetable. Leave extra time for the change.'));}
if(tpModes.has('bus')){n.append(heading('BUS · DIRECT ROUTES'));
if(!b.length)n.append(note('No direct bus found within walking range. Try MRT or pick a different starting stop.','notice'));
for(const x of b.slice(0,5)){const liveState=x.eta!==undefined;const r=card(x.label,x.toward,liveState?'LIVE':'NO ESTIMATE',liveState?'':'muted');if(x.total!==null)trail(r,'TRIP','About '+Math.ceil(x.total)+' min total');if(liveState){routeTimes(r,timing(g,x,now));if(x.tooSoon)r.append(note('May be too soon to catch.'));}trail(r,'BOARD',g.bus.stops[x.from][0]+' · '+walk(x.approach));trail(r,'EXIT',g.bus.stops[x.to][0]+' · '+walk(x.exit));n.append(r);}
if(!live?.at)n.append(note('The city is not returning fresh bus predictions. Routes remain visible.'));else n.append(note('Taipei City bus predictions as of '+live.at.slice(11,19)+' local time. One prediction per stop and route.'));}
if(tpModes.has('metro')){n.append(heading('MRT · UP TO ONE TRANSFER'));if(!r.length)n.append(note('No MRT route with up to one transfer found within walking range.','notice'));
for(const choice of r.slice(0,3)){const [leg,...later]=choice.legs, s=g.rail.stops,destStation=s[choice.legs.at(-1).to][0],line=railName[leg.route.split('-')[0]]||leg.route;const ref=metro?.trains?.find(x=>joinMRT(x[0])===joinMRT(s[leg.from][0])&&joinMRT(x[1])===joinMRT(s[leg.end][0]));const schedule=choice.schedule;const cardEl=card(line,s[leg.end][0],ref?'AT PLATFORM':schedule.length?'TIMETABLE':'ROUTE ONLY',ref?'':schedule.length?'schedule':'muted');if(choice.total!==null)trail(cardEl,'TRIP','About '+Math.ceil(choice.total)+' min total');if(ref)trail(cardEl,'NOW','Train reported entering this platform'+(choice.approach>120?' · probably too soon to catch':''));if(schedule.length){routeTimes(cardEl,timing(g,choice,now));if(schedule.length>1)trail(cardEl,'LATER',schedule.slice(1).join(' · ')+' (scheduled)');}trail(cardEl,'BOARD',s[leg.from][0]+' · '+walk(choice.approach));if(later.length){const l=later[0];trail(cardEl,'CHANGE',s[l.from][0]+' → '+(railName[l.route.split('-')[0]]||l.route)+' toward '+s[l.end][0]);}trail(cardEl,'EXIT',destStation+' · '+walk(choice.exit));n.append(cardEl);}
if(r.length)n.append(note((metro?.trains ? 'MRT live data marks trains entering a platform, not forward countdowns. ' : 'MRT times are scheduled, not real-time predictions. ') + 'Timetable times can differ on holidays. Walk estimates use distance, not turn-by-turn paths. Ride times can vary with traffic and service.'));}}
async function run(quiet=false){const destPlace=getPlace(dest);if(!origin||destPlace?.length<4||city!=='tp'||uiView!=='trip')return;clearTimeout(liveTimer);const call=++draw;if(!quiet)placeholder('Checking transit routes and live bus predictions…');try{const [g,b,m]=await Promise.all([graph(),busLive().catch(()=>null),Promise.resolve(null)]);if(call!==draw||city!=='tp')return;const end=destPlace.slice(2),now=new Date();const bOptions=tpModes.has('bus')?busOptions(g.bus,origin.xy,end,b):[],r=tpModes.has('metro')?railOptions(g.rail,origin.xy,end,now):[],mixed=tpModes.has('mixed')?mixedOptions(g,origin.xy,end,now,b):[];render(g,bOptions,r,mixed,b,m,now);}catch{if(call===draw)placeholder('Transit data did not load. Refresh the page or try again shortly.');}if(call===draw)liveTimer=setTimeout(()=>{if(document.visibilityState==='visible')run(true);},45000);}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&city==='tp'&&origin&&dest&&!stopBoardActive&&uiView==='trip')run(true);});
function showSF(){openSF();}

const $id=id=>document.getElementById(id);
let uiView='map', customPlace=null;
const nav=()=>document.querySelector('[data-journey-tabs]');
function setView(mode,{prepare=true}={}){
 if(uiView!==mode)stopDictation();uiView=mode;document.querySelector('main').dataset.view=mode;
 for(const b of nav().querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.view===mode));
 const copy={nearby:['Nearby transit','Find nearby stops, routes and departures.'],trip:['Plan your trip','Pick a starting point and destination.'],map:['Explore the map','Search for a place or drop a pin, then choose Transportation.']};
 const [title,sub]=copy[mode];$id('journey-title').textContent=title;$id('journey-sub').textContent=sub;if(city==='tp'){$id('starttitle').textContent=mode==='trip'?'From':'Find a stop or place';$id('startsection').querySelector('.step').hidden=mode!=='trip';if(mode==='trip'&&$id('lookup').hidden&&!origin)openPicker('origin',false);}
 if(city==='tp'){
  if(mode==='map'){taipeiArea.open();clearTimeout(liveTimer);++draw;}
  else if(mode==='nearby'){taipeiArea.hide();clearTimeout(liveTimer);++draw;if(prepare&&$id('lookup').hidden&&!stopBoardActive&&!origin)openPicker('origin',false);}
  else {taipeiArea.hide();if(prepare&&!origin&&$id('lookup').hidden)openPicker('origin',false);if(origin&&dest&&getPlace(dest)?.length>=4&&prepare)run();}
 }
 if(city==='tc')tcView?.(mode);
 if(city==='sf')window.dispatchEvent(new CustomEvent('nextstop:view',{detail:mode}));
}
function moveToPlan(){setView('trip');($id('tp-to'))?.focus({preventScroll:true});$id('destsection').scrollIntoView({block:'start'});}
async function tpDepartureBoard(st){
 const g=await graph(),now=new Date(),out=[];
 if(st.mode==='MRT'){
  const ids=new Set(Object.entries(g.rail.stops).filter(([id,v])=>v[0]===st.name&&distance(v.slice(1,3),st.xy)<=140).map(([id])=>id));const part=tpParts(now);for(const p of g.rail.paths){const i=p[2].findIndex(id=>ids.has(id));if(i<0||i>=p[2].length-1)continue;const leg=railLeg(g.rail,p,i,i+1), label=railName[p[0].split('-')[0]]||p[0];for(const x of departures(g.rail,leg,part,0).slice(0,2))out.push({label,to:g.rail.stops[leg.end][0],time:shownTime(part,x),minutes:Math.max(0,Math.ceil(x)),source:'Timetable'});}
 }else{
  const wanted=new Set(),nearPlatforms=g.cityStops.filter(([name,lat,lon,,routes])=>simplify(name)===simplify(st.name)&&distance([lat,lon],st.xy)>0&&distance([lat,lon],st.xy)<=45);for(const [sid,s] of Object.entries(g.bus.stops)){if(simplify(s[0])!==simplify(st.name))continue;const dist=distance(s.slice(1,3),st.xy);if(dist<=18&&!nearPlatforms.some(([,lat,lon])=>distance(s.slice(1,3),[lat,lon])<=dist))wanted.add(sid);}
  if(!wanted.size)return [];
  const clip=await busLive();if(!clip)return [];
  for(const [id,label,to,seq] of g.bus.paths){if(!st.routes.includes(label))continue;for(const sid of seq.slice(0,-1)){if(!wanted.has(String(sid)))continue;const sec=clip.stops[id+':'+sid];if(Number.isFinite(sec)&&sec<=7200)out.push({label,to,time:localClock(now,sec/60),minutes:Math.ceil(sec/60),source:'Live bus prediction'});}}
 }
 return out.sort((a,b)=>a.minutes-b.minutes);
}
function boardingTP(g,leg){const item=(leg.mode==='rail'?g.rail:g.bus).stops[leg.from];if(!item)return; stopBoardActive=false;setView('map');taipeiArea.choose('Boarding point: '+item[0],item.slice(1,3));taipeiArea.element.scrollIntoView({block:'start'});}
function putDestination(label,xy){customPlace=[label,'Search result',...xy];$id('tp-to').value=label;$id('tp-to-stops').replaceChildren();$id('tp-to-address').replaceChildren();select('custom');}
function attachTpDestination(){
 const input=$id('tp-to'), out=$id('tp-to-stops');let seq=0;
 input.oninput=async()=>{const stamp=++seq;dest=null;clearTimeout(liveTimer);++draw;if(origin)placeholder('Choose a result to plan the trip.');out.replaceChildren();placeButtons();const query=simplify(input.value),words=tokens(query);if(query.length<2)return;try{await graph();if(stamp!==seq||city!=='tp')return;const ranked=getStopDirectory().map(x=>[x,searchScore(x,query,words)]).filter(x=>Number.isFinite(x[1])).sort((a,b)=>a[1]-b[1]||a[0].title.length-b[0].title.length);
  for(const [x] of ranked.slice(0,5)){const b=button(x.title,()=>{++seq;putDestination(x.title,x.s.slice(1,3));},'match');b.append(el('small',x.type==='rail'?' · MRT':' · bus'));out.append(b);}
 }catch{if(stamp===seq)out.replaceChildren(note('Stop search is unavailable.'))}};
 input.dataset.voiceLabel='destination';richField(input,$id('tp-to-address'),'tp',x=>{++seq;putDestination(x.label,[x.lat,x.lon]);},addresses);
}
for(const b of nav().querySelectorAll('button'))b.addEventListener('click',()=>setView(b.dataset.view));

const taipeiArea=areaPanel('tp',()=>graph().then(taipeiLocations),(label,xy)=>setOrigin(label,xy),{onPlan:moveToPlan,onDestination:(label,xy)=>putDestination(label,xy),departures:tpDepartureBoard});
$('taipei-area').append(taipeiArea.element);
$('search').dataset.voiceLabel='starting-point search';const clearTaipeiAddress=richField($('search'),$('address-matches'),'tp',x=>{
 if(pickMode==='home'||pickMode==='office'){chooseStop({s:[x.label,x.lat,x.lon],type:'rail'});return;}
 setOrigin(x.label,[x.lat,x.lon]);taipeiArea.choose(x.label,[x.lat,x.lon]);
},addresses);
attachTpDestination();setCity(city);

async function busLive(){
 const r=await fetch('https://tcgbusfs.blob.core.windows.net/blobbus/GetEstimateTime.gz',{signal:AbortSignal.timeout(9500)});if(!r.ok)throw Error('Bus feed unavailable');
 const raw=await r.arrayBuffer();if(raw.byteLength>5e6)throw Error('Large response');const bytes=new Uint8Array(raw);
 const obj=await (bytes[0]===31&&bytes[1]===139?new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))):new Response(raw)).json();
 const at=obj.EssentialInfo?.UpdateTime;const ts=Date.parse(String(at).replaceAll('/','-').replace(' ','T')+'+08:00');const age=(Date.now()-ts)/1000;
 if(!Number.isFinite(age)||age>100||age< -15)return null; const stops={};
 for(const v of obj.BusInfo||[]){const val=Number(v.EstimateTime),rid=Number(v.RouteID),sid=Number(v.StopID);if(!Number.isInteger(val)||val<0||val>10800||!Number.isInteger(rid)||!Number.isInteger(sid))continue;const key=rid+':'+sid,a=Math.max(0,Math.round(val-Math.max(0,age)));if(stops[key]===undefined||stops[key]>a)stops[key]=a;}
 return {at,stops};
}
