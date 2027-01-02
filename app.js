import {loadMarks,loadFar,fold,judge,called,borrowed} from './marks.mjs?v=147';
import {askWalks,timeRows,footSeconds,walkSoon,walkUnknown,onWalks,useStreets,holdWalks} from './foot.mjs?v=147';
import * as wake from './wake.mjs?v=81';
import {lastSlack,smallHours} from './tplast.mjs?v=82';
import {latestPlan} from './arrive.mjs?v=1';
import {findAirports,landmarks,rankWaypoints,arrange,wantsAirport,misplaced,laxStation,nameMatch,trad,key as nameKey} from './waypoints.mjs?v=147';
import {airportArea,airportTimetable} from './airport-mrt.mjs?v=1';
import {languages,lang,setLanguage,tr} from './i18n.mjs?v=148';
import {addresses,sfLocations,taipeiLocations} from './places.mjs?v=110';
import * as gcal from './calendar.mjs?v=128';
import {findPlaces,readLocation,loadVenues,fetchVenues,sameAddress,onLate,apart as meters} from './venues.mjs?v=148';
import {findNames,townAt,baseName} from './names.mjs?v=139';
import {corners,trails,cornersNear,cornerParts} from './corners.mjs?v=139';
import {findStations,poses,withoutFalseStations} from './stations.mjs?v=148';
import {stationKind,nearestStations,stationRow} from './nearest.mjs?v=148';
import {far,setWhere} from './units.mjs?v=148';
import * as area from './area.mjs?v=148';
import {findCities,loadWorld} from './world.mjs?v=20';
import {walkPath,exitsOf,signAt,progress} from './walk.mjs?v=140';
import {bindMic,stopDictation} from './entry.mjs?v=139';
import {createMap} from './map.mjs?v=148';
import * as tp from './tp.mjs?v=147';
import * as globe from './globe.mjs?v=147';
import {taichung,taichungDoors} from './tcaddr.mjs?v=1';
import {officialAddresses} from './officialaddr.mjs?v=110';
import * as tc from './tc.mjs?v=147';
import {usAddresses,startsWithNumber} from './usaddr.mjs?v=2';
import {street} from './street.mjs?v=147';
import * as bikes from './bikes.mjs?v=140';
import {mixed,worthIt} from './mix.mjs?v=147';
import * as rides from './ride.mjs?v=33';
import {lastGood} from './lasthome.mjs?v=79';
import {sensible,catchable,withDirect} from './trips.mjs?v=137';
import {canSpeak,say,hush,cue} from './voice.mjs?v=148';
import * as sf from './sf.mjs?v=147';
import * as bay from './bay.mjs?v=147';
import {feedAt,feedStop} from './live.mjs?v=4';
import * as la from './la.mjs?v=147';
import * as vegas from './vegas.mjs?v=147';
import * as ces from './ces.mjs?v=31';
import * as apps from './ride-apps.mjs?v=3';
import * as hail from './hail.mjs?v=152';
import {latest} from './arrive.mjs?v=1';
import * as cesData from './cesdata.mjs?v=91';
import {syncCes,fixed} from './cessync.mjs?v=128';
import {dayPlanner,redrawPlanner} from './cesmap.mjs?v=128';
import {cesGuide,mark} from './cesguide.mjs?v=148';

const $=id=>document.getElementById(id);
const el=(tag,cls,...kids)=>{const n=document.createElement(tag);if(cls)n.className=cls;n.append(...kids.filter(k=>k!==null&&k!==undefined&&k!==false));return n;};
const button=(cls,fn,...kids)=>{const b=el('button',cls,...kids);b.type='button';b.onclick=fn;return b;};
const link=(text,href,cls)=>{const a=el('a',cls,text);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a;};
const icons={ferry:'M4 14h16l-2.500 5h-11zM7 14V9h10v5M10 9V5h4v4M3 21q3-2 6 0t6 0 6 0',star:'M12 3.500l2.600 5.300 5.900.900-4.300 4.100 1 5.800-5.200-2.700-5.200 2.700 1-5.800-4.300-4.100 5.900-.900z',trash:'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7m4-7v7',share:'M12 15V3M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7',plus:'M12 5v14M5 12h14',bike:'M6 19a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM18 19a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM6 15.500l3.500-7h6l2.500 7M9.500 8.500l3 7h-6.500M12.500 15.500l3-7M14.500 5.500h2M8 8.500h3',car:'M4 17v-4l2-6h12l2 6v4zM4 13h16M6.500 17v2.500M17.500 17v2.500M7.500 15h.01M16.500 15h.01',sound:'M4 10v4h4l5 4V6L8 10zM16 9.500a4 4 0 0 1 0 5M18.500 7a7.500 7.500 0 0 1 0 10',mute:'M4 10v4h4l5 4V6L8 10zM16 10l5 5M21 10l-5 5',world:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',left:'M19 20v-7a4 4 0 0 0-4-4H5M9 5L5 9l4 4',right:'M5 20v-7a4 4 0 0 1 4-4h10M15 5l4 4-4 4',ahead:'M12 21V4M6 10l6-6 6 6',cross:'M4 19h16M4 14h16M4 9h16M4 4h16',stairs:'M4 20h4v-4h4v-4h4V8h4',flag:'M6 21V4h12l-3 4 3 4H6',eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',calendar:'M5 6h14v14H5zM5 10h14M9 4v4M15 4v4',clock:'M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',paste:'M9 5H6v15h12V5h-3M9 4h6v4H9z',venue:'M7 4v7M5 4v4a2 2 0 0 0 4 0V4M7 11v9M16 20v-7M16 13c-3 0-3-9 0-9z',back:'M15 5l-7 7 7 7',close:'M6 6l12 12M18 6L6 18',search:'M16 16l5 5M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13z',home:'M4 11l8-7 8 7v9h-5v-6H9v6H4z',office:'M4 8h16v11H4zM9 8V5h6v3M4 13h16',recent:'M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',pin:'M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',walk:'M13 5.500a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM9 21l2.5-6L9.5 12.5 11 8l3 2.5 3 1M11 8L7.5 10 7 13M11.5 15l3 2 1 4',bus:'M6 4h12v13H6zM6 11h12M8.5 17v2.500M15.5 17v2.500M9 14h.01M15 14h.01',rail:'M7 4h10v12H7zM7 10h10M9 16l-2.5 4M15 16l2.5 4M10 13h.01M14 13h.01',swap:'M8 4v15M8 19l-3-3M8 19l3-3M16 20V5M16 5l-3 3M16 5l3 3',me:'M12 3v3M12 18v3M3 12h3M18 12h3M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10z',next:'M9 6l6 6-6 6',down:'M6 9l6 6 6-6',map:'M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14'};
const icon=(name,cls='')=>{if(name==='ces')return mark();const ns='http://www.w3.org/2000/svg',s=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.setAttribute('class','ico '+cls);p.setAttribute('d',icons[name]);s.append(p);return s;};

const cities={
 tp:{name:'Taipei',tz:'Asia/Taipei',bounds:[24.74,25.32,121.27,121.86],start:[25.0418,121.5355],engine:tp,rail:'MRT',locations:()=>tp.graph().then(taipeiLocations)},
 tc:{name:'Taichung',tz:'Asia/Taipei',bounds:[24.00,24.48,120.40,121.40],start:[24.1511,120.6723],engine:tc,rail:'MRT',locations:()=>tc.locations()},
 sf:{name:'San Francisco',tz:'America/Los_Angeles',bounds:[36.95,38.9,-123.1,-121.5],start:[37.7793,-122.4192],engine:bay,rail:'Rail',locations:()=>sf.indexes().then(sfLocations)},
 // These two use Transitous for routes. net: no timetable, address list or walking map on the phone. away: you're visiting, so Home is your hotel.
 lv:{name:'Las Vegas',tz:'America/Los_Angeles',bounds:[35.95,36.31,-115.36,-114.98],start:[36.1190,-115.1690],engine:vegas,rail:'Monorail',net:true,away:true,locations:async()=>[]},
 la:{name:'Los Angeles',tz:'America/Los_Angeles',bounds:[33.36,34.62,-119.95,-117.4],start:[34.0500,-118.2500],engine:la,rail:'Rail',net:true,away:true,locations:async()=>[]},
 // Everywhere else. Keep this last: the others are matched first.
 w:{name:'Worldwide',tz:Intl.DateTimeFormat().resolvedOptions().timeZone,bounds:[-85,85,-180,180],start:[25.0418,121.5355],engine:globe,rail:'Rail',net:true,locations:async()=>[]}
};
const net=()=>!!cities[city].net,homeName=()=>cities[city].away?'Hotel':'Home',slots=()=>cities[city].away?['home']:['home','office'],slotName=k=>k==='home'?homeName():'Office';
const local=xy=>Object.keys(cities).find(c=>c!=='w'&&inside(xy,c));
// The cities with a street map on the phone, for walking routes and English street names.
const walkable=xy=>{const c=local(xy);return c&&!cities[c].net?c:null;};
const store={get(k){try{return JSON.parse(localStorage.getItem('nextstop.'+k));}catch{return null;}},put(k,v,how){try{localStorage.setItem('nextstop.'+k,JSON.stringify(v,how));return true;}catch{return false;}},drop(k){try{localStorage.removeItem('nextstop.'+k);}catch{}}};
const inside=(xy,c)=>{const b=cities[c].bounds;return xy?.length===2&&xy.every(Number.isFinite)&&((xy[0]>=b[0]&&xy[0]<=b[1]&&xy[1]>=b[2]&&xy[1]<=b[3])||(c==='tp'&&airportArea(xy)));};
// A saved-Home link stores the place on this device, then disappears from the address bar.
let launch=null;const signedBack=gcal.finishSignIn(location.hash);
const readLaunch=()=>{const p=new URLSearchParams(location.hash.slice(1)),go=p.get('go'),key=p.get('do');if(key==='home'||key==='22nd'||key==='ces'){launch={key};return;}const stay=p.get('stay');if(stay){launch={stay:stay.slice(0,60)};return;}if(go===null)return;const at=Date.parse(p.get('at')||'');launch={text:go,title:(p.get('title')||'').slice(0,80),at:Number.isFinite(at)&&Math.abs(at-Date.now())<864e5?at:null};};
try{readLaunch();const h=new URLSearchParams(location.hash.slice(1)).get('home');if(h){const data=JSON.parse(atob(h));for(const c of ['tp','sf'])if(Array.isArray(data[c])&&inside(data[c],c))store.put('home.'+c,['Home','Saved on this device',...data[c]]);}}catch{}
if(location.hash)history.replaceState(null,'',location.pathname+location.search);

// The first time there's no city to go back to. Where you are decides, if the phone may say so at once, or else its clock:
// opening on Taipei for everyone made a phone in San Francisco load Taipei's map before its own.
async function firstCity(){
 const guess={'Asia/Taipei':'tp','America/Los_Angeles':'sf'}[Intl.DateTimeFormat().resolvedOptions().timeZone]||'w';
 try{if((await navigator.permissions.query({name:'geolocation'})).state!=='granted')return guess;
  const p=await new Promise((ok,no)=>{setTimeout(no,1500);navigator.geolocation.getCurrentPosition(ok,no,{maximumAge:36e5,timeout:1400});});return Object.keys(cities).find(c=>inside([p.coords.latitude,p.coords.longitude],c))||guess;}catch{return guess;}
}
let city=Object.hasOwn(cities,store.get('city'))?store.get('city'):await firstCity(),screen='home';
let me=null,geoState='idle',watch=null,cityChosen=false;
const CITY_HOLD=2*60000;
let from=null,to=null;                    // from===null means "my current location"
let result=null,trip=null,when=null,arriveBy=false,pref='best',modes=new Set(['bus','metro']),planJob=0,planState='idle',planned='';
let how='transit',direct={};               // how you're getting there: transit, bike, walk or car
let guide=null,ride=null,follow='off',followPoint=null,followTimer=null;
let place=null,near=null,nearJob=0,nearAt=null,nearError=false,nearAll=false,side='to',saveAs=null,timer=null,snap='half',boardJob=0;
const map=createMap($('map'),{onTap:tapMap,onMove:()=>{if(follow!=='off')toast('Location follow paused. Tap the location button to resume.');pauseFollow(true);}});

// ---------- time ----------
const clock=t=>new Intl.DateTimeFormat('en-US',{timeZone:cities[city].tz,hour:'numeric',minute:'2-digit'}).format(new Date(t));
const minutesTo=t=>Math.floor((t-Date.now())/60000);
// The day too, when it isn't today.
const dayOf=t=>new Intl.DateTimeFormat('en-US',{timeZone:cities[city].tz,weekday:'short',month:'short',day:'numeric'}).format(new Date(t));
const stamp=t=>(dayOf(t)===dayOf(Date.now())?'':dayOf(t)+', ')+clock(t);
const until=t=>{const m=minutesTo(t);return m<1?'Now':m>90?stamp(t):m+' min';};
const mins=n=>n<60?n+' min':Math.floor(n/60)+' hr'+(n%60?' '+n%60+' min':'');
const duration=t=>Math.max(1,Math.round((t.arrive-Math.max(t.leaveBy,Date.now()))/60000));
// With a time picked, it's either when you leave or when you want to be there.
const by=()=>!!when&&arriveBy;
// The latest you can set off and still make it walking briskly (100 m a minute, against the planner's 74).
const canMake=(t,now=Date.now())=>catchable(t,now);
// What makes one way better than another: time, plus walking and changes.
const bestCost=(t,base)=>base/60000+(t.walkOnly?.35:.75)*t.walk+3*t.changes;
const leaveText=t=>{if(t.walkOnly)return by()?'Leave by '+stamp(t.leaveBy):when?'Leave '+stamp(when):'Leave any time';if(when)return (t.flex?'Leave ':'Leave by ')+stamp(t.leaveBy);const m=minutesTo(t.leaveBy);return m<-1?(canMake(t)?'Hurry to make it':'May have left'):m<1?'Leave now':'Leave in '+mins(m);};

// ---------- saved places and recents (this device only) ----------
function saved(key){const v=store.get(key+'.'+city)??null;
 if(city==='sf'){const s=store.get('sf.'+key);if(s?.length>=3&&inside(s.slice(1,3),'sf'))return {label:key==='home'?'Home':'Office',sub:s[0],xy:s.slice(1,3)};}
 return v?.length>=4&&inside(v.slice(2,4),city)?{label:slotName(key),sub:v[1],xy:v.slice(2,4)}:null;}
function savePlace(key,p){const name=slotName(key),ok=city==='sf'?store.put('sf.'+key,[p.label,...p.xy]):store.put(key+'.'+city,[name,p.label,...p.xy]);toast(ok?name+' saved on this device':'This browser didn’t allow saving '+name);}
const recents=()=>(store.get('recent.'+city)||[]).filter(r=>r&&typeof r.label==='string'&&inside(r.xy,city)).map(ownPin);
// A recent place saved from a wrong map listing is forgotten, so it can't send anyone there again.
const meantWell=async c=>{const marks=await loadMarks(c),list=store.get('recent.'+c)||[],good=list.filter(r=>judge(marks,r.label,r.xy,r.sub,(a,b)=>meters(a,b))!=='wrong');if(marks.length&&good.length<list.length)store.put('recent.'+c,good);};
function remember(p){if(['Home','Hotel','Office','Dropped pin'].includes(p.label))return;store.put('recent.'+city,[{label:p.label,sub:p.sub||'',xy:p.xy,...(p.door?{door:p.door}:{}),...(p.orig?{orig:p.orig}:{})},...recents().filter(r=>r.label!==p.label)].slice(0,6));}
let toastTimer;function toast(text){$('toast').textContent=text;$('toast').classList.add('on');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('on'),3600);}

// ---------- which way you're facing ----------
// The arrow follows the direction you're walking (GPS). Standing still, it follows the phone's compass.
let course=null,pointing=null,lastFix=null,turnedAt=0;
const compassEvent='ondeviceorientationabsolute' in window?'deviceorientationabsolute':'deviceorientation';
function point(h){if(pointing!==null){const d=((h-pointing+540)%360)-180;if(Math.abs(d)<3)return;h=pointing+d*(Math.abs(d)>60?1:.45);}pointing=(h+360)%360;map.setHeading(pointing);}
function turned(e){
 const now=Date.now();if(now-turnedAt<90||course&&now-course.at<5000)return;let h=null;const q=Math.PI/180;
 if(Number.isFinite(e.webkitCompassHeading))h=e.webkitCompassHeading;
 else if(e.absolute&&Number.isFinite(e.alpha)){const a=e.alpha*q,b=(e.beta||0)*q,g=(e.gamma||0)*q;
  // Where the top edge and the back of the phone point, so it works held flat or upright.
  const x=-Math.sin(a)*Math.cos(b)-Math.cos(a)*Math.sin(g)-Math.sin(a)*Math.sin(b)*Math.cos(g),y=Math.cos(a)*Math.cos(b)-Math.sin(a)*Math.sin(g)+Math.cos(a)*Math.sin(b)*Math.cos(g);if(Math.hypot(x,y)>.2)h=Math.atan2(x,y)/q;}
 if(h===null)return;turnedAt=now;point((h+(globalThis.screen?.orientation?.angle||0)+360)%360);
}
// A walking direction from the phone if it gives one, otherwise from how far you've moved.
function walked(p,xy){
 const now=Date.now(),c=p.coords;if(Number.isFinite(c.heading)&&c.speed>.6)course={at:now,deg:c.heading};
 if(course?.at===now){lastFix={xy,at:now};point(c.heading);return;}
 if(c.accuracy>30)return;if(!lastFix||now-lastFix.at>40000){lastFix={xy,at:now};return;}
 const m=meters(lastFix.xy,xy);if(m<Math.max(9,c.accuracy*.7))return;const h=Math.atan2((xy[1]-lastFix.xy[1])*Math.cos(xy[0]*Math.PI/180),xy[0]-lastFix.xy[0])*180/Math.PI;lastFix={xy,at:now};course={at:now,deg:(h+360)%360};point((h+360)%360);
}
function listenCompass(){removeEventListener(compassEvent,turned);addEventListener(compassEvent,turned);}
// iPhones only allow the compass after a tap; Android doesn't ask.
function askCompass(){const D=globalThis.DeviceOrientationEvent;if(D?.requestPermission)D.requestPermission().then(a=>{store.put('compass',a==='granted');if(a==='granted')listenCompass();}).catch(()=>{});else listenCompass();}
// Once you've allowed it, the first tap after opening the app turns it back on.
if(store.get('compass'))document.addEventListener('click',askCompass,{once:true});

// ---------- location ----------
const waiting=new Set();
const settle=()=>{for(const f of waiting)f();waiting.clear();};
function followState(next){
 follow=next;const b=$('locate');b.setAttribute('aria-pressed',String(next!=='off'));
 b.title=next==='off'?'Follow my location':next==='waiting'?'Waiting for GPS (tap to cancel)':'Following your location (tap to stop)';
 if(next!=='waiting'){clearTimeout(followTimer);followTimer=null;}
 if(next==='off')followPoint=null;
}
// While you're moving on a trip the map keeps up with you. Dragging it pauses that for a few seconds.
let pannedAt=0;
const panning=()=>Date.now()-pannedAt<12000;
function pauseFollow(manual=false){
 if(manual)pannedAt=Date.now();
 if(follow!=='off')followState('off');
}
function followFix(h){
 if(follow==='off'||document.hidden||!h||!Number.isFinite(h.at)||Date.now()-h.at>20000||Date.now()-h.at< -5000||!Number.isFinite(h.acc)||h.acc>150||!map.covers(h.xy)&&!map.onRoute(h.xy))return false;
 if(!followPoint||meters(h.xy,followPoint)>=Math.max(5,Math.min(18,h.acc/3))){
  const first=follow==='waiting';followPoint=h.xy;followState('on');
  if(first){guide?map.moveTo(h.xy,zoomFor(guide)):map.near(h.xy);toast('Following your location. Drag the map to pause.');}else map.moveTo(h.xy);
 }
 return true;
}
function locate(){
 if(!navigator.geolocation){geoState='off';settle();return;}
 if(watch!==null)return;if(!me)geoState='finding';listenCompass();
 watch=navigator.geolocation.watchPosition(p=>{
  const xy=[p.coords.latitude,p.coords.longitude],acc=p.coords.accuracy,at=p.timestamp,home=Object.keys(cities).find(c=>inside(xy,c));store.put('geo',true);walked(p,xy);
  if(!home){me=null;geoState='outside';pauseFollow();map.setMe(null);settle();if(screen==='home')drawHome();return;}
  if(home!==city&&!cityChosen&&screen==='home'){me={xy,acc,at,city:home};geoState='on';setCity(home);followFix(here());settle();return;}
  const first=!me||me.city!==home;const moved=me&&me.city===home&&at-me.at>400&&at-me.at<30000?meters(me.xy,xy)/((at-me.at)/1000):0;me={xy,acc,at,city:home,speed:Number.isFinite(p.coords.speed)?p.coords.speed:acc<60?moved:0};geoState=mine(city)?'on':'elsewhere';
  if(mine(city)){map.setMe(xy,acc);if(checkThere&&acc<60)alreadyThere(me);if(screen==='guide')moveGuide();if(screen==='trip')moveTrip();if(screen==='ride')moveRide();followFix(here());if(mini.pip)paintMini();if(follow==='off'&&first&&screen==='home'&&!place)map.near(xy);if(first||!nearAt||meters(nearAt,xy)>120)loadNear();}
  else if(follow!=='off'){pauseFollow(true);toast('Location is outside this map. Switch cities or use Worldwide.');}
  settle();if(first&&screen==='home')drawHome();
 },e=>{if(e.code===1){geoState='denied';store.put('geo',false);if(follow!=='off'){pauseFollow(true);toast(geoMessage());}stopWatch();}else if(!me)geoState='off';if(!me){settle();if(screen==='home')drawHome();}},{enableHighAccuracy:true,maximumAge:15000,timeout:12000});
}
function stopWatch(){removeEventListener(compassEvent,turned);course=lastFix=null;if(watch!==null)navigator.geolocation.clearWatch(watch);watch=null;}
const mine=c=>c==='w'||me?.city===c,here=()=>me&&mine(city)?me:null;
function needLocation(){if(here())return Promise.resolve();return new Promise(done=>{const t=setTimeout(done,14000);waiting.add(()=>{clearTimeout(t);done();});if(watch!==null&&geoState!=='finding')stopWatch();locate();if(['elsewhere','outside'].includes(geoState)&&me)settle();});}
const hereLabel=()=>here()?.acc>150?'Current location (approximate)':'Current location';
const geoMessage=()=>({denied:'Location is turned off for this app. Turn it on in your phone’s settings, or type a starting point.',outside:'You’re outside the cities this app covers. Type a starting point.',elsewhere:'You’re not in '+cities[city].name+' right now. Type a starting point.'}[geoState]||'Couldn’t find your location. Type a starting point.');

// ---------- screens and the phone's back button ----------
function show(name){
 if(screen==='search'&&name!=='search'){stopDictation();$('search').hidden=true;$('search').replaceChildren();}
 if(name!=='guide'&&guide)closeGuide();if(name!=='ride'&&ride)closeRide();
 if(['place','pick','search'].includes(name))pauseFollow(true);
 screen=name;$('app').dataset.screen=name;clearInterval(timer);timer=null;$('body').scrollTop=0;
 ({home:enterHome,search:enterSearch,routes:enterRoutes,trip:enterTrip,place:enterPlace,pick:enterPick,guide:enterGuide,ride:enterRide,near:enterNear,line:enterLine,stops:enterStops})[name]();
}
// d counts the screens above the home screen, so opening the app again can go all the way back.
const deep=()=>history.state?.d||0;
function go(name,replace=false){if(replace)history.replaceState({s:name,d:deep()},'');else history.pushState({s:name,d:deep()+1},'');show(name);}
const back=()=>history.back();
let unwinding=0;
addEventListener('popstate',e=>{
 // The step back to the start, after the home screen is already showing. A calendar link that opened meanwhile stays put.
 if(unwinding&&e.state){const since=unwinding,linked=launchedAt>=since;unwinding=0;if(Date.now()-since<3000&&(linked||screen==='home')){if(linked){history.replaceState({s:'home',d:0},'');if(screen!=='home')history.pushState({s:screen,d:1},'');}return;}}
 if($('menu').open)$('menu').close();let s=e.state?.s||'home';if((s==='routes'&&!to)||(s==='trip'&&!trip)||(s==='place'&&!place)||(s==='guide'&&!guide)||(s==='ride'&&!ride)||(s==='line'&&!line))s='home';show(s);});
// Opening the app again goes straight back to a trip that's under way. Anything else starts at the home screen,
// with a card to go back to it.
let paused=null,launchedAt=0,hiddenAt=0,checkThere=0,bringing=false;
function standing(){
 if(!(to&&['routes','trip','guide','ride'].includes(screen)||screen==='guide'))return null;
 return {screen,city,how,direct,to,from,when,arriveBy,modes:[...modes],result,planned,trip:!to||screen==='routes'?null:trip,guide:screen==='guide'?{...guide,lock:null}:null,ride:screen==='ride'?{...ride,lock:null,ui:null}:null,at:Date.now()};
}
// On the way or about to leave. A plan for later, or a trip that should be over by now, doesn't count.
function underWay(p){
 if(!['trip','guide','ride'].includes(p.screen))return false;const now=Date.now(),t=p.trip,min=60000;
 if(t){const started=p.screen!=='trip'||t.rode;return t.leaveBy-now<(started?60:15)*min&&now<t.arrive+(started?30:0)*min;}
 return now<p.at+((p.guide.way?.meters||meters(p.guide.start,p.guide.end)*1.3)/(p.guide.rate||74)+30)*min;
}
function reopen(){
 if($('menu').open)$('menu').close();if(screen==='home'||Date.now()-launchedAt<4000)return false;
 const p=standing(),away=hiddenAt?Date.now()-hiddenAt:0;if(p){p.at-=away;if(underWay(p)){stay(away);return false;}paused=p;}
 const d=deep();if(city==='w'&&me&&me.city!=='w')worldwide=false;show('home');if(d){unwinding=Date.now();history.go(-d);}return true;
}
function stay(away){
 checkThere=away>300000?Date.now()+20000:0;if(guide||ride)keepAwake(guide||ride);
 if(screen==='guide')drawGuide();if(screen==='ride')moveRide();if(screen==='trip')drawTrip();
}
// You got there while the phone was in your pocket: the trip is done.
function alreadyThere(h){
 if(Date.now()>checkThere){checkThere=0;return;}if(!to||!['trip','guide','ride'].includes(screen)||h.speed>2.5||meters(h.xy,to.xy)>50)return;
 checkThere=0;const d=deep();show('home');if(d){unwinding=Date.now();history.go(-d);}toast('You’ve arrived');
}
const keepAwake=x=>{if(x.lock&&!x.lock.released)return;navigator.wakeLock?.request('screen').then(l=>{if(guide===x||ride===x)x.lock=l;else l.release();}).catch(()=>{});};
// Phones close apps they put aside, so a trip under way is also kept on this device until the app is opened again.
function keepTrip(){
 const p=standing();if(!p||!underWay(p)){store.drop('trip');return;}
 const {result:r,guide:g,trip:t}=p;p.f=1;p.worldwide=worldwide;p.direct=how==='transit'?null:{[how]:direct[how]};
 p.result=r&&{a:r.a,now:r.now,fetched:r.fetched,tz:r.tz,note:'',untimed:[]};
 p.paths=t?.drawn?.map(({points,way,streets})=>({points,way,streets}))||null;
 if(g&&(t&&(g.n>=0||g.part>=0)||g.leg>=0))p.guide={n:g.n,part:g.part,leg:g.leg,start:g.start,end:g.end,rate:g.rate,way:{meters:g.way?.meters}};
 store.put('trip',p,(k,v)=>['drawn','track_','track','then'].includes(k)?undefined:v instanceof Set?[...v]:v);
}
async function bringBack(){
 const p=store.get('trip');store.drop('trip');if(launch||p?.f!==1||!cities[p.city]||!underWay(p))return;
 if(p.to&&await Promise.race([misplaced(p.to),new Promise(done=>setTimeout(done,1500,false))])){toast('That trip ended at a wrong spot for the airport. Search for it again.');return;}
 if(screen!=='home')return;
 bringing=true;
 try{
  if(p.trip?.auto)p.trip.auto=new Set(p.trip.auto);
  // A restarted app can't sound an alarm until it's tapped again, so don't claim the wake-up is on.
  if(p.trip?.wake){p.trip.wake=false;setTimeout(()=>toast('The app restarted. Turn the wake-up on again.'),500);}if(p.result)p.result.trips=p.trip?[p.trip]:[];
  if(p.ride){p.ride.leg=p.trip.legs[p.ride.n];p.ride.told=new Set(p.ride.told);}
  if(p.city!==city){worldwide=p.worldwide;travel(p.city);}
  await Promise.race([cities[city].engine?.mapData().catch(()=>{}),new Promise(done=>setTimeout(done,1500))]);
  if(screen!=='home'||city!==p.city||$('menu').open||launch)return;
  paused=p;p.kept=true;checkThere=Date.now()-p.at>300000?Date.now()+20000:0;resume();
 }catch{paused=null;if(screen!=='home'){const d=deep();show('home');history.go(-d);}}
 finally{bringing=false;useNewer();}
}
const pausedTrip=()=>{if(paused&&(Date.now()>Math.min(paused.at+432e5,Math.max(paused.at,paused.trip?.arrive||0,paused.when||0)+36e5)))paused=null;return paused;};
function resume(){
 const p=pausedTrip();paused=null;if(!p){drawHome();return;}
 if(p.city!==city)travel(p.city);
 if(!p.to){guide=p.guide;go('guide');return;}
 ({to,from,when,result,planned,how}=p);arriveBy=!!p.arriveBy;modes=new Set(p.modes);direct=p.direct||{};if(p.paths)p.trip.drawn=shape(p.trip).map((s,i)=>({...s,...p.paths[i]}));
 go('routes');if(p.trip){trip=p.trip;go('trip');}
 const g=p.guide;if(g){if(!p.kept||!(p.trip&&(g.n>=0||g.part>=0)||g.leg>=0)){guide=g;go('guide');}else if(g.leg>=0)openLeg(g.leg);else if(g.part>=0)openRide(g.part);else openGuide(g.n);}
 if(p.ride){ride=p.ride;go('ride');}if(p.trip&&!p.trip.rode)runPlan();
}
function resumeCard(){
 const p=pausedTrip();if(!p)return null;const name=p.to?.label||p.guide.name;
 return button('event tap resume',resume,icon('back'),el('span','row-text',el('strong','',p.trip?'Back to your trip':p.to?'Back to your routes':'Back to your walk'),el('small','',p.ride?'On '+p.ride.leg.name+' · get off at '+p.ride.leg.to.name:'To '+name+(p.trip?' · arrive about '+clock(p.trip.arrive):''))),el('span','event-go','Resume'));
}
function setSnap(name,instant=false){snap=name;const H=$('app').clientHeight,wide=matchMedia('(min-width:800px)').matches,top=$('top').getBoundingClientRect().bottom;
 const h=wide?0:Math.round(({peek:122,half:H*.47,tall:H*.64,full:H-top-10})[name]);$('sheet').classList.toggle('still',instant);$('sheet').style.height=wide?'':h+'px';$('map-tools').style.bottom=wide?'':(h+14)+'px';$('map-credit').style.bottom=wide?'':(h+4)+'px';
 $('grab').setAttribute('aria-expanded',String(name!=='peek'));map.setPad(wide?{top:20,bottom:20,left:430,right:0}:{top:Math.min(top,H*.4),bottom:Math.min(h,H*.66),left:0,right:0});$('crosshair').style.top=wide?'50%':((Math.min(top,H*.4)+H-Math.min(h,H*.66))/2)+'px';$('crosshair').style.left=wide?'calc(50% + 215px)':'50%';}
{const g=$('grab');let y=null,h=0,moved=false;
 g.onpointerdown=e=>{y=e.clientY;h=$('sheet').offsetHeight;moved=false;g.setPointerCapture(e.pointerId);};
 g.onpointermove=e=>{if(y===null)return;if(Math.abs(e.clientY-y)>5)moved=true;if(moved){$('sheet').classList.add('still');$('sheet').style.height=Math.max(100,Math.min($('app').clientHeight-70,h+y-e.clientY))+'px';}};
 g.onpointerup=()=>{if(y===null)return;y=null;if(!moved)return;const H=$('app').clientHeight,now=$('sheet').offsetHeight/H;setSnap(now<.3?'peek':now<.56?'half':now<.74?'tall':'full');};g.onpointercancel=()=>{y=null;setSnap(snap);};
 g.onclick=()=>{if(moved){moved=false;return;}setSnap(snap==='full'?'peek':snap==='peek'?'half':'full');};}
addEventListener('resize',()=>setSnap(snap,true));

// ---------- shared pieces ----------
// Your own words, such as a meeting's title, are never translated.
const asIs=n=>{n.dataset.raw='';return n;};
// Timed refreshes wait while a finger is down, so a redraw never swallows a tap.
let touching=false;$('body').addEventListener('pointerdown',()=>{touching=true;});for(const e of ['pointerup','pointercancel'])addEventListener(e,()=>setTimeout(()=>{touching=false;const list=[...owed];owed.clear();for(const fn of list)fn();},60));
const idle=()=>document.visibilityState==='visible'&&!touching;
// Times that arrive while a finger is down are drawn as soon as it lifts, not at the next refresh.
const owed=new Set(),owe=fn=>{if(touching)owed.add(fn);};
function fill(...nodes){const b=$('body'),pos=b.scrollTop,side=b.querySelector('.quick')?.scrollLeft||0,at=b.contains(document.activeElement)&&document.activeElement!==b?[...b.querySelectorAll('button,summary,a')].indexOf(document.activeElement):-1;b.replaceChildren(...nodes.filter(Boolean));b.scrollTop=pos;const q=b.querySelector('.quick');if(q)q.scrollLeft=side;if(at>=0)b.querySelectorAll('button,summary,a')[at]?.focus({preventScroll:true});}
// "NBUS" and "NOWL" are feed codes for the N's bus and overnight services.
const variant=name=>/^([A-Z])(BUS|OWL)$/.exec(name||'');
const plainName=name=>{const v=variant(name);return v?v[1]+(v[2]==='BUS'?' Bus':' Owl'):name;};
const parentName=name=>variant(name)?.[1]||name;
const pale=c=>{const m=/^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(c||'');return !!m&&.299*parseInt(m[1],16)+.587*parseInt(m[2],16)+.114*parseInt(m[3],16)>170;};
const lineChip=l=>{const c=el('span','line '+l.kind+(l.dark||pale(l.color)?' dark':''),icon(l.ferry?'ferry':l.kind),plainName(l.name));c.line=l;if(l.kind!=='bike'&&(l.from?.xy||l.stop&&l.xy))c.classList.add('can');if(l.kind!=='bike')c.style.background=l.color;return c;};
// Several lines often do the same ride; whichever comes first is fine.
const others=l=>(l.lines||[]).filter(x=>x.name!==l.name);
function rideChip(l,max=net()?1:3){const more=others(l);if(!more.length)return lineChip(l);const c=lineChip(l),show=more.slice(0,max);for(const x of show)c.append(el('i','or','/'),x.name);if(more.length>max)c.append(el('i','or','+'+(more.length-max)));c.classList.add('many');return c;}
// A line you can tap for its next departures.
const tapLine=(chip,i)=>{const s=el('span','tap-line',chip);s.dataset.leg=i;return s;};
// Leaves before you can walk there. Once you're at the stop, every bus counts.
const tooFar=(l,t)=>!!t.soon&&!(here()&&l.from?.xy&&meters(here().xy,l.from.xy)<=80);
const upcoming=l=>(l.lines||[]).flatMap(x=>x.times.map(t=>({...t,name:x.name}))).filter(x=>x.at>Date.now()-20000&&!tooFar(l,x)).sort((a,b)=>a.at-b.at);
const nextOne=l=>{const n=upcoming(l)[0];return n?'That one has left. Next: '+(n.name===l.name?'':n.name+' ')+(minutesTo(n.at)<1?'now':'in '+minutesTo(n.at)+' min'):'That one has left';};
const note=t=>el('p','note',t);
// A minute after the signal is gone, or when departures stop loading, what was live isn't any more, on any screen.
let lostAt=navigator.onLine===false?1:0;
const aged=()=>!!lostAt&&Date.now()-lostAt>60000;
const liveTag=(live=true)=>el('span',live&&!aged()?'live':'sched',!live?'Timetable':aged()?'Not live':'Live');
const nearStale=()=>Date.now()-(near?.at||0)>((net()||near?.online||!cities[city].engine)&&navigator.onLine!==false?240000:40000);
// Whether one particular departure in a row is a live prediction.
const liveAt=(r,t)=>r.liveTimes?r.liveTimes.includes(t):t===r.times[0]&&!!r.live&&!r.untracked?.includes(t);
// The fork and knife is for places to eat and drink. Every other listing gets a pin.
const eats=/restaurant|food|caf|coffee|bar\b|pub\b|baker|bistro|diner|dessert|ice cream|tea|beverage|brewery|pizz|noodle|sushi|steak|deli\b|juice/i;
const glyph=p=>p.kind==='venue'&&!eats.test(p.type||'')?'pin':p.kind;
function row(ico,title,sub,fn,extra){return button('row',fn,el('span','row-ico',icon(ico==='airport'?'pin':ico)),el('span','row-text',el('strong','',title),sub?el('small','',sub):null),extra||null);}
const skeleton=()=>{const s=el('div','skeleton',el('i'),el('i'),el('i'));s.setAttribute('aria-hidden','true');return s;};
const header=(title,sub,fn=back)=>{const h=el('div','bar',button('round',fn,icon('back')),el('div','bar-text',el('strong','',title),sub?el('small','',sub):null));h.firstChild.setAttribute('aria-label','Back');return h;};

// ---------- home ----------
// Worldwide trips use their own city entry. Back on the home screen the app returns to the city you're in.
let worldwide=false,moving=false;
function travel(c){moving=true;cityChosen=true;setCity(c);moving=false;}
function goFar(p){const a=here()?.xy||me?.xy,own=Object.keys(cities).find(c=>c!=='w'&&cities[c].engine&&inside(p.xy,c)&&(!a||inside(a,c)));if((own||'w')!==city)travel(own||'w');directions(p);}
// A link or a picked city can open the destination's own map while you're in a city nearby, such as Taipei to Taichung.
// Then the trip is planned from where you are, on the map that covers both. Overseas you're asked for a starting point.
function fromHere(){
 if(from||!to||!me||here()||meters(me.xy,to.xy)>1e6)return false;
 const p=to,h=how,at=when,late=arriveBy;travel('w');to=p;how=h;when=at;arriveBy=late;go('routes',true);return true;
}
function enterHome(){
 if(city==='w'&&!worldwide&&!moving&&me&&me.city!=='w'){cityChosen=false;setCity(me.city);return;}
 place=from=saveAs=pendingEvent=null;cameFromRoutes=false;how='transit';direct={};map.setPin(null);map.setRoute(null);
 const chip=button('city',openMenu,cities[city].name,icon('down'));chip.setAttribute('aria-label','City: '+cities[city].name+'. Change city or see more');
 $('top').replaceChildren(el('div','pill',button('where',()=>openSearch('to'),icon('search'),'Where to?'),chip));
 setSnap('half',true);useNewer();drawHome();map.setPath(null);showNearest();if(here()&&follow==='off')map.near(here().xy);loadNear();if(city==='sf')firstRows.then(checkTimetable);meantWell(city);timer=setInterval(()=>{if(idle()){if(nearStale())loadNear();else freshNear(drawHome);}},15000);
}
// ---------- Google Calendar ----------
let events=null,eventsAt=0,calendarError=false,calendarJob=0;
async function loadCalendar(force=false){
 if(!gcal.available()||!gcal.connected()||!force&&Date.now()-eventsAt<120000)return;const id=++calendarJob;eventsAt=Date.now();
 try{const got=await gcal.loadEvents();if(id!==calendarJob)return;events=got&&got.filter(e=>!e.where||!readLocation(e.where).online);calendarError=false;}catch{if(id!==calendarJob)return;calendarError=true;eventsAt=0;}
 if(screen==='home')drawHome();if(screen==='search')suggest?.();
}
let suggest=null;
const connectCalendar=()=>{if(!gcal.signIn())toast('Google sign-in couldn’t start. Check that this browser allows saved data.');};
// Renewing leaves the page for a moment, so only from a resting home screen.
const idleHome=()=>screen==='home'&&!launch&&document.visibilityState==='visible'&&navigator.onLine&&!$('menu').open&&!pausedTrip();
function eventCard(){
 if(!gcal.available()||!gcal.connected())return null;
 if(!gcal.signedIn()&&gcal.canRenew()&&idleHome()){events=null;setTimeout(()=>{if(idleHome())gcal.renew();},400);return button('event tap quiet',connectCalendar,icon('calendar'),el('span','row-text',el('strong','','Checking your calendar…')));}
 if(!gcal.signedIn()){events=null;return button('event tap',connectCalendar,icon('calendar'),el('span','row-text',el('strong','','Check my next event'),el('small','','Google needs a quick sign-in again')));}
 if(calendarError&&!events)return button('event tap',()=>loadCalendar(true),icon('calendar'),el('span','row-text',el('strong','','Your calendar couldn’t load'),el('small','','Tap to try again')));
 if(!events)return button('event tap quiet',()=>loadCalendar(true),icon('calendar'),el('span','row-text',el('strong','','Checking your calendar…')));
 // One card for one meeting: when the CES card below has it, with its place on the map, that's the one.
 const ours=cesSoon(),twice=e=>!!ours&&!!e&&ours.title===e.title&&ours.at===e.at;
 const list=gcal.upNext(events);if(list.length)return twice(list[0])?null:list[0].where?eventRow(list[0]):findRow(list[0],t=>{openSearch('to');const box=$('search').querySelector('input');box.value=t;box.dispatchEvent(new Event('input'));});
 const later=events.find(e=>e.at>Date.now());
 if(twice(later))return null;
 return button('event tap quiet',()=>{toast('Checking your calendar…');loadCalendar(true);},icon('calendar'),el('span','row-text',el('strong','',later?'Next: '+later.title:'Nothing coming up on your calendar'),el('small','',later?clock(later.at)+' · No address, so no directions':'Checked the next 12 hours')));
}
const eventDay=t=>new Intl.DateTimeFormat('en-US',{timeZone:cities[city].tz,weekday:'short',month:'short',day:'numeric'}).format(new Date(t));
const eventTime=e=>{const m=Math.round((e.at-Date.now())/60000);return m>90?clock(e.at):m>0?'In '+mins(m)+', at '+clock(e.at):'Started at '+clock(e.at);};
const findRow=(e,find)=>button('event tap',()=>find(e.title),icon('calendar'),el('span','row-text',asIs(el('strong','',e.title)),el('small','',eventTime(e)+' · No address. Tap to search the name')),el('span','event-go','Find'));
const eventRow=e=>button('event tap',()=>goToText(e.where,{title:e.title,at:e.at}),icon('calendar'),el('span','row-text',asIs(el('strong','',e.title)),el('small','',eventTime(e)+' · '+e.where.replace(/\s+/g,' '))),el('span','event-go','Go'));
// Shown first when you search for a destination: what's on your calendar next.
function eventSuggestions(find){
 if(!gcal.available())return [];if(!gcal.connected())return [];if(!gcal.signedIn()||calendarError&&!events)return [eventCard()];if(!events)return [eventCard()];
 const list=gcal.upNext(events),out=list.slice(0,3).map(e=>e.where?eventRow(e):findRow(e,find));
 return out.length?[el('h2','','From your calendar'),...out]:[eventCard()];
}
function drawHome(){
 const quick=el('div','quick');
 for(const key of slots()){const p=saved(key),name=slotName(key);if(key==='home'&&!p&&cities[city].engine)continue;quick.append(button('chip'+(p?'':' unset'),()=>p?directions(p):openSearch('to',key),icon(key),p?name:'Set '+name.replace('Hotel','hotel')));}
 for(const r of recents().slice(0,4))quick.append(button('chip',()=>directions(r),icon('recent'),el('span','clip',r.label)));
 if(here()?globe.taiwan(here().xy):['tp','tc'].includes(city))quick.append(button('chip',nearbyBikes,icon('bike'),'YouBike'));
 quick.append(button('chip',pasteAddress,icon('paste'),'Paste address'),button('chip',calendarHelp,icon('calendar'),'Calendar'));
 const list=el('div','near');
 if(!cities[city].engine)list.append(el('h2','','Taichung'),note('Trip planning isn’t available here yet. You can search the map, then open directions in Google Maps. For live buses and MRT, use the official sites.'),el('div','links',link('Taichung buses','https://citybus.taichung.gov.tw/cms/en/'),link('Taichung MRT','https://www.tmrt.com.tw/eng/')));
 else if(!here())list.append(el('h2','','Departures near you'),geoState==='finding'?el('p','note','Finding your location…'):el('div','ask',el('p','',geoState==='idle'?'Turn on location to see what’s leaving nearby and get directions from where you are. It stays on this phone.':geoMessage()),geoState==='denied'||geoState==='elsewhere'?null:button('primary',()=>{stopWatch();geoState='idle';askCompass();locate();drawHome();},icon('me'),geoState==='idle'?'Use my location':'Try again')),note('You can also tap any stop on the map.'));
 else{
  list.append(el('div','head-row',el('h2','','Leaving near you'),near?.rows.length?button('text',()=>go('near'),'All lines'):null));
  if(here().acc>150)list.append(note('Your location is approximate (within about '+Math.round(here().acc)+' m).'));
  if(near){const rows=near.rows.map(r=>({...r,times:r.times.filter(t=>t>Date.now()-30000)})).filter(r=>r.times.length||r.every&&r.until>Date.now());
   const groups=byLine(rows),shown=nearAll?groups:groups.slice(0,HOME_LINES);for(const g of shown)list.append(lineBlock(g));
   if(!rows.length)list.append(note('Nothing is due to leave near you soon.'));
   if(groups.length>shown.length&&!nearAll)list.append(button('text',()=>{nearAll=true;drawHome();},'Show '+(groups.length-shown.length)+' more lines'));
   if(near.note)list.append(note(near.note));if(net()||near.online)list.append(credit());else if(city==='sf')list.append(note('Times are from the published timetable.'+endsSoon));
  }else if(nearError)list.append(note('Departures couldn’t load.'),button('text',loadNear,'Try again'));else list.append(skeleton());
 }
 const guide=city==='lv'&&ces.on(Date.now())?button('event tap ces',openCes,icon('ces'),el('span','row-text',el('strong','','CES® 2027 guide'),el('small','','Companies, events, shuttles')),el('span','event-go','Open')):null;
 // Opening the app isn't going anywhere: departures first, no "leave in" until you pick a destination.
 // Looking at another city (picked, or opened from a link): the way back to your own departures is the first thing here.
 const back=me&&me.city!==city&&city!=='w'&&cities[me.city]?.engine?button('primary wide back-here',()=>{cityChosen=false;pauseFollow(true);setCity(me.city);loadNear();},icon('me'),'Show '+cities[me.city].name+' departures'):null;
 const every=inCitySF()?button('second wide all-lines',()=>go('near'),icon('bus'),'All bus and train lines'):null;
 // Rain is one line under the heading and service alerts one line after the first departures, so those stay on the screen.
 const top=list.querySelector('.head-row,h2'),rainy=noSignal()||rainLine(),alert=alertsBlock(),first=list.querySelector('.near-line');if(rainy)top?top.after(rainy):list.prepend(rainy);if(alert)first?first.after(alert):list.prepend(alert);
 fill(...[tabs(),back,homeButton(),plannerCard(),resumeCard(),eventCard(),cesNext(),guide].filter(Boolean),quick,list,...[every,myStopsBlock()].filter(Boolean));
}
// ---------- get me home ----------
// One tap home, with the last good connection of the night worked out from the Bay Area timetable.
let night=null;
function lastHome(dest){
 const at=here()?.xy;if(city!=='sf'||!at)return null;
 const now=Date.now(),p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:cities.sf.tz,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(now)).map(x=>[x.type,+x.value||0])),clockMin=p.hour*60+p.minute;
 // Only in the evening and at night: the night is over at half past three.
 if(clockMin<18*60&&clockMin>=210)return null;
 const key=dest.xy.join()+[...modes].join();
 if(night?.key===key&&(night.busy||now-night.at<9e5&&meters(night.from,at)<400))return night.got;
 const job=night={key,from:at,at:now,busy:true,got:night?.key===key&&meters(night.from,at)<400?night.got:null};
 const end=now+((210-clockMin+1440)%1440)*60000,start=clockMin>=18*60&&clockMin<20*60+30?now+(20*60+30-clockMin)*60000:now;
 lastGood(async t=>(await sf.plan(at,dest.xy,modes,t)).trips,start,end).then(got=>{job.got=got;}).catch(()=>{}).finally(()=>{job.busy=false;if(night===job&&job.got&&idle()){if(screen==='home')drawHome();else if(screen==='routes'&&how==='transit')drawRoutes();}});
 return job.got;
}
function lastText(got){
 if(!got)return city==='sf'?'Checking the last connection…':'';
 if(got.allNight)return 'Good connections all night';
 if(got.none)return 'No good transit left tonight';
 const left=Math.floor((got.leaveBy-Date.now())/60000);
 return left<0?'The last good connection has left':left<=60?'Last good connection leaves in '+mins(left):'Last good connection: leave by '+clock(got.leaveBy);
}
const lastUrgent=got=>!!got&&(got.none||got.leaveBy&&got.leaveBy-Date.now()<=36e5);
function homeButton(){
 if(!cities[city].engine||nearHome())return null;const dest=saved('home');
 if(!dest)return button('get-home',()=>openSearch('to','home'),icon('home'),el('span','row-text',el('strong','','Get me home'),el('small','','Set your home once')));
 // Times to leave wait until you tap: the next screen has them.
 return button('get-home big-home',()=>directions(dest),icon('home'),el('span','row-text',el('strong','','Get me home'),el('small','','Directions from here')));
}
// On the way-home screen, the same warning sits above the list.
function homeFlag(){
 const dest=saved('home');if(!dest||from||when||!to||meters(to.xy,dest.xy)>50)return null;
 const got=lastHome(dest);return got?el('div','last-flag'+(lastUrgent(got)?' urgent':''),lastText(got)+(got.leaveBy&&got.line?' · '+got.line:'')):null;
}
// ---------- rain ----------
// When it's raining or about to, say so and lean towards the way with less walking.
let sky=null;
function loadRain(){
 const at=here()?.xy;if(!at)return;const spot=at.map(v=>v.toFixed(2)).join();
 if(sky?.spot===spot&&Date.now()-sky.at<600000)return;
 const job=sky={spot,at:Date.now(),got:sky?.spot===spot?sky.got:null};
 fetch('/api/rain',{method:'POST',body:spot,signal:AbortSignal.timeout(10000)}).then(r=>r.ok?r.json():null).then(d=>{if(sky!==job||!Array.isArray(d?.t))return;job.got=d;if(!wet())return;if(screen==='home'&&idle())drawHome();else if(screen==='routes'&&how==='transit')drawRoutes();}).catch(()=>{});
}
// null: dry. {from:0}: raining now. Otherwise when it starts, within the hour. Each figure covers the 15 minutes up to its time.
function wet(now=Date.now()){
 const d=sky?.got,at=here()?.xy;if(!d||!at||sky.spot!==at.map(v=>v.toFixed(2)).join())return null;
 for(let i=0;i<d.t.length;i++){const end=d.t[i]*1000,from=end-900000;if(end<=now||from>now+3600000)continue;if(d.mm[i]>=0.1&&(from<=now||d.p[i]>=50))return {from:from<=now?0:from};}
 return null;
}
// In the rain, a minute on foot costs as much as two more minutes of travel. A short change between two trains is
// inside the station, so it counts the same as on a dry day.
const indoors=t=>t.walkOnly?0:t.legs.reduce((sum,l,i)=>{const m=t.between?.[i]??t.transferWalk;return sum+(i&&m<=10&&l.kind==='rail'&&t.legs[i-1].kind==='rail'?m||0:0);},0);
const wetCost=(t,base)=>base/60000+2*t.walk-1.25*Math.min(t.walk,indoors(t));
let rainPick=null;
// The phone itself says it has no connection. Live times are gone then, and buses that only have live times with them.
const noSignal=()=>navigator.onLine===false?el('div','rain-note no-signal',el('strong','','No signal'),el('span','',city==='w'?'Departures and trips need a connection here':'Times may be from the timetable')):null;
function rainLine(){
 loadRain();const w=wet();if(!w)return null;
 return el('div','rain-note',el('strong','',w.from?'Rain from about '+clock(w.from):'Raining now'),el('span','',rainPick?'Less walking: '+rainPick.walk+' min instead of '+rainPick.instead:'Take an umbrella'));
}
// ---------- service alerts ----------
// Muni and Caltrain notices for the lines you use: your stops' lines, what's right around you, and Caltrain.
let notices=null,noticesAsked=0;
function loadNotices(){
 if(Date.now()-noticesAsked<300000)return;noticesAsked=Date.now();
 fetch('/api/alerts',{cache:'no-store',signal:AbortSignal.timeout(12000)}).then(r=>r.ok?r.json():null).then(d=>{if(!Array.isArray(d?.list))return;notices=d.list;if(screen==='home'&&city==='sf'&&idle())drawHome();}).catch(()=>{});
}
function myNotices(){
 const saved=myStops(),names=new Set(),codes=new Set(),stations=new Set(),code=id=>id&&codes.add(feedStop(id)||id),station=x=>x&&stations.add(x.replace(/ (Caltrain)( Station)?$/,'').toLowerCase());
 for(const s of saved){code(s.stopId);if(s.kind==='rail')station(s.name);for(const r of myTimes.get(city+s.name+s.xy.join())?.rows||[]){names.add(r.name);code(r.stopId);}}
 for(const r of near?.rows||[])if(r.distance<(saved.length?150:300)){names.add(r.name);code(r.stopId);if(r.kind==='rail')station(r.stop);}
 const got=[],seen=new Set();
 for(const n of notices||[]){
  // Pointers to a web page aren't news.
  if(/^(visit|for [^.]*visit)\b/i.test(n.head)||seen.has(n.head))continue;
  // A notice about one or two stops (moved, closed, lift broken) matters only if it's your stop.
  const stops=new Set(n.who.map(w=>w.s).filter(Boolean)),local=stops.size&&stops.size<=3;
  const here=local&&([...stops].some(x=>codes.has(x))||n.who.some(w=>w.a==='CT')&&[...stations].some(x=>n.head.toLowerCase().includes(x)));
  const hit=n.who.filter(w=>local?here:w.a==='CT'||(w.r?names.has(w.r):w.s?codes.has(w.s):true));
  if(!hit.length)continue;seen.add(n.head);
  const lines=[...new Set(hit.map(w=>w.a==='CT'?'Caltrain':w.r||'Muni'))];got.push({...n,lines:lines.slice(0,4).join(', '),own:hit.some(w=>w.a==='SF'&&w.r)});
 }
 return got.sort((a,b)=>b.own-a.own);
}
function showNotices(list){
 const d=el('dialog','svc-list',el('h2','','Service alerts'),...list.map(n=>el('section','',el('strong','',n.lines),el('p','',n.head),n.body&&n.body!==n.head?el('p','note',n.body):null)),
  button('primary wide',()=>d.close(),'Got it'));
 d.onclose=()=>{d.remove();store.put('alerts.seen',[...new Set([...list.map(n=>n.id),...(store.get('alerts.seen')||[])])].slice(0,300));if(screen==='home')drawHome();};document.body.append(d);d.showModal();
}
function alertsBlock(){
 if(city!=='sf')return null;loadNotices();const list=myNotices();if(!list.length)return null;
 const seen=new Set(store.get('alerts.seen')||[]),fresh=list.filter(n=>!seen.has(n.id));
 if(!fresh.length)return button('text svc-seen',()=>showNotices(list),'Service alerts ('+list.length+')');
 return button('svc-alert',()=>showNotices(list),el('strong','','Service alert: '+fresh[0].lines),el('span','',fresh[0].head),fresh.length>1?el('small','','+'+(fresh.length-1)+' more'):null);
}
// ---------- the first screen ----------
// Close to home it answers "when do I leave for my line?". Anywhere else it answers "how do I get home?".
const HOME_NEAR=400,LONG_WAIT=12;
const nearHome=()=>{const dest=saved('home'),at=here()?.xy;return !!dest&&!!at&&meters(at,dest.xy)<HOME_NEAR;};

// ---------- my stops ----------
// Stops you keep or ride often, closest first. Each is one line in one direction, with its next departures.
// Muni calls direction 1 inbound and 0 outbound. Elsewhere the destination says which way it goes.
const muni=r=>(city==='sf')&&(String(r.line||'').startsWith('SF|')||r.ref?.provider==='SF'||r.muni===true);
const dirOf=r=>r.dir===0||r.dir==='0'?0:r.dir===1||r.dir==='1'?1:null;
const dirName=r=>muni(r)&&dirOf(r)!==null?(dirOf(r)?'Inbound':'Outbound'):'';
// BART signs like "SF / Daly City" name places you're already in.
const signText=t=>String(t||'').replace(/^(?:SFO? \/ )+/,'').replace(/ \(Caltrain Transfer Platform\)/,'');
const towardText=r=>(dirName(r)?dirName(r)+' · ':'')+'to '+(signText(r.toward)||'end of line');
const keptStops=()=>(store.get('mystops.'+city)||[]).filter(x=>x&&typeof x.name==='string'&&inside(x.xy,city));
// BART stops saved by destination, before lines carried a direction.
const bartDir=x=>{const line=x.line||x.name||'',t=x.toward||'';return !/^BART /.test(line)?null:/Richmond|Antioch|Pittsburg|Dublin/.test(t)?0:/Berryessa/.test(t)?(/Orange/.test(line)?1:0):/SFO|Airport|Millbrae|Daly|Bay Fair/.test(t)?1:null;};
const wayOf=x=>dirOf(x)??bartDir(x);
const sameWay=(a,b)=>(a.line||'')===(b.line||'')&&(wayOf(a)!==null&&wayOf(b)!==null?wayOf(a)===wayOf(b):(a.toward||'')===(b.toward||''));
// Favorites saved under an old BART sign get the direction and the plain destination, once.
for(const k of ['mystops.sf','rode.sf']){const list=store.get(k);if(!Array.isArray(list))continue;let changed=false;
 const next=list.map(x=>{if(!x||!/^BART /.test(x.line||'')||x.dir!=null&&x.toward===signText(x.toward))return x;const dir=x.dir??bartDir(x),toward=signText(x.toward);if(dir==null&&toward===x.toward)return x;changed=true;return {...x,toward,...(dir!=null?{dir}:{})};});
 if(changed)store.put(k,next);}
const sameStop=(a,b)=>a.name===b.name&&meters(a.xy,b.xy)<40&&sameWay(a,b);
// The every-line favorite at the 17th & Castro street stop meant the F: once, it becomes the F inbound there,
// with the F back from the 4th Street corner beside it. Both are public Muni stops.
{const list=store.get('mystops.sf'),f=(name,xy,toward,dir)=>({name,xy,kind:'rail',line:'F',toward,color:'#8a6d1c',dir,muni:true,pinned:true});
 const two=[f('17th St & Castro St',[37.762576,-122.434979],'Fisherman`s Wharf',1),f('Market St & Stockton St',[37.785777,-122.405859],'Castro',0)];
 const whole=x=>x&&!x.line&&x.name===two[0].name&&Array.isArray(x.xy)&&meters(x.xy,two[0].xy)<60;
 if(Array.isArray(list)&&list.some(whole)&&!store.get('fav.f'))if(store.put('mystops.sf',[...list.filter(x=>x&&!whole(x)),...two.filter(n=>!list.some(x=>x&&x.line==='F'&&wayOf(x)===n.dir&&meters(x.xy,n.xy)<900))]))store.put('fav.f',1);}
// Boarded twice or more: it joins your stops without saving it.
const oftenStops=()=>(store.get('rode.'+city)||[]).filter(x=>x&&x.n>1&&inside(x.xy,city)).map(x=>({...x,often:true}));
const once=list=>list.filter((s,i)=>!s.line||s.pinned||!list.slice(0,i).some(o=>o.line===s.line&&sameWay(o,s)&&meters(o.xy,s.xy)<900));
const myStops=()=>{const kept=keptStops(),hidden=store.get('unrode.'+city)||[];return once([...kept,...oftenStops().filter(x=>!kept.some(k=>sameStop(k,x)||!k.line&&k.name===x.name&&meters(k.xy,x.xy)<40)&&!hidden.includes(x.line+'|'+x.toward+'|'+x.name))]);};
function rodeStop(l){
 if(!l?.from?.xy||!l.name||l.kind==='bike')return;const all=(store.get('rode.'+city)||[]).filter(Boolean),e={name:l.from.name,xy:l.from.xy,kind:l.kind,line:l.name,toward:l.toward||''},old=all.find(x=>sameStop(x,e));
 if(old&&Date.now()-old.last<6*36e5)return;store.put('rode.'+city,[{...e,n:(old?.n||0)+1,last:Date.now()},...all.filter(x=>x!==old)].slice(0,30));
}
const entryOf=r=>({name:r.stop,xy:r.xy,stopId:r.stopId,kind:r.kind,line:r.name,toward:r.toward||'',color:r.color,...(dirOf(r)!==null?{dir:dirOf(r)}:{}),...(muni(r)?{muni:true}:{})});
function keepStop(p,on,exact=!!p.pinned){
 const rest=keptStops().filter(x=>!(sameStop(x,p)||!on&&!exact&&p.line&&x.line===p.line&&fits(p,{kind:x.kind,name:x.line,dir:x.dir,toward:x.toward,xy:x.xy})));store.put('mystops.'+city,on?[...rest,p].slice(-30):rest);
 if(p.line){const k=p.line+'|'+p.toward+'|'+p.name,hidden=(store.get('unrode.'+city)||[]).filter(x=>x!==k);store.put('unrode.'+city,on?hidden:[...hidden,k].slice(-30));}
 toast(on?'Added to Favorites':'Removed from Favorites');
}
// Any stop along a line can be a favorite, for that line in that direction.
function stopRow(r,s,i,last,pos=null,from=0){
 const li=el('li',i===from?'on':'',el('span','',s.name,i===from&&from?el('em','nearest','closest to you'):null),s.at?el('small','',clock(s.at)):null);if(last||!s.xy)return li;
 const e={name:s.name,xy:s.xy,kind:r.kind,line:r.name,toward:r.toward||'',color:r.color,pinned:true,...(dirOf(r)!==null?{dir:dirOf(r)}:{}),...(muni(r)?{muni:true}:{})};
 const on=keptStops().some(x=>x.line===e.line&&sameStop(x,e)),toggle=()=>{keepStop(e,!on,true);drawLine();},b=button('mine-side star'+(on?' on':''),toggle,icon('star'));
 b.setAttribute('aria-label',(on?'Remove from Favorites':'Add to Favorites'));b.setAttribute('aria-pressed',String(on));
 li.classList.add('keep');li.append(b);
 // Where the timetable is built in, tapping a stop drops down its own next departures.
 const engine=cities[city].engine;if(pos===null||!engine?.stopTimes){li.onclick=x=>{if(!x.target.closest('button'))b.click();};return li;}
 li.onclick=x=>{if(x.target.closest('button,.stop-deps'))return;r.openPos=r.openPos===pos?null:pos;r.deps=null;map.setPin(r.openPos===null?null:s.xy);if(r.openPos!==null)loadStop(r);drawLine();};
 li.setAttribute('aria-expanded',String(r.openPos===pos));
 if(r.openPos===pos){const d=r.deps,soon=d&&d.filter(t=>t.at>Date.now()-30000);
  li.append(el('div','stop-deps',...(!d?[el('small','','Checking departures…')]:d==='failed'?[el('small','','Departures couldn’t load. Tap the stop to try again.')]:!soon.length?[el('small','','None in the next 90 minutes.')]:soon.map(t=>el('span','stop-dep'+(t.live?' is-live':''),el('strong','',until(t.at)),el('small','',clock(t.at)+(t.live?' · Live':t.untracked?' · '+NOT_TRACKED:' · timetable'))))),
   button('second'+(on?' star-on':''),toggle,icon('star'),on?'Remove from Favorites':'Add this stop to Favorites')));}
 return li;
}
// The whole route in one list, the stop nearest you marked, so any of them can be picked.
function stopList(r,stops){
 const all=r.all,picks=!!(all&&cities[city].engine?.stopTimes);
 const from=picks?all.ref.from:0,list=picks?all.stops.map((x,i)=>({...x,at:stops?.[i-from]?.name===x.name?stops[i-from].at:null})):stops;
 if(!list)return [skeleton()];if(!list.length)return [note('The list of stops couldn’t load.')];
 return [list.length>1?note(picks?'Tap your stop for its departures. ☆ adds it to Favorites.':'Tap a stop to add it to Favorites.'):null,from>3?button('second wide to-closest',()=>document.querySelector('#body ol.stops li.on')?.scrollIntoView({block:'center',behavior:'smooth'}),icon('me'),'Jump to the stop closest to you'):null,el('ol','stops',...list.map((x,i)=>stopRow(r,x,i,i===list.length-1,picks?i:null,from)))];
}
// Inbound and outbound as two buttons: the route, the map and the stops follow the one picked.
function directionChips(r){
 if(!r.pair||r.pair.length<2)return null;
 return el('div','dirs',...r.pair.map(d=>{const on=d.dir===Number(r.dir),b=button('chip',()=>{if(!on)openDirection(d,true);},towardText(d));b.setAttribute('aria-pressed',String(on));return b;}));
}
const asRow=(d,times)=>({...d,times:times.map(t=>t.at),liveTimes:times.filter(t=>t.live).map(t=>t.at),untracked:times.filter(t=>t.untracked).map(t=>t.at),live:!!times[0]?.live});
async function openDirection(d,swap=false){
 const times=await cities[city].engine.stopTimes(d.ref,d.ref.from).catch(()=>[]);
 if(!swap){openLine(asRow(d,times));return;}if(screen!=='line')return;line={...asRow(d,times),city};show('line');
}
function loadStop(r){
 const pos=r.openPos;cities[city].engine.stopTimes(r.ref,pos).then(d=>{if(r.openPos!==pos)return;r.deps=d;if(line===r&&screen==='line')drawLine();}).catch(()=>{if(r.openPos===pos){r.deps='failed';if(line===r&&screen==='line')drawLine();}});
}
// From a stop's own screen: keeps every line there.
const wholeStop=p=>({name:p.name,xy:p.xy,kind:p.kind||'bus',stopId:p.stopId});
function keepButton(p){const e=wholeStop(p),on=keptStops().some(x=>sameStop(x,e)),b=button('second'+(on?' star-on':''),()=>{keepStop(e,!on);if(!on)stopLines(e);b.replaceWith(keepButton(p));},icon('star'),on?'Remove from Favorites':'Add to Favorites');return b;}
// The star on every line: filled when it's one of your favorites.
function star(r){
 // A stop you picked on a line's stop list answers only to the star at that stop.
 const mine=myStops().filter(s=>fits(s,r)&&(!s.pinned||meters(r.xy,s.xy)<40)),on=mine.length>0,b=button('mine-side star'+(on?' on':''),()=>{if(on)for(const s of mine)keepStop(s,false);else keepStop(entryOf(r),true);if(screen==='home')drawHome();else if(screen==='stops')drawStops();else b.replaceWith(star(r));},icon('star'));
 b.setAttribute('aria-label',on?'Remove from Favorites':'Add to Favorites');b.setAttribute('aria-pressed',String(on));return b;
}
const tabs=()=>{if(!cities[city].engine)return null;const tab=(on,fn,...kids)=>{const b=button('tab'+(on?' on':''),fn,...kids);b.setAttribute('aria-pressed',String(on));return b;};return el('div','tabs',tab(screen==='home',()=>{if(screen==='stops')back();},'Near me'),tab(screen==='stops',()=>{if(screen==='home')go('stops');},icon('star'),'Favorites'));};
const myTimes=new Map();
const redrawStops=()=>{if(!idle()){owe(redrawStops);return;}if(screen==='home')drawHome();else if(screen==='stops')drawStops();};
const entryKey=s=>city+s.name+s.xy.join()+(s.line||'')+(s.dir??s.toward??'');
// In San Francisco a street stop and the station under it are different places, even a few steps apart:
// the F at 17th & Castro doesn't board in Castro Station.
const apart=(a,b)=>city==='sf'&&(/ & /.test(a||'')&&!!b&&!/ & /.test(b)||/\bStation\b/.test(a||'')&&/ & /.test(b||''));
const atStop=(s,r)=>meters(r.xy,s.xy)<(s.kind==='rail'?220:45)&&!apart(s.name,r.stop);
const sameLine=(s,r)=>(r.kind==='rail')===(s.kind==='rail')&&(!s.line||r.name===s.line&&sameWay(s,{line:r.name,dir:r.dir,toward:r.toward}));
const fits=(s,r)=>sameLine(s,r)&&(s.line?meters(r.xy,s.xy)<900:atStop(s,r));
const stopChoices=r=>[r,...(r.alts||[]).map(a=>({...r,...a,alts:null}))];
function quickest(s){
 const at=here()?.xy;if(!s.line||s.pinned||!at)return null;const rows=[...near?.rows||[],...(wide?.city===city&&meters(wide.xy,at)<300?wide.rows:[])];
 let best=null,cost=Infinity;for(const r of rows.filter(r=>sameLine(s,r)).flatMap(stopChoices)){if(meters(at,r.xy)>=1500||!soonest([r]).length)continue;const c=walkCost(r);if(c<cost){best=r;cost=c;}}
 return best&&cost<walkCost(s)+30?best:null;
}
// Lines only the trip service knows: everything in Worldwide, and AC Transit, VTA, SamTrans and others in the Bay Area.
const elsewhere=s=>city==='w'||city==='sf'&&!!s.line&&!s.muni&&!/^(?:BART|Caltrain) /.test(s.line);
// One question per stop, shared by every favorite there.
const stopAsks=new Map();
function askStop(s){
 const rail=s.kind==='rail',k=s.xy.join()+rail,old=stopAsks.get(k);if(old&&Date.now()-old.at<90000)return old.job;
 const job=globe.nearbyLines(s.xy,{radius:rail?220:50,n:200,exactRadius:true}).then(d=>d.rows);stopAsks.set(k,{at:Date.now(),job});job.catch(()=>stopAsks.delete(k));return job;
}
async function loadMine(s){
 const c=city,key=entryKey(s),old=myTimes.get(key),engine=cities[c].engine,far=!!s.line&&elsewhere(s);if(!engine||old&&(old.busy||Date.now()-old.at<(far?120000:net()?240000:60000)))return;
 const job={at:Date.now(),busy:true,rows:old?.rows||null};myTimes.set(key,job);
 try{const mine=list=>list.filter(r=>sameLine(s,r)).flatMap(stopChoices);job.rows=far?mine(await askStop(s)).filter(r=>atStop(s,r)):[];
  if(!soonest(job.rows).length){
   const got=await engine.nearbyLines(s.xy);if(got.online)await engine.retime?.(got.rows);const at=mine(got.rows).filter(r=>atStop(s,r));if(at.length)job.rows=at;
   // The trip service can list a run at the next stop only. Then this stop is asked about on its own, and failing that
   // the line's closest stop within a short walk stands in, under its own name.
   if(s.line&&!far&&!soonest(job.rows).length&&(got.online||cities[c].net)){const own=await askStop(s).catch(()=>null);if(own)job.rows=mine(own).filter(r=>atStop(s,r));}
   if(s.line&&!soonest(job.rows).length){const by=mine(got.rows).filter(r=>meters(r.xy,s.xy)<250&&soonest([r]).length).sort((a,b)=>meters(a.xy,s.xy)-meters(b.xy,s.xy))[0];if(by)job.rows=[by];}
  }
  // Nothing in the next 90 minutes is not "no departure": find the next one in the timetable.
  if(engine.nextRuns&&!soonest(job.rows).length){const next=(await engine.nextRuns(s.xy)).filter(r=>sameLine(s,r)&&atStop(s,r));if(next.length)job.rows=next;}job.failed=false;}catch{job.failed=true;}
 job.busy=false;if(city===c)redrawStops();
}
// What is leaving for this saved stop. What's already on screen nearby is used before asking again.
function stopRows(s){const q=quickest(s);if(q)return [q];const own=(near?.rows||[]).filter(r=>sameLine(s,r)).flatMap(stopChoices).filter(r=>atStop(s,r));if(soonest(own).length&&s.line)return own;loadMine(s);return myTimes.get(entryKey(s))?.rows||(own.length?own:null);}
const soonest=rows=>(rows||[]).flatMap(r=>r.times.filter(t=>t>Date.now()-30000).map(t=>({r,t}))).sort((a,b)=>a.t-b.t);
// Seconds on foot along the mapped way, stairs counted as slower.
useStreets(async(a,b)=>{const c=walkable(a);if(!c||walkable(b)!==c)return null;const w=await walkPath(c,a,b);return w&&(w.meters+.5*w.steps.reduce((sum,x)=>sum+(x.icon==='stairs'?x.meters:0),0))/74*60;});
// Every walking time on screen comes from here: the walk along real streets and stairs, never the straight line.
// Empty while it's being worked out, and the plain distance if no walking time can be had.
function walkLabel(from,xy){
 if(!from)return '';const s=footSeconds(from,xy),m=meters(from,xy);if(typeof s==='number')return footText(s);if(m<25)return 'You’re here';
 walkSoon(from,xy);return walkUnknown(from,xy)?distance(m)+' away':'';
}
const walkMinutes=(from,to)=>{const s=footSeconds(from,to);return typeof s==='number'?Math.max(1,Math.ceil(s/60)):null;};
// How long it takes to walk to a stop, for putting the closest first. The estimate only holds a place until the answer is in.
function walkCost(r){const at=here()?.xy;if(!at)return r.distance||0;const s=footSeconds(at,r.xy),m=meters(at,r.xy);if(typeof s==='number')return s;walkSoon(at,r.xy);return m*1.24/74*60;}
const redrawWalks=()=>{if(!idle()){owe(redrawWalks);return;}if(screen==='home'){drawHome();showNearest();}else if(screen==='stops')drawStops();else if(screen==='near')drawNear();else if(screen==='line')drawLine();};
onWalks(redrawWalks);
const walkNote=xy=>{if(!here()||meters(here().xy,xy)>=2500)return '';const t=walkLabel(here().xy,xy);return t?' · '+t:'';};
// The next departure and the one after it. On another day, the day goes under the time, not in front of it.
function nextTimes(next,then=''){
 if(!next[0])return [el('strong','','–')];const away=t=>minutesTo(t)>90&&dayOf(t)!==dayOf(Date.now()),[a,b]=next.map(x=>x.t),day=away(a);
 return [el('strong','',day?clock(a):until(a)),day?el('small','',dayOf(a)):null,b?el('small','',then+(day&&dayOf(a)===dayOf(b)?clock(b):until(b))):null];
}
function stopEntry(r,{next,side,sub}){
 const main=button('mine-main',()=>r.open(),el('span','dep-main',r.chip,el('strong','',r.way),el('small','',sub)),el('span','dep-time',...nextTimes(next),next[0]?.r.untracked?.includes(next[0].t)?el('small','',NOT_TRACKED):null,next[0]?liveTag(liveAt(next[0].r,next[0].t)):null));
 return el('div','mine',main,side);
}
// A saved stop shows the lines that stop there, at any hour, not only while something is due. Found once, then kept with it.
const lineJobs=new Map();
function stopLines(s){if(s.line)return [];if(s.lines?.length)return s.lines;loadLines(s);return lineJobs.get(entryKey(s))?.lines||[];}
async function loadLines(s){
 const c=city,key=entryKey(s),old=lineJobs.get(key),engine=cities[c].engine;if(!engine||old&&(old.busy||Date.now()-old.at<60000))return;
 const job={at:Date.now(),busy:true,lines:[]};lineJobs.set(key,job);const rail=s.kind==='rail',list=[],seen=new Set();
 const add=(rows,fresh)=>{const had=new Set(list.map(l=>l.name));for(const r of rows){const k=r.name+'|'+(dirOf(r)??r.toward);if(apart(s.name,r.stop)||seen.has(k)||fresh&&had.has(r.name))continue;seen.add(k);list.push({name:r.name,kind:r.kind,color:r.color,...(r.ferry?{ferry:true}:{}),...(r.dark?{dark:true}:{}),toward:r.toward||'',...(dirOf(r)!==null?{dir:dirOf(r)}:{}),...(r.muni||muni(r)?{muni:true}:{}),stop:r.stop,xy:r.xy,stopId:r.stopId});}};
 add(await engine.linesAt?.(s.xy,rail).catch(()=>[])||[]);
 // Other operators, like AC Transit at a Muni stop, and cities without their own list.
 if(!list.length||c!=='tp'&&c!=='tc')add(await globe.linesAt(s.xy,rail).catch(()=>[]),true);
 if(!list.length)add(await engine.nearbyLines(s.xy).then(g=>g.rows.filter(r=>(r.kind==='rail')===rail&&atStop(s,r)),()=>[]),true);
 job.busy=false;job.lines=list;if(!list.length)return;
 store.put('mystops.'+c,(store.get('mystops.'+c)||[]).map(x=>x&&!x.line&&sameStop(x,s)?{...x,lines:list}:x));if(city===c)redrawStops();
}
const pairs=new Map();
const pairKey=(name,xy)=>city+name+xy.join();
function pairOf(s){
 const c=city,key=pairKey(s.line,s.xy),engine=cities[c].engine;let job=pairs.get(key);
 if(job&&(job.busy||Date.now()-job.at<30000))return job.rows;
 job={at:Date.now(),busy:true,rows:job?.rows||null,failed:false};pairs.set(key,job);
 (async()=>{try{
  // Each saved side keeps its own stop.
  const saved=keptStops().filter(x=>x.line===s.line&&meters(x.xy,s.xy)<300),found=await engine.directions(s.line,s.xy,s.kind);
  for(const x of saved){const own=x.dir===undefined?null:(await engine.directions(s.line,x.xy,s.kind)).find(d=>d.dir===Number(x.dir));if(own){const i=found.findIndex(d=>d.dir===own.dir);if(i>=0)found[i]=own;}}
  const rows=await Promise.all(found.map(async d=>asRow(d,await engine.stopTimes(d.ref,d.ref.from))));
  // Late at night the next one can be hours away. The timetable knows it, up to a day and a half ahead.
  for(const [i,d] of rows.entries())if(!soonest([d]).length&&engine.nextRuns){const next=(await engine.nextRuns(d.xy).catch(()=>[])).find(r=>r.name===d.name&&Number(r.dir)===Number(d.dir)&&soonest([r]).length&&meters(r.xy,d.xy)<220);if(next)rows[i]={...d,times:next.times.slice(0,2),liveTimes:[],live:false,toward:next.toward||d.toward};}
  job.rows=rows;
 }catch{job.failed=true;}job.busy=false;if(city===c)redrawStops();})();
 return job.rows;
}
// Whether the built-in timetable has this line at this stop. AC Transit, VTA, SamTrans and other lines aren't in it,
// and get a card of their own for each direction you saved.
const paired=s=>{if(!s.line||s.dir===undefined||!cities[city].engine?.directions)return false;const rows=pairOf(s);return !rows||rows.length>0;};
// Two favorites of one line across the street from each other are one card.
const onePerPair=list=>{const seen=[];return list.filter(s=>{if(!paired(s))return true;if(seen.some(x=>x.line===s.line&&meters(x.xy,s.xy)<300))return false;seen.push(s);return true;});};
function pairCard(s){
 const rows=pairOf(s),kept=keptStops().filter(x=>x.line===s.line&&meters(x.xy,s.xy)<300),badge=lineChip({kind:s.kind,name:s.line,color:s.color||'#22443a'});
 const off=button('mine-side star on',()=>{for(const x of kept.length?kept:[s])keepStop(x,false,true);if(screen==='stops')drawStops();else drawHome();},icon('star'));off.setAttribute('aria-label','Remove from Favorites');off.setAttribute('aria-pressed','true');
 if(!rows?.length){const job=pairs.get(pairKey(s.line,s.xy));return el('div','pair',el('div','pair-head',badge,off),note(job?.busy?'Checking both directions…':'Departures couldn’t load.'));}
 return el('div','pair',el('div','pair-head',badge,off),...rows.map(d=>{const next=soonest([d]),main=button('pair-way',()=>openDirection(d),el('span','dep-main',el('strong','',towardText(d)),el('small','',d.stop+walkNote(d.xy))),el('span','dep-time',...nextTimes(next,'then '),next[0]?null:el('small','','none in 90 min'),next[0]?liveTag(liveAt(d,next[0].t)):null));return main;}),el('small','pair-tip','Tap a direction for its route and stops.'));
}
function savedEntry(s){
 if(paired(s))return pairCard(s);
 const at=stopLines(s).filter(l=>!apart(s.name,l.stop)),one=at.length===1?at[0]:null,rows=stopRows(s),next=soonest(rows),r=next[0]?.r||rows?.[0],q=quickest(s)||(s.line&&r&&!atStop(s,r)?r:null),from=q?{name:q.stop,xy:q.xy}:s,x={...s,dir:s.dir??r?.dir,muni:s.muni||!!r&&muni(r),...(s.line&&next[0]&&r.toward?{toward:r.toward}:{})};
 const badge=l=>lineChip({kind:l.kind,ferry:l.ferry,name:l.name.replace(/^Caltrain /,''),color:l.color||'#22443a',dark:l.dark}),names=[...new Map(at.map(l=>[l.name,l])).values()];
 const chip=s.line?badge({kind:s.kind,name:s.line,color:r?.color||s.color}):names.length?el('span','stop-lines',...names.slice(0,6).map(l=>badge(one&&r?.name===l.name&&r.color?{...l,color:r.color}:l)),names.length>6?el('small','','+'+(names.length-6)):null):el('span','mine-pin',icon(s.kind==='rail'?'rail':'bus'));
 const way=s.line?towardText(x):one?towardText(one):s.name;
 const side=button('mine-side star on',()=>{keepStop(s,false);if(screen==='stops')drawStops();else drawHome();},icon('star'));side.setAttribute('aria-label','Remove from Favorites');side.setAttribute('aria-pressed','true');
 const walk=walkNote(from.xy),parts=[way===from.name?walk.replace(/^ · /,''):from.name+walk,!s.line&&!one&&next[0]?'Next: '+next[0].r.name+' to '+next[0].r.toward:'',s.often?'You ride this often':'',rows&&!next.length?'Nothing due soon':''];
 // A tap draws the line on the map and lists where it goes. A stop with several lines opens the stop.
 return stopEntry({chip,way,open:()=>(s.line||one)&&r?openLine(r):openStop(s)},{next,side,sub:parts.filter(Boolean).join(' · ')});
}
function nearEntry(r){
 return stopEntry({chip:lineChip(r),way:towardText(r),open:()=>openLine(r)},{next:soonest([r]),side:star(r),sub:r.stop+walkNote(r.xy)});
}
// My Stops also looks farther than the home list: a line you use can be a longer walk than the ones around it.
let wide=null;
async function loadWide(){
 const at=here()?.xy,c=city;if(!at||!['sf','la','lv','w'].includes(c)||wide?.busy||wide?.city===c&&meters(wide.xy,at)<150&&Date.now()-wide.at<120000)return;
 const job=wide={city:c,xy:at,at:Date.now(),busy:true,rows:wide?.city===c?wide.rows:[]};
 try{job.rows=(await globe.nearbyLines(at,{n:400,radius:900,mode:'BUS,TRAM'})).rows;}catch{}
 job.busy=false;if(city===c&&screen==='stops')redrawStops();
}
// The stop you would board at for each line and direction near you, inbound first.
function boarding(){
 const best=new Map(),mine=myStops();
 const farther=screen==='stops'&&wide?.city===city&&here()&&meters(wide.xy,here().xy)<300?wide.rows:[];
 for(const r of [...near?.rows||[],...farther].flatMap(stopChoices)){if(!soonest([r]).length||mine.some(s=>fits(s,r)))continue;const k=r.kind+r.name+(dirName(r)||r.toward),old=best.get(k);if(!old||walkCost(r)<walkCost(old))best.set(k,r);}
 return [...best.values()].sort((a,b)=>(dirName(b)==='Inbound')-(dirName(a)==='Inbound')||walkCost(a)-walkCost(b));
}
const byDistance=list=>{const at=here()?.xy;return at?[...list].sort((a,b)=>walkCost(quickest(a)||a)-walkCost(quickest(b)||b)):list;};
function myStopsBlock(){
 if(!cities[city].engine)return null;const list=byDistance(myStops());
 if(!list.length)return here()?el('p','note fav-hint','Tap ☆ next to a line to add it to Favorites.'):null;
 return el('div','my-stops',el('div','head-row',el('h2','','Favorites'),button('text',()=>go('stops'),'All favorites')),...onePerPair(list).slice(0,3).map(s=>savedEntry(s)));
}
function enterStops(){
 map.setPin(null);map.setRoute(null);map.setPath(null);$('top').replaceChildren(header('Favorites','Closest first'));setSnap('tall',true);drawStops();loadWide();if(here()&&(!near||Date.now()-near.at>60000))loadNear();
 timer=setInterval(()=>{if(idle()){if(here()&&nearStale())loadNear();else freshNear(drawStops);loadWide();drawStops();}},20000);
}
function drawStops(){
 const list=byDistance(myStops()),others=boarding().slice(0,30),way=s=>{if(!s.line&&s.lines?.length>1)return '';const r=stopRows(s)?.[0],one=!s.line&&s.lines?.length===1?s.lines[0]:s;return dirName({...one,dir:one.dir??r?.dir,muni:one.muni||!!r&&muni(r)});};
 const group=(title,items)=>items.length?[title?el('h2','',title):null,el('div','my-stops',...items.map(s=>savedEntry(s)))]:[];
 // Where the timetable knows both directions, each card shows the two itself. Elsewhere they are grouped by direction.
 const both=!!cities[city].engine?.directions,inbound=both?[]:list.filter(s=>way(s)==='Inbound'),outbound=both?[]:list.filter(s=>way(s)==='Outbound'),rest=both?onePerPair(list):list.filter(s=>!way(s));
 fill(...[tabs(),...(list.length?[...group('Inbound',inbound),...group('Outbound',outbound),...group(inbound.length||outbound.length?'Other':'',rest)]:[note('Tap ☆ next to a line to add it to Favorites.')]),
  el('h2','','Other lines near you'),...(!here()?[note('Turn on location to see stops near you.')]:!near?[skeleton()]:others.length?[el('div','my-stops',...others.map(nearEntry))]:[note('Nothing is due to leave near you soon.')])].filter(Boolean));
}
// The next thing in your CES day, with the time to leave from where you are now.
function cesSoon(){
 if(city!=='lv'||!ces.on(Date.now()))return null;const now=Date.now();return (store.get('ces.day')||[]).filter(x=>x.at>now-10*60000&&x.at<now+6*36e5).sort((a,b)=>a.at-b.at)[0]||null;
}
function cesNext(){
 const x=cesSoon();if(!x)return null;
 // A flight is timed by when to be at the airport: an hour and a half before.
 const flight=x.kind==='flight',at=flight?x.at-54e5:x.at;
  return button('event tap ces',()=>directions({label:flight?'Harry Reid airport':x.title,sub:x.sub,xy:x.xy,event:{title:x.title,at}}),icon('clock'),el('span','row-text',el('strong','',clock(x.at)+' '+x.title),el('small','',flight?'Be at the airport by '+clock(at):eventTime(x)+' · '+x.sub)),el('span','event-go','Go'));
}
const NOT_TRACKED='scheduled, not tracked';
const lineTime=r=>{if(r.sooner){const box=lineTime({...r,sooner:null}),early=r.sooner.filter(t=>minutesTo(t)<=90).slice(-2);if(early.length)box.append(el('small','is-early','likely to miss: '+early.map(t=>Math.max(1,minutesTo(t))+(r.untracked?.includes(t)?'*':'')).join(', ')+' min'));if(early.some(t=>r.untracked?.includes(t))&&!box.textContent.includes(NOT_TRACKED))box.append(el('small','','* '+NOT_TRACKED));return box;}if(r.untracked?.length){const box=lineTime({...r,untracked:null,marks:r.untracked,live:!!r.live&&!r.untracked.includes(r.times[0])}),shown=r.times.slice(0,3).filter((t,i)=>!i||minutesTo(t)<=90);if(shown.some(t=>r.untracked.includes(t)))box.append(el('small','',(r.untracked.includes(r.times[0])?'':'* ')+NOT_TRACKED));return box;}if(r.far){const box=lineTime({...r,far:false});box.classList.add('is-far');box.append(el('small','','too far to walk'));return box;}const [first,...later]=r.times;if(!r.every&&!first)return el('span','dep-time',el('strong','','–'),el('small','','none this week'));return r.every?el('span','dep-time',el('strong','','Every '+r.every+' min'),el('small','','until '+clock(r.until)),liveTag(false)):el('span','dep-time'+(r.live?' is-live':''),...(minutesTo(first)>90&&dayOf(first)!==dayOf(Date.now())?[el('strong','',clock(first)),el('small','',dayOf(first))]:[el('strong','',until(first))]),later.length&&minutesTo(later[0])<=90?el('small','','then '+later.filter(t=>minutesTo(t)<=90).slice(0,2).map(t=>Math.max(1,minutesTo(t))+(r.marks?.includes(t)&&!r.marks.includes(r.times[0])?'*':'')).join(', ')):null,liveTag(!!r.live));};
const stopOf=r=>({name:r.stop,xy:r.xy,stopId:r.stopId,kind:r.kind});
// Tapping a line shows where it goes. Lines without a list of stops open the stop instead.
const openLine=r=>{if(!r.ref){openStop(stopOf(r));return;}line={...r,city};go('line');};
// Lines in the order their nearest departure came, each with all its directions together.
const HOME_LINES=8;
// Far stops are compared by distance; working out a walk to every stop in the city would be wasted.
const lineCost=r=>{const at=here()?.xy;return r.listed&&at&&meters(at,r.xy)>=2000?meters(at,r.xy)*1.24/74*60:walkCost(r);};
function byLine(rows){const lines=new Map();for(const r of rows){const k=r.listed||variant(r.name)?parentName(r.name):r.kind+r.name;if(!lines.has(k))lines.set(k,[]);lines.get(k).push(r);}return [...lines.values()];}
const starred=(r,row)=>el('div','fav-row',row,star(r));
const firstDue=r=>r.every?Date.now()+60000*(parseInt(r.every)||8)/2:r.times[0]??Infinity;
// A far stop leads with the first run you can walk to; sooner ones stay listed under it.
const reachable=r=>{const cost=r.listed?lineCost(r):0;if(!(cost>600))return r;const from=Date.now()+(cost-60)*1000,i=r.times.findIndex(t=>t>=from);return i===0?r:i<0?{...r,far:true}:{...r,times:r.times.slice(i),sooner:r.times.slice(0,i),live:r.liveTimes?r.liveTimes.includes(r.times[i]):!!r.live&&!r.untracked?.includes(r.times[i])};};
function lineBlock(g){
 const head=lineChip(g.find(r=>!variant(r.name))||g[0]);head.group=g;if(variant(head.line.name)){head.lastChild.textContent=parentName(head.line.name);}
 const row=r=>starred(r,button('dep',()=>openLine(r),el('span','dep-main',el('strong','',(variant(r.name)?plainName(r.name)+' · ':'')+towardText(r)),el('small','',[r.stop,typeof r.foot==='number'&&screen==='place'?footText(r.foot):r.listed&&meters(here().xy,r.xy)>=2000?distance(meters(here().xy,r.xy))+' away':walkLabel(screen==='place'?place.xy:here()?.xy,r.xy)].filter(Boolean).join(' · '))),lineTime(reachable(r))));
 const rows=[...g].sort((a,b)=>firstDue(reachable(a))-firstDue(reachable(b))||lineCost(a)-lineCost(b)),soon=Math.max(Date.now(),firstDue(reachable(rows[0])))+5400000;
 const shown=rows.filter(r=>!r.listed||firstDue(reachable(r))<=soon),rest=rows.filter(r=>!shown.includes(r));
 const more=rest.length?el('details','line-later',el('summary','','Later ('+rest.length+')'),...rest.map(row)):null;
 return el('section','near-line',head,...shown.map(row),more);}
function nearRow(r){
 const b=button('dep',()=>openLine(r),el('span','dep-main',lineChip(r),el('strong','',towardText(r)),el('small','',r.stop+walkNote(r.xy))),lineTime(r));return starred(r,b);}
const footText=sec=>sec<45?'You’re here':Math.ceil(sec/60)+' min walk';
let mapStops=[];
const stopFor=(name,xy,rail)=>mapStops.filter(s=>s.name===name&&s.rail===rail&&!s.single&&meters(s.xy,xy)<450).sort((a,b)=>meters(a.xy,xy)-meters(b.xy,xy))[0]||null;
const focusOn=(s,xy)=>({key:s.key,name:s.name,xy:xy||s.xy,rail:s.rail,colors:s.colors,sign:s.sign,walk:here()?walkLabel(here().xy,xy||s.xy):'',stop:s});
// The closest station and closest few stops stand out on the map, with their walking time.
function showNearest(){if(!near||!here()){map.setFocus([]);return;}const picked=new Map();for(const want of [true,false]){let n=0;for(const r of near.rows){if((r.kind==='rail')!==want||n>=(want?2:3))continue;const s=stopFor(r.stop,r.xy,want)||stopFor(r.stop,r.xy,!want);if(!s||picked.has(s.key))continue;picked.set(s.key,focusOn(s,r.xy));n++;}}map.setFocus([...picked.values()]);}
// Opening the app: the big files (stops for the map, parks, water) wait until the first departures are in, for three
// seconds at most. Without your location there are none to wait for.
let rowsIn=()=>{};const firstRows=store.get('geo')===false||!navigator.geolocation?Promise.resolve():new Promise(done=>{rowsIn=done;setTimeout(done,3000);});
async function loadNear(){
 holdWalks(false);const at=here(),source=cities[city].engine||(screen==='near'?globe:null);if(!at||!source)return;const job=++nearJob,c=city,mine=()=>job===nearJob&&c===city;nearAt=at.xy;nearError=false;
 const put=got=>{const stops=got.rows.filter(r=>meters(at.xy,r.xy)<400).map(r=>r.stop||'');got.rows=got.rows.filter(r=>!(/(BART|Station)$/.test(r.toward||'')&&stops.some(n=>n.includes(r.toward)))).sort((a,b)=>Math.round(walkCost(a)/120)-Math.round(walkCost(b)/120)||a.times?.[0]-b.times?.[0]);
  if(got.tz&&c==='w')cities.w.tz=got.tz;near={...got,at:Date.now()};if(screen==='stops'&&idle())drawStops();if(screen==='home'||screen==='near')showNearest();};
 const draw=()=>{if(screen==='home')drawHome();if(screen==='near')drawNear();};
 // With nothing on screen yet, the first answer shows right away. Walking times and the last details follow.
 const early=got=>{if(mine()&&!near&&got.rows.length){holdWalks(!walkable(at.xy));put(got);draw();rowsIn();}};
 try{const got=await source.nearbyLines(at.xy,null,early);if(!mine())return;early({...got});got.rows=await timeRows(at.xy,got.rows);if(!mine())return;put(got);if(navigator.onLine!==false)lostAt=0;if(myStops().some(s=>s.line))loadWide();}
 catch{if(job!==nearJob)return;if(!near)nearError=true;else lostAt||=near.at;}
 // A list under your finger doesn't change its order.
 holdWalks(false);touching?owe(draw):draw();rowsIn();
}

let endsSoon='';
async function checkTimetable(){try{const ends=(await sf.timetableEnds()).filter(e=>Date.parse(e.end)-Date.now()<21*864e5);endsSoon=ends.length?' The timetable built into this app runs out soon: '+ends.map(e=>e.name+' after '+new Intl.DateTimeFormat('en-US',{month:'long',day:'numeric',timeZone:'UTC'}).format(new Date(e.end))).join(', ')+'.':'';}catch{}}

// Between asks of the trip service, Bay Area times follow the live feed.
async function freshNear(draw){const got=near,at=screen;if(got?.online)await cities[city].engine?.retime?.(got.rows);if(near===got&&screen===at&&idle())draw();}

// ---------- every line near you ----------
let nearKind='all',nearSort='close',line=null;
function enterNear(){
 place=null;map.setPin(null);map.setRoute(null);map.setPath(null);$('top').replaceChildren(inCitySF()?header('All lines','Muni and BART, with live departures'):header('Near you','Next departures and where they go'));setSnap('tall',true);
 if(here()){map.near(here().xy);showNearest();}drawNear();if(Date.now()-(near?.at||0)>20000||!cities[city].engine)loadNear();
 timer=setInterval(()=>{if(idle()){if(nearStale())loadNear();else freshNear(drawNear);}},15000);
}
const inCitySF=()=>{const p=here()?.xy;return city==='sf'&&!!p&&p[0]>37.70&&p[0]<37.84&&p[1]>-122.53&&p[1]<-122.35;};
let muniBart=null;
function cityLines(){
 const at=here().xy;
 if(!muniBart||!muniBart.busy&&(meters(muniBart.xy,at)>150||Date.now()-muniBart.at>60000)){const job=muniBart={xy:at,at:Date.now(),busy:true,rows:muniBart?.rows||null};
  bay.everyLine(at).then(rows=>{job.rows=rows;}).catch(()=>{}).finally(()=>{job.busy=false;if(muniBart===job&&job.rows&&screen==='near'&&idle())drawNear();});}
 return muniBart.rows;
}
// Every line as its own badge, in number order. Tapping one brings its departures to the top.
function lineGrid(groups,blocks){
 const picks=groups.map((g,i)=>({name:parentName(g[0].name),r:g[0],block:blocks[i]})).sort((a,b)=>a.name.localeCompare(b.name,'en',{numeric:true}));
 return el('div','line-grid',...picks.map(p=>{const b=button('line-pick',()=>p.block.scrollIntoView({block:'start',behavior:'smooth'}),p.name.replace(/^BART /,''));b.style.background=p.r.color;if(p.r.dark)b.style.color='#111';if(/^BART /.test(p.name))b.setAttribute('aria-label',p.name);return b;}));
}
function drawNear(){
 const own=!cities[city].engine?[note('Taichung’s city buses aren’t in this app yet, so only trains are listed.'),link('Taichung buses','https://citybus.taichung.gov.tw/cms/en/')]:[];
 if(!here()){fill(el('div','ask',el('p','',geoState==='finding'?'Finding your location…':geoMessage()),geoState==='denied'||geoState==='finding'?null:button('primary',locate,'Use my location')));return;}
 if(!near){fill(...(nearError?[note('Departures couldn’t load.'),button('text',loadNear,'Try again')]:[skeleton()]),...own);return;}
 // In San Francisco this is the whole list of Muni and BART lines, whether or not anything is due.
 const whole=inCitySF()?cityLines():null,// Where the live list has a stop that's a shorter walk for the same line and way, that one is shown.
 shown=whole?[...whole.map(w=>{const n=near.rows.flatMap(stopChoices).filter(r=>r.name===w.name&&sameWay({line:w.name,dir:w.dir,toward:w.toward},{line:r.name,dir:r.dir,toward:r.toward})&&soonest([r]).length).sort((a,b)=>walkCost(a)-walkCost(b))[0];return n&&walkCost(n)<lineCost(w)?{...n,listed:true}:w;}),...near.rows.filter(r=>!(muni(r)||r.muni||/^BART /.test(r.name)))]:near.rows;
 // Stations and stops within a few minutes of you: a ride signed for one of them goes nowhere.
 const standingAt=shown.filter(r=>meters(here().xy,r.xy)<400).map(r=>r.stop||'');
 const now=Date.now(),all=shown.map(r=>({...r,times:r.times.filter(t=>t>now-30000)})).filter(r=>(r.times.length||r.every&&r.until>now)&&!(/(BART|Station)$/.test(r.toward||'')&&standingAt.some(n=>n.includes(r.toward)))),kinds=new Set(all.map(r=>r.kind)),kind=kinds.has(nearKind)?nearKind:'all';
 const groups=byLine(all.filter(r=>kind==='all'||r.kind===kind)),first=g=>Math.min(...g.map(r=>r.every?now+60000*(parseInt(r.every)||8)/2:r.times[0]??Infinity)),away=g=>Math.min(...g.map(lineCost));groups.sort((a,b)=>nearSort==='soon'?first(a)-first(b):Math.round(away(a)/120)-Math.round(away(b)/120)||first(a)-first(b));
 const chips=el('div','quick prefs'),chip=(on,fn,t)=>{const b=button('chip',()=>{fn();drawNear();},t);b.setAttribute('aria-pressed',String(on));chips.append(b);};
 chip(nearSort==='close',()=>{nearSort='close';},'Closest first');chip(nearSort==='soon',()=>{nearSort='soon';},'Leaving first');
 if(kinds.size>1){chip(kind==='bus',()=>{nearKind=kind==='bus'?'all':'bus';},'Bus');chip(kind==='rail',()=>{nearKind=kind==='rail'?'all':'rail';},cities[city].rail||'Rail');}
 const blocks=groups.map(lineBlock);
 fill(chips,...(whole?[note(new Set(all.filter(r=>r.listed).map(r=>parentName(r.name))).size+' Muni and BART lines. Tap one to see it.'),lineGrid(groups,blocks),note('All departures, '+(nearSort==='soon'?'next to leave':'nearest')+' first.')]:city==='sf'&&inCitySF()?[note('Loading every Muni and BART line…')]:[]),...blocks,
  ...(groups.length?[]:[note('Nothing is due to leave near you soon.')]),...(near.note?[note(near.note)]:[]),...own,...(net()||near.online||!cities[city].engine?[credit()]:[]),city==='sf'&&!near.online?note('Times are from the published timetable.'+endsSoon):null);
}
// One line: when it leaves, and every stop from yours to the end.
function enterLine(){
 const r=line,c=city,ok=()=>line===r&&screen==='line'&&c===city;map.setPin(null);map.setPath(null);map.setFocus([]);map.setRoute(null);
 $('top').replaceChildren(header(towardText(r),'from '+r.stop));setSnap('half',true);map.near(r.xy);drawLine();
 const whole=cities[c].engine,ref=r.ref;if(!r.all&&whole?.allStops&&ref?.provider&&ref.from!==undefined)whole.allStops(ref).then(got=>{r.all={ref,...got};if(ok()){drawLine();mapLine();}}).catch(()=>{});
 if(!r.pair&&whole?.directions)whole.directions(r.name,r.xy,r.kind).then(pair=>{r.pair=pair;if(ok())drawLine();}).catch(()=>{});
 const load=()=>(cities[c].engine||globe).onward(r).then(w=>{r.way=w;if(ok()){drawLine();mapLine();}}).catch(()=>{r.way||={stops:[]};if(ok())drawLine();});if(!r.way)load();else mapLine();
 const own=here()?.xy,far=own?meters(own,r.xy):0;if(own&&footSeconds(own,r.xy)===undefined)askWalks(own,[r.xy]).then(()=>{if(ok())drawLine();});
 if(!r.walk&&far>=40&&far<2500)walkPath(c,own,r.xy).then(w=>{if(!w)return;r.walk=w;if(ok()){drawLine();mapLine();}}).catch(()=>{});
 let stopsAt=Date.now();
 const tick=()=>{if(!ok())return;const fresh=near?.rows.find(x=>x.stop===r.stop&&sameWay({line:r.name,dir:r.dir,toward:r.toward},{line:x.name,dir:x.dir,toward:x.toward}));if(fresh){r.toward=fresh.toward;const moved=fresh.ref?.trip?fresh.ref.trip!==r.ref.trip:fresh.times[0]!==r.times[0]&&r.way?.stops[1]?.at;r.times=fresh.times;r.live=fresh.live;r.ref=fresh.ref||r.ref;if(moved)load();}if(Date.now()-(near?.at||0)>(net()||near?.online?240000:40000))loadNear();drawLine();
  // The times at the stops further along follow the live feed too.
  if(c==='sf'&&Date.now()-stopsAt>=30000){stopsAt=Date.now();(cities[c].engine||globe).onward(r).then(w=>{w.line||=r.way?.line;w.stops.length&&(r.way=w);if(ok())drawLine();}).catch(()=>{});}};
 timer=setInterval(()=>{if(!idle())return;if(r.openPos!=null)loadStop(r);if(near?.online)freshNear(tick);else tick();},15000);
}
function mapLine(){
 const r=line,stops=r.all?.stops||r.way?.stops||[],walk=r.walk?[{walk:true,points:r.walk.points}]:[];if(stops.length<2){if(walk.length){map.setPath(r.walk.points);if(follow==='off')map.fit(r.walk.points);}return;}
 const points=(r.all?r.all.line:r.way.line)||stops.map(s=>s.xy);map.setPath(null);map.setRoute([...walk,{color:r.color,points,dots:stops.map(s=>s.xy),ends:[stops[0].name,stops.at(-1).name]}]);if(follow==='off')map.fit([...(r.walk?.points||[]),...points]);
}
function drawLine(){
 const r=line,times=r.times.filter(t=>t>Date.now()-30000),away=here()?meters(here().xy,r.xy):null,stop=stopOf(r),stops=r.way?.stops;
 fill(directionChips(r),el('div','line-next',lineChip(r),times.length?lineTime({...r,times}):el('span','',r.times.length?'This one has left':'None in the next 90 minutes')),
  note([clocks(times),away===null?'':walkLabel(here().xy,r.xy)].filter(Boolean).join(' · ')),
  r.walk?.streets?.length?note('Walk along '+r.walk.streets.slice(0,3).join(', then ')+'.'):null,
  el('div','acts',away!==null&&away>=40&&away<2500?button('primary',()=>guideTo({...stop,stop:true}),icon('walk'),'Walk there'):null,button('second',()=>openStop(stop),icon(r.kind),'All departures here'),star(r)),
  el('h2','','Route and stops'),...stopList(r,stops),
  stops?.length&&!stops[1]?.at?note('Live times cover your stop only.'):null);
}
const clocks=times=>times.length?'Leaves at '+times.slice(0,3).map(clock).join(', '):'';

// ---------- addresses from the calendar or the clipboard ----------
async function goToText(text,event=null){
 const p=readLocation(text);
 if(p.online){toast('That looks like an online meeting, not a place');return;}
 if(!p.xy&&!p.tries.length){toast(event?'That calendar event has no address':'Nothing to look up there');return;}
 const fits=p.xy&&local(p.xy),target=fits||p.city; if(p.xy&&!fits){goFar({label:p.name||'Shared location',sub:'From your link',xy:p.xy,...(event?{event}:{})});return;}
 if(target&&target!==city){cityChosen=true;setCity(target);}else if(screen!=='home'){history.pushState({s:'home',d:deep()+1},'');show('home');}
 const c=city,done=async x=>{const y=await atDoor(x);if(c!==city||screen!=='home')return;if(!inside(y.xy,c))goFar({...y,event});else directions({...y,event});};
 if(p.xy){done({label:p.name||'Shared location',sub:'From your link',xy:p.xy});return;}
 toast('Looking up the address…');
 // A full US address goes to the Census as one line. The steps below split off the town, which it needs.
 const line=String(text).replace(/\s*[\r\n]+\s*/g,', ').match(/(?:^|[,;]\s*)(\d+[a-z]?\s+[a-z0-9].*)$/i)?.[1];
 if(line){const city_=await officialAddresses(c,line).catch(()=>[]),us=city_.length?city_:await usAddresses(line,c==='tp'||c==='tc',usRegion(c,here()?.xy));if(c!==city||screen!=='home')return;if(us.length===1){done({label:p.name&&!(us[0].sub+' '+us[0].label).toLowerCase().includes(p.name.toLowerCase())?p.name:us[0].label,sub:us[0].label+', '+us[0].sub,xy:us[0].xy});return;}}
 for(let i=0;i<p.tries.length;i++){let found=[];try{const q=p.tries[i],mid=here()?.xy||cities[c].start;found=rankWaypoints(q,[...await findAirports(q,mid,x=>inside(x,c)).catch(()=>[]),...landmarks(q,c),...await placesIn(c,q,mid).catch(()=>[])]);}catch{}if(c!==city||screen!=='home')return;const street=i<p.address,hits=street?found.filter(o=>sameAddress(p.tries[i],o)):[],best=street?hits[0]:found[0];
  // Only an exact match goes straight to routes. Anything less is shown for you to pick.
  const exact=best&&(street?!hits.some(o=>meters(o.xy,best.xy)>250):best.match<=.4&&!found.some(o=>o!==best&&o.match<=best.match&&apartFar(o,best)));
  if(exact){done({label:i<p.address&&p.name?p.name:best.label,sub:i<p.address?best.label:best.sub,xy:best.xy,...(best.air?{air:best.air}:{})});return;}}
 pendingEvent=event;openSearch('to');const box=$('search').querySelector('input');box.value=p.tries[0];box.dispatchEvent(new Event('input'));toast('Pick the right match');
}
let pendingEvent=null;const apartFar=(a,b)=>meters(a.xy,b.xy)>150;
async function pasteAddress(){let text='';try{text=await navigator.clipboard.readText();}catch{toast('Copy an address first, then tap here and allow pasting');return;}if(text.trim())goToText(text);else toast('Copy an address first, then tap here');}
function googleBlock(m){
 if(!gcal.available())return [];
 if(!gcal.connected())return [el('h2','','Google Calendar'),note('Sign in once and your next event with an address shows on the home screen, ready to go. The app can only read events. They go from Google straight to this phone.'),button('primary wide',connectCalendar,icon('calendar'),'Connect Google Calendar')];
 return [el('h2','','Google Calendar'),note('Connected. Events in the next 12 hours that have an address show on the home screen. Google’s pass lasts about an hour. The app renews it by itself and only asks you when Google requires a tap.'),el('div','acts',button('second',()=>{gcal.signOut();++calendarJob;events=null;eventsAt=0;m.close();drawHome();toast('Google Calendar disconnected');},'Disconnect'),link('Manage access at Google','https://myaccount.google.com/connections'))];
}
function calendarHelp(){
 const m=$('menu'),x=button('round',()=>m.close(),icon('close'));x.setAttribute('aria-label','Close');const url=location.origin+'/#go=';
 m.replaceChildren(el('div','bar',el('div','bar-text',el('strong','','Go to your next event')),x),...googleBlock(m),note('Phones don’t let a web app read their built-in calendar. These two ways work with any calendar app.'),
  el('h2','','Any phone'),note('Copy the address from your calendar event, then tap Paste address.'),button('second wide',()=>{m.close();pasteAddress();},icon('paste'),'Paste address'),
  el('h2','','iPhone: one-tap button'),el('ol','help',el('li','','Open the Shortcuts app, tap +, and add “Find Calendar Events”.'),el('li','','Add two filters: Start Date is today, and Is Not All Day. Sort by Start Date, oldest first, and limit it to 1. To only see what’s coming up, use “is in the next 30 minutes” instead of today, if your version offers it.'),el('li','','Add “Get Details of Calendar Events” and choose Location.'),el('li','','Add “URL Encode”.'),el('li','','Add “Open URLs”. Paste the link below, then put the encoded text right after it.'),el('li','','Name it Next event and add it to your Home Screen.')),
  button('second wide',async()=>{try{await navigator.clipboard.writeText(url);toast('Link copied');}catch{toast(url);}},icon('paste'),'Copy the link'),note('The button opens the app in Safari, even if you’ve added Next Stop to your Home Screen. The address stays in the part of the link that isn’t sent to the website.'),
  el('h2','','Home and 22nd St buttons'),note('Android and computers: press and hold, or right-click, the installed app icon.'),note('iPhone: in the Shortcuts app, tap +, add “Open URLs”, paste a link below, then add it to your Home Screen. It opens in Safari, so save Home there once.'),
  el('div','acts',...[['home','Copy the Home link'],['22nd','Copy the 22nd St link']].map(([k,label])=>button('second',async()=>{const u=location.origin+'/#do='+k;try{await navigator.clipboard.writeText(u);toast('Link copied');}catch{toast(u);}},icon('paste'),label))));
 m.onclick=e=>{if(e.target===m)m.close();};m.showModal();
}

// ---------- search ----------
// Las Vegas and Los Angeles have no full address list on the phone, so street addresses and rare names are also looked up online.
// Where a street address can be typed without its town.
const usRegion=(c,near)=>{const state={sf:'CA',la:'CA',lv:'NV'}[c];return state?{state,near,inside:xy=>inside(xy,c)}:null;};
// A pin you moved stays where you put it, on this phone.
function pinKey(p){return nameKey(p.label)+'|'+(p.orig||p.xy).map(v=>v.toFixed(3)).join(',');}
function ownPin(p){const f=(store.get('pinfix')||{})[pinKey(p)];return f?{...p,orig:p.orig||p.xy,xy:f,sub:[String(p.sub||'').replace(/(^| · )your pin$/,''),'your pin'].filter(Boolean).join(' · ')}:p;}
// Recent places and Home or Office follow a moved pin too.
// Only the place that was moved changes: it has to carry the same name and sit where it sat before. Being close
// is never enough, since the house next door may be saved too.
const placeName=x=>nameKey(String((['Home','Office','Hotel'].includes(x.label)?x.sub:x.label)||'').replace(/(^| · )your pin$/,'').split(' · ')[0]);
function moveKept(p,fixed){
 const old=p.orig||p.xy,name=placeName(p),same=(r,n)=>{if(!name||n!==name)return false;const near=name===nameKey('Dropped pin')?1:30;return meters(r.orig||r.xy,old)<near||meters(r.xy,p.xy)<near;};
 store.put('recent.'+city,(store.get('recent.'+city)||[]).map(r=>r?.xy&&same(r,placeName(r))?{...r,xy:fixed.xy,orig:r.orig||r.xy,sub:fixed.label===r.label?fixed.sub:r.sub}:r));
 for(const k of slots()){const s=saved(k);if(s&&same(s,placeName({label:s.sub})))savePlace(k,{label:s.sub,xy:fixed.xy});}
}
const addressLike=q=>/(^|[\s,])no\.\s*\d+|^\s*no\s+\d+/i.test(q)||/\b(road|rd|street|st|avenue|ave|boulevard|blvd)\b\.?(,?\s*(section|sec\.?)\s*\d+)?,?\s+(no\.?\s*)?\d+\s*(,|$)/i.test(q)||/^\s*\d+[a-z]?\s+.*\b(st|street|ave?|avenue|blvd|boulevard|rd|road|dr|drive|way|ln|lane|ct|court|pl|place|ter|terrace|cir|hwy|highway|broadway)\b/i.test(q)||/\d\s*號/.test(q.normalize('NFKC'));
// A house number comes from the city's own address file where there is one. Anything else says how sure it is.
async function placesIn(c,q,mid){
 const [official,list]=await Promise.all([addressLike(q)||/^\s*\d{1,5}\s+[a-z]{3,}/i.test(q)?officialAddresses(c,q).catch(()=>[]):[],lookIn(c,q,mid).catch(e=>e)]);
 if(list instanceof Error){if(official.length)return official.map(ownPin);throw list;}
 // "1 Ferry Building" is how people write the Ferry Building.
 const titled=!official.length&&q.match(/^\s*1\s+(.*\b(?:building|center|centre|tower|plaza|square|market)\b.*)$/i)?.[1];
 if(titled&&!list.length){const found=await lookIn(c,titled,mid).catch(()=>[]);if(found.length)return found.map(ownPin);}
 if(!official.length&&c!=='w'&&/^\s*(?:\d+[a-z]?|one)\s+\S{2}/i.test(q)&&!list.some(p=>p.type==='address'&&!p.loose&&p.match===0)){const door=await throughShops(c,q,mid).catch(()=>[]);if(door.length)return [...door,...list.filter(p=>!door.some(o=>meters(o.xy,p.xy)<200))].map(ownPin);}
 if(!addressLike(q)&&!official.length)return list.map(ownPin);
 if(official.length){
  const home=official[0].sub.split(',')[0],other=list.find(p=>p.us&&p.sub.startsWith(home+',')&&meters(p.xy,official[0].xy)>150);if(other&&official.length===1)official[0].sub+=' · other map data is '+distance(meters(other.xy,official[0].xy))+' off';
  return [...official,...list.filter(p=>p.type!=='address'&&!official.some(o=>meters(o.xy,p.xy)<200))].map(ownPin);
 }
 if(!list.length&&c!=='w'){const street=await streetOnly(c,q);if(street.length)return street.map(ownPin);}
 return list.map(p=>ownPin(flagged(q,p)));
}
// No city record: say how sure the spot is.
function flagged(q,p){
 if(p.tc||p.official||/approximate/.test(p.sub||''))return p;
 const t=q.normalize('NFKC'),no=(t.match(/\bno\.?\s*(\d+)/i)||t.match(/(\d+)\s*號/)||t.match(/^\s*(\d+)/)||t.match(/\s(\d+)\s*(,|$)/))?.[1];
 return {...p,sub:[p.sub,p.us?'approximate position':no&&p.label.normalize('NFKC').includes(no)?'approximate, check the pin':'approximate, street only'].filter(Boolean).join(' · ')};
}
// A Chinese address whose door isn't listed still finds its street.
async function streetOnly(c,q){
 const m=q.normalize('NFKC').replace(/\s+/g,'').replace(/^\d{3,6}/,'').replace(/^[臺台]灣/,'').match(/^(?:\p{Script=Han}{2}[市縣])?(\p{Script=Han}{1,3}?[區鄉鎮市])(?:\p{Script=Han}{1,3}里)?(\p{Script=Han}+?(?:路|街|大道)(?:[一二三四五六七八九\d]段)?).*號/u);
 if(!m)return [];const got=await globe.lookup(m[2]+' '+m[1],cities[c].start).catch(()=>[]);
 return got.filter(p=>p.label===m[2]&&p.sub.includes(m[1])&&inside(p.xy,c)).slice(0,1).map(p=>({...p,sub:[p.sub,'approximate, street only'].join(' · ')}));
}
// The same check in Google Maps, one tap. Only a link: nothing from Google comes into the app.
const googleText=p=>(!p.orig&&/^\d|號/.test(p.label)?p.label+', '+String(p.sub||'').split(' · ')[0]:p.xy.map(v=>v.toFixed(6)).join(','));
const googlePlace=p=>link('Check in Google Maps','https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(googleText(p)),'second');
const googleTrip=()=>link('Check this trip in Google Maps','https://www.google.com/maps/dir/?api=1&travelmode=transit&destination='+encodeURIComponent(googleText(to))+(from?'&origin='+encodeURIComponent(googleText(from)):''),'second wide');
let fixing=null;
// Corners and trails beyond San Francisco's own files go first, unless those files already know the corner.
// "1 Infinite Loop, Cupertino" isn't in the address files, but the businesses there have it as their address.
async function throughShops(c,q,mid){
 const plain=q.trim().replace(/[\s,]+(?:united states(?: of america)?|usa|us)\.?$/i,'').replace(/[\s,]+\d{5}(?:-\d{4})?$/,'').replace(/[\s,]+(?:ca|california|nv|nevada)$/i,'').replace(/^one\s+/i,'1 ');if(!/^\d+[a-z]?\s+\S{2}/i.test(plain))return [];
 const named=await area.inCity(plain,mid).catch(()=>null),line=named?named.rest.replace(/[\s,]+$/,''):plain.split(',')[0],by=named?named.town.xy:mid;if(!named&&plain.includes(','))return [];
 const l=await findPlaces(c,line,by,null);return l.filter(p=>p.type==='address'&&p.match===0&&(!named||meters(p.xy,by)<20000)).slice(0,3).map(p=>({...p,sub:[named?.town.label,'Address of businesses there'].filter(Boolean).join(' · ')}));
}
// Two street names, with or without a town: "5th and Pine Seattle". Without a town, only where you are.
async function crossing(c,q,mid){
 if(!cornerParts(q))return [];const named=await area.inCity(q,mid).catch(()=>null),town=named?.town;
 if(town&&cornerParts(named.rest)){const l=await cornersNear(named.rest,town.xy,{town:town.label.split(',')[0]}).catch(()=>[]);if(l.length)return l;}
 return mid&&(c==='la'||c==='lv'||c==='w')?cornersNear(q,mid).catch(()=>[]):[];
}
// Only a kind of station was typed: "Caltrain station", "MRT", "U-Bahnhof".
// Some only exist in one place, so from anywhere else it's that city's stations.
const onlyIn={caltrain:'sf',bart:'sf',muni:'sf',loop:'lv',metrolink:'la'};
async function closestStations(c,kind,at,q){
 const got=await nearestStations(c,kind,c==='w'||inside(at,c)?at:cities[c].start,cities[c].engine,q).catch(()=>[]),home=onlyIn[kind.id];
 return got.length||!home||home===c?got:nearestStations(home,kind,cities[home].start,cities[home].engine,q).catch(()=>[]);
}
// "Coffee near Union Square", "USPS Rincon Center": a place in town by its own name, to look around it.
const title=s=>/[A-Z]/.test(s)?s:s.replace(/(^|\s)[a-z]/g,c=>c.toUpperCase()),gapTo=(p,name)=>({...p,sub:[p.type,p.address,distance(p.gap)+' from '+title(name)].filter(Boolean).join(' · ')});
// None in that part of town: which street it's on instead, and how far away that is.
const nextTo=p=>({...p,sub:[p.sub||p.type,p.area,distance(p.gap)+' from '+title(p.from)].filter(Boolean).join(' · ')});
async function spotNamed(c,name,mid,loosely){
 const isStop=/\b(station|stop|mrt|bart|caltrain)$|(站|駅|역)$/i.test(name),[air,halts,stops,list]=await Promise.all([findAirports(name,mid,x=>inside(x,c)).catch(()=>[]),isStop?findStations(name,mid,x=>area.inCity(x,mid)).catch(()=>[]):[],cities[c].engine?cities[c].engine.findStops(trad(name)).catch(()=>[]):[],placesIn(c,name,mid).catch(()=>[])]);
 const plane=air.find(p=>p.asked&&p.match<=1.3&&inside(p.xy,c)),known=landmarks(name,c)[0]||stops.find(s=>s.kind==='rail'&&!s.score)||halts.find(s=>!s.match&&inside(s.xy,c));if(plane||known)return plane||known;
 const near=(list||[]).filter(p=>inside(p.xy,c)&&!p.loose),first=near[0],rail=isStop&&stops.find(s=>s.kind==='rail'&&s.score<=2);if(first?.known&&first.match===0)return first;if(rail)return rail;if(!first)return null;
 // Several listings that start with the name, all in one spot ("Rincon Center Garage", "Rincon Center Farmers Market"), show where it is.
 const same=near.filter(p=>p.match<=.4&&p.type!=='address');if(same.length&&same.every(p=>meters(p.xy,same[0].xy)<400))return same[0];
 return loosely&&(first.match<=1.4||first.type==='address'||first.type==='intersection')?first:null;
}
async function nearSpot(c,ask,q,mid){
 // "Caltrain station near Oracle Park": the closest ones to that spot.
 const kind=stationKind(ask.rest);if(kind){const s=await spotNamed(c,ask.name,mid,true),l=s?await closestStations(c,kind,s.xy,ask.rest):[];if(l.length)return l.map(p=>gapTo({...p,type:p.sub||p.type},ask.name));}
 const around=async s=>{if(!s)return null;const l=area.closestTo((await findPlaces(c,ask.rest,s.xy,null)).filter(p=>inside(p.xy,c)),s.xy).map(p=>gapTo(p,ask.name));return l.length?l:null;};
 return await around(await spotNamed(c,ask.name,mid))||(await area.inHoods(q,mid,{look:(rest,xy)=>findPlaces(c,rest,xy,null),allow:xy=>inside(xy,c)}).catch(()=>null))?.list?.map(p=>p.from?gapTo(p,p.from):p)||around(await spotNamed(c,ask.name,mid,true));
}
// The same without the word "near": the last words name a building or landmark, and what's left is right there.
async function besideSpot(c,q,mid){
 const w=q.trim().split(/\s+/);if(w.length>7||/^\d/.test(q))return null;const marks=await loadMarks(c);
 // 星巴克台北101 is written without a space.
 if(w.length===1&&/\p{Script=Han}/u.test(q)){const t=fold(trad(q)).replace(/ /g,''),ends=marks.filter(m=>m.fame>=2).flatMap(m=>m.names.filter(n=>/\p{Script=Han}/u.test(n)).map(n=>[n.replace(/ /g,''),m])).filter(([n])=>n.length>1&&t.length-n.length>1&&(t.endsWith(n)||t.startsWith(n))).sort((a,b)=>b[0].length-a[0].length)[0];if(!ends)return null;
  const rest=t.endsWith(ends[0])?t.slice(0,-ends[0].length):t.slice(ends[0].length),l=area.closestTo((await findPlaces(c,rest,ends[1].xy,null)).filter(p=>p.match<=.6&&inside(p.xy,c)),ends[1].xy,1200).map(p=>gapTo(p,ends[0]));return l.length?{list:l.slice(0,5),near:true,last:true}:null;}
 for(let n=Math.min(4,w.length-1);n;n--){const name=w.slice(-n).join(' '),rest=w.slice(0,-n).join(' ');if(rest.length<2||name.length<(/\p{Script=Han}/u.test(name)?2:4))continue;
  const s=n>1?await spotNamed(c,name,mid).catch(()=>null):called(marks,name).find(m=>m.fame>=5);if(!s||s.waypoint==='airport')continue;
  const l=area.closestTo((await findPlaces(c,rest,s.xy,null)).filter(p=>p.match<=.6&&inside(p.xy,c)),s.xy,1200).map(p=>gapTo(p,name));if(l.length)return {list:l.slice(0,5),near:true,last:true};}
 return null;
}
async function nearWorld(ask,mid){
 const [air,cross,marks]=await Promise.all([findAirports(ask.name,mid,()=>true).catch(()=>[]),crossing('w',ask.name,mid).catch(()=>[]),loadFar()]),own=mid?area.around(mid):null;await own?.all.catch(()=>{});
 const s=air.find(p=>p.asked&&p.match<=1.3)||cross[0]||own&&area.searchAround(own,ask.name).find(p=>p.match<=.4&&!p.loose&&meters(p.xy,mid)<60000)||called(marks,ask.name).find(m=>m.fame>=25)||(await globe.lookup(ask.name,mid).catch(()=>[]))[0];if(!s)return null;
 const there=area.around(s.xy);await there.all.catch(()=>{});const l=area.closestTo(area.searchAround({list:there.list,at:s.xy},ask.rest),s.xy).map(p=>gapTo(p,ask.name));return l.length?l:null;
}
// A listing that calls itself a BART or Caltrain station but sits where there's none is a wrong pin.
async function realStations(list){
 const claim=p=>p.kind==="venue"&&/(?:\b(bart|caltrain)(?:\s+(?:train\s+)?station)?$|^(bart|caltrain) station\b)/i.exec(p.label)?.slice(1).find(Boolean).toLowerCase();if(!list?.some?.(claim))return list;
 const at=await sf.railStations().catch(()=>[]);if(!at.length)return list;
 // "Embarcadero BART Station" on top of West Oakland is wrong too: the name belongs to another station.
 const words=t=>t.toLowerCase().split(/[^a-z0-9]+/).filter(w=>w&&!/^(bart|caltrain|station|train|the|and|st|street|av|ave)$/.test(w));
 return list.filter(p=>{const line=claim(p);if(!line)return true;const mine=words(p.label),all=at.filter(s=>s.provider===(line==='bart'?'BA':'CT')),close=all.filter(s=>meters(s.xy,p.xy)<600),named=s=>words(s.name).some(w=>mine.includes(w));return close.length>0&&(close.some(named)||!all.some(named));});
}
async function lookIn(c,q,mid){
 const [list,bay]=await Promise.all([lookHere(c,q,mid).then(l=>c==='sf'?realStations(l):l).then(l=>withoutFalseStations(l)).catch(e=>e),(c==='sf'?Promise.all([corners(q,mid),trails(q,mid)]).then(x=>x.flat()).catch(()=>[]):Promise.resolve([])).then(l=>l.length?l:crossing(c,q,mid))]);
 if(list instanceof Error){if(bay.length)return bay;throw list;}
 // The city's own list has this corner under a longer name ("South Fairfax Ave"): it's the same one, so it leads.
 const ownCorner=bay[0]?.type==='intersection'&&!bay[0].match&&(list||[]).find(p=>p.type==='intersection'&&meters(p.xy,bay[0].xy)<60);if(ownCorner&&ownCorner.match)return [{...ownCorner,match:0,lead:true},...list.filter(p=>p!==ownCorner)];
 // A business called exactly what you typed ("Barnes and Noble") beats two streets that happen to cross, unless one of
 // that name is right at the crossing ("Powell and Market Transit Kiosk"): then it's named after the corner.
 const named=(list||[]).filter(p=>baseName(p.label).startsWith(baseName(q))),atCorner=named.some(p=>bay[0]&&meters(p.xy,bay[0].xy)<250);
 if(!bay.length||(list||[]).some(p=>p.type==='intersection'||p.sub==='Intersection'||bay[0].type==='intersection'&&!atCorner&&named.includes(p)))return list;
 const word=bay[0].sub?.startsWith('Trail')&&nameKey(q).split(' ').filter(w=>!/^trail/.test(w)).sort((a,b)=>b.length-a.length)[0];
 return [...bay,...(list||[]).filter(p=>!bay.some(o=>meters(o.xy,p.xy)<200)&&(!word||nameKey(p.label).includes(word)))];
}
async function lookHere(c,q,mid){
 const doors=c==='tc'||taichung(q)?taichungDoors(q).catch(()=>[]):[];
 const [us,found]=await Promise.all([Promise.resolve(doors).then(d=>d.length?d:usAddresses(q,c==='tp'||c==='tc',usRegion(c,mid))),phonePlaces(c,q,mid).catch(e=>e)]);
 if(found instanceof Error){if(us.length)return us;throw found;}
 if(!us.length)return found;
 return [...us,...(found||[]).filter(p=>!us.some(o=>meters(o.xy,p.xy)<200))];
}
async function phonePlaces(c,q,mid){
 const spot=c==='w'&&here()?area.around(mid):null,mine=c==='w'?spot&&await spot.all.then(()=>true,()=>spot.list.some(f=>f.places)).then(ok=>ok?area.searchAround(spot,q):null):await findPlaces(c,q,mid,{tp:addresses,sf:addresses}[c]||null).catch(e=>{if(!cities[c].net)throw e;return null;});if(!cities[c].net)return mine;
 const list=mine||[],no=q.match(/^\s*(\d+)\s+\S/)?.[1];if(no?list.some(p=>p.type==='address'&&p.match===0):list.filter(p=>p.match<=2).length>=3||q.length<4)return list;
 const got=await globe.lookup(q,mid).catch(()=>null);if(!got&&!mine)throw Error('Search unavailable');const words=q.toLowerCase().split(/[^a-z0-9]+/).filter(w=>w.length>3);
 const more=(got||[]).filter(p=>inside(p.xy,c)&&!list.some(o=>o.label.toLowerCase()===p.label.toLowerCase()&&meters(o.xy,p.xy)<200)).map(p=>{const hit=p.exact&&p.number===no&&words.some(w=>p.street.toLowerCase().includes(w));return {...p,type:hit?'address':'',match:hit?0:2.2};});
 return [...more.filter(p=>p.match===0),...list,...more.filter(p=>p.match>0)];
}
let looking=null; // the part of a large area you chose to search in
function openSearch(which,key=null){side=which;saveAs=key;go('search');}
// Every US office or branch of the name you typed, in any city. Add a city to see only the ones there.
function everywhere(q,mid,list,pick,away,live){
 const box=el('div','names'),typedWords=nameKey(q).split(' '),street=/\s(?:st|street|ave|avenue|blvd|boulevard|rd|road|dr|drive|way|lane|ln|hwy|highway|pkwy|parkway)\.?$/i.test(q),near=()=>box.dataset.part==='1'||[...list.querySelectorAll('.row')].some(r=>{if(box.contains(r)||!r.place||!mid||meters(r.place.xy,mid)>120000)return false;/* Only a place that carries every word you typed counts: "Powell's Sweet Shoppe" is no answer to "Powell's Books". */const has=nameKey(r.place.label+' '+(r.place.english||'')).split(' ');return typedWords.every(w=>has.some(h=>h.startsWith(w)));});
 const part_=()=>[...list.querySelectorAll('.row')].some(r=>r.inPart&&!box.contains(r));
 let top=null,found=null;const place=()=>{if(!box.childElementCount||!live())return;
  // The box lists the US and Canada. In Taiwan it's only for a name that isn't here.
  if((city==='tp'||city==='tc')&&(part_()||near())){box.remove();return;}
  // "Palo Alto Caltrain" is one place's whole name: don't split it into Caltrain listings in Palo Alto.
  if(found.split&&[...list.querySelectorAll('.row')].some(x=>!box.contains(x)&&x.place&&fold(x.place.label)===fold(q))){box.remove();return;}for(const x of list.querySelectorAll('.none'))x.remove();// On top when you named a town, the list itself has one near you, or nothing else near you fits.
  const typed=/^\s*\d{2,5}\s+[a-z]/i.test(q)&&[...list.querySelectorAll('.row')].some(r=>!box.contains(r)&&r.place?.label.toLowerCase().startsWith(q.trim().toLowerCase()));// A street number you typed beats a business with that number in its name.
  // A street corner you typed beats a business named like it.
  const corner=[...list.querySelectorAll('.row')].find(r=>!box.contains(r))?.place;
  // So does a station from the timetables whose whole name you typed: "24th Street Mission" is the BART station.
  const stop=[...list.querySelectorAll('.row')].some(r=>!box.contains(r)&&r.place?.kind==='rail'&&nameMatch(r.place.label,q)===0);
  top=!typed&&!stop&&![...list.querySelectorAll('.row')].some(r=>!box.contains(r)&&r.place?.station&&r.place.sure)&&!(corner&&(corner.lead||corner.sub==='Intersection'))&&(box.dataset.top==='1'||!!mid&&found.have.some(xy=>meters(xy,mid)<60000)&&!(street&&near())||!near());
  // The same business from the other search: one row per spot, and the number at the top always matches the rows.
  // "Trader Joe's Castro": the ones in or closest to that part of town stay on top. The box holds the others.
  const part=[...list.querySelectorAll('.row')].filter(r=>r.inPart&&!box.contains(r));found.part=(top?part:[...list.querySelectorAll('.row')].filter(r=>r.place&&!box.contains(r))).map(r=>r.place);if(found.part.length){for(const r of box.querySelectorAll('.row'))if(r.place&&found.dup(r.place))r.remove();if(!box.querySelector('.row,button')){box.remove();return;}found.title();}
  if(top)for(const row of list.querySelectorAll('.row')){const p=row.place;if(!p||p.lead||p.world||row.inPart||box.contains(row))continue;const b=baseName(p.label);if(b!==found.base&&!(b.includes(' ')&&found.base.startsWith(b+' '))){if(found.listed.some(o=>o.key===nameKey(p.label)&&meters(o.xy,p.xy)<150))row.remove();continue;}if(!found.have.some(xy=>meters(xy,p.xy)<700)){if(found.town&&meters(p.xy,found.town)>40000){row.remove();continue;}found.have.push(p.xy);found.extra++;const end=p.loose&&[...box.querySelectorAll('.row')].at(-1);/* a pin nobody confirmed never leads */end?end.after(row):found.head.after(row);found.title();}else row.remove();}if(top){/* "Boston" is the city first, then the businesses called Boston. */const towns=[];for(const r of list.children){if(!r.bigTown)break;towns.push(r);}const last=part.at(-1)||towns.at(-1);last?last.after(box):list.prepend(box);}else{const end=list.querySelector(':scope>.missing');end?end.before(box):list.append(box);}list.querySelector(':scope>h2.others')?.remove();if(top&&box.nextElementSibling?.matches('.row'))box.after(el('h2','others','Other matches'));};
 const part=on=>{box.dataset.part=on?'1':'';};
 // A BART or Caltrain search wants the station, not offices and lookalike names across the country.
 if(!/[a-z]{2}/i.test(q)||/\b(bart|caltrain)\b/i.test(q))return {place,part};
 (async()=>{
  // A landmark is one place, not a chain: listings that only borrow its name are wrong pins.
  const key=fold(q).replace(/^the /,'');
  // Its main name, or a longer other name: one-word nicknames are too often a shop.
  const is=m=>m.names.some((n,i)=>(!i||n.includes(' '))&&n.replace(/^the /,'')===key);
  if((await loadMarks(city)).some(m=>m.fame>=5&&is(m))||(await loadFar()).some(m=>m.fame>=25&&is(m))||called(await loadMarks(city),q).some(m=>m.fame>=5)||/* The Strat was the Stratosphere */key.length>7&&(await loadMarks(city)).some(m=>m.fame>=20&&m.names.includes(key)))return;
  // An airport is one place too. "LAX Airport" near Beverly Hills is somebody's pin.
  if(wantsAirport(q)&&(await findAirports(q,mid).catch(()=>[])).some(p=>p.asked&&p.match<=1.3))return;
  const dc=q.match(/^(.{3,}?)[\s,]+(?:in\s+)?(?:washington(?:[\s,]+d\.?\s?c\.?)?|d\.?c\.?)$/i),named=dc?{town:{label:'Washington, D.C.',xy:[38.9,-77.04]},rest:dc[1]}:await area.inCity(q,mid).catch(()=>null);
  if(named)named.rest=named.rest.replace(/\s+(in|near)$/i,'');
  // "Lombard and Hyde" is a street corner, not "Hyde" in a town called Lombard.
  const corner=String.raw`\s*(?:&|@|/|\band\b|\bat\b|\bx\b)\s*`,town=named?.town.label.split(',')[0].replace(/[^\p{L}\p{N} ]/gu,'');
  if(town&&new RegExp('^'+town+corner+'\\S|\\S'+corner+town+'$','iu').test(q.trim()))return;
  // "In and Out" is also written "In-N-Out": look both ways and take the one with more places.
  const both=async()=>{const a=await findNames(q,{at:mid}),alt=q.replace(/\s+(and|&)\s+/i,' n ');if(alt===q)return a;const b=await findNames(alt,{at:mid});return b.list.length>a.list.length?b:a;};
  const [all,there]=await Promise.all([both(),named?findNames(named.rest,{town:named.town.xy,done:true}):null]);// A town typed after it means the name itself is finished: "ferry to Alameda" isn't Ferry Township.
  // "Cooley San Diego" means Cooley there. "Boston Consulting Group" is one name.
  // The whole name wins. A word that is also a town ("Wells Fargo", "First Republic") only splits it off when the whole name finds little.
  const atEnd=!!named&&nameKey(q).startsWith(nameKey(named.rest)),inTown=!!there?.list.length&&(!all.list.length||atEnd&&all.main<5&&there.main>all.main);let r=inTown?there:all,where=inTown?'in and around '+named.town.label:'in the US',note0='';
  if(!inTown&&!all.list.length&&named&&atEnd){r=await findNames(named.rest,{at:mid,done:true});if(r.list.length)note0='None listed near '+named.town.label+'. ';}
  if(!r.list.length||!box.isConnected&&!list.isConnected)return;
  const landmark=key.includes(' ')?(await Promise.all(['sf','la','lv'].map(loadMarks))).flat().filter(m=>m.fame>=10&&is(m)):[];
  if(landmark.length){const there=r.list.slice(0,r.main).filter(p=>landmark.some(m=>meters(m.xy,p.xy)<=2500));r={...r,list:there,main:there.length,more:false};if(!there.length)return;}
  const marks=(await Promise.all(['sf','la','lv'].map(loadMarks))).concat([await loadFar()]),wrong=p=>marks.some(l=>borrowed(l,p,meters));if(r.list.some(wrong)){const there=r.list.slice(0,r.main).filter(p=>!wrong(p)),rest=r.list.slice(r.main).filter(p=>!wrong(p));r={...r,list:[...there,...rest],main:there.length};}
  // A famous place already shown on its own row is not listed a second time.
  const famous=[...list.querySelectorAll('.row')].map(x=>x.place).filter(p=>p?.world),mine=r.list.slice(0,r.main).filter(p=>!famous.some(w=>meters(w.xy,p.xy)<700));if(!mine.length)return;
  const n=mine.length,all_=mine,seen=new Map();for(const p of mine){const k=p.label.toLowerCase(),o=seen.get(k)||{label:p.label,n:0};o.n++;seen.set(k,o);}
  const title=[...seen.values()].sort((a,b)=>b.n-a.n||a.label.length-b.label.length)[0]?.label||r.list[0].label;
  const rows=async l=>Promise.all(l.map(async p=>{const town=await townAt(p.xy).catch(()=>''),sub=(p.address?[p.address,town].filter(Boolean).join(' · '):town&&'near '+town)||p.type;return Object.assign(row('pin',p.label,sub,()=>pick({label:p.label,sub,xy:p.xy,kind:'pin'}),away(p.xy)),{place:{label:p.label,sub,xy:p.xy}});}));
  const first=await rows(all_.slice(0,6)),more=all_.length>6?button('text',async()=>{const next=await rows(all_.slice(6,150).filter(p=>!found.dup(p)));more.replaceWith(...next,...(all_.length>150?[note('Add a city to narrow the list, like “'+title+' Chicago”.')]:[]));},'Show all '+Math.min(150,all_.length)+' locations'):null;
  box.dataset.top=inTown?'1':'0';
  const head=el('h2');found={split:inTown||!!note0,base:baseName(title),listed:all_.map(p=>({key:nameKey(p.label),xy:p.xy})),have:all_.map(p=>p.xy),extra:0,head,part:[],dup:p=>found.part.some(o=>meters(o.xy,p.xy)<150&&(baseName(o.label)===baseName(p.label)||baseName(p.label).startsWith(baseName(o.label)))),town:inTown?named.town.xy:null,title:()=>{const k=mine.filter(p=>!found.dup(p)).length+found.extra;head.textContent=(part_()||near()?'':note0)+title+' · '+(r.more?'at least ':'')+k+(k===1?' location ':' locations ')+where;}};found.title();
  box.replaceChildren(head,...first,...(more?[more]:[]));place();
 })().catch(()=>{});
 return {place,part};
}
const distance=far;
setWhere(()=>here()?.xy||cities[city]?.start);
// Transit directions from where you are, in Google Maps.
const mapsCoords=(to,from)=>'https://www.google.com/maps/dir/?api=1&travelmode=transit&destination='+encodeURIComponent(to.join(','))+(from?'&origin='+encodeURIComponent(from.join(',')):'');
const mapsTo=text=>'https://www.google.com/maps/dir/?api=1&travelmode=transit&destination='+encodeURIComponent(text);
// A city outside this one: go there with Google Maps, or look around inside it if this app covers it.
function openCity(t){
 const m=$('menu'),x=button('round',()=>m.close(),icon('close')),own=Object.keys(cities).find(k=>k!==city&&(cities[k].name===t.label||cities[k].away)&&inside(t.xy,k));x.setAttribute('aria-label','Close');
 m.replaceChildren(el('div','bar',el('div','bar-text',el('strong','',t.label)),x),note(t.sub+(here()?' · '+distance(meters(t.xy,here().xy))+' away':'')),el('div','acts',button('primary',()=>{const event=pendingEvent;pendingEvent=null;m.close();goFar({label:t.label,sub:t.sub,xy:t.xy,...(event?{event}:{})});},icon('next'),'Directions'),link('Open in Google Maps',mapsTo(t.label+', '+t.sub),'second'),own?button('second',()=>{m.close();cityChosen=true;setCity(own);if(cities[own].name!==t.label){looking={city:own,xy:t.xy};map.near(t.xy);}openSearch('to');},icon('search'),'Search inside '+t.label):null),note('This goes to the city center. For an exact place, type its name in the search and tap Search worldwide.'));
 m.onclick=e=>{if(e.target===m)m.close();};m.showModal();
}
function enterSearch(){
 const S=$('search'),c=city,input=el('input');input.type='search';input.autocomplete='off';input.maxLength=160;input.enterKeyHint='search';input.dataset.voiceLabel=side==='from'?'starting point':'destination';
 const title=saveAs?'Set '+slotName(saveAs):side==='from'?'Starting point':'Where to?';input.placeholder=title;input.setAttribute('aria-label',title);
 const bar=el('div','search-bar map-search-bar',button('round',back,icon('back')),input),list=el('div','search-list');bar.firstChild.setAttribute('aria-label','Back');list.setAttribute('aria-live','polite');
 S.replaceChildren(bar);bindMic(input,bar,c);S.append(list);S.hidden=false;loadWorld().catch(()=>{});if(c!=='w')loadVenues(c).then(()=>{if(screen==='search'&&city===c&&input.value.trim().length>1)input.dispatchEvent(new Event('input'));}).catch(()=>{});else if(here()||from)area.around(here()?.xy||from.xy);const around=()=>here()?.xy||(looking?.city===c?looking.xy:null)||from?.xy||cities[c].start;
 const find=t=>{input.value=t;input.dispatchEvent(new Event('input'));input.focus();};
 // Places that came in late join the list, unless you're already moving through it.
 onLate(()=>{if(screen==='search'&&city===c&&input.isConnected&&input.value.trim().length>1&&!list.contains(document.activeElement))input.dispatchEvent(new Event('input'));});
 // Something you picked before may carry the right name in the wrong spot. Then you get to pick again.
 const again=async p=>{const id=++job,same=x=>nameKey(x.label)===nameKey(p.label),look=c==='w'?misplaced(p):Promise.all([misplaced(p),findPlaces(c,p.label,p.xy,null).then(l=>{const s=l.filter(same);return s.length>0&&s.every(x=>meters(x.xy,p.xy)>1200);})]).then(l=>l.some(Boolean));
  const wrong=await Promise.race([look.catch(()=>false),new Promise(done=>setTimeout(done,1200,false))]);if(id!==job||screen!=='search')return;if(wrong)find(p.label);else choose(p);};
 const start=()=>{const n=[];if(side==='to'&&!saveAs&&!pendingEvent)n.push(...eventSuggestions(find));
  if(side==='from'&&!saveAs)n.push(row('me','Current location',here()?null:'Uses your phone’s location',()=>choose(null)));
  if(!saveAs)for(const key of slots()){const p=saved(key);n.push(p?row(key,p.label,p.sub,()=>choose(p)):row(key,'Set '+slotName(key),'Saved only on this phone',()=>{saveAs=key;enterSearch();}));}
  n.push(row('map','Choose on the map',null,()=>go('pick',true)));
  const r=recents();if(r.length)n.push(el('h2','','Recent'),...r.map(p=>row('recent',p.label,p.sub,()=>again(p))),button('text',()=>{store.put('recent.'+city,[]);start();},'Clear recent places'));
  list.replaceChildren(...n);};
 let job=0,wait,rankedJob=-1,chooseTerminal=false;
 const pickPlace=async(p,far)=>{const event=pendingEvent,id=++job,q=await atDoor({label:p.label,sub:p.sub,xy:p.xy,...(p.air?{air:p.air}:{})});if(id!==job||screen!=='search')return;if(far)goFar({...q,...(event?{event}:{})});else choose(q);};
 input.oninput=()=>{const q=area.nearMe(input.value.trim()),id=++job;clearTimeout(wait);if(q.length<2){start();return;}
  const spot=q.match(/^\(?\s*(-?\d{1,2}\.\d{3,})\s*,\s*(-?\d{1,3}\.\d{3,})\s*\)?$/),xy=spot&&[+spot[1],+spot[2]];
  // A pair of coordinates is a place already: nothing to look up.
  if(xy&&Math.abs(xy[0])<=90&&Math.abs(xy[1])<=180){const label=xy.map(v=>v.toFixed(5)).join(', '),p={label,sub:'',xy,kind:'pin'};list.replaceChildren(Object.assign(row('pin',label,null,()=>pickPlace(p,c!=='w'&&!inside(xy,c))),{place:p}));rankedJob=id;chooseTerminal=false;return;}
  wait=setTimeout(async()=>{const busy=setTimeout(()=>{if(id===job&&screen==='search')list.replaceChildren(note('Searching…'),skeleton());},350),mid=c==='w'?here()?.xy||from?.xy:around(),ask=area.askedNear(q);
   if(ask){const got=await(c==='w'?nearWorld(ask,mid):nearSpot(c,ask,q,mid)).catch(()=>null);if(id!==job||screen!=='search'){clearTimeout(busy);return;}
    if(got){clearTimeout(busy);rankedJob=id;chooseTerminal=false;list.replaceChildren(...got.map(p=>Object.assign(row(glyph(p),p.label,p.sub,()=>pickPlace(p,c==='w'||!inside(p.xy,c)),here()?el('span','away',distance(meters(p.xy,here().xy))):null),{place:p})),el('div','missing',link('Search in Google Maps','https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q+(c==='w'?'':' '+cities[c].name)))));return;}}
   const kind=stationKind(q);
   if(c==='w'){const got=kind&&mid?await closestStations(c,kind,mid,q):[];clearTimeout(busy);if(id!==job||screen!=='search')return;
    if(got.length){rankedJob=id;chooseTerminal=false;list.replaceChildren(...got.map(p=>Object.assign(row(glyph(p),p.label,p.sub,()=>pickPlace(p,true),here()?el('span','away',distance(meters(p.xy,here().xy))):null),{place:p})),el('div','missing',note('The closest ones to you.'),credit(),button('second',()=>worldSearch(q,job),icon('world'),'Search worldwide'),link('Find it in Google Maps',mapsTo(q))));return;}
    worldSearch(q,id);return;}
   const far=side==='to'&&!saveAs,[halts,stops,spots,towns,airports,closest]=await Promise.all([Promise.race([findStations(q,mid,x=>area.inCity(x,mid)).catch(()=>[]),new Promise(r=>setTimeout(()=>r([]),2500))]),cities[c].engine?cities[c].engine.findStops(trad(q)).catch(()=>[]):[],placesIn(c,q,mid).catch(()=>null),far?findCities(q).catch(()=>[]):[],findAirports(q,mid,x=>inside(x,c)).catch(()=>[]),kind?closestStations(c,kind,mid,q).then(l=>l.filter(p=>inside(p.xy,c)||far)):[]]);clearTimeout(busy);if(id!==job||screen!=='search')return;
   const rail=stops.filter(s=>s.kind==='rail'),bus=stops.filter(s=>s.kind==='bus');let away=0;
   // Stations this city's own list doesn't have.
   const depots=halts.filter(h=>!rail.some(s=>s.score<=2&&meters(s.xy,h.xy)<900)&&!landmarks(q,c).some(s=>meters(s.xy,h.xy)<900)),
    // You asked for a station: it goes first, unless something here in town has exactly that name.
    words=s=>(s||'').toLowerCase().match(/[\p{L}\p{N}]+/gu)?.sort().join(' '),lead=side==='to'&&!cameFromRoutes&&!(spots||[]).some(p=>!poses(p,depots)&&words(p.label)===words(q)&&inside(p.xy,c))?depots.filter(s=>!s.match).slice(0,2):[];
   const halls=c==='lv'&&ces.on(Date.now())?ces.findHalls(q).map(h=>({label:(h.booth?'Booth '+h.booth+', ':'')+h.name,sub:h.unsure?'This number fits two halls. Check your booth listing.':h.what,xy:h.xy,kind:'ces'})):[],show=c==='lv'&&ces.on(Date.now())&&q.length>1?[...cesData.companies(q).slice(0,3).map(x=>({label:x.name,sub:'CES · '+x.where,xy:x.xy,kind:'ces'})),...cesData.events(q,Date.now()).slice(0,2).map(e=>({label:e.name,sub:'CES · '+eventDay(e.at)+' '+clock(e.at)+' · '+e.where,xy:e.xy,kind:'ces'}))]:[],local=[...stops.filter(s=>s.code),...landmarks(q,c),...rail.filter(s=>s.score<=2),...depots.filter(s=>!s.match&&!lead.includes(s)),...(spots||[]).filter(p=>!poses(p,depots)&&(!halls.length||!/^(LVCC|The Venetian Expo)/.test(p.label))),...depots.filter(s=>s.match),...rail.filter(s=>s.score>2),...bus.filter(s=>!s.code)].filter(p=>inside(p.xy,c)||(p.world||p.more&&p.match<=1.4&&away++<4)&&far&&!cameFromRoutes),us=(spots||[]).filter(p=>(p.us||p.tc)&&(inside(p.xy,c)||far&&!cameFromRoutes)),found=[...us,...arrange(q,[...halls,...show,...lead],[...airports.filter(p=>inside(p.xy,c)||far&&!cameFromRoutes&&p.match<=1.3),...local.filter(p=>!p.us&&!p.tc)])],
    // The closest stations of that kind, and below them only what isn't one. Without them, the stations that were found, by distance.
    all=closest.length?[...closest,...found.filter(p=>!stationRow(p)&&(!kind.asked||nameMatch(p.label,q)===0&&!p.loose)).slice(0,5)]:kind?.asked?[...found.filter(stationRow).sort((a,b)=>meters(a.xy,mid)-meters(b.xy,mid)),...found.filter(p=>!stationRow(p))]:found;
   // "Din Tai Fung Xinyi": the ones in that part of town go first, unless something here carries the whole name.
   // "New Costco Henderson NV" has the words in the middle of its name. The Costco in Henderson still goes first.
  const how=p=>p?Math.min(nameMatch(p.label,q),nameMatch(p.english,q)):9,carries=p=>how(p)<=.9,opens=p=>how(p)<=.45,plain=all,first=all[0],live=()=>id===job&&screen==='search',quiet=closest.length||us.length||depots.some(s=>!s.match)||halls.length||show.length||first?.waypoint||first?.type==='intersection'&&!first.match||first?.sub==='Intersection'||opens(first)&&!first.loose||first?.known&&first.match===0,
    asked=quiet?Promise.resolve(null):area.inHoods(q,mid,{look:(rest,xy)=>findPlaces(c,rest,xy,null),allow:xy=>inside(xy,c)}).then(h=>h&&!h.last&&carries(first)?null:h,()=>null).then(async h=>h&&!h.closest?h:!carries(first)&&await besideSpot(c,q,mid).catch(()=>null)||h&&{...h,list:h.list.map(p=>nextTo(p))});
   const draw=part=>{
   const l=(part?.list||[]).filter(p=>inside(p.xy,c)),same=(a,b)=>nameKey(a.label)===nameKey(b.label)&&meters(a.xy,b.xy)<200,all=[...l,...plain.filter(p=>!l.some(o=>same(o,p)))];
   rankedJob=id;chooseTerminal=wantsAirport(q)&&!all[0]?.waypoint||!!all[0]?.terminal&&all.some((p,i)=>i>0&&p.terminal&&p.group===all[0].group);
   list.replaceChildren(...all.map((p,i)=>{const m=meters(p.xy,mid);return Object.assign(row(glyph(p),p.label,p.sub,()=>pickPlace(p,!inside(p.xy,c)),here()?el('span','away',distance(m)):null),{place:p,inPart:i<l.length&&p.match<=.6});}));
   // Big cities go first, others after the closest local matches. The city you're already in is left out.
   const away=(closest.length&&kind.asked?[]:towns).filter(t=>!(t.label===cities[c].name&&inside(t.xy,c))),cityRow=t=>row('world',t.label,'City · '+t.sub,()=>openCity(t),here()?el('span','away',distance(meters(t.xy,here().xy))):null),big=away.filter(t=>t.exact&&(t.people>=50||t.code==='TW')),rest=away.filter(t=>!big.includes(t)).slice(0,2);
   const top=closest.length||airportLeads(all[0],big)||us.length||halls.length||show.length||!!part||all[0]?.mark&&!all[0].match&&inside(all[0].xy,c)&&big.every(t=>t.people<300);if(top&&!closest.length)list.append(...big.map(cityRow));else if(closest.length)rest.unshift(...big);else list.prepend(...big.map(t=>Object.assign(cityRow(t),{bigTown:true})));const lines=list.querySelectorAll('.row'),spot=lines[closest.length?closest.length-1:(top?0:big.length)+2];if(spot)spot.after(...rest.map(cityRow));else list.append(...rest.map(cityRow));
   if(!all.length&&!away.length){const n=note(spots===null?'Search couldn’t load. Check your connection and try again.':startsWithNumber(q)&&c!=='tp'&&c!=='tc'?'No match yet. For a US address, add the city or ZIP code.':'No match in '+cities[c].name+'. Try part of the name, or look in another city.');n.classList.add('none');list.append(n);}
   if(!all.length&&!away.length&&far){const acts=el('div','acts none');for(const [k,x] of Object.entries(cities))if(k!==c&&k!=='w')acts.append(button('second',()=>{const event=pendingEvent;cityChosen=true;setCity(k);pendingEvent=event;openSearch('to');const box=$('search').querySelector('input');box.value=q;box.dispatchEvent(new Event('input'));},'Search '+x.name));list.append(acts);}
   if(all.some(p=>p.official))list.append(el('div','missing',note(city==='tp'?'Door positions from Taipei City open data.':'Door positions from the City of San Francisco’s address file.')));
   if(us.length)list.append(el('div','missing',note(us[0].tc?'Door numbers from Taichung City open data.':'Street addresses from the US Census Bureau.')));
   if(far)list.append(el('div','missing',note('Going somewhere else? This sends what you typed to Transitous, a free worldwide trip planner.'),button('primary',()=>worldSearch(q,job),icon('world'),'Search worldwide'),link('Look near '+cities[c].name+' in Google Maps','https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q+' '+cities[c].name))));
   else list.append(el('div','missing',note('Not the place you want? Find it in Google Maps, copy its address, then tap Paste address on the home screen.'),link('Search in Google Maps','https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q+' '+cities[c].name))));
   if(closest.some(p=>p.far))list.append(el('div','missing',credit()));if(closest.length)return;
   wider.part(!!part||depots.some(s=>!s.match||s.type==='Ferry terminal'));wider.place();
   };
   const wider=closest.length?null:everywhere(q,mid,list,p=>pickPlace(p,!inside(p.xy,c)),xy=>here()?el('span','away',distance(meters(xy,here().xy))):null,live);
   // "Noma Copenhagen", typed in Taipei: look in the list for that city. The text itself stays on the phone.
   const elsewhere=()=>{if(far&&!closest.length&&!us.length&&!lead.length)area.inCity(q).then(async named=>{const town=named&&named.town.people>=100&&named.rest.length>2&&!inside(named.town.xy,c),spot=town?area.around(named.town.xy,1600):null;await spot?.all.catch(()=>{});if(!live())return;
    // No city in the text, or nothing there: "Dishoom Shoreditch", "Balthazar Soho New York".
    let hits=town?area.cityHits(named,spot,q):null;if(!hits?.strong){hits=plain.some(carries)?null:await area.inHoods(q,mid,{far:true,named:town?named:null,allow:xy=>!inside(xy,c)}).catch(()=>null);if(!hits||!live())return;}const rows=hits.list.slice(0,5).map(p=>Object.assign(row(glyph(p),p.label,p.sub,()=>pickPlace(p,true),here()?el('span','away',distance(meters(p.xy,here().xy))):null),{place:p}));
    if(plain.some(p=>Math.min(nameMatch(p.label,q),nameMatch(p.english,q))<=1.3))list.append(...rows);else{for(const x of list.querySelectorAll('.none'))x.remove();list.prepend(...rows);}wider.place();}).catch(()=>{});};
   // Rows don't wait for the neighborhood files. On a slow connection the order changes once they're here.
   const soon=await Promise.race([asked.then(part=>({part})),new Promise(r=>setTimeout(r,600))]);if(!live())return;draw(soon?.part);if(soon){if(!soon.part)elsewhere();}else asked.then(part=>{if(!live())return;if(part)draw(part);else elsewhere();});},cities[c].net?450:160);};
 // Three places to look: the list of places around you, the list for a city you named, and Transitous for the rest of the world.
 const worldSearch=async(q,id)=>{
  list.replaceChildren(note('Searching worldwide…'));const mid=here()?.xy||from?.xy,live=()=>id===job&&screen==='search',pause=ms=>new Promise(r=>setTimeout(r,ms));
  const near=mid&&(c==='w'||!inside(mid,c))?area.around(mid):null,[towns,airports,named,halts,meet]=await Promise.all([findCities(q).catch(()=>[]),findAirports(q,mid,x=>c==='w'?!!mid&&meters(x,mid)<120000:inside(x,c)).catch(()=>[]),area.inCity(q,mid).catch(()=>null),Promise.race([findStations(q,mid||[0,0],x=>area.inCity(x,mid)).catch(()=>[]),pause(2500).then(()=>[])]),Promise.race([crossing('w',q,mid).catch(()=>[]),pause(2500).then(()=>[])])]);if(!live())return;
  // An exact airport code/name does not need a network request or a possibly unrelated city/station.
  const known=airports.some(p=>p.asked&&p.match<=1.3),there=!named||known?null:near&&meters(named.town.xy,mid)<30000?near:area.around(named.town.xy,1600),lists=known?[]:[near,there].filter(Boolean);
  let hood=null,looked=false;const part=known||!mid&&!named?null:area.inHoods(q,mid,{named}).then(h=>hood=h,()=>{}).finally(()=>looked=true);
  const [spots,stars]=await Promise.all([known?[]:globe.lookup(q,mid).then(l=>addressLike(q)?l.map(p=>p.kind==='pin'?flagged(q,p):p):l).catch(()=>null),known?[]:Promise.race([loadFar(),pause(1500).then(()=>[])]),Promise.race([Promise.allSettled([...lists.map(l=>l.first),part]),pause(2500)])]);if(!live())return;
  // A world-famous place is found even when the worldwide search is busy or has it under another name.
  const same=called(stars,q).filter(m=>m.fame>=25),famous=same.filter(m=>same.length===1||mid&&meters(m.xy,mid)<100000).slice(0,1),star=await Promise.all(famous.map(async m=>{const town=await townAt(m.xy).catch(()=>'');return {label:m.label,xy:m.xy,kind:'pin',type:m.type,sub:[m.type,town&&'near '+town].filter(Boolean).join(' · '),match:0,known:true,star:true};}));if(!live())return;
  const wrong=new Set(),id_=p=>p.label+p.xy,check=async()=>{if(known)return;await Promise.race([loadFar(),pause(1500)]);const l=[...(near?area.searchAround(near,q):[]),...(there?area.cityHits(named,there,q,spots||[])?.list||[]:[])].filter(p=>p.kind==='venue'),ok=new Set(await withoutFalseStations(l));for(const p of l)if(!ok.has(p))wrong.add(id_(p));};
  const pick=p=>pickPlace(p,side==='to'&&!saveAs&&!cameFromRoutes),n=p=>el('span','away',distance(meters(p.xy,here().xy))),line=p=>Object.assign(row(glyph(p),p.label,p.sub,()=>pick(p),here()?n(p):null),{place:p});
  const wider=everywhere(q,mid,list,pick,xy=>here()?el('span','away',distance(meters(xy,here().xy))):null,live);
  let shown,fits=false;const full=()=>lists.every(l=>l.done)&&(!part||looked),draw=done=>{
   const ranked=rankWaypoints(q,[...airports,...star,...nearestTwin(spots||[],mid),...(near&&!known?area.searchAround(near,q).filter(p=>!wrong.has(id_(p))):[])],mid),all=[...ranked.filter(p=>p.official),...ranked.filter(p=>!p.official)].slice(0,14),city=there?area.cityHits(named,there,q,spots||[]):null,found=(city?.list||[]).filter(p=>!wrong.has(id_(p)));
   // "Hotel Adlon Berlin": the match in Berlin comes first, unless a place near you carries the whole name.
   const hit=!!all[0]&&(!!all[0].star||nameMatch(all[0].label,q)<=.9),lead=!!city?.strong&&!(hit&&mid&&meters(all[0].xy,mid)<50000)&&(city.whole||!hit),join=(a,b)=>[...a,...b.filter(p=>!a.some(o=>meters(o.xy,p.xy)<200&&nameKey(o.label)===nameKey(p.label)))],
    // "Ichiran Shibuya": the one in that part of town comes first, by the same rule. Xinyi near you beats the city of Xinyi in China.
    own=hit&&!!mid&&meters(all[0].xy,mid)<50000&&!(all[0].loose&&hood?.near&&hood.last),inPart=!!hood&&!own&&!(lead&&(city.whole||!hood.near||hood.rest!==named.rest)),rest=lead?join(found,all):join(all,found),order=[...rest.length&&nameMatch(rest[0].label,q)<=.45?[]:meet,...withStations(halts,inPart?join(hood.list,rest):hood?join(rest,hood.list):rest)],now=order.map(p=>p.label+p.xy).join('|')||String(done);fits=hit||lead||inPart||halts.some(p=>p.sure);if(now===shown)return;shown=now;const places=order.map(line);
   const same=towns.filter(t=>t.exact).slice(0,2),townRows=same.map(t=>Object.assign(row('world',t.label,'City · '+t.sub,()=>pick(t),here()?n(t):null),{bigTown:t.people>=50}));
   rankedJob=id;chooseTerminal=wantsAirport(q)&&!all[0]?.waypoint||!!all[0]?.terminal&&all.some((p,i)=>i>0&&p.terminal&&p.group===all[0].group);list.replaceChildren(...(lead||inPart||order[0]?.station||airportLeads(all[0],same)||placeLeads(all[0],q,same)?[...places,...townRows]:[...townRows,...places]));
   if(!list.querySelector('.row'))list.append(note(!done?'Searching worldwide…':spots?'Nothing found. Try adding the city, or check the spelling.':'Worldwide search couldn’t load. Check your connection and try again.'));list.append(el('div','missing',order.some(p=>p.us)?note('Street addresses from the US Census Bureau.'):null,credit(),link('Find it in Google Maps',mapsTo(q))));wider.place();};
  await check();if(!live())return;draw(full());if(!full()){await Promise.allSettled([...lists.map(l=>l.all),part]);await check();if(!live())return;draw(true);}
  // Nothing fits so far: it may be a well-known part of a city somewhere else, like "Dishoom Shoreditch".
  if(!known&&!fits){hood=await area.inHoods(q,null,{far:true}).catch(()=>null);if(hood&&live())draw(true);}};
 input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();if(rankedJob===job&&input.value.trim().length>1){const first=list.querySelector('.row');if(chooseTerminal)first?.focus();else first?.click();}}if(e.key==='ArrowDown'){e.preventDefault();list.querySelector('.row')?.focus();}if(e.key==='Escape')back();};
 start();input.focus();suggest=()=>{if(input.isConnected&&input.value.trim().length<2)start();};loadCalendar();
}
// Used by search, the map picker and stop pages. p===null means current location.
// Of several places with the same name, one near you takes the first spot: Noma in Copenhagen, not a station in Washington.
function nearestTwin(list,at){
 if(!at)return list;const out=[...list],spots=new Map(),far=p=>{const m=meters(p.xy,at);return m<100000?m:1e9;};list.forEach((p,i)=>{const k=nameKey(p.label);spots.set(k,[...spots.get(k)||[],i]);});
 for(const slots of spots.values())slots.map(i=>list[i]).sort((a,b)=>far(a)-far(b)).forEach((p,n)=>out[slots[n]]=p);return out;
}
// A station you asked for goes first, once. The other ones by that name come after what else was found.
const withStations=(halts,list)=>{const sure=halts.filter(p=>p.sure);return [...sure,...list.filter(p=>!poses(p,sure)&&!sure.some(s=>meters(s.xy,p.xy)<300&&/station|stop|railway|車站/i.test(p.label+p.type+p.sub))),...halts.filter(p=>!p.sure&&!list.some(o=>meters(o.xy,p.xy)<300))];};
// A city goes above the airport of the same name, unless it's a namesake far away: Heathrow in Florida, for someone in London.
// The same goes for a town, when what was typed is also right here: Tivoli in Copenhagen, not the one near Rome.
const placeLeads=(p,q,towns)=>{const at=here()?.xy;return !!at&&!!p&&!p.waypoint&&meters(p.xy,at)<100000&&(p.star||nameMatch(p.label,q)<=.45)&&towns.every(t=>t.people<500&&meters(t.xy,at)>300000);};
const airportLeads=(p,towns)=>{const at=here()?.xy;return p?.waypoint==='airport'&&(p.asked!==false||!!at&&towns.every(t=>meters(t.xy,at)>meters(p.xy,at)+300000));};
// Trips to an airport end at its station or terminal, not in the middle of the airfield.
async function atDoor(p){
 if(!p.air)return p;const {air,...q}=p,d=await Promise.race([globe.airportDoor(p.xy,air).catch(()=>null),new Promise(done=>setTimeout(done,2500,null))]);return d?{...q,xy:d.xy,door:d.name}:q;
}
function choose(p){
 if(saveAs){savePlace(saveAs,p);saveAs=null;back();return;}
 if(p)remember(p);if(side==='from')from=p;else{to=pendingEvent?{...p,event:pendingEvent}:p;when=null;}pendingEvent=null;
 if(cameFromRoutes){cameFromRoutes=false;back();return;}
 if(!cities[city].engine){place={...to,name:to.label};go('place',true);return;}
 go('routes',true);
}
let cameFromRoutes=false;
function directions(p){paused=null;how='transit';remember(p);to=p;from=null;when=null;arriveBy=false;result=null;if(p.event?.at-3e5>Date.now()){when=p.event.at-3e5;arriveBy=true;}if(!cities[city].engine){place={...p,name:p.label};go('place');}else go('routes');}
function editEnd(which){cameFromRoutes=true;openSearch(which);}
function enterPick(){
 if(fixing){const p=fixing;map.setRoute(null);map.setPath(null);map.setFocus([]);map.setPin(null);$('top').replaceChildren(header('Move the map','Put the marker on the door of '+p.label));
  $('body').replaceChildren(button('primary wide',()=>{const xy=map.center(),all=store.get('pinfix')||{},orig=p.orig||p.xy;all[pinKey(p)]=xy;if(['Home','Office','Hotel'].includes(p.label)&&p.sub)all[pinKey({label:p.sub.split(' · ')[0],xy:orig})]=xy;store.put('pinfix',all);const fixed={...p,orig,xy,sub:[String(p.sub||'').replace(/ · your pin$/,''),'your pin'].filter(Boolean).join(' · ')};delete fixed.door;moveKept(p,fixed);if(p.end){delete fixed.end;to=fixed;result=null;}else place=fixed;fixing=null;toast('Pin saved on this phone');back();},'Set pin here'));setSnap('peek',true);map.near(p.xy);return;}
 map.setRoute(null);map.setPath(null);map.setFocus([]);map.setPin(null);const what=saveAs?slotName(saveAs):side==='from'?'starting point':'destination';
 $('top').replaceChildren(header('Move the map','Put the marker on your '+what));
 $('body').replaceChildren(button('primary wide',()=>{const xy=map.center();if(!inside(xy,city)||!map.covers(xy)){toast('Pick a spot inside the map area');return;}choose({label:'Dropped pin',sub:'Chosen on the map',xy});},'Set '+what));setSnap('peek',true);
}

// ---------- routes ----------
const signature=t=>t.walkOnly?'walk':t.legs.map(l=>[l.name,l.toward,l.from.name,l.to.name].join('|')).join('>');
const fresh=()=>city==='sf'?55000:net()||result?.wide?300000:city==='tp'?22000:42000;
// How often an open list of departures is asked for again. Outside the Bay and Taipei the trip service is asked less often.
const every=c=>c==='sf'||c==='tp'?30000:60000;
const credit=()=>el('p','note','Trips and departures from ',link('Transitous and its sources','https://transitous.org/sources/'),'. Times can change.');
const planKey=()=>JSON.stringify([when,by(),city,from?.xy||'me',to?.xy,[...modes].sort()]);
function enterRoutes(){
 // Planning a visit from somewhere else: start at your hotel there.
 if(!from&&cities[city].away&&!here()&&['elsewhere','outside'].includes(geoState)){const h=saved('home');if(h&&meters(h.xy,to.xy)>80)from=h;}
 if(planned!==planKey())moreRoutes=false;
 cameFromRoutes=false;place=null;trip=null;previewed='';map.setPin(to.xy);map.setRoute(null);map.setPath(null);map.setFocus([]);
 const endName=p=>p?.label.replace(/^Taiwan Taoyuan International Airport, (Terminal [12])$/,'$1 · Taoyuan Airport');
 const box=el('div','ends'),a=button('end',()=>editEnd('from'),el('i','dot-from'),el('span','clip',from?endName(from):hereLabel())),b=button('end',()=>editEnd('to'),el('i','dot-to'),el('span','clip',endName(to)));a.setAttribute('aria-label','From '+(from?from.label:hereLabel())+'. Change');b.setAttribute('aria-label','To '+to.label+'. Change');
 const swap=button('round',()=>{const f=from||(here()?{label:'Current location',sub:'',xy:here().xy}:null);if(!f)return;from=to.isMe?null:to;to=from===null?f:{...f,isMe:f.label==='Current location'};result=null;clearInterval(timer);enterRoutes();},icon('swap'));swap.setAttribute('aria-label','Swap start and destination');
 const bk=button('round',back,icon('back'));bk.setAttribute('aria-label','Back');box.append(a,b);$('top').replaceChildren(el('div','trip-bar',bk,box,swap));
 setSnap('tall',true);if(planned!==planKey())result=null;if(!cities[city].engine&&how==='transit')how='walk';openWay(how);timer=setInterval(()=>{if(!idle())return;if(how!=='transit'){freshBikes();return;}if(Date.now()-(result?.fetched||0)>fresh()&&planState!=='loading')runPlan();else drawRoutes();},10000);
}
// Up to 35 minutes, or an hour and a half when no ride gets you there sooner.
function walkTrip(a,b,now,rides){const m=meters(a,b),s=footSeconds(a,b),w=m<32?1:typeof s==='number'?Math.max(1,Math.ceil(s/60)):Math.max(1,Math.ceil(m*1.24/74));return w>(rides.every(t=>by()?t.leaveBy<when-w*60000:t.arrive>now+w*60000)?90:35)?null:{walkOnly:true,legs:[],walkIn:w,walkOut:0,transferWalk:0,walk:w,stops:0,changes:0,arrive:now+w*60000,leaveBy:now,live:false,meters:Math.round(typeof s==='number'?s*1.2:m*1.24)};}
// YouBike to or from the MRT, in and around Taipei. Bike counts only cover right now, so not for later trips.
const shuttlesOn=()=>store.get('shuttles')!==false;
const bikesOn=()=>store.get('bikes')!==false;
const mixes=(c,a,b)=>c==='tp'&&bikesOn()&&modes.has('metro')&&!when&&meters(a,b)>1500?mixed(a,b).catch(()=>[]):null;
// Taipei and San Francisco plan with their own timetables. Where those don't reach, ask the worldwide planner before saying there's no route.
async function planFor(c,a,b){
 const search=engine=>!by()?engine.plan(a,b,modes,when):engine.planBy?engine.planBy(a,b,modes,when):latestPlan(at=>engine.plan(a,b,modes,at),when);
 const r=await search(cities[c].engine);if(cities[c].net||r.trips.length||meters(a,b)<1500)return r;
 const g=await search(globe).catch(()=>null);return g?.trips.length?{...g,wide:true}:r;
}
// Where routes come from the trip service, Less walking runs its own searches too.
const fromService=r=>r&&(r.city!=='tp'||r.wide)&&!!r.a;
function shortFor(got){
 const at=when,late=by(),want=new Set(modes),end=to.xy;
 return got.short||=globe.shortWalks(got.a,end,want,at,late).then(found=>{got.trips=sensible([...got.trips,...found.filter(t=>t.leaveBy>=Date.now()-60000&&(!late||t.arrive<=at))]);got.walked=true;}).catch(()=>{got.short=null;});
}
function showShort(got){if(result!==got||screen!=='routes'||how!=='transit')return;drawRoutes();const best=ranked()[0];if(best&&signature(best)!==previewed)preview(best);}
// Every list of trips is timed the same way: the walk along real streets, and for a direct ride any earlier run that
// a brisk walk still makes, so the home card, the route list and the trip screen agree.
async function fitTrips(c,a,trips,dest){
 if(c!=='sf'&&c!=='tp')return;const engine=cities[c].engine,mine=trips.filter(t=>!t.walkOnly&&!t.bike&&!t.flex&&!t.taxiIn&&t.legs?.[0]?.from);
 // The walk after the last ride too, so the list, the ride screen and the arrival time all use the same walk.
 const off=t=>!t.taxiOut&&dest&&t.legs.at(-1).to?.xy;
 await Promise.all([askWalks(a,mine.map(t=>t.legs[0].from.xy)),...mine.filter(off).map(t=>askWalks(off(t),[dest]))]);
 await Promise.all(mine.map(async t=>{const l=t.legs[0],s=footSeconds(a,l.from.xy);if(typeof s==='number'){const extra=Math.max(1,Math.ceil(s/60))-Math.max(1,Math.round(t.walkIn));t.walkIn+=extra;t.walk+=extra;t.leaveBy-=extra*60000;}
  const out=off(t)?footSeconds(off(t),dest):null;if(typeof out==='number'){const extra=Math.max(1,Math.ceil(out/60))-Math.round(t.walkOut||0);t.walkOut=(t.walkOut||0)+extra;t.walk+=extra;t.arrive+=extra*60000;}
  if(l.every||!engine.later)return;
  const later=leg=>Promise.race([engine.later(leg,Date.now()).catch(()=>null),new Promise(done=>setTimeout(done,3000))]);
  let ready=Date.now()+t.walkIn*60000*74/BRISK;const moved=[];
  for(const [i,leg] of t.legs.entries()){
   if(i)ready=moved[i-1].arrive+((t.between?.[i]??t.transferWalk??0)+1)*60000;
   if(leg.every)return;const x=(await later(leg))?.times.find(x=>x.at>=ready);
   // No sooner run of this leg: keep the planned one if you still make it.
   if(!x||x.at>leg.depart-60000){if(!i||ready>leg.depart)return;moved.push({depart:leg.depart,arrive:leg.arrive,live:leg.live});continue;}
   moved.push({depart:x.at,arrive:x.arrive||leg.arrive+x.at-leg.depart,live:!!x.live});
  }
  const last=t.legs.at(-1),arrive=moved.at(-1).arrive+t.arrive-last.arrive;if(arrive>t.arrive-60000)return;
  t.legs.forEach((leg,i)=>Object.assign(leg,moved[i]));t.arrive=arrive;t.leaveBy=moved[0].depart-t.walkIn*60000;t.live=moved.some(m=>m.live);}));
}
// Once you've stood at the boarding stop, the trip is yours: a fresh plan would forget that and send you back.
const atBoarding=()=>!!trip?.legs.some(l=>l.waited&&Date.now()-l.waited<900000);
async function runPlan(){
 if(!cities[city].engine)return;const job=++planJob,key=planKey(),c=city;planState='loading';
 if(!from){await needLocation();if(job!==planJob)return;if(!here()){if(screen==='routes'&&fromHere())return;planState='nowhere';if(screen==='routes')drawRoutes();return;}}
 const a=from?from.xy:here().xy;
 try{if(meters(a,to.xy)<25){result={now:Date.now(),fetched:Date.now(),trips:[],untimed:[],note:'You’re already there.',a};}
  else{const mix=mixes(c,a,to.xy),held=mix&&planned===key&&result?.trips.some(t=>t.bike),r=await planFor(c,a,to.xy);if(job!==planJob)return;if(!when){await fitTrips(c,a,r.trips,to.xy);if(job!==planJob)return;}await askWalks(a,[to.xy]);if(job!==planJob)return;let w=walkTrip(a,to.xy,r.now,sensible(r.trips));if(w&&by()){const leave=when-(w.arrive-w.leaveBy);w=leave>=Date.now()-60000?{...w,leaveBy:leave,arrive:when}:null;}if(r.tz&&c==='w')cities.w.tz=r.tz;const trips=sensible(w?[w,...r.trips]:r.trips);
   // The first list doesn't wait for the bikes. Later ones do, so those trips don't blink out and back.
   if(held){trips.push(...worthIt(await mix,trips));if(job!==planJob)return;}const got={...r,fetched:Date.now(),trips,a,city:c};
   // Same for the short-walk routes: a list that already has them doesn't lose them while it updates.
   const short=pref==='walk'&&fromService(got);if(short&&planned===key&&result?.walked){await shortFor(got);if(job!==planJob)return;}result=got;
   if(short&&!got.walked)shortFor(got).then(()=>showShort(got));
   if(mix&&!held)mix.then(l=>{const add=worthIt(l,got.trips);if(result!==got||!add.length)return;got.trips.push(...add);if(screen!=='routes')return;drawRoutes();if(how!=='transit')return;const best=ranked()[0];if(best&&signature(best)!==previewed)preview(best);});}
  planned=key;planState='ready';
 }catch{if(job!==planJob)return;planState=result?'ready':'error';}
 if(screen==='routes'&&how!=='transit'){drawRoutes();return;}
 if(screen==='routes'){drawRoutes();quickBike();if(!result)return;const best=ranked()[0],k=best?signature(best):'';if(k!==previewed)preview(best);}
 if((screen==='trip'||screen==='guide')&&trip&&!trip.bike&&!trip.hail&&!trip.rode&&!atBoarding()){const same=result?.trips.find(t=>signature(t)===signature(trip)),fresh=same||result?.trips.filter(t=>covers(trip,t)&&t.legs.every((l,i)=>l.from.name===trip.legs[i].from.name&&l.to.name===trip.legs[i].to.name)).sort((a,b)=>a.arrive-b.arrive)[0];if(fresh){fresh.drawn=trip.drawn;trip=fresh;}if(screen==='trip'){drawTrip(!fresh);if(fresh&&!same){previewed=signature(fresh);}}else drawGuide();}
}
// Shuttles and the Monorail come every few minutes without fixed times, so those trips move along with the clock.
function slide(t){
 if(!t.flex||when)return t;const d=Date.now()-t.leaveBy;if(d<=0)return t;t.leaveBy+=d;t.arrive+=d;for(const l of t.legs){l.depart+=d;l.arrive+=d;}return t;
}
// A line's first run has left and the list is a few minutes old: go on with its next one.
function onto(t){
 if(by()||!t.next?.length||canMake(t))return t;const i=t.next.findIndex(x=>canMake(x));if(i<0)return t;
 const n=t.next[i],l=t.legs[0].lines?.[0];n.next=t.next.slice(i+1);if(l)n.legs[0].lines=[{...l,times:l.times.filter(x=>x.at>=n.legs[0].depart)}];return n;
}
const running=t=>!t.flex||t.legs.every(l=>!l.every||l.depart<=l.until+60000);
const often=l=>l.loop?(l.opens>(when||Date.now())?'Opens '+clock(l.opens)+'. ':'')+'No timetable: cars leave as people arrive, until about '+clock(l.until):(l.opens>(when||Date.now())?'Starts '+clock(l.opens)+', then about every ':'About every ')+l.often+' min until '+clock(l.until);
// True when trip a already offers everything trip b does.
const covers=(a,b)=>!a.walkOnly&&!b.walkOnly&&a.legs.length===b.legs.length&&b.legs.every((l,i)=>{const k=a.legs[i];return !(l.long&&Math.abs(k.depart-l.depart)>60000)&&k.kind===l.kind&&(k.name===l.name||others(k).some(x=>x.name===l.name))&&meters(k.from.xy,l.from.xy)<(i?400:160)&&meters(k.to.xy,l.to.xy)<400;});
let moreRoutes=false;
function ranked(){
 if(!result)return [];const base=t=>by()?when-t.leaveBy:t.arrive-result.now,cost={best:t=>wet()?wetCost(t,base(t)):bestCost(t,base(t)),fast:base,walk:t=>Math.round(t.walk)*1e6+base(t)/1000,stops:t=>(t.walkOnly?1e4:t.stops)*1e6+base(t)/1000}[pref];
 const seen=new Set(),kept=[];const all=result.trips.map(slide).map(onto).filter(running).filter(t=>(canMake(t))&&(!by()||t.arrive<=when)).sort((a,b)=>cost(a)-cost(b)||a.arrive-b.arrive).filter(t=>{const k=t.walkOnly?'walk':t.legs.map(l=>l.name+l.toward+(l.long?l.depart:'')).join('>');if(seen.has(k)||kept.some(x=>covers(x,t)))return false;seen.add(k);kept.push(t);return true;});return withDirect(all,moreRoutes?24:8);
}
function shape(t){const end=to.xy,a=result.a;if(t.walkOnly)return [{walk:true,points:[a,end]}];
 const w=(i,points,x)=>{const k=t.walks?.[i];return {walk:true,points:k?.points||points,...(k?.way?{way:k.way,streets:k.way.streets}:{}),taxi:!!k?.taxi,...x};};
 const s=[w(0,[a,t.legs[0].from.xy],{on:t.legs[0]})];t.legs.forEach((l,i)=>{if(i)s.push(w(i,[t.legs[i-1].to.xy,l.from.xy],{off:t.legs[i-1],on:l}));s.push({color:l.color,points:l.line||l.stops.map(x=>x.xy),leg:l.way?l:null,dots:l.stops.map(x=>x.xy),ends:[l.from.name,l.to.name]});});s.push(w(t.legs.length,[t.legs.at(-1).to.xy,end],{off:t.legs.at(-1)}));return s;}
const underground=l=>l?.kind==='rail'&&(city==='tp'||/station/i.test((l.from?.name||'')+(l.to?.name||''))||/^BART/.test(l.name))&&!/^Caltrain/.test(l.name);
// Walks to and from a station go to a way in onto its platform, not to the timetable's pin, which can sit behind a
// fence. The ways in come from OpenStreetMap for every station that has them mapped (tools/ingest-platforms.mjs).
let waysIn=null;
const platformAt=async xy=>{waysIn||=fetch('/platforms-sf.json?v=1').then(r=>r.ok?r.json():Promise.reject()).catch(()=>{waysIn=null;return [];});return (await waysIn).find(([a,o])=>meters([a,o],xy)<8)?.[2];};
// The same ways in for walks looked up online, where the app has no street map of its own.
async function doorEnds(x,a,b){
 const near=async(xy,from)=>(await platformAt(xy))?.reduce((p,q)=>meters(q,from)<meters(p,from)?q:p)||xy;
 const start=x.off?.kind==='rail'?await near(a,b):a;return [start,x.on?.kind==='rail'?await near(b,start):b];
}
// Walks to and from stations use the street exit that makes the shortest walk.
async function realWalk(c,x){
 if(x.taxi)return null;
 const ride={start:!!x.off,end:!!x.on};
 if(c==='sf'){const [p,q]=[x.points[0],x.points.at(-1)],from=x.off?.kind==='rail'&&await platformAt(p),end=x.on?.kind==='rail'&&await platformAt(q);
  if(from||end){let a=p;if(from){const w=await walkPath(c,end?end[0]:q,from);a=from[w?w.which:0];}
   const w=await walkPath(c,a,end||q,ride);if(w){while(end&&w.steps.length>1&&w.steps.at(-1).meters<8)w.steps.pop();const t=end&&w.steps.at(-1);if(t&&w.steps.length>1&&/^Turn (left|right)$/.test(t.text))t.text+=' to the platform';return {...w,side:'',out:null,into:null,exits:[]};}}}
 if(cities[c].net){if(x.taxi)return null;const [a,b]=[x.points[0],x.points.at(-1)];if(meters(a,b)<20||!inside(a,'tp')||!inside(b,'tp'))return null;const w=await walkPath('tp',a,b,ride);return w&&{...w,out:null,into:null,exits:[]};}
 const [a,b]=[x.points[0],x.points.at(-1)],stations=mapStops.filter(s=>s.rail).map(s=>s.xy);if(underground(x.on)&&underground(x.off))return null;
 const near=async xy=>{const e=await exitsOf(c,xy,stations),n=e.filter(q=>q.number);return n.length>=2?n:e;};
 let start=a,out=null,into=null,ends=[b];
 if(underground(x.off)){const e=await near(a);if(e.length){const w=await walkPath(c,b,e.map(q=>q.xy));out=w?e[w.which]:null;if(out)start=out.xy;}}
 let e=[];if(underground(x.on)){e=await near(b);if(e.length)ends=e.map(q=>q.xy);}
 const w=await walkPath(c,start,ends,{start:ride.start&&!out,end:ride.end&&!e.length});if(!w)return null;if(e.length)into=e[w.which];return {...w,out,into,exits:e.length?e:out?[out]:[]};
}
let previewed='';
// Straight walking lines are swapped for street-following ones as soon as they're worked out.
const walks=new Map();
// Each walk is worked out once. Where the phone has no street map, it's looked up online, but only for a trip you open or a plain walk.
async function walkLine(c,x,online){
 const [a,b]=[x.points[0],x.points.at(-1)],m=meters(a,b),key=c+JSON.stringify([a,b].map(p=>p.map(v=>v.toFixed(5))))+(x.on?.kind||'')+(x.off?.kind||''),once=(k,make)=>{if(!walks.has(k)){if(walks.size>90)walks.clear();walks.set(k,make().catch(()=>{walks.delete(k);return null;}));}return walks.get(k);};
 const w=await once(key,()=>realWalk(c,x));
 // Changing trains happens inside the station, so there's no street to follow.
 if(w||!online||x.taxi||m<40||m>4000||x.on?.kind==='rail'&&x.off?.kind==='rail')return w;
 return once('online'+key,async()=>(await street('WALK',...await doorEnds(x,a,b),walkable(a)))?.way||null);
}
async function streetWalks(t){const c=city,s=shape(t),k=signature(t);await Promise.all([...s.filter(x=>x.leg).map(async x=>{x.points=await (x.leg.way.ids?sf:tp).traced(x.leg).catch(()=>null)||x.points;}),...s.filter(x=>x.walk&&(!x.way||x.way.online)).map(async x=>{const w=await walkLine(c,x,!x.way&&(screen==='trip'||t.walkOnly));if(w){x.points=w.points;x.streets=w.streets;x.way=w;}})]);if(c!==city||previewed!==k||!['routes','trip'].includes(screen))return;map.setRoute(s);if(screen==='trip'&&trip&&signature(trip)===k){trip.drawn=s;drawTrip();}}
function preview(t){previewed=t?signature(t):'';if(t)streetWalks(t);if(!t){map.setRoute(null);return;}const s=t.drawn||shape(t);map.setRoute(s);if(follow==='off')map.fit(s.flatMap(x=>x.points));}
const onTime=t=>{const at=to.event?.at;if(!at)return null;const m=Math.floor((at-t.arrive)/60000);return el('span',m<0?'tardy':'early',m<0?mins(-m)+' late':m<1?'Just on time':mins(m)+' early');};
// The moment a clock time happens on a day in this city.
function momentAt(date,min,parts){let t=Date.parse(date+'T00:00:00Z')+min*60000;for(let i=0;i<3;i++){const p=parts(t);t+=Date.parse(date+'T00:00:00Z')+min*60000-Date.UTC(p.year,p.month-1,p.day,+p.hour||0,+p.minute||0);}return t;}
function pickTime(){
 const m=$('menu'),x=button('round',()=>m.close(),icon('close')),input=el('input','time');x.setAttribute('aria-label','Close');input.type='time';let arriving=by();
 const parts=t=>Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:cities[city].tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date(t)).map(p=>[p.type,+p.value||p.value])),pad=n=>String(+n||0).padStart(2,'0');
 const p=parts(when||Date.now());input.value=pad(p.hour)+':'+pad(p.minute);
 // Where there's a timetable for every weekday, or routes come from online, you can also plan up to a month ahead.
 const ymd=q=>q.year+'-'+pad(q.month)+'-'+pad(q.day),date=net()||city==='sf'||city==='tp'?el('input','time'):null;if(date){date.type='date';date.setAttribute('aria-label','Day');date.value=ymd(p);date.min=ymd(parts(Date.now()));date.max=ymd(parts(Date.now()+30*864e5));}
 const set=t=>{when=t;arriveBy=arriving;result=null;m.close();$('sheet').focus?.();drawRoutes();runPlan();},quick=el('div','acts');for(const n of [15,30,60])quick.append(button('second',()=>set(Math.ceil((Date.now()+n*60000)/60000)*60000),'In '+mins(n)));
 const title=el('strong',''),kind=el('div','acts'),kinds=[[false,'Leave at'],[true,'Arrive by']].map(([v,name])=>button('chip',()=>{arriving=v;show();},name));kind.append(...kinds);
 const show=()=>{title.textContent=arriving?'When do you arrive?':'When are you leaving?';input.setAttribute('aria-label',arriving?'Arrive by':'Leave at');kinds.forEach((k,i)=>k.setAttribute('aria-pressed',String(!!i===arriving)));quick.hidden=arriving;};
 m.replaceChildren(...[el('div','bar',el('div','bar-text',title),x),kind,quick,date,input,el('div','acts',button('primary',()=>{const [h,mi]=input.value.split(':').map(Number);if(!Number.isFinite(h))return;const n=parts(Date.now());if(date&&date.value&&date.value!==ymd(n)){set(momentAt(date.value,h*60+mi,parts));return;}let d=(h*60+mi)-((+n.hour||0)*60+(+n.minute||0));if(d<0)d+=1440;set(d===0&&!arriving?null:Math.floor(Date.now()/60000)*60000+d*60000);},'Set time'),button('second',()=>{arriving=false;set(null);},'Leave now')),note(date?(city==='w'?'Local time at the starting point.':cities[city].name+' time.')+(city==='lv'&&ces.on(Date.now())?' Pick January 5–9 to see the CES shuttles.':''):'Times are for the next 24 hours in '+cities[city].name+'.')].filter(Boolean));show();
 m.onclick=e=>{if(e.target===m)m.close();};m.showModal();
}
function strip(t){const s=el('span','strip');const add=n=>{if(s.childNodes.length)s.append(icon('next','sep'));s.append(n);};const w=m=>el('span','foot',icon('walk'),String(Math.max(1,Math.round(m))));
 if(t.walkOnly)add(el('span','foot',icon('walk'),'Walk'));else{const cab=m=>el('span','foot',(t.hail?'Uber ':'Taxi ')+Math.max(1,Math.round(m)));if(t.taxiIn)add(cab(t.taxiIn));else if(t.walkIn>=1)add(w(t.walkIn));t.legs.forEach((l,i)=>{const m=t.between?.[i]??t.transferWalk;if(i&&m>=1)add(w(m));add(l.kind==='bike'?rideChip(l):tapLine(rideChip(l),i));});if(t.taxiOut)add(cab(t.taxiOut));else if(t.walkOut>=1)add(w(t.walkOut));}return s;}
function alsoLine(t){const l=t.legs[0];if(!l?.lines)return null;const next=(by()?upcoming(l).reverse():upcoming(l)).filter(x=>(Math.abs(x.at-l.depart)>20000||x.name!==l.name)&&(!by()||x.at<=l.depart+when-t.arrive)).slice(0,3);const n=others(l).length;return next.length?el('span','also',(n?n+1+(l.kind==='bus'?' buses':' lines')+' do this ride. ':'')+'Also '+next.map(x=>x.name+(minutesTo(x.at)>90?' at '+clock(x.at):' in '+Math.max(1,minutesTo(x.at))+' min')).join(', ')):null;}
const taiwanTrip=()=>result?.a&&globe.taiwan(result.a)&&globe.taiwan(to.xy);
// Taipei, after the last train: say why no route uses the MRT.
function noMrt(list){if(city!=='tp'||!modes.has('metro')||by()||[...list,...result.untimed].some(t=>t.legs.some(l=>l.kind==='rail')))return null;
 const why=smallHours(when||Date.now());return why&&el('span','last-mrt wide'+(why==='closed'?' urgent':''),why==='closed'?'No MRT train for this trip now. It stops around midnight and starts again about 6 AM.':'The MRT runs all night for New Year’s Eve, but this app can’t time trains after hours.');}
// Taipei: say when the last MRT for a trip is near, or has gone.
function lastMrt(t){
 const slack=city==='tp'?lastSlack(t):null;if(slack===null||slack>90*6e4||!t.leaveBy)return null;
 const by=t.leaveBy+slack;return el('span','last-mrt'+(slack<0||by-Date.now()<12e5?' urgent':''),slack<0?'The last MRT for this trip has left':'Last MRT for this trip: leave by '+clock(by));
}
// ---------- Uber and transit together, in the Bay Area ----------
const hailOn=()=>store.get('hail')!==false;
const UBER_NOTE='Uber prices are our estimate from rates other sites publish, not from Uber: no surge, bridge tolls or extra fees. Uber shows the real price before you book.';
const money=n=>'$'+(Number.isInteger(n)?n:n.toFixed(2));
const hailCost=h=>'Uber about $'+h.price.low+'–'+h.price.high+(h.paid?' + '+h.paid.parts.map(p=>p.who+' '+money(p.cost)).join(' + ')+' = about $'+Math.round(h.low)+'–'+Math.round(h.high)+'.':'. The transit fare for this one isn’t known here.');
let uberMix=null;
const hailKey=()=>JSON.stringify([from?.xy||'me',to?.xy,when,arriveBy]);
const hailFits=()=>city==='sf'&&!!to&&!!result?.a&&meters(result.a,to.xy)>4000&&apps.services('sf',result.a,to.xy).uber&&local(to.xy)==='sf';
// This site's own driving-time relay first, so the free trip service isn't asked for every ride.
const hailDrive=async(a,b)=>{// For a later time, today's traffic is the estimate: asking the trip service for a dozen rides gets turned away.
 const live=await liveDrive(a,b);if(live)return {minutes:live.minutes,meters:live.meters,points:[a,b]};
 const r=await street('CAR',a,b);return r&&{minutes:driveTime(r.minutes,r.meters)?.[1]||r.minutes,meters:r.meters,points:r.points};};
function askHail(){
 const key=hailKey();if(uberMix?.key===key&&Date.now()-uberMix.at<300000&&!(uberMix.done&&[uberMix.data?.cheapest,uberMix.data?.fastest].some(t=>t&&!catchable(t))))return;
 const job=uberMix={key,at:Date.now(),data:uberMix?.key===key?uberMix.data:null,done:false},a=result.a,b=to.xy,target=by()?when:null,now=target?Date.now():Math.max(when||0,Date.now());
 sf.railStations().then(stations=>hail.options({a,b,now,target,stations,drive:hailDrive,plan:async(x,y,at,wide,due)=>{const m=new Set(['bus','metro']),ask=t=>sf.plan(x,y,m,t).then(r=>r.trips).catch(()=>[]);
  const own=due?await latest(ask,due,at):await ask(at);return own.length||!wide?own:(await(due?bay.planBy(x,y,m,due):bay.plan(x,y,m,at))).trips.filter(t=>!due||t.arrive<=due);},names:[from?.label||'Your location',to.label]})).catch(()=>null)
  .then(data=>{if(uberMix!==job)return;job.data=data;job.done=true;if(screen==='routes'&&how==='transit')drawRoutes();});
}
function hailSection(){
 if(!hailOn()||!hailFits())return [];askHail();
 // A pick whose train can no longer be made is never shown; it's being worked out again.
 const live=t=>t&&catchable(t)?t:null,got=uberMix.data,d=got&&(uberMix.done||live(got.cheapest)||live(got.fastest))?{...got,cheapest:live(got.cheapest),fastest:live(got.fastest)}:null,box=el('section','rides',el('h2','','Uber + transit'));
 if(!d){box.append(note(uberMix.done?'Uber and transit routes couldn’t be worked out just now.':'Comparing Uber and transit… this can take half a minute.'));if(uberMix.done)box.append(button('second wide',()=>{uberMix=null;drawRoutes();},'Try again'));return [box];}
 const card=(t,title)=>{const h=t.hail;return button('option',()=>{trip=t;go('trip');},el('span','option-head',strip(t),el('strong','big',mins(duration(t)))),el('span','option-sub',el('span','',title+(h.paid?' · about $'+Math.round(h.low)+'–'+Math.round(h.high):'')),el('span','',clock(Math.max(t.leaveBy,Date.now()))+' – '+clock(t.arrive))),el('span','also',(h.start?'Uber to '+h.hub+', then ride. ':'Ride, then Uber from '+h.hub+'. ')+hailCost(h)));};
 const same=d.cheapest&&d.fastest&&signature(d.cheapest)===signature(d.fastest)&&d.cheapest.hail.hub===d.fastest.hail.hub;
 if(same)box.append(card(d.fastest,'Cheapest and fastest'));else{if(d.cheapest)box.append(card(d.cheapest,'Cheapest'));if(d.fastest)box.append(card(d.fastest,by()?'Fastest, leave latest':'Fastest, arrives first'));}
 if(!d.cheapest&&!d.fastest)box.append(by()?el('p','note','No train gets you there by '+stamp(when)+' (or only hours early). Take an Uber all the way.'):d.first?el('p','note','No train soon after '+(when?stamp(when):'now')+'. The first Uber + train trip starts '+stamp(d.first.leaveBy)+' and arrives '+stamp(d.first.arrive)+'. To get there sooner, take an Uber all the way.'):el('p','note','No Uber + train trip starts soon after '+(when?stamp(when):'now')+'. Take an Uber all the way.'));
 const own=ranked().filter(t=>!t.walkOnly&&t.legs?.length).sort((x,y)=>by()?y.leaveBy-x.leaveBy:x.arrive-y.arrive)[0],paid=own&&hail.fare(own.legs,d.fares);
 box.append(note('To compare: Uber all the way is about $'+d.uber.price.low+'–'+d.uber.price.high+' and '+mins(d.uber.minutes)+(by()?' (leave by '+stamp(when-d.uber.minutes*60000)+')':'')+'.'+(own?' Transit alone'+(paid?' is '+money(paid.total)+' and':' takes')+' '+mins(duration(own))+'.':'')),note(UBER_NOTE));
 return [box];
}
function drawRoutes(){
 if(how!=='transit'){drawDirect();return;}
 const out=[wayTabs()],chips=el('div','quick prefs');chips.append(button('chip',pickTime,icon('clock'),when?(by()?'Arrive by ':'Leave ')+stamp(when):'Leave now'));chips.setAttribute('role','group');chips.setAttribute('aria-label','Sort routes');
 for(const [k,name] of [['best','Best'],['fast','Fastest'],['walk','Less walking'],['stops','Fewer stops']]){const b=button('chip',()=>{pref=k;const got=result;if(k==='walk'&&fromService(got)&&!got.walked)shortFor(got).then(()=>showShort(got));drawRoutes();preview(ranked()[0]);},name);b.setAttribute('aria-pressed',String(pref===k));chips.append(b);}
 chips.append(el('span','gap'));if(by()&&to.event&&result&&planned===planKey()&&ranked()[0])out.push(el('p','leave','Leave by '+stamp(ranked()[0].leaveBy)+' to arrive on time'));if(to.event)out.push(el('div','event',icon('calendar'),el('span','clip',(to.event.title||'Calendar event')+(to.event.at?' at '+clock(to.event.at):''))));for(const [k,name] of [['bus','Bus'],['metro',cities[city].rail]]){const b=button('chip',()=>{if(modes.has(k)&&modes.size===1){toast('Keep at least one kind of transit on');return;}modes.has(k)?modes.delete(k):modes.add(k);result=null;drawRoutes();runPlan();},icon(k==='bus'?'bus':'rail'),name);b.setAttribute('aria-pressed',String(modes.has(k)));chips.append(b);}
 if(city==='tp'&&bikeCity()){const b=button('chip',()=>{store.put('bikes',!bikesOn());result=null;drawRoutes();runPlan();},icon('bike'),'YouBike');b.setAttribute('aria-pressed',String(bikesOn()));chips.append(b);}
 if(city==='lv'&&ces.showDay(when||Date.now())>=5){const b=button('chip',()=>{store.put('shuttles',!shuttlesOn());vegas.useShuttles(shuttlesOn());result=null;drawRoutes();runPlan();},icon('bus'),'CES shuttles');b.setAttribute('aria-pressed',String(shuttlesOn()));chips.append(b);}
 if(city==='sf'){const b=button('chip',()=>{store.put('hail',!hailOn());uberMix=null;drawRoutes();},icon('car'),'Uber + transit');b.setAttribute('aria-pressed',String(hailOn()));chips.append(b);}
 out.push(chips);const list=ranked(),gone=noSignal();if(gone)out.push(gone);loadRain();{const flag=homeFlag();if(flag)out.push(flag);}
 if(wet()&&pref!=='walk'&&list.length)out.push(button('rain-note act',()=>{pref='walk';const got=result;if(fromService(got)&&!got.walked)shortFor(got).then(()=>showShort(got));drawRoutes();preview(ranked()[0]);},el('strong','',wet().from?'Rain from about '+clock(wet().from):'Raining now'),el('span','','Show less walking')));
 if(!when&&list[0]&&!list[0].walkOnly&&planState!=='nowhere'&&result){const wait=minutesTo(list[0].leaveBy),a=from?.xy||here()?.xy,walk=a&&walkMinutes(a,to.xy);
  if(wait>=LONG_WAIT)out.push(el('div','ask rescue',el('p','','Long wait: the best way leaves in '+mins(wait)+'.'),walk&&walk<=Math.min(45,wait+duration(list[0])+5)?button('second wide',()=>openWay('walk'),icon('walk'),'Walk '+mins(walk)):null,a&&apps.services(local(a),a,to.xy).uber?button('second wide',()=>openWay('car'),icon('car'),'Taxi and ride apps'):null));}
 if(planState==='nowhere')out.push(el('div','ask',el('p','',geoMessage()),button('primary',()=>editEnd('from'),'Choose a starting point')));
 else if(planState==='error')out.push(el('div','ask',el('p','','Routes couldn’t load. Check your connection.'),button('primary',()=>{runPlan();drawRoutes();},'Try again')));
 else if(!result)out.push(el('p','note',from||here()?'Finding routes…':'Finding your location…'),skeleton());
 else{
  out.push(...hailSection());
  {const n=noMrt(list);if(n)out.push(n);}
  list.forEach((t,i)=>{const mode=t.walkOnly?`About ${distance(t.meters)}`:t.legs[0].kind==='bike'?(rack(t.legs[0].from.id,'bikes')||'YouBike')+' at '+t.legs[0].from.name:'From '+t.legs[0].from.name;
   const c=button('option'+(i?'':' top'),e=>{const chip=e.target.closest?.('[data-leg]');if(chip){openTimes(t,+chip.dataset.leg);return;}trip=t;go('trip');},el('span','option-head',strip(t),el('strong','big',mins(duration(t)))),el('span','option-sub',el('span','',(t.flex?'About ':'')+clock(Math.max(t.leaveBy,result.now,Date.now()))+' – '+clock(t.arrive)),el('span','',mode)),el('span','leave',leaveText(t),t.walkOnly||t.legs[0].kind==='bike'?null:liveTag(!!(t.legs[0].live??t.live)),onTime(t)),lastMrt(t),t.flex?el('span','also',often(t.legs[0])):alsoLine(t));
   c.setAttribute('aria-label',(t.walkOnly?'Walk':t.legs.map(l=>l.name).join(', then '))+', '+mins(duration(t))+', arrive '+clock(t.arrive)+', '+leaveText(t));out.push(c);});
  if(pref==='walk'&&result.short&&!result.walked)out.push(note('Looking for routes with less walking…'));
  const ride=bikeOption();if(ride)out.splice(out.length-Math.max(0,list.length-2),0,ride);
  if(result.note)out.push(note(result.note));if(to.door&&result.trips.length)out.push(note('Trips to this airport end at '+to.door+'. Check which terminal your flight uses.'));
  const lax=result.trips.length&&laxStation(to.xy);if(lax)out.push(note('A free shuttle connects the LAX/Metro Transit Center with every terminal. It isn’t part of these trips.'),button('second wide',()=>{to={...lax};result=null;map.setPin(to.xy);go('routes',true);},'Show trips to the transit center'));
  if(city==='tp'&&(airportArea(to.xy)||airportArea(result.a)))out.push(link('Timetable',airportTimetable,'second wide'),link('Compare in Google Maps',mapsCoords(to.xy,result.a),'second wide'));
  const rider=from?.xy||here()?.xy;if(rider&&apps.services(local(rider),rider,to.xy).uber)out.push(button('second wide',()=>openWay('car'),icon('car'),'Taxi and ride apps'));
  if(list.length===8&&!moreRoutes)out.push(button('second wide',()=>{moreRoutes=true;drawRoutes();},'Show more routes'));
  if(!list.length&&!/already there/.test(result.note))out.push(by()?note('No trip gets there by then. Try a later time.'):note(result.untimed.length?'No route has a time right now. These lines go there:':net()?'No transit route found. This area may not be covered yet. Try the Drive tab.':'No transit route found in the next hour or two. This app covers trips with up to one transfer.'));
  if(!list.some(t=>!t.walkOnly))for(const t of result.untimed)out.push(el('div','option plain',el('span','option-head',strip(t),el('small','',t.tooSoon?'Leaving too soon to catch':'No time available')),el('span','option-sub',el('span','','From '+t.legs[0].from.name+' to '+t.legs.at(-1).to.name))));
  if(result.wide)out.push(credit());
  if(net()){out.push(credit());if(taiwanTrip())out.push(link('HSR timetable and tickets','https://en.thsrc.com.tw/','second wide'));out.push(link('Compare in Google Maps','https://www.google.com/maps/dir/?api=1&travelmode=transit&destination='+to.xy.map(v=>v.toFixed(6)).join('%2C')+(from?'&origin='+from.xy.map(v=>v.toFixed(6)).join('%2C'):''),'second wide'));}
  else if(!result.wide)out.push(note(city==='sf'?'Muni, BART and Caltrain times are from the published timetable. Walking times are estimates.':city==='tc'?'“Live” uses TDX bus predictions. Other bus times are estimates and MRT times follow its usual frequency. Walking times are estimates.'+(list.some(t=>t.bike)?' Bike and dock counts are live from YouBike.':''):'“Live” uses Taipei’s bus predictions; MRT times are from the timetable. Ride and walking times are estimates.'+(list.some(t=>t.bike)?' Bike and dock counts are live from YouBike.':'')));
  if(!net()&&to)out.push(googleTrip());
  if(to&&!to.stop)out.push(button('second wide',()=>{fixing={...to,end:true};go('pick');},icon('map'),'Destination pin wrong? Move it'));
 }
 fill(...out);
}

// ---------- walking, cycling or driving the whole way ----------
// YouBike is all over Taiwan. Elsewhere the ride is on your own bike.
const bikeCity=()=>{const a=from?.xy||here()?.xy;return !!to&&globe.taiwan(to.xy)&&(!a||globe.taiwan(a));};
const wayName=h=>({transit:'Transit',bike:bikeCity()?'YouBike':'Bike',walk:'Walk',car:'Drive'})[h];
const directKey=h=>JSON.stringify([h,from?.xy||'me',to?.xy]);
const directNow=h=>direct[h]?.key===directKey(h)?direct[h]:null;
function wayTabs(){
 const box=el('div','ways');box.setAttribute('role','group');box.setAttribute('aria-label','How to get there');
 for(const h of ['transit','bike','walk','car']){if(h==='transit'&&!cities[city].engine)continue;const best=h==='transit'&&result&&planned===planKey()?ranked()[0]:null,data=directNow(h)?.data,plain=data?.minutes,min=best?duration(best):h==='car'&&plain?liveNow(data)?.minutes||driveTime(plain,data.meters)?.[1]||plain:plain,b=button('way-tab',()=>openWay(h),icon(h==='transit'?'rail':h),el('span','',wayName(h)),el('small','',min?mins(min)+(h==='car'&&!slower[city]&&!liveNow(data)?'+':''):'·'));b.setAttribute('aria-pressed',String(how===h));if(!min)b.lastChild.setAttribute('aria-hidden','true');box.append(b);}
 return box;
}
function openWay(h){
 const same=h===how;how=h;if(!same)$('body').scrollTop=0;if(h==='transit'){const ready=result&&planned===planKey();drawRoutes();if(ready&&!same){const best=ranked()[0];preview(best);}if(!ready||same||Date.now()-result.fetched>fresh())runPlan();return;}
 previewed='';map.setRoute(null);loadDirect();
}
async function loadDirect(force=false){
 const h=how,key=directKey(h),old=directNow(h);if(old?.data&&!force&&Date.now()-old.at<(h==='car'?120000:600000)||old?.state==='loading'){drawRoutes();if(old.data)showDirect();return;}
 const d=direct[h]={key,state:'loading',at:Date.now(),data:force?old?.data:null};drawRoutes();
 if(!from){await needLocation();if(direct[h]!==d)return;if(!here()){if(screen==='routes'&&how===h&&fromHere())return;d.state='nowhere';}}
 const a=from?from.xy:here()?.xy;if(d.state!=='nowhere')try{d.data=meters(a,to.xy)<25?null:h==='bike'?await bikeRoute(a,to.xy):await streetRoute(h,a,to.xy);d.state=d.data?'ready':'none';}catch{d.state='error';}
 if(direct[h]!==d||screen!=='routes'||how!==h||key!==directKey(h))return;drawRoutes();showDirect();
 if(h!=='car'||!d.data||by())return;const data=d.data,live=await liveDrive(a,to.xy);if(!live)return;data.live=live;
 if(direct[h]===d&&screen==='routes'&&how===h&&key===directKey(h))drawRoutes();
}
const mapOf=(a,b)=>{const c=walkable(a);return c&&inside(b,c)?c:null;};
const limit={walk:30000,bike:60000,car:600000};
async function streetRoute(h,a,b){
 if(meters(a,b)>limit[h])return null;let r=null;if(h==='walk'){const c=mapOf(a,b),w=c&&await walkPath(c,a,b).catch(()=>null);if(w)r={way:w,meters:w.meters,minutes:Math.max(1,Math.ceil(w.meters/74))};}
 r||=await street({walk:'WALK',bike:'BIKE',car:'CAR'}[h],a,b,walkable(a));return r&&{minutes:r.minutes,meters:r.meters,...(r.short?{why:'No road reaches the exact spot, so this drive ends on the closest street, about '+metric(r.short)+' from the pin.'}:{}),legs:[{mode:h,a,b,way:r.way,meters:r.meters,minutes:r.minutes,name:to.label}]};
}
async function bikeRoute(a,b){
 if(!bikeCity())return streetRoute('bike',a,b);
 const p=await bikes.best(a,b);if(!p){const own=await streetRoute('bike',a,b);return own&&{...own,why:'No YouBike works for this trip: there’s no bike near the start or no empty dock near the end. This is the ride on your own bike.'};}
 const foot=async(x,y)=>{const c=mapOf(x,y),w=c&&await walkPath(c,x,y).catch(()=>null),m=w?.meters??meters(x,y)*1.24;return {mode:'walk',a:x,b:y,way:w||null,meters:m,minutes:Math.max(1,Math.ceil(m/74))};};
 const [go,ride,out]=await Promise.all([foot(a,p.from.xy),street('BIKE',p.from.xy,p.to.xy,walkable(a)),foot(p.to.xy,b)]);if(!ride)return null;
 return {you:{from:p.from.id,to:p.to.id},...(bikes.area(p.from.id)!==bikes.area(p.to.id)?{why:'These two stations are in different YouBike areas. Check the YouBike app for the rules and any extra fee before you ride.'}:{}),minutes:go.minutes+ride.minutes+2+out.minutes,meters:go.meters+ride.meters+out.meters,legs:[{...go,name:p.from.name,station:p.from.id,need:'bikes'},{mode:'bike',a:p.from.xy,b:p.to.xy,way:ride.way,meters:ride.meters,minutes:ride.minutes,name:p.to.name,station:p.to.id,need:'docks'},{...out,name:to.label}]};
}
const wayColor={bike:'#e07a00',car:'#2f62d9'};
function showDirect(){
 const d=directNow(how)?.data;if(!d){map.setRoute(null);return;}const s=d.legs.map(l=>{const points=l.way?.points||[l.a,l.b];return l.mode==='walk'?{walk:true,points}:{points,color:wayColor[l.mode],dots:[],ends:['','']};});
 map.setRoute(s);if(follow==='off')map.fit(s.flatMap(x=>x.points));
}
const plural=(n,w)=>n+' '+w+(n===1?'':'s');
const rack=(id,need)=>{const s=bikes.current(id);return s?need==='docks'?plural(s.docks,'empty dock'):plural(s.bikes,'bike')+' ready'+(s.electric?s.electric===s.bikes?', all electric':', '+s.electric+' electric':''):'';};
const bikeCredit=()=>note('Bike and dock counts are live from YouBike and can change before you arrive.');
// Counts are refreshed once a minute. If a station has run out, the route is worked out again.
async function freshBikes(){
 const d=directNow('bike');const ids=d?.data?.you&&Object.values(d.data.you);if(how!=='bike'||!ids||!bikes.isOld(ids))return;await bikes.refresh(ids).catch(()=>{});if(screen!=='routes'||how!=='bike'||directNow('bike')!==d)return;
 const {from:s,to:t}=d.data.you;if(!bikes.isOld(ids)&&(!(bikes.current(s)?.bikes>0)||!(bikes.current(t)?.docks>0)))loadDirect(true);else drawRoutes();
}
function openLeg(i,replace=false){
 const d=directNow(how)?.data,l=d?.legs[i];if(!l)return;if(guide)closeGuide();
 guide={n:-1,mode:l.mode,rate:l.meters/(l.mode==='car'?liveNow(d)?.minutes||driveTime(l.minutes,l.meters)?.[1]||l.minutes:l.minutes),seg:{points:[l.a,l.b]},way:l.way||null,on:null,off:null,end:l.b,start:l.a,name:l.name,kind:'place',fromHere:!i&&!from,sign:l.station?bikes.current(l.station)?.sign||'':'',follow:false,leg:i,legs:d.legs.length,station:l.station||null,need:l.need};go('guide',replace);
}
// The router drives far too fast through cities: 52 km/h on average in Taipei, where TomTom's 2025 index measured 20.5.
// So its time is stretched, first for a quiet road and then for average traffic, using TomTom's average speed and congestion for each city.
// Only the first 25 minutes or so count as city driving; the rest of a long drive is on the freeway.
// In California a route that's fast on average is mostly freeway, so it's stretched less: fully at 40 km/h, not at all at 100.
const slower={tp:[1.65,2.5],sf:[1.27,1.9],la:[1.03,1.65],lv:[1,1.34]};
const driveTime=(m,meters)=>{const f=slower[city];if(!f)return null;const k=(city==='sf'||city==='la')&&meters?Math.min(1,Math.max(0,(100-meters/m*.06)/60)):1;return f.map((x,i)=>Math.max(1+i,Math.round(m+Math.min(m,25)*(x-1)*k)));};
// Driving time with today's traffic, through this site's relay to TomTom. Without it the estimate above is shown.
async function liveDrive(a,b){
 try{const r=await fetch('/api/drive',{method:'POST',body:a.concat(b).map(v=>v.toFixed(5)).join(','),signal:AbortSignal.timeout(9000)});if(!r.ok)return null;const x=await r.json();
  return x.seconds>0?{minutes:Math.max(1,Math.round(x.seconds/60)),meters:x.meters,at:Date.now()}:null;}catch{return null;}
}
// Live traffic is only for leaving now, and only while it's fresh.
const liveNow=d=>d?.live&&!by()&&(!when||Math.abs(when-Date.now())<600000)&&Date.now()-d.live.at<600000?d.live:null;
// Taxi and ride apps for the same start and destination. Prices show in each company's own app.
const apple=/iPhone|iPad|Macintosh/.test(navigator.userAgent),android=/Android/.test(navigator.userAgent);
function rideApps(d){
 const a=from?.xy||here()?.xy;if(!a||!to)return null;
 const on=apps.services(local(a),a,to.xy),taxi=d&&apps.sfTaxi(a,to.xy,d.meters,Math.max(0,(liveNow(d)?.minutes||driveTime(d.minutes,d.meters)?.[1]||d.minutes)-d.minutes));
 if(!on.uber&&!on.lyft&&!on.waymo&&!taxi)return null;
 const box=el('section','rides',el('h2','','Taxi and ride apps')),open=(text,href)=>link(text,href,'second wide');
 // For apps whose link can't take a trip: the destination goes on the clipboard, ready to paste.
 const copyTo=(button,done)=>{const near=(to.sub||'').split(' · ').pop().replace(/^near /,''),where=/^(Dropped pin|Home|Hotel|Office)$/.test(to.label)?to.xy.map(v=>v.toFixed(6)).join(', '):[to.label,near,local(to.xy)?cities[local(to.xy)].name:''].filter(Boolean).join(', ');
  button.onclick=()=>{navigator.clipboard?.writeText(where).then(()=>toast(done)).catch(()=>{});};};
 if(taxi)box.append(el('div','taxi',el('span','','SF taxi meter estimate'),el('strong','',taxi.low===taxi.high?'$'+taxi.low:'$'+taxi.low+'–$'+taxi.high)),
  note('Our estimate from the city’s meter rates, not a quote. Bridge tolls and tip are extra.'+(taxi.airport?' Includes the $6 SFO pickup fee.':'')+(taxi.far?' Includes the 150% rate for long trips out of town.':'')),el('p','note',link('SF taxi rates',apps.taxiRates)));
 if(on.uber)box.append(open('Open in Uber',apps.uberLink(a,to.xy,from?.label||'Pickup',to.label)));
 if(on.lyft){const l=open('Open in Lyft',apps.lyftLink(a,to.xy,android));if(android)l.removeAttribute('target');box.append(l);}
 if(on.uber||on.lyft)box.append(note('The trip is filled in, and the price shows in their app.'));
 if(on.waymo){const w=open('Open Waymo',apps.storeLink('waymo',apple));copyTo(w,'Destination copied. Paste it in Waymo.');box.append(w,note('Waymo’s link can’t fill in the trip, so your destination is copied for you to paste. Waymo covers only parts of this area.'));}
 if(on.obi){const app=apps.obiLink(android),o=open('Compare prices in Obi',app||apps.storeLink('obi',apple));
  if(app){o.removeAttribute('target');copyTo(o,'Destination copied. Paste it in Obi.');}
  box.append(o,note(app?'Obi is a separate free app that shows prices side by side. Its link can’t fill in the trip, so your destination is copied for you to paste.':'Obi is a separate free app that shows prices side by side. Enter the trip there.'));}
 return box;
}
function drawDirect(){
 const out=[wayTabs()],s=directNow(how),d=s?.data;
 if(s?.state==='nowhere')out.push(el('div','ask',el('p','',geoMessage()),button('primary',()=>editEnd('from'),'Choose a starting point')));
 else if(s?.state==='error'&&!d)out.push(el('div','ask',el('p','',how==='bike'&&bikeCity()?'YouBike or the route couldn’t load. Check your connection.':'The route couldn’t load. Check your connection.'),button('primary',()=>loadDirect(true),'Try again')));
 else if(s?.state==='none')out.push(note(to&&meters(from?.xy||here()?.xy||to.xy,to.xy)<25?'You’re already there.':how==='car'?'No driving route found.':'That’s too far, or there’s no route for this.'));
 else if(!d)out.push(el('p','note','Working out the route…'),skeleton());
 else{
  const live=how==='car'?liveNow(d):null,span=how==='car'&&!live?driveTime(d.minutes,d.meters):null,takes=live?.minutes||d.minutes,at=Math.max((by()?when-(span?span[1]:takes)*60000:when)||0,Date.now()),go=el('div','go',el('strong','',span?span[1]<60?span[0]+'–'+span[1]+' min':mins(span[0])+' – '+mins(span[1]):(how==='car'&&!live?'At least ':'')+mins(takes)),el('span','',metric(live?.meters||d.meters)+(span?' · arrive '+clock(at+span[0]*60000)+' to '+clock(at+span[1]*60000):(how==='car'&&!live?' · arrive after ':' · arrive about ')+clock(at+takes*60000))));if(live)go.append(el('span','','Live traffic from TomTom'));
  go.append(button('find-go',()=>openLeg(0),icon(d.you?'walk':how),d.you?'Start: walk to the bikes':how==='car'?'Start driving':how==='bike'?'Start riding':'Start walking'));if(by())out.push(el('p','leave','Leave by '+stamp(at)+(to.event?' to arrive on time':'')));out.push(go);if(how==='car'){const r=rideApps(d);if(r)out.push(r);}
  if(to.event?.at)out.push(el('p','leave',onTime({arrive:at+takes*60000})));
  if(d.why)out.push(note(d.why));
  if(d.you){const list=el('ol','steps'),step=(kind,title,...more)=>{const li=el('li',kind,el('span','when',''),el('i','node'),el('div','what',el('strong','',title),...more));list.append(li);return li;},[a,b,c]=d.legs,low=(id,need)=>{const x=bikes.current(id),n=need==='docks'?x?.docks:x?.bikes;return el('span','rack'+(n<3?' low':''),rack(id,need));};
   step('point',from?from.label:hereLabel());step('walk','Walk '+a.minutes+' min',el('small','','to YouBike '+a.name),low(a.station,'bikes'),button('second find',()=>openLeg(0),icon('map'),'Find the bikes'));
   step('ride','Ride '+b.minutes+' min',el('small','',metric(b.meters)+' to YouBike '+b.name),low(b.station,'docks'),button('second find',()=>openLeg(1),icon('bike'),'Ride directions')).style.setProperty('--line',wayColor.bike);
   step('off','Return the bike at '+b.name).style.setProperty('--line',wayColor.bike);step('walk','Walk '+c.minutes+' min',el('small','','to '+to.label),button('second find',()=>openLeg(2),icon('map'),'Show the way'));step('point end',to.label);out.push(list,bikeCredit());
  }else{const w=d.legs[0].way,list=el('ol','turns');for(const x of w.steps)list.append(el('li','',icon(x.icon),el('span','',x.text),el('small','',metric(x.meters))));list.append(el('li','last',icon('flag'),el('span','',to.label+(w.side?' on your '+w.side:''))));out.push(list);}
  if(how==='car')out.push(link('Check live traffic in Google Maps','https://www.google.com/maps/dir/?api=1&travelmode=driving&destination='+to.xy.map(v=>v.toFixed(6)).join('%2C')+(from?'&origin='+from.xy.map(v=>v.toFixed(6)).join('%2C'):''),'second wide'),note(live?'Time includes live traffic from TomTom, for its fastest route right now. The line and turns shown here may differ. Obey road signs; mapped turns can be out of date.':(span?'The first time is for quiet roads, the second for average traffic. Rush hour can take longer. ':'')+'This app has no live traffic, so allow extra time in the city. Obey road signs; mapped turns can be out of date.'));
  out.push(el('p','note','Streets from OpenStreetMap, routes from ',link('Transitous and its sources','https://transitous.org/sources/'),'.'));
 }
 fill(...out);
}
// Stations around you, with what's in the racks right now.
async function nearbyBikes(){
 const m=$('menu'),x=button('round',()=>m.close(),icon('close')),box=el('div','near',skeleton());x.setAttribute('aria-label','Close');
 m.replaceChildren(el('div','bar',el('div','bar-text',el('strong','','YouBike near you')),x),box);m.onclick=e=>{if(e.target===m)m.close();};m.showModal();
 if(!here())await needLocation();const a=here()?.xy;if(!a){box.replaceChildren(note(geoMessage()));return;}
 const got=await bikes.around([a],1500,8).catch(()=>null);if(!m.open||!box.isConnected)return;if(!got){box.replaceChildren(note('YouBike couldn’t load. Check your connection.'),button('primary',()=>{m.close();nearbyBikes();},'Try again'));return;}
 const list=got[0];await askWalks(a,list.map(s=>s.xy));if(!m.open||!box.isConnected)return;box.replaceChildren(...list.map(s=>button('row',()=>{m.close();guideTo({name:s.name,xy:s.xy,station:s.id});},el('span','row-text',el('strong','',s.name),el('small','',walkLabel(a,s.xy))),el('span','racks',el('span','rack'+(s.bikes<3?' low':''),plural(s.bikes,'bike')),el('small','',(s.electric?s.electric+' electric · ':'')+plural(s.docks,'dock'))))),list.length?bikeCredit():note('No open YouBike station within 1.5 km.'));
}
// In Taiwan, YouBike also shows up among the transit routes, timed from the live station counts.
let bikeQuick=null;
async function quickBike(){
 const key=directKey('bike');if(!bikeCity()||!result?.a||bikeQuick?.key===key&&!bikes.isOld([bikeQuick.from.id,bikeQuick.to.id]))return;const a=result.a,b=to.xy,m=meters(a,b);if(m<500||m>9000){bikeQuick=null;return;}
 const p=await bikes.best(a,b,900).catch(()=>null);if(!to||key!==directKey('bike'))return;bikeQuick=p?{key,...p}:null;if(p&&screen==='routes'&&how==='transit')drawRoutes();
}
function bikeOption(){
 const p=bikeQuick;if(!p||p.key!==directKey('bike')||when||!bikesOn())return null;const min=Math.max(2,Math.round(p.min)),foot=m=>el('span','foot',icon('walk'),String(Math.max(1,Math.round(m)))),chip=el('span','line bike',icon('bike'),'YouBike'),line=el('span','strip',foot(p.walkIn),icon('next','sep'),chip,icon('next','sep'),foot(p.walkOut));
 const b=button('option',()=>openWay('bike'),el('span','option-head',line,el('strong','big','~'+mins(min))),el('span','option-sub',el('span','',plural(p.from.bikes,'bike')+' at '+p.from.name),el('span','',plural(p.to.docks,'empty dock')+' at '+p.to.name)),el('span','leave','Leave any time',liveTag()));return b;
}

// ---------- the next departures of a line in a trip ----------
const timesButton=(t,i)=>{const l=t.legs[i],b=button('tap-line',()=>openTimes(t,i),lineChip(l));b.setAttribute('aria-label',l.name+', next departures');return b;};
let timesTimer=null,sheetNow=null;
// Around the Bay: says how fresh the times on screen are. Loud only when there's doubt.
function freshness(fetched,always){
 const at=city==='sf'?feedAt():null,now=Date.now(),old=m=>Math.max(2,Math.round((now-m)/60000));
 if(fetched&&now-fetched>100000)return note('Couldn’t update for '+old(fetched)+' minutes. These times may be off.');
 if(at&&now-at>150000)return note('Live times are '+old(at)+' minutes old and may be off.');
 return at&&always?note('Live times as of '+clock(at)+'. Updates on its own.'):null;
}
function openTimes(t,i){
 const l=t.legs[i],prev=t.legs[i-1],m=$('menu'),x=button('round',()=>m.close(),icon('close')),box=el('div','times',skeleton()),c=city,engine=cities[c].engine,atStop=!i&&here()&&meters(here().xy,l.from.xy)<=80;x.setAttribute('aria-label','Close');
 const base=()=>Math.max((by()?t.leaveBy:when)||0,Date.now()),lead=i||l.every?0:Math.max(0,l.depart-t.leaveBy);
 // When you can be at the stop: after the walk there, or after the ride before this one.
 const ready=()=>prev?prev.arrive+(t.between?.[i]??t.transferWalk??0)*60000:base()+(atStop?0:(t.walkIn||0)*60000),from=()=>prev?Math.max(Date.now(),ready()-600000):base();
 m.replaceChildren(el('div','bar',el('div','bar-text',el('strong','','Next departures')),x),el('span','board',lineChip(l),el('span','','toward '+(l.toward||'end of line'))),note('From '+l.from.name+' to '+l.to.name),box);
 clearInterval(timesTimer);m.onclick=e=>{if(e.target===m)m.close();};m.onclose=()=>{clearInterval(timesTimer);m.onclose=null;};if(!m.open)m.showModal();m.scrollTop=0;
 if(l.every){box.replaceChildren(el('p','every',often(l)),...(l.where?[note('Boards at: '+l.where+'.')]:[]));return;}
 let got=null,fetched=0,busy=false;const on=()=>m.open&&box.isConnected&&city===c;
 const draw=()=>{
  const go=ready(),soon=x=>x.at<go-30000,times=got.times.filter(x=>x.at>Date.now()-20000).slice(0,prev?10:9),want=(trip&&conns.get(signature(t)+'|'+i)?.pick)||l.depart,near=times.reduce((a,x)=>Math.abs(x.at-want)<Math.abs((a?.at??Infinity)-want)?x:a,null),mine=near&&Math.abs(near.at-want)<180000?near:null;
  const rows=times.map(x=>{const late=soon(x),min=minutesTo(x.at),other=x.toward&&x.toward!==l.toward;return el('li',(late?'soon':'')+(x===mine?' mine':''),el('span','row-text',el('strong','',stamp(x.at)),x.name?lineChip(x):null,other?el('small','','toward '+x.toward):null,
   el('small','facts',...(late?[prev?'Leaves before you get there':'Too soon to catch']:[!prev&&lead&&!atStop?'Leave by '+clock(x.at-lead):'',x.arrive?'arrive '+clock(x.arrive):'',x.track?'Platform '+x.track:'']).filter(Boolean).map(s=>el('span','',s)))),
   el('span','dep-time'+(x.live?' is-live':''),min<=90?el('strong','',until(x.at)):null,x===mine?el('small','','This trip'):null,liveTag(!!x.live)));});
  const more=got.others.map(o=>({...o,times:o.times.filter(x=>x.at>=go-30000).slice(0,3)})).filter(o=>o.times.length&&(o.times[0].at<go+72e5||!rows.length)).sort((a,b)=>a.times[0].at-b.times[0].at).slice(0,8);
  box.replaceChildren(...[rows.length?el('ol','time-list',...rows):note(got.source==='none'?'Live bus times aren’t coming through right now.':'No later departures found.'),
   ...(more.length?[el('h2','','Other lines for this ride'),...more.map(o=>el('span','any-row',lineChip(o),el('span','',o.times.map(x=>minutesTo(x.at)<=90?until(x.at):clock(x.at)).join(', '))))]:[]),
   got.source==='live'?note('Live predictions. Buses that haven’t started their route yet aren’t listed.'):got.source==='timetable'?note('Times are from the timetable.'):null,freshness(fetched,got.source!=='timetable'),got.online?credit():null].filter(Boolean));
 };
 const load=async()=>{if(busy)return;busy=true;try{const r=await engine.later(l,from());if(!on())return;got=r;fetched=Date.now();draw();}catch{if(!on())return;if(got)draw();else box.replaceChildren(note('Departures couldn’t load. Check your connection.'),button('primary',()=>{box.replaceChildren(skeleton());load();},'Try again'));}finally{busy=false;}};
 // Asked again every half minute while this is open and on screen, so the times keep up with the live feed.
 sheetNow=()=>{if(on())load();};
 load();timesTimer=setInterval(()=>{if(!on()){clearInterval(timesTimer);return;}if(!got||document.hidden)return;if(Date.now()-fetched>=every(c))load();else draw();},10000);
}

// ---------- the following departures, from any line badge ----------
// Tapping a badge anywhere lists what comes after the next one, at the stop that badge stands for.
addEventListener('click',e=>{const chip=e.target.closest?.('.line.can');if(!chip||chip.closest('.tap-line,[data-leg]'))return;e.preventDefault();e.stopPropagation();openBadge(chip);},true);
function openBadge(chip){
 const l=chip.line,at=chip.at,m=$('menu'),c=city,engine=cities[c].engine||globe,x=button('round',()=>m.close(),icon('close')),box=el('div','times',skeleton());x.setAttribute('aria-label','Close');
 const rows=at?null:chip.group||(l.from?null:[l]);
 m.replaceChildren(el('div','bar',el('div','bar-text',el('strong','','Next departures')),x),el('span','board',lineChip({...l,from:null,stop:null})),box);
 clearInterval(timesTimer);m.onclick=e=>{if(e.target===m)m.close();};m.onclose=()=>{clearInterval(timesTimer);m.onclose=null;};if(!m.open)m.showModal();m.scrollTop=0;
 // One list for each direction, starting with the times already on screen.
 let lists=rows?rows.map(r=>({toward:r.toward,stop:r.stop,items:(r.times||[]).map(t=>({at:t,live:r.live&&!r.untracked?.includes(t),untracked:r.untracked?.includes(t)}))})):[],online=false,fetched=0,busy=false;
 const on=()=>m.open&&box.isConnected&&city===c;
 const load=async()=>{if(busy)return;busy=true;try{
  let got;
  if(at){const b=(await engine.board(at)).filter(d=>d.name===l.name),by=new Map();for(const d of b){if(!by.has(d.toward))by.set(d.toward,{toward:d.toward,stop:at.name,items:[]});by.get(d.toward).items.push({at:d.time,live:d.live});}got=[...by.values()];}
  else if(rows)got=await Promise.all(rows.map(async(r,i)=>{let items=[];if(r.ref?.trip){online=true;items=await globe.atStop(r);}else{const f=(await engine.nearbyLines(r.xy)).rows.find(y=>y.stop===r.stop&&sameWay({line:r.name,dir:r.dir,toward:r.toward},{line:y.name,dir:y.dir,toward:y.toward}));items=(f?.times||[]).map(t=>({at:t,live:f.live&&!f.untracked?.includes(t),untracked:f.untracked?.includes(t)}));}return {...lists[i],items:items.length?items:lists[i].items};}));
  else{const r=await engine.later(l,Date.now());online=!!r.online;got=[{toward:l.toward,stop:l.from.name,items:r.times}];}
  if(!on())return;lists=got;fetched=Date.now();draw();
 }catch{if(on())draw(true);}finally{busy=false;}};
 const draw=failed=>{
  const now=Date.now(),out=[];let any=false;
  const stopsOf=i=>rows?.[i]?.ref&&screen!=='line'?button('second wide',()=>{const r=rows[i];m.close();openLine(r);},icon('star'),'All stops'):null;
  for(const [i,g] of lists.entries()){const items=g.items.filter(t=>t.at>now-20000).slice(0,8),more=stopsOf(i);if(!items.length){if(more)out.push(el('h2','','toward '+(g.toward||'end of line')),el('small','',g.stop||''),more);continue;}any=true;
   out.push(el('h2','','toward '+(g.toward||'end of line')),el('small','',g.stop||''),el('ol','time-list',...items.map(t=>el('li','',el('span','row-text',el('strong','',stamp(t.at)),t.track?el('small','','Platform '+t.track):null,t.untracked?el('small','',NOT_TRACKED):null),el('span','dep-time'+(t.live?' is-live':''),minutesTo(t.at)<=90?el('strong','',until(t.at)):null,liveTag(!!t.live))))));if(more)out.push(more);}
  if(!any)out.push(note(failed?'Departures couldn’t load. Check your connection.':l.every?often(l):'No later departures found.'));
  if(any&&!lists.some(g=>g.items.some(t=>t.live)))out.push(note('Times are from the timetable.'));
  const fresh=any&&freshness(fetched,lists.some(g=>g.items.some(t=>t.live)));if(fresh)out.push(fresh);if(online)out.push(credit());box.replaceChildren(...out);
 };
 if(lists.some(g=>g.items.length))draw();load();
 // Asked again every half minute while this is open and on screen, so the times keep up with the live feed.
 sheetNow=()=>{if(on())load();};
 timesTimer=setInterval(()=>{if(!on()){clearInterval(timesTimer);return;}if(document.hidden)return;if(Date.now()-fetched>=every(c))load();else draw();},10000);
}

// ---------- one trip, step by step ----------
let later={key:'',times:[]};
// Buses on the road that do this same ride, soonest first.
function anyOf(l){const rows=(l.lines||[]).map(x=>({...x,times:x.times.filter(t=>t.at>Date.now()-20000)})).filter(x=>x.times.length);if(!rows.length||rows.length===1&&rows[0].times.length<2)return null;
 return el('div','any',el('small','',rows.length>1?'Take whichever comes first':l.kind==='bus'?'Next buses':'Next departures'),...rows.slice(0,12).map(x=>el('span','any-row',lineChip({...l,name:x.name}),x.at||x.off?el('small','',[x.at&&'from '+x.at,x.off&&'get off at '+x.off].filter(Boolean).join(', ')):null,el('span','',...shown(l,x.times)))),rows.some(x=>x.times.some(t=>tooFar(l,t)))?el('small','','Grey: leaves before you can walk there.'):null);}
const inMinutes=l=>l.map((t,i)=>(i?Math.max(1,minutesTo(t.at)):until(t.at).replace(' min',''))).join(', ')+(l.length===1&&minutesTo(l[0].at)<1?'':' min');
function shown(l,times){const far=times.filter(t=>tooFar(l,t)),rest=times.filter(t=>!tooFar(l,t));return [far.length?el('i','soon',inMinutes(far)):null,rest.length?inMinutes(rest):null].filter(Boolean);}
// On the trip screen the map keeps up once you're moving, and boarding opens the ride view by itself.
function moveTrip(){
 const h=here();if(!h||!trip||trip.bike)return;for(let i=0;i<trip.legs.length;i++)if(!trip.legs[i].every&&boarded(i)){openBoard(i,true);return;}
 for(let i=0;i<trip.legs.length;i++){const l=trip.legs[i];if(!l.asked&&maybeAboard(i)){l.asked=true;openBoard(i);return;}}
 trip.seen||=h.xy;if(meters(h.xy,trip.seen)>25&&!panning()&&follow==='off')map.moveTo(h.xy,Math.max(map.scale(),.7));
}
function enterTrip(){if(result&&trip&&to)map.setFocus([]);map.setPin(to.xy);map.setPath(null);drawTrip();setSnap('half',true);preview(trip);loadLater();timer=setInterval(()=>{if(!idle())return;if(trip.bike){freshRacks();drawTrip();}else if(!trip.rode&&!atBoarding()&&Date.now()-(result?.fetched||0)>fresh()&&planState!=='loading')runPlan();else drawTrip();},10000);}
const racksOf=t=>t.legs.filter(l=>l.kind==='bike').flatMap(l=>[l.from.id,l.to.id]);
const freshRacks=()=>{const ids=racksOf(trip);if(bikes.isOld(ids))bikes.refresh(ids).then(()=>{if(screen==='trip'&&trip?.bike)drawTrip();}).catch(()=>{});};
const rackTag=(id,need)=>{const x=bikes.current(id),n=need==='docks'?x?.docks:x?.bikes;return x?el('span','rack'+(n<3?' low':''),rack(id,need)):null;};
async function loadLater(){const l=trip.legs[0],k=signature(trip);later={key:k,times:[]};if(!l||l.live||l.every||trip.bike||net())return;try{const all=await cities[city].locations(),want=l.kind==='rail'&&city==='tp'?'MRT':l.name.startsWith('BART')?'BART':l.name.startsWith('Caltrain')?'Caltrain':city==='sf'?'Muni':'Bus';const st=all.filter(s=>s.mode===want&&s.name===l.from.name).sort((a,b)=>meters(a.xy,l.from.xy)-meters(b.xy,l.from.xy))[0];if(!st)return;const b=await cities[city].engine.board(st);later={key:k,times:[...new Set(b.filter(d=>d.name===l.name&&d.toward===l.toward&&d.time>l.depart+30000).map(d=>d.time))].slice(0,3)};if(screen==='trip'&&later.times.length)drawTrip();}catch{}}
function drawTrip(gone=false){
 const t=slide(trip),open=new Set([...$('body').querySelectorAll('details[open]')].map(d=>d.dataset.k));
 $('top').replaceChildren(header(mins(duration(t))+' to '+to.label,(t.bike&&t.legs.find(l=>l.kind!=='bike').depart<Date.now()?'Planned arrival ':'Arrive about ')+clock(t.arrive)));
 const train=t.bike?t.legs.find(l=>l.kind!=='bike'):null,next=train&&(upcoming(train).find(x=>x.at>=train.depart-1000&&x.at>Date.now())),missed=train&&train.depart<Date.now();
 // Trains run every few minutes, so a bike and MRT trip stays good after its first train has gone.
 const riding=!!t.rode,late=!riding&&!t.bike&&!canMake(t),hurry=!riding&&!late&&!t.walkOnly&&!t.bike&&minutesTo(t.leaveBy)<-1,banner=riding?el('div','go',el('strong','','You’re on your way'),el('span','','Arrive about '+clock(t.arrive)+' at '+to.label)):train?el('div','go',el('strong','',missed?'Take the next train':minutesTo(t.leaveBy)<1?'Go now':leaveText(t)),el('span','',next?'to catch the '+clock(next.at)+' '+train.name:'Check the station for the next '+train.name)):el('div','go'+(late||gone?' late':''),el('strong','',gone||late?'This one may have left':hurry?'Hurry to make it':leaveText(t)),el('span','',gone||late?'Go back for the latest options.':t.legs[0]?.every?t.legs[0].name+': '+often(t.legs[0]).replace(/^A/,'a').replace(/^S/,'s'):t.walkOnly?'Head to '+to.label:'to catch the '+clock(t.legs[0].depart)+' '+(t.legs[0].kind==='bus'?'bus ':'')+t.legs[0].name));
 const steps=el('ol','steps'),step=(kind,time,title,...more)=>{const li=el('li',kind,el('span','when',time?(t.flex?'~':'')+clock(time):''),el('i','node'),el('div','what',el('strong','',title),...more));steps.append(li);return li;};
 const legs=(t.drawn||shape(t)).filter(s=>s.walk);
 const walk=(m,where,n=0)=>{const w=legs[n],via=w?.streets?.slice(0,3);if(w?.taxi)return step('walk',null,(t.hail?'Uber, about ':'Taxi, about ')+Math.max(1,Math.round(m))+' min',el('small','','to '+where+(t.hail?'. Includes 5 min waiting. About $'+t.hail.price.low+'–'+t.hail.price.high+'.':'. Too far to walk.')));return step('walk',null,'Walk '+Math.max(1,Math.round(m))+' min',el('small','','to '+where+(via?.length?', along '+via.join(', then '):'')),w?.way?.into?.number?el('span','exit-tag','Enter at Exit '+w.way.into.number):w?.way?.out?.number?el('span','exit-tag','Leave by Exit '+w.way.out.number):null,t.legs[n]?.kind==='bike'?rackTag(t.legs[n].from.id,'bikes'):null,w?button('second find',()=>openGuide(n),icon('map'),n<t.legs.length?({rail:'Find the station',bike:'Find the bikes'}[t.legs[n].kind]||'Find the stop'):'Show the way'):null);},place=l=>(l.kind==='bike'?'YouBike ':'')+l.from.name;
 step('point',Math.max(t.leaveBy,result?.now||0,Date.now()),from?from.label:hereLabel());
 if(t.walkOnly)walk(t.walkIn,to.label);
 t.legs.forEach((l,i)=>{
  if(i){const prev=t.legs[i-1];const m=t.between?.[i]??t.transferWalk;if(m>=1)walk(m,place(l),i);else step('walk',null,'Change lines',el('small','','at '+prev.to.name));}
  else if(t.walkIn>=1||l.kind==='bike')walk(t.walkIn,place(l));
  if(l.kind==='bike'){step('ride',l.depart,'Ride '+Math.round(l.minutes)+' min',el('span','board',lineChip(l),el('span','',metric(l.meters))),button('second find',()=>openRide(i),icon('bike'),'Ride directions')).style.setProperty('--line',l.color);step('off',l.arrive,'Return the bike at '+l.to.name,rackTag(l.to.id,'docks')).style.setProperty('--line',l.color);return;}
  const more=[el('span','board',timesButton(t,i),el('span','','toward '+(l.toward||'end of line'))),l.where?el('small','','Boards at: '+l.where+(l.loop?'. Follow the Loop signs.':'. Follow the CES shuttle signs.')):null,anyOf(l),l.every?el('small','',often(l)+(l.fare?' · '+l.fare:'')+(l.ces?' · CES badge needed':'')):el('small','',l.live?liveTag():null,l.live?' prediction':'Timetable',l.track?' · Platform '+l.track:'')];
  if(!i&&later.key===signature(t)&&later.times.length)more.push(el('small','','Later: '+later.times.map(clock).join(', ')));
  more.push(el('span','finds',l.every?null:button('second find',()=>openTimes(t,i),icon('clock'),'Next departures'),l.stops.length>1?button('second find',()=>openBoard(i),icon(l.kind),'Follow the stops'):null));
  const mid=l.stops.slice(1,-1);if(mid.length){const d=el('details','',el('summary','','Ride '+l.count+' stops'),el('ul','',...mid.map(s=>el('li','',s.name))));d.dataset.k=String(i);d.open=open.has(String(i));more.push(d);}else more.push(el('small','',l.every?'Ride about '+l.minutes+' min':'Ride '+l.count+(l.count===1?' stop':' stops')));
  step('ride',l.depart,l.from.name,...more).style.setProperty('--line',l.color);
  step('off',l.arrive,'Get off at '+l.to.name).style.setProperty('--line',l.color);
 });
 if(t.walkOut>=1)walk(t.walkOut,to.label,t.legs.length);step('point end',t.arrive,to.label);
 if(!riding&&!gone&&!late&&!t.walkOnly&&!t.bike&&t.legs[0]&&!t.legs[0].every)banner.append(liveTag(!!t.legs[0].live));
 if(t.hail){const h=t.hail,a=result?.a||from?.xy||here()?.xy,on=h.start?[a,t.legs[0].from.xy]:[t.legs.at(-1).to.xy,to.xy];if(on[0])banner.append(link('Open Uber for this ride',apps.uberLink(on[0],on[1],h.start?from?.label||'Pickup':h.hub,h.start?h.hub:to.label),'find-go'));}
 else if(!riding&&!t.walkOnly&&!gone&&!late&&legs[0]&&(t.walkIn>=1||t.legs[0].kind==='bike'))banner.append(button('find-go',()=>openGuide(0),icon('map'),'Start trip'));
 else if(!t.hail&&!riding&&!t.walkOnly&&!gone&&!late&&t.legs[0].kind!=='bike'&&t.legs[0].stops.length>1)banner.append(button('find-go',()=>openBoard(0),icon(t.legs[0].kind),'Start trip'));
 fill(banner,lastMrt(t),steps,...(t.hail?[note(hailCost(t.hail)+' '+UBER_NOTE)]:[]),googleTrip(),...(net()||result?.wide?[credit()]:[]),...(t.bike?[bikeCredit(),el('p','note','Bike routes from ',link('Transitous and its sources','https://transitous.org/sources/'),'.')]:[]),note('Walking lines follow mapped streets where the map allows, and are straight where it doesn’t. Watch for crossings and closures. '+(net()?'Check long trips with the operator before you travel, and whether you need a ticket or seat.':t.live?'Bus times are live predictions. Later buses are timed from where they are now, so they’re rougher.':'Times can change with traffic, holidays or service changes.')));
}

// ---------- walking guide: how to find the stop, station or door ----------
function openGuide(n,replace=false){
 const seg=(trip.drawn||shape(trip)).filter(s=>s.walk)[n],on=trip.legs[n],off=trip.legs[n-1];if(!seg)return;if(guide)closeGuide();
 if(on?.kind==='bike'){const s=on.from;guide={n,seg,way:seg.way||null,on:null,off:off||null,end:s.xy,start:seg.points[0],name:s.name,kind:'place',fromHere:!n&&!from,sign:bikes.current(s.id)?.sign||'',follow:false,station:s.id,need:'bikes',then:['Got a bike: start riding','bike',()=>openRide(n,true)]};go('guide',replace);return;}
 guide={n,seg,way:seg.way||null,on:on||null,off:off||null,end:seg.points.at(-1),start:seg.points[0],name:on?on.from.name:to.label,kind:on?on.kind:'place',fromHere:!n&&!from,sign:'',follow:false};go('guide',replace);
}
// The YouBike part of a trip.
function openRide(i,replace=false){
 const l=trip.legs[i],s=l.to,last=i===trip.legs.length-1;if(guide)closeGuide();
 guide={n:-1,mode:'bike',rate:l.meters/l.minutes,seg:{points:[l.from.xy,s.xy]},way:l.street||null,on:null,off:null,end:s.xy,start:l.from.xy,name:s.name,kind:'place',fromHere:false,sign:bikes.current(s.id)?.sign||'',follow:false,station:s.id,need:'docks',part:i,then:['Bike returned: '+(last?'walk the last part':'walk to the station'),'walk',()=>openGuide(i+1,true)]};go('guide',replace);
}
// ---------- the next connection, while you're on the way ----------
// Its departures are asked for again every half minute, and set against the time you'll be there.
const conns=new Map();
// Metres a minute when you hurry. "Likely to miss" is only said when even this wouldn't do.
const BRISK=100;
const walkTo=j=>(trip.between?.[j]??trip.transferWalk??0)*60000;
// Connections already warned about: each one interrupts only once.
const warned=new Set((()=>{try{return JSON.parse(sessionStorage.getItem('nextstop.warned'))||[];}catch{return [];}})());
function warn(x){
 const d=el('dialog','conn-alert '+x.level,el('strong','',x.title),el('p','',x.margin||''),x.fallback?el('p','conn-next',x.fallback):null,button('primary wide',()=>d.close(),'OK'));
 d.setAttribute('role','alertdialog');d.onclose=()=>d.remove();document.body.append(d);d.showModal();
 navigator.vibrate?.([500,200,500,200,500]);if(voiceOn())say(x.title+'.',true);
 notice(x.title,x.margin||x.fallback,{tag:'connection-'+x.j,renotify:true,vibrate:[500,200,500,200,500]});
}
const legAfter=n=>{for(let j=n;j<(trip?.legs.length||0);j++)if(trip.legs[j].kind!=='bike')return j;return -1;};
async function loadConn(j,l,c){
 const engine=cities[city].engine;if(c.busy||Date.now()-c.fetched<30000||!engine?.later)return;c.busy=true;
 try{const r=await engine.later(l,Math.max(Date.now()-1800000,Math.min(Date.now(),l.depart)-60000));
  c.times=[...r.times.map(t=>({...t,name:l.name})),...(r.others||[]).flatMap(o=>o.times.map(t=>({...t,name:o.name,color:o.color,dark:o.dark})))].sort((a,b)=>a.at-b.at);c.failed=false;c.got=Date.now();}
 catch{c.failed=true;}
 c.fetched=Date.now();c.busy=false;if(conns.get(c.key)!==c)return;if(screen==='ride'&&ride){ride.state='';drawRide();}if(screen==='guide'&&guide)drawGuide();
}
// ready: when you'll be at the stop.
function connection(j,ready,there=false,brisk=ready){
 const l=trip?.legs[j];if(!l||l.every||l.kind==='bike')return null;const key=signature(trip)+'|'+j;
 let conn=conns.get(key);if(!conn){conns.set(key,conn={key,times:null,fetched:0,busy:false,failed:false});}loadConn(j,l,conn);
 const now=Date.now(),stale=conn.got&&now-conn.got>100000,planned=(conn.times||[]).filter(t=>t.name===l.name&&Math.abs(t.at-l.depart)<600000).sort((a,b)=>Math.abs(a.at-l.depart)-Math.abs(b.at-l.depart))[0];
 // Lead with the earliest departure you can physically make (a brisk walk counts, and it's marked tight), so you
 // aren't told to wait for a later one. The planned time stands when nothing earlier is listed, or when it's in trouble.
 const want=planned?.at??l.depart,floor=there?now-30000:Math.max(brisk,now),first=(conn.times||[]).find(t=>t.at>=floor),pick=first&&want>=floor&&(!planned||first.at<want-60000)?first:planned,name=pick?.name||l.name;
 const at=pick?.at??l.depart,spare=Math.floor((at-ready)/60000),gone=at<now-(there?90000:30000),level=gone||Math.floor((at-brisk)/60000)<0&&!there?'miss':spare<3&&!there?'tight':'ok';
 const next=(conn.times||[]).find(t=>t.at>=Math.max(ready,now)&&t.at>at+60000),what=name+' '+clock(at);
 const title=gone?'You missed the '+what:level==='miss'?'You’re likely to miss the '+what:level==='tight'?'Tight connection: '+what:'You should make the '+what;
 const short=gone?'Missed: '+what:there?'Board: '+what:level==='miss'?'At risk: '+what:level==='tight'?'Tight: '+what:'Then '+what;
 const margin=gone?'':there?(minutesTo(at)<1?'You’re there. It’s leaving now.':'You’re there. It leaves in '+mins(minutesTo(at))):spare<0&&level!=='miss'?'Walk fast and you can still make it':spare<0?'It leaves '+mins(-spare)+' before you get there':spare<1?'Under a minute to spare':spare<10?mins(spare)+' to spare':'You’ll wait about '+mins(spare)+' there';
 const fallback=next?(level==='miss'?'Next you can catch: ':'If you miss it: ')+(next.name===name?'':next.name+' ')+clock(next.at)+', in '+mins(Math.max(1,minutesTo(next.at))):conn.times?'No later departure found.':'';
 const source=conn.times===null?(conn.failed?'Live times couldn’t load. This is the planned time.':'Checking live times…'):stale?'Couldn’t update lately. This time may be off.':!pick?'Not in the latest departures. This is the planned time.':pick.live?'':'Timetable time, no live prediction.';
 const early=level!=='miss'&&(conn.times||[]).find(t=>t.at>=Math.max(ready+120000,now)&&t.at<at-60000),sooner=early?'You can also make an earlier one: '+(early.name===name?'':early.name+' ')+clock(early.at):'';
 const out={j,l:name===l.name?l:{...l,name,color:pick.color||l.color,dark:pick.dark??l.dark,toward:pick.toward||l.toward},level,at,title,short,margin,fallback,sooner,source,live:!!pick?.live,ready,state:[level,clock(at),minutesTo(at),clock(ready),margin,fallback,sooner,source].join('|')};
 conns.get(key).pick=at;
 const take=level!=='miss'&&pick?pick:(conn.times||[]).find(t=>t.at>=Math.max(ready,now)),ride_=Math.max(0,l.arrive-l.depart);out.then=take?take.arrive||take.at+ride_:Math.max(ready,at)+ride_;
 // The moment it turns tight or missed, once for each connection.
 const id=j+'|'+l.name+'|'+l.from.name+'|'+Math.round(l.depart/36e5);if(conn.times&&level!=='ok'&&!warned.has(id)){warned.add(id);try{sessionStorage.setItem('nextstop.warned',JSON.stringify([...warned]));}catch{}warn(out);}
 return out;
}
// The next connection and every one after it, each timed from the one before.
function connections(first,ready,there=false,brisk){
 const list=[];
 for(let j=first;j>=0;j=legAfter(j+1)){
  const x=connection(j,ready,there&&j===first,j===first?brisk:undefined),n=legAfter(j+1);if(x)list.push(x);if(n<0)break;
  ready=(x?x.then:Math.max(ready,trip.legs[j].arrive))+walkTo(n);
 }
 return list;
}
// The one to put up front: the first that's in trouble, or else the next one.
const worst=list=>list.find(x=>x.level!=='ok')||list[0]||null;
const connCards=list=>list.filter((x,i)=>!i||x.level!=='ok').map(x=>connCard(x,x!==list[0]));
const connStrip=x=>{const b=button('conn-strip '+x.level,()=>openTimes(trip,x.j),el('strong','',x.short),el('span','',x.margin||x.fallback));return b;};
function connCard(x,later){
 return el('div','catch conn '+x.level,el('small','conn-label',later?'A later connection':'Your next connection'),el('strong','conn-title',x.title),
  el('span','board',lineChip(x.l),el('span','','from '+x.l.from.name+' toward '+(x.l.toward||'end of line'))),
  el('div','conn-when',el('strong','',clock(x.at)),x.at>Date.now()-30000?el('span','',until(x.at)):null,liveTag(!!x.live)),
  x.margin?el('small','',x.margin):null,x.margin.startsWith('You’re there')?null:el('small','','You’ll be there about '+clock(x.ready)),
  x.sooner?el('strong','conn-next',x.sooner):null,x.fallback?el('strong','conn-next',x.fallback):null,x.source?el('small','',x.source):null,
  el('span','finds',button('second find',()=>openTimes(trip,x.j),icon('clock'),'Next departures'),x.level==='miss'?button('second find',()=>{from=null;const d=to;trip=null;directions(d);},icon('swap'),'New route from here'):null));
}

// ---------- keeping watch outside the app ----------
// A small floating window (picture-in-picture, drawn here) and notifications, for the ride you're on.
const mini={video:null,canvas:null,pip:false,notify:false,timer:null,info:null,posted:'',buzzed:'',reg:null};
const watching=()=>mini.pip||mini.notify;
function watchInfo(title,sub,x){mini.info={title,sub,x};if(!mini.notify&&store.get('notify')&&globalThis.Notification?.permission==='granted')turnNotify();paintMini();postStatus();}
// The mini window has its own copy of the street map, kept off screen and redrawn by hand:
// animation frames stop while the app is out of sight.
function miniScene(){
 if(!mini.map){const c=document.createElement('canvas');c.className='mini-map';c.setAttribute('aria-hidden','true');document.body.append(c);mini.sheet=c;mini.map=createMap(c,{});mini.map.setPad({top:58,bottom:0,left:0,right:0});mini.city=null;}
 const m=mini.map,h=here();if(mini.city!==city){mini.city=city;m.setCity(city,h?h.xy:cities[city].start);}
 let spot=h&&Date.now()-h.at<30000?h.xy:null,gps=!!spot,route=[],zoom=.6,center=null,pin=null;
 if(screen==='ride'&&ride?.track){
  const r=ride,t=r.track,l=r.leg,b=r.at,stops=l.stops,last=stops.length-1;zoom=railish(l)?.42:.6;
  if(r.on){
   if(!(r.gps&&gps)){spot=rides.pointAt(t,r.done);gps=false;}
   const cut=t.cum.findIndex(c=>c>r.done),i=cut<0?t.points.length:cut,p=rides.pointAt(t,r.done),marks=[];
   if(b.next<last)marks.push({name:stops[b.next].name,xy:stops[b.next].xy,sub:'Next stop'});marks.push({name:stops[last].name,xy:stops[last].xy,sub:'Get off here',last:true});
   route=[...(i>0?[{color:'#a9b8b0',points:[...t.points.slice(0,i),p]}]:[]),{color:l.color,points:i<t.points.length?[p,...t.points.slice(i)]:[p,p],dots:stops.slice(b.next).map(s=>s.xy),marks}];
  }else{
   route=[{color:l.color,points:t.points,dots:stops.map(s=>s.xy),marks:[{name:l.from.name,xy:l.from.xy,sub:'',last:true}]}];
   // Waiting: keep both you and your stop in view.
   if(spot){const far=meters(spot,l.from.xy);if(far<3000){center=[(spot[0]+l.from.xy[0])/2,(spot[1]+l.from.xy[1])/2];zoom=Math.min(.9,100/Math.max(1,far/1.11));}}else spot=l.from.xy;
  }
 }else if(screen==='guide'&&guide){
  const points=guide.way?.points||guide.seg.points;route=[{walk:true,points}];pin=guide.end;zoom=zoomFor(guide)*.8;if(!spot)spot=points[0];
 }
 m.setRoute(route.length?route:null);m.setPin(pin);m.setMe(spot,20);const at=center||spot;if(at)m.moveTo(at,zoom,false);m.redraw();
 return gps;
}
function paintMini(){
 const c=mini.canvas,i=mini.info;if(!c||!i)return;const g=c.getContext('2d'),x=i.x,dark=x?.level==='tight';
 let gps=false,drawn=false;try{gps=miniScene();if(mini.sheet.width){g.drawImage(mini.sheet,0,0,640,480);drawn=true;}}catch{}
 if(!drawn){g.fillStyle='#eef1ec';g.fillRect(0,0,640,480);}
 g.fillStyle=x?.level==='miss'?'#b3401f':dark?'#ffd666':'#07533f';g.fillRect(0,0,640,116);g.fillStyle=dark?'#2e2100':'#fff';g.textBaseline='middle';
 const line=(text,y,size,bold)=>{if(!text)return;let n=size;do{g.font=(bold?'700 ':'400 ')+n+'px system-ui,sans-serif';n-=2;}while(g.measureText(text).width>612&&n>20);g.fillText(text,14,y,612);};
 line(tr(i.title),36,42,true);line(x?[x.short,x.margin||x.fallback].filter(Boolean).map(t=>tr(t)).join(' · '):tr(i.sub),86,32);
 const stamp=clock(Date.now())+(gps?' · GPS':' · ≈');g.font='700 22px system-ui,sans-serif';const w=g.measureText(stamp).width;g.fillStyle='#ffffffe0';g.fillRect(8,442,w+16,30);g.fillStyle='#0b2e25';g.fillText(stamp,16,458);
}
function dropMini(){mini.video=null;mini.canvas=null;mini.sheet?.remove();mini.sheet=null;mini.map=null;}
function notice(title,body,more){if(!mini.notify||!mini.reg)return;mini.reg.showNotification(tr(title),{body:body?tr(body):'',icon:'/next-stop-192.png',...more}).catch(()=>{});}
function postStatus(){
 const i=mini.info;if(!mini.notify||!i||document.visibilityState==='visible')return;const x=i.x,title=x?x.short:i.title,body=x?x.margin||x.fallback:i.sub,key=title+'|'+body;
 if(key===mini.posted)return;mini.posted=key;
 const near=screen==='ride'&&ride?.on&&ride.at?.left<=1?ride.n+':'+ride.at.left:'',buzz=near&&near!==mini.buzzed;if(buzz)mini.buzzed=near;
 notice(title,body,buzz?{tag:'ride',renotify:true,vibrate:[300,120,300,120,300]}:{tag:'ride',silent:true});
}
const clearStatus=()=>{mini.posted='';mini.reg?.getNotifications({tag:'ride'}).then(l=>l.forEach(n=>n.close())).catch(()=>{});};
// The screen's own timers rest while the app is out of sight, so this one carries on.
function watchTick(){
 if(screen!=='ride'&&screen!=='guide'){endWatch();return;}
 if(!watching())return;
 if(document.visibilityState!=='visible'){if(screen==='ride'&&ride){moveRide();if(ride)freshWait(ride);}else if(guide)moveGuide();}
 paintMini();
}
function keepWatch(){if(!mini.timer)mini.timer=setInterval(watchTick,2000);}
function endWatch(){
 clearInterval(mini.timer);mini.timer=null;mini.notify=false;clearStatus();
 if(mini.video){if(document.pictureInPictureElement===mini.video)document.exitPictureInPicture().catch(()=>{});mini.video.remove();}dropMini();mini.pip=false;
}
const redrawWatch=()=>{if(screen==='ride'&&ride){ride.state='';drawRide();}else if(screen==='guide'&&guide)drawGuide();};
async function openMini(){
 try{
  const c=document.createElement('canvas');c.width=640;c.height=480;const v=document.createElement('video');v.muted=true;v.playsInline=true;v.className='mini-video';
  mini.canvas=c;mini.video=v;c.getContext('2d');v.srcObject=c.captureStream();document.body.append(v);paintMini();const nudge=setInterval(paintMini,200);
  try{await v.play();await v.requestPictureInPicture();}finally{clearInterval(nudge);}
  mini.pip=true;keepWatch();v.addEventListener('leavepictureinpicture',()=>{mini.pip=false;v.remove();if(mini.video===v)dropMini();redrawWatch();});
  toast('Mini window is open. Now switch to another app.');redrawWatch();
 }catch{mini.video?.remove();dropMini();toast('This phone didn’t open a mini window.');}
}
async function turnNotify(){
 if(mini.turning)return;mini.turning=true;
 try{
  if(await Notification.requestPermission()!=='granted'){store.put('notify',false);toast('Notifications are blocked for this app.');return;}
  await navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'});mini.reg=await navigator.serviceWorker.ready;mini.notify=true;store.put('notify',true);keepWatch();redrawWatch();
 }catch{toast('Notifications aren’t available here.');}finally{mini.turning=false;}
}
function watchButtons(){
 const out=[];
 if(document.pictureInPictureEnabled&&!mini.pip)out.push(button('second wide',openMini,icon('map'),'Mini window'));
 if(globalThis.Notification&&navigator.serviceWorker)out.push(mini.notify?button('second wide',()=>{mini.notify=false;store.put('notify',false);clearStatus();redrawWatch();},icon('close'),'Turn off alerts in other apps'):button('second wide',turnNotify,icon('clock'),'Alert me in other apps'));
 return out;
}

// ---------- on board: the stops go by as you ride ----------
const railish=l=>l.kind==='rail';
// The path a leg really drives, kept so it's worked out once.
function trackOf(i){const l=trip.legs[i],seg=(trip.drawn||shape(trip)).filter(s=>!s.walk)[i],points=seg?.points||l.stops.map(s=>s.xy);if(l.track_?.of!==points)l.track_={of:points,...rides.track(points,l.stops)};return l.track_;}
// Close to the real path is a tighter test than close to a straight line between stops.
const reachOf=l=>l.every?350:l.line||l.way&&(!l.way.ids||l.track_?.of.length>l.stops.length)?75:170;
// Carried along the line faster than anyone walks, past the stop where you'd get on. A bus that stops or crawls just
// after that stop shows no speed, so how far you've come in the last few minutes counts too.
function boarded(i){
 const h=here(),l=trip?.legs[i];if(!h||!l||l.kind==='bike'||l.stops.length<2||trip.auto?.has(i)||h.acc>65||Date.now()-h.at>15000)return false;
 const t=trackOf(i),p=rides.along(t,h.xy),on=p.off<reachOf(l);
 if(meters(h.xy,l.from.xy)<80)l.waited=h.at;
 if(on&&h.at>(l.trail?.at(-1)?.at||0))l.trail=[...(l.trail||[]).filter(x=>h.at-x.at<180000),{at:h.at,done:p.done}];
 const carried=()=>(l.trail||[]).some(x=>{const s=(h.at-x.at)/1000,d=p.done-x.done;return s>=10&&d>150&&d/s>2.4;});
 if(!(on&&p.done>110&&p.done<t.total-60&&(h.speed>3.2||p.done>450&&h.speed>2.4||carried()))){l.hit=0;return false;}
 // Two readings a few seconds apart, so one jump of the GPS doesn't put you on board.
 if(!l.hit||h.at-l.hit>60000)l.hit=h.at;return h.at-l.hit>=3000;
}
// Seen waiting at the stop, and now further down the line (or underground, after it left): you're probably on it. Until
// that's certain the app asks, and never says you're late for the ride you may be sitting in.
function maybeAboard(i){
 const l=trip?.legs[i],now=Date.now();if(!l||l.kind==='bike'||l.every||l.stops.length<2||!l.waited||now-(l.said||0)<600000||now-l.waited>900000)return false;
 const h=here();if(!h||now-h.at>30000||h.acc>65)return railish(l)&&now>l.depart+30000&&now<l.depart+600000;
 const t=trackOf(i),p=rides.along(t,h.xy);return p.off<reachOf(l)&&p.done>150&&p.done<t.total-60;
}
// Off the vehicle: walking pace past the last stop, long enough that a bus crawling in traffic doesn't count.
// Leaving the line to the side is clear after a few seconds; carrying straight on could still be the bus, so it takes longer.
function walkedOff(r,h){
 const l=r.leg,end=l.to.xy,d=meters(h.xy,end);r.outAt=h.at;
 if(h.acc>=45||h.speed>=2.6||d<=(railish(l)?90:45)||d>=500){r.out=null;return false;}
 const o=r.out||={at:h.at,xy:h.xy,n:0};o.n++;
 const t=r.track,back=rides.pointAt(t,Math.max(0,t.total-60)),k=Math.cos(end[0]*Math.PI/180),ax=(end[1]-back[1])*k,ay=end[0]-back[0],bx=(h.xy[1]-end[1])*k,by=h.xy[0]-end[0],len=Math.hypot(ax,ay)*Math.hypot(bx,by)||1;
 const straight=(ax*bx+ay*by)/len>0&&d*Math.abs(ax*by-ay*bx)/len<30,aside=!straight&&rides.along(t,h.xy,r.done).off>Math.max(30,h.acc);
 return o.n>=3&&meters(o.xy,h.xy)>=12&&h.at-o.at>=(aside?10000:45000);
}
// The phone noticed you got off: say so and carry on with whatever comes next.
let justOff=false;
function gotOff(){
 const next=afterRide(),n=ride.n;navigator.vibrate?.(200);justOff=true;next.go();
 if(justOff&&voiceOn()){if(trip?.legs[n+1]&&ride?.n===n+1)say('You’re off. Now take '+ride.leg.name+'.',true);else if(!guide)say('You’ve arrived at '+to.label+'.',true);}
 justOff=false;
}
function openBoard(i,on=false,replace=false){
 const l=trip.legs[i];if(guide)closeGuide();if(ride)closeRide();if(on)(trip.auto||=new Set()).add(i);
 ride={n:i,leg:l,track:null,on,done:0,fixed:0,since:Date.now(),told:new Set(),ui:null,off:0,rest:Math.max(0,trip.arrive-l.arrive)};if(on)startRide();go('ride',replace);
}
function startRide(){const r=ride;if(!r.on)rodeStop(r.leg);r.on=true;trip.rode=true;r.done=Math.max(0,r.done);r.base={done:r.done,at:Math.max(Date.now(),r.leg.depart&&r.leg.depart-Date.now()<240000?r.leg.depart:0)};}
// While you wait, the times for this stop are fetched again, also after a change of lines.
async function freshWait(r){
 const l=r.leg,engine=cities[city].engine;if(r.on||l.every||l.long||here()?.speed>2.4||maybeAboard(r.n)||!engine?.nearbyLines||Date.now()-(r.asked||0)<40000)return;r.asked=Date.now();
 try{const got=await engine.nearbyLines(l.from.xy);if(ride!==r||r.on)return;const names=new Set([l.name,...others(l).map(x=>x.name)]),rows=got.rows.filter(x=>names.has(x.name)&&meters(x.xy,l.from.xy)<130&&(x.name!==l.name||(bartDir(l)!==null?wayOf(x)===bartDir(l):x.toward===l.toward)));if(!rows.some(x=>x.name===l.name))return;
  l.lines=[...names].map(n=>{const x=rows.find(y=>y.name===n);return x&&{...((l.lines||[]).find(y=>y.name===n)||{}),name:n,times:x.times.filter(t=>t>Date.now()-20000).map(at=>({at,live:x.live}))};}).filter(Boolean);
  // The first one you can still get to, and the trip's own times move with it.
  const away=here()?meters(here().xy,l.from.xy):0,floor=Date.now()+(away>150?away*1.24/BRISK*60000:-20000),t=l.lines.find(x=>x.name===l.name)?.times.find(x=>x.at>=floor);if(t){const d=t.at-l.depart;l.depart+=d;l.arrive+=d;trip.arrive=l.arrive+r.rest;if(!r.n)trip.leaveBy+=d;}r.state='';drawRide();}catch{}
}
function closeRide(){wake.stop();hush();ride.lock?.release?.().catch(()=>{});ride=null;map.setRoute(null);}
// Where the ride goes on: the next walk, the next line, or the end.
const afterRide=()=>{const i=ride.n,walk=(trip.drawn||shape(trip)).filter(s=>s.walk)[i+1],m=i+1<trip.legs.length?trip.between?.[i+1]??trip.transferWalk:trip.walkOut,next=trip.legs[i+1];
 const same=next&&next.kind!=='bike'&&meters(ride.leg.to.xy,next.from.xy)<(railish(next)&&railish(ride.leg)?160:25);
 if(!same&&walk&&m>=1||next?.kind==='bike')return {text:next?(next.kind==='bike'?'I’m off: find the bikes':'I’m off: walk to '+next.from.name):'I’m off: walk to '+to.label,icon:'walk',go:()=>openGuide(i+1,true)};
 return next?{text:'I’m off: '+(same?'change to the ':'take ')+next.name,icon:next.kind,go:()=>openBoard(i+1,false,true)}:{text:'I’ve arrived',icon:'flag',go:()=>{const h=history.state?.d||1;show('home');unwinding=Date.now();history.go(-h);}};};
function enterRide(){
 const r=ride;map.setPin(null);map.setPath(null);map.setFocus([]);askCompass();r.ui=null;if(geoState!=='on')locate();
 keepAwake(r);
 if(!trip.drawn)streetWalks(trip);setSnap('half',true);moveRide(true);if(!r.on){map.setRoute([{color:r.leg.color,points:trackOf(r.n).points,dots:r.leg.stops.map(s=>s.xy)}]);map.fit(trackOf(r.n).points);}
 freshWait(r);timer=setInterval(()=>{if(document.visibilityState==='visible'){moveRide();freshWait(r);}},2000);
}
function moveRide(first=false){
 const r=ride;if(!r)return;const l=r.leg,t=r.track=trackOf(r.n),h=here(),now=Date.now(),good=h&&now-h.at<(!railish(l)&&h.speed<1?90000:14000)&&h.acc<(railish(l)?120:90);
 if(!r.on&&boarded(r.n)){(trip.auto||=new Set()).add(r.n);startRide();r.told.clear();}
 r.gps=false;
 if(good){const p=rides.along(t,h.xy,r.on?r.done:null);
  if(p.off<reachOf(l)+Math.min(60,h.acc)){r.gps=true;r.stray=0;if(r.on&&!(r.hand&&now-r.hand<20000)){r.done=p.done;r.base={done:p.done,at:now};}}
  else if(r.on&&h.at!==r.seen&&h.acc<50){r.stray=(r.stray||0)+1;}
  r.seen=h.at;}
 // Without GPS, underground for example, the timetable's pace moves you along.
 const pace=l.arrive>l.depart?t.total/((l.arrive-l.depart)/1000):railish(l)?9:5;
 if(r.on&&!r.gps)r.done=Math.min(t.total,r.base.done+Math.max(0,now-r.base.at)/1000*pace);
 const b=r.at=rides.between(t,r.done);r.eta=now+b.toEnd/pace*1000;
 if(r.on){
  const a=rides.alert(r.told,b,{name:l.to.name,kind:l.kind,what:(l.kind==='bus'&&/^\w{1,6}$/.test(l.name)?'bus ':'the ')+l.name});
  if(a){if(voiceOn())say(a.text,a.key!=='on');if(a.key==='next'||a.key==='off')navigator.vibrate?.(a.key==='off'?[300,120,300,120,300]:[250,120,250]);}
  // Two stops before (one on a very short ride). Once per line.
  if(trip.wake&&!r.woke&&b.left<=Math.max(1,Math.min(2,l.stops.length-2))){r.woke=true;wake.ring(leftText(b.left),l.to.name+(exitOut(r)?' · Exit '+exitOut(r):''),{head:'Wake up',ok:'I’m awake'});}
  wake.update(leftText(b.left));
  if(b.left===0||good&&meters(h.xy,l.to.xy)<45)r.reached=true;
  if((r.reached||b.toEnd<t.total*.3)&&trip.legs[r.n+1]&&boarded(r.n+1)){openBoard(r.n+1,true,true);return;}
  // Walking away from the last stop means you're off.
  if(r.reached&&good&&h.at!==r.outAt&&walkedOff(r,h)){gotOff();return;}
  r.missed=r.reached&&good&&h.speed>4&&meters(h.xy,l.to.xy)>300;
  // Still around the last stop, or at the next one, after a while: you're off, and the guidance moves on by itself.
  // The next stop is often a few steps away, too close for the walk to show it.
  const next=trip.legs[r.n+1],near=r.reached&&h&&now-h.at<180000&&(meters(h.xy,l.to.xy)<(railish(l)?150:70)||next&&meters(h.xy,next.from.xy)<60);
  if(near&&!(h.speed>2&&now-h.at<14000)){r.still||=now;if(now-r.still>=90000){gotOff();return;}}else r.still=0;
 }
 drawRide();mapRide(first);
}
const leftText=n=>n===0?'Get off here':n===1?'Get off at the next stop':'Get off in '+n+' stops';
function wakeButton(){
 const on=!!trip.wake,x=button('second wide wake'+(on?' on':''),()=>{trip.wake=!on;if(on)wake.stop();else{wake.arm();ride.woke=false;}ride.state='';drawRide();},icon('clock'),on?'Wake-up is on. Tap to turn off':'Wake me 2 stops before');
 x.setAttribute('aria-pressed',String(on));return x;
}
// Which station exit to leave by, once the walk on from here has been worked out. Taipei only.
const exitOut=r=>city==='tp'&&r.leg.kind==='rail'&&(trip.drawn||[]).filter(s=>s.walk)[r.n+1]?.way?.out?.number||'';
function mapRide(first){
 const r=ride,t=r.track,l=r.leg;if(!r.on)return;const spot=r.gps&&here()?here().xy:rides.pointAt(t,r.done),cut=t.cum.findIndex(c=>c>r.done),i=cut<0?t.points.length:cut,p=rides.pointAt(t,r.done),b=r.at,stops=l.stops,last=stops.length-1;
 if(!r.gps)map.setMe(spot,30);
 const marks=[];if(b.next<last)marks.push({name:stops[b.next].name,xy:stops[b.next].xy,sub:'Next stop'});marks.push({name:stops[last].name,xy:stops[last].xy,sub:'Get off here',last:true});
 map.setRoute([...(i>0?[{color:'#a9b8b0',points:[...t.points.slice(0,i),p]}]:[]),{color:l.color,points:i<t.points.length?[p,...t.points.slice(i)]:[p,p],dots:stops.slice(b.next).map(s=>s.xy),marks}]);
 if(!panning()&&follow==='off')map.moveTo(spot,first||r.zoomed!==r.n?railish(l)?.42:.6:map.scale());r.zoomed=r.n;
}
function drawRide(){
 const r=ride,l=r.leg,b=r.at,stops=l.stops,end=l.to.name,after=afterRide(),m=Math.max(1,Math.round((r.eta-Date.now())/60000)),soon=r.on&&b.left<=1,ask=!r.on&&maybeAboard(r.n);
 const big=ask?'Are you on board?':!r.on?'Take '+l.name:r.missed?'You may have passed your stop':b.left===0?'Get off here':b.left===1?'Get off at the next stop':'Get off in '+b.left+' stops',small=!r.on?(ask?l.name+' ':'')+'toward '+(l.toward||'end of line'):end;
 const cj=!r.on&&!ask?r.n:legAfter(r.n+1),away=here()?meters(here().xy,l.from.xy):0,there=cj===r.n&&away<=150,links=cj<0?[]:connections(cj,cj===r.n?Date.now()+(there?0:away*1.24/74*60000):(r.on?r.eta:Math.max(Date.now(),l.arrive))+walkTo(cj),there,cj===r.n?Date.now()+(there?0:away*1.24/BRISK*60000):undefined),link_=worst(links);
 const last=links.at(-1),arrive=last&&legAfter(last.j+1)<0?last.then+(trip.walkOut||0)*60000:(r.on?r.eta:l.arrive)+r.rest;
 watchInfo(big+(r.on&&b.left>0?' · '+mins(m):''),small,link_);
 const bar=el('div','turn aboard'+(soon?' soon':''),button('round',back,icon('back')),el('span','turn-ico',icon(b.left===0&&r.on?'flag':l.kind)),el('div','turn-text',el('strong','',big),el('small','',small),r.on&&exitOut(r)?el('span','exit-tag','Leave by Exit '+exitOut(r)):null),r.on&&b.left>0&&!r.missed?el('div','turn-eta',el('strong','',String(m)),el('small','','min')):null);bar.firstChild.setAttribute('aria-label','Back');bar.setAttribute('role','status');
 if(canSpeak()){const on=voiceOn(),v=button('round voice',()=>{store.put('voice',!on);if(on)hush();else say(big+', '+small+'.',true);toast(on?'Voice off':'Voice on');drawRide();},icon(on?'sound':'mute'));v.setAttribute('aria-label','Spoken directions');v.setAttribute('aria-pressed',String(on));bar.append(v);}
 if(link_)bar.append(connStrip(link_));
 const key=big+small+r.on+exitOut(r)+m+voiceOn()+links.map(x=>x.state).join();if(r.bar!==key||!$('top').querySelector('.turn')){r.bar=key;$('top').replaceChildren(bar);if(bar.offsetHeight!==r.tall){r.tall=bar.offsetHeight;setSnap(snap,true);}}
 const state=[r.on,ask,b.left<=1,b.left>0&&clock(r.eta),r.gps,r.missed,r.stray>3,!!trip.wake,after.text,r.on?'':minutesTo(l.depart),mini.notify,mini.pip,links.map(x=>x.state).join(),clock(arrive)].join('|');
 if(!r.ui||r.state!==state){
  r.state=state;const list=r.ui?.list||el('ol','stops riding');
  if(!r.ui){const lis=stops.map((s,i)=>{const x=button('ride-stop',()=>{r.on||startRide();r.done=r.track.at[i];r.base={done:r.done,at:Date.now()};r.hand=Date.now();r.told.clear();r.told.add('on');moveRide();toast('Moved to '+s.name);},el('span','',s.name),i===stops.length-1?el('small','','Get off here'):null);x.setAttribute('aria-label',s.name+'. Tap if you’re here now');const li=el('li','',x);list.append(li);return li;}),dot=el('i','ride-dot');list.append(dot);r.ui={list,lis,dot};}
  const mineNext=!r.on&&links.find(x=>x.j===r.n),dep=mineNext?mineNext.at:l.depart,late=!r.on&&dep&&minutesTo(dep)<-1&&!l.every;
  const head=el('div','catch',el('span','board',lineChip(mineNext?mineNext.l:l),el('span','','toward '+(l.toward||'end of line'))),r.on?(b.left?el('strong','','There about '+clock(r.eta)):null):el('strong','',ask?'Tap “I’m on board” if you’re on it.':l.every?often(l):late?nextOne(l):minutesTo(dep)<1?'Leaving now':'Leaves in '+mins(minutesTo(dep))+' ('+clock(dep)+')'));
  if(!r.on&&!ask){const any=anyOf(l);if(any)head.append(any);}
  fill(...connCards(links),head,!r.on?button('primary wide',()=>{(trip.auto||=new Set()).add(r.n);startRide();moveRide(true);},icon(l.kind),'I’m on board'):null,
   ask?button('second wide',()=>{l.waited=0;l.said=Date.now();r.state='';drawRide();},icon('clock'),'Not yet, I’m still waiting'):null,
   r.missed?button('primary wide',()=>{from=null;trip=null;const d=to;directions(d);},icon('swap'),'New route from here'):null,
   r.on?button((soon?'primary':'second')+' wide',after.go,icon(after.icon),after.text):null,
   r.stray>3&&!r.missed?el('p','note tardy-note','You’re away from this line’s usual route. Check that you’re on '+l.name+'.'):null,
   wakeButton(),trip.wake?note('Keep this screen open and the phone unlocked. It can’t wake a locked phone.'):null,
   ...watchButtons(),
   el('h2','',r.on?'Your stops':'Stops on this ride'),list,
   el('div','then',el('strong','',(trip.legs[r.n+1]?'Then '+trip.legs[r.n+1].name+'. ':'')+'You’ll reach '+to.label+' about '+clock(arrive)),
    navigator.share?button('second',()=>navigator.share({text:tr('I’m on '+(l.kind==='bus'&&/^\w{1,6}$/.test(l.name)?'bus ':'the ')+l.name+' and should reach '+to.label+' about '+clock(arrive)+'.')}).catch(()=>{}),icon('share'),'Share my arrival time'):null),
   note(!r.on?'Tap “I’m on board” when you get on. Above ground the app notices by itself.':r.gps?'Following your GPS.':'No GPS here, so this is an estimate from the timetable. Tap a stop to correct it.'));
 }
 const {lis,dot,list}=r.ui;lis.forEach((li,i)=>{li.className=!r.on?'':i<b.i||i===b.i&&b.part>.12?'done':i===b.i?'now':i===lis.length-1?'goal':'';});
 dot.hidden=!r.on;if(r.on){const y=i=>lis[i].offsetTop+lis[i].offsetHeight/2,top=y(b.i)+(y(b.next)-y(b.i))*b.part;dot.style.top=top+'px';dot.className='ride-dot'+(r.gps?'':' guess');
  if(r.shown!==b.i&&!touching){r.shown=b.i;const B=$('body');B.scrollTo({top:Math.max(0,list.offsetTop+top-B.clientHeight*.4),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});}}
}
function guideTo(p){if(!here())return;guide={n:-1,seg:{points:[here().xy,p.xy]},way:null,on:null,off:null,end:p.xy,start:here().xy,name:p.name,kind:p.stop?p.kind:'place',fromHere:true,sign:p.station?bikes.current(p.station)?.sign||'':'',follow:false,station:p.station||null,need:'bikes'};go('guide');}
const voiceOn=()=>canSpeak()&&store.get('voice')!==false;
const doing={walk:'Walking',bike:'Riding',car:'Driving'};
function closeGuide(){hush();guide.lock?.release?.().catch(()=>{});guide=null;map.setGuide(null);map.setFocus([]);}
function enterGuide(){
 const g=guide;map.setRoute(null);map.setPath(null);map.setPin(g.kind==='place'?g.end:null);
 askCompass();
 // Phones only let a page start talking right after a tap, so the first words come at once.
 if(voiceOn()){if(justOff)say('You’re off.',true);say(doing[g.mode||'walk']+' to '+(g.kind==='place'?'':'the '+(g.kind==='rail'?'station, ':'stop, '))+g.name+'.',!justOff);}
 justOff=false;
 keepAwake(g);
 if(g.kind!=='place'&&!net())signAt(city,g.on?.from.xy||g.end,g.kind==='rail').then(t=>{if(guide===g&&t){g.sign=t;drawGuide();}});
 setSnap('half',true);drawGuide();fitGuide();if(!g.way)findWay();else{moveGuide();if(g.way.online)ownWay(g);}
 timer=setInterval(()=>{if(!idle())return;if(trip&&!trip.bike&&!trip.hail&&!trip.rode&&!atBoarding()&&g.n>=0&&Date.now()-(result?.fetched||0)>fresh()&&planState!=='loading')runPlan();else{if(g.follow&&here()&&!panning()&&follow==='off')map.moveTo(here().xy,zoomFor(g));if(g.station&&bikes.isOld([g.station]))bikes.refresh([g.station]).catch(()=>{});drawGuide();}},10000);
}
const fitGuide=()=>{if(follow==='off')map.fit(guide.way?.points||[guide.start,guide.end],1.6);};
// An online walk is replaced by one worked out on this phone, which names every street and knows the crossings.
async function ownWay(g){
 if(g.mode&&g.mode!=='walk')return;const was=g.way,w=await realWalk(city,{points:[g.start,g.end],on:g.on,off:g.off}).catch(()=>null);
 if(!w||guide!==g||g.way!==was)return;g.way=w;g.toldWay=null;g.at=g.last=null;moveGuide();if(!g.follow)fitGuide();
}
// After a new route: is the way it starts behind you?
function behind(w){
 if(course?.deg==null||Date.now()-course.at>10000)return false;const a=w.points[0],b=w.points.find(p=>meters(a,p)>=12)||w.points.at(-1);
 const to=Math.atan2((b[1]-a[1])*Math.cos(a[0]*Math.PI/180),b[0]-a[0])*180/Math.PI;return Math.abs((to-course.deg+540)%360-180)>135;
}
async function findWay(a){
 const g=guide,x={points:[a||g.start,g.on?g.on.from.xy:g.end],on:g.on||(g.kind==='rail'&&city!=='sf'?{kind:'rail',name:'',from:{name:'station'}}:null),off:a?null:g.off};if(g.finding)return;g.finding=true;const foot=!g.mode||g.mode==='walk';let lost=false,w=foot?await realWalk(city,x).catch(()=>null):null;
 // Rides, drives and walks outside the app's own maps are looked up online, a limited number of times.
 if(!w&&guide===g&&meters(x.points[0],x.points.at(-1))>30&&(g.asks=(g.asks||0)+1)<=15){const r=await street({walk:'WALK',bike:'BIKE',car:'CAR'}[g.mode||'walk'],...foot?await doorEnds(x,x.points[0],x.points.at(-1)):[x.points[0],x.points.at(-1)],walkable(x.points[0])).catch(()=>false);w=r?.way||null;lost=r===false;}
 g.finding=false;if(guide!==g)return;
 // The service can be busy for a moment. That isn't the same as having no way, so it's asked again, a little later each time.
 g.failed=lost?(g.failed||0)+1:0;if(lost&&g.failed<4)setTimeout(()=>{if(guide===g&&!g.way)findWay(here()?.xy);},[4000,12000,30000][g.failed-1]);
 if(w){g.back=!!a&&foot&&behind(w);if(g.back&&w.steps[0]){const name=w.steps[0].text.match(/ along (.+)$/)?.[1];w={...w,steps:[{...w.steps[0],text:name?'Turn around onto '+name:'Turn around'},...w.steps.slice(1)]};}g.way=w;g.at=g.last=null;g.lost=false;g.strays=0;g.joined=!!a;if(!g.follow)fitGuide();}g.tried=true;moveGuide();
}
function moveGuide(){
 const g=guide;if(!g)return;const h=here();g.at=null;
 if(h&&g.way){const p=progress(g.way,h.xy),foot=!g.mode||g.mode==='walk';
  // On foot a parallel street can be 50 m away, so the allowance is tighter than in a car.
  if(p.off<(foot?Math.max(30,Math.min(55,h.acc*1.5)):Math.max(45,Math.min(90,h.acc)))){g.at=g.last=p;g.joined=true;g.strays=0;g.lost=false;}
  else if(h.acc<(foot?60:70)&&!(foot&&h.speed>4)){
   if(h.at!==g.strayAt){g.strayAt=h.at;g.strays=(g.strays||0)+1;if(g.strays===1)g.strayFrom=Date.now();}
   // Every walk is watched, also the one after a train. A walk you're only looking at from far away is left alone.
   // Two readings at least five seconds apart, so one jump of the GPS doesn't count.
   if(g.strays>=2&&Date.now()-g.strayFrom>=5000&&(g.joined||g.fromHere||foot&&p.off<500)){
    // Starting somewhere else than planned, such as another door of the station, just gets a new route.
    if(!g.lost){g.asked=0;if(g.joined){g.lost=true;navigator.vibrate?.([300,120,300]);if(voiceOn())say('You’re off the route. Finding a new way.',true);}}
    g.away=p.off;
    if((meters(h.xy,g.end)<4000||!foot)&&Date.now()-(g.asked||0)>(foot?12000:20000)&&!g.finding){g.asked=Date.now();findWay(h.xy);}
   }
  }
  // A moment to see the whole way first, then the map stays with you.
  g.first||={xy:h.xy,at:Date.now()};if(!g.follow&&(meters(h.xy,g.first.xy)>12||Date.now()-g.first.at>6000)&&(g.at||meters(h.xy,g.end)<600))g.follow=true;
  if(g.follow&&!panning()&&follow==='off')map.moveTo(h.xy,zoomFor(g));}
 if(g.on&&trip&&g.n>=0&&boarded(g.n)){openBoard(g.n,true,true);return;}
 if(g.on&&trip&&g.n>=0&&!g.station&&maybeAboard(g.n)){openBoard(g.n,false,true);return;}
 drawGuide();speakGuide();
}
// Walking the mapped path, at the pace that makes the whole way take what the lists say it takes.
function pace(g){if(g.rate)return g.rate;const s=(!g.mode||g.mode==='walk')&&g.way?footSeconds(g.start,g.end):null;return typeof s==='number'&&s>60?Math.min(90,Math.max(35,g.way.meters/(s/60))):74;}
const zoomFor=g=>({bike:1.1,car:.75}[g.mode]||1.7);
function speakGuide(){
 const g=guide,w=g?.way;if(!w)return;const exit=w.into,side=w.side?' on your '+w.side:'',spot=exit?.number?'Exit '+exit.number:exit?exit.name||'the station entrance':g.name,l=g.on,m=l?minutesTo(g.dep??l.depart):0,leaves=l?.loop?'. The Loop has no timetable, just line up':l?.every?'. '+(l.kind==='bus'?'The shuttle':l.name)+' comes about every '+l.often+' min':l&&m>=1?'. '+(l.kind==='bus'?'Bus ':'')+l.name+' leaves in '+m+' min':'';
 const text=cue(g,{goal:spot+side,arrived:(exit?'You’re at '+spot+'. Follow the signs inside.':g.station?'You’re at the YouBike station, '+g.name+'.'+(g.need==='docks'?' Return your bike here.':''):'You’ve arrived at '+g.name+'.')+(leaves&&leaves.slice(1)+'.'),summary:mins(Math.max(1,Math.ceil((g.at?.left??w.meters)/pace(g))))+', '+metric(g.at?.left??w.meters)+leaves});
 if(text&&voiceOn())say(text,/ now\.$/.test(text));
}
const metric=far;
function drawGuide(){
 const g=guide;if(!g)return;if(g.n>=0&&trip?.legs[g.n]&&!g.station)g.on=trip.legs[g.n];
 const w=g.way,p=g.at||(g.joined&&!g.lost?g.last:null),what=g.kind==='rail'?'station':g.kind==='bus'?'stop':'destination',exit=w?.into,left=p?p.left:w?.meters??meters(g.start,g.end)*1.24,here_=p&&p.left<(g.mode==='car'?35:g.mode==='bike'?28:22),k=p?p.step:0;
 const goal=exit?(exit.number?'Exit '+exit.number:exit.name||'the station entrance'):g.name;
 const side=w?.side?' on your '+w.side:'';let ico,big,small;
 if(here_){ico='flag';big=exit?'Go in at '+goal:'You’re at '+(g.kind==='place'?g.name:'the '+what);small=exit?'Follow signs for the '+(g.on?.name||'platform'):g.on?'Look for the sign: '+(g.sign||g.name):'';}
 else if(g.lost){ico='swap';big='You’re off the route';small=g.finding?'Finding a new way…':'Head back to the blue line, '+metric(g.away)+' away';}
 else if(g.back&&p&&p.done<12){ico='swap';big='Turn around';small='';}
 else if(!w){ico='ahead';big=g.tried?'Head toward the '+(g.kind==='place'?'red pin':'marked '+what):'Working out the walk…';small=g.failed?g.failed<4?'Directions couldn’t load. Trying again…':'Directions couldn’t load. Check your connection.':g.tried?'Street details are missing here, so there are no turn-by-turn steps.':'';}
 else if(p){const next=w.steps[k+1],d=(w.steps[k]?.to??w.cum.at(-1))-p.done;ico=next?next.icon:'flag';big=next?next.text:(exit?goal:g.name)+(side?side:' ahead');small='In '+metric(next?d:p.left);if(d<12&&next)small='Now';}
 else{const s=w.steps[0];ico=s?.icon||'ahead';big=(g.off&&w.out?.number?'Leave by Exit '+w.out.number+', then '+(s?s.text[0].toLowerCase()+s.text.slice(1):'walk'):s?.text)||'Walk to '+goal;small=s?'For '+metric(s.meters):'';}
 const links=g.n>=0&&g.on&&!g.station&&trip?connections(g.n,Date.now()+(here_?0:left/(g.rate||74))*60000,!!here_,Date.now()+(here_?0:left/Math.max(BRISK,g.rate||74))*60000):[],link_=worst(links);
 watchInfo(big,small,link_);
 g.dep=links.find(x=>x.j===g.n)?.at;
 const bar=el('div','turn',button('round',back,icon('back')),el('span','turn-ico',icon(ico)),el('div','turn-text',el('strong','',big),small?el('small','',small):null));bar.firstChild.setAttribute('aria-label','Back');bar.setAttribute('role','status');
 if(canSpeak()){const on=voiceOn(),b=button('round voice',()=>{store.put('voice',!on);if(on)hush();else say(big+(small&&/^(In|For) /.test(small)?', '+small[0].toLowerCase()+small.slice(1):'')+'.',true);toast(on?'Voice off':'Voice on');drawGuide();},icon(on?'sound':'mute'));b.setAttribute('aria-label','Spoken directions');b.setAttribute('aria-pressed',String(on));bar.append(b);}if(link_)bar.append(connStrip(link_));$('top').replaceChildren(bar);if(bar.offsetHeight!==g.tall){g.tall=bar.offsetHeight;setSnap(snap,true);if(!g.follow)fitGuide();}
 const minutes=Math.max(1,Math.ceil(left/pace(g))),target=el('div','target');
 target.append(...[el('span','target-ico',icon(g.kind==='rail'?'rail':g.kind==='bus'?'bus':g.station?'bike':'pin')),el('div','row-text',el('strong','',g.name),g.sign?el('span','sign',g.sign):null,el('small','',here_?'You’ve arrived':mins(minutes)+' '+({bike:'ride',car:'drive'}[g.mode]||'walk')+' · '+metric(left))),exit?.number?el('span','exit-big',el('small','','Exit'),exit.number):null].filter(Boolean));
 const out=[...connCards(links),target,...(links.length?watchButtons():[])];
 if(g.station){const s=bikes.current(g.station),n=g.need==='docks'?s?.docks:s?.bikes;if(s)out.push(el('div','catch',el('span','rack'+(n<3?' low':''),rack(g.station,g.need)+' now'),n?null:el('small','tardy','Go back to pick another station.')));}
 if(g.then)out.push(button((here_?'primary':'second')+' wide',g.then[2],icon(g.then[1]),g.then[0]));
 if(g.legs>g.leg+1)out.push(button((here_?'primary':'second')+' wide',()=>openLeg(g.leg+1,true),icon(g.leg?'walk':'bike'),g.leg?'Bike returned: walk the last part':'Got a bike: start riding'));
 if(g.on&&g.n>=0&&g.on.stops?.length>1)out.push(button((here_||!g.on.every&&minutesTo(g.dep??g.on.depart)<0?'primary':'second')+' wide',()=>openBoard(g.n,true,true),icon(g.on.kind),'I’m on board: show my stops'));
 if(g.sign&&!here_&&!g.station)out.push(note('Look for '+g.sign+' on the '+(g.kind==='rail'?'station':'stop')+' sign.'));
 if(g.on){const x=links.find(x=>x.j===g.n),l=x?x.l:g.on,dep=x?x.at:l.depart,any=anyOf(g.on),box=el('div','catch',el('span','board',lineChip(l),el('span','','toward '+(l.toward||'end of line'))));const m=minutesTo(dep);box.append(...[l.where?el('small','','Boards at: '+l.where+'. The pin is approximate, so follow the '+(l.loop?'Loop':'CES shuttle')+' signs.'):null,el('strong','',l.every?often(l):m<-1?(left<90?'Did you get on?':nextOne(l)):m<1?'Leaving now':'Leaves in '+mins(m)+' ('+clock(dep)+')')].filter(Boolean));
  if(!links.length&&!l.every&&!here_&&p&&m>=-1&&m<Math.floor(left/BRISK)){const next=upcoming(l).find(x=>x.at>Date.now()+left/74*60000);box.append(el('small','tardy',next?'Tight. After that: '+next.name+' in '+minutesTo(next.at)+' min.':'You may not make this one.'));}if(any)box.append(any);out.push(box);}
 if(w){const list=el('ol','turns');if(w.out?.number)list.append(el('li','',icon('flag'),el('span','','Leave the station by Exit '+w.out.number)));w.steps.forEach((s,i)=>{const li=el('li',p&&i<k?'done':p&&i===k?'now':'',icon(s.icon),el('span','',s.text),el('small','',metric(s.meters)));if(p&&i===k)li.setAttribute('aria-current','step');list.append(li);});list.append(el('li','last',icon('flag'),el('span','',(exit?'Go in at '+goal:g.name)+side)));out.push(list);}
 const spot=exit?.xy||g.end;out.push(link('See the '+(g.kind==='place'?'place':exit?'entrance':what)+' in Street View','https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+spot.map(v=>v.toFixed(6)).join('%2C'),'second wide'));
 if(city==='w')out.push(note('There’s no street map here yet. The blue line shows the path.'),link('Open this in Google Maps','https://www.google.com/maps/dir/?api=1&travelmode='+({bike:'bicycling',car:'driving'}[g.mode]||'walking')+'&destination='+g.end.map(v=>v.toFixed(6)).join('%2C')+(g.fromHere?'':'&origin='+g.start.map(v=>v.toFixed(6)).join('%2C')),'second wide'));
 if(!here())out.push(button('second wide',()=>{geoState==='denied'?toast(geoMessage()):locate();askCompass();},icon('me'),'Follow my position'));
 out.push(note('Check crossings and signs as you go; mapped paths can be out of date.'));fill(...out);
 const walked=[];if(w&&p){for(let i=0;i<w.points.length&&w.cum[i]<=p.done;i++)walked.push(w.points[i]);const n=walked.length;if(n&&n<w.points.length){const t=(p.done-w.cum[n-1])/(w.cum[n]-w.cum[n-1]||1);walked.push([0,1].map(q=>w.points[n-1][q]+(w.points[n][q]-w.points[n-1][q])*t));}}
 const turns=w?w.steps.slice(1).map(s=>w.points[w.cum.findIndex(c=>c>=s.from-.01)]).filter(Boolean):[];
 map.setGuide({points:w?.points||[here()&&g.fromHere?here().xy:g.start,g.end],walked,turns,exits:(w?.exits||[]).map(x=>({...x,use:x===w.into||x===w.out}))});
 map.setFocus(g.kind==='place'?[]:[{key:'guide',name:g.name,xy:g.on?.from.xy||g.end,rail:g.kind==='rail',colors:[g.on?.color||'#07533f'],walk:g.sign||(g.kind==='rail'?'Station':'Your stop'),stop:null}]);
}

// ---------- stops and pins ----------
function tapMap(stop,xy,onMe){if(['pick','routes','trip','guide','ride','line'].includes(screen))return;if(onMe&&here()){if(screen!=='near')go('near');return;}if(stop){openStop({name:stop.name,xy:stop.xy,kind:stop.rail?'rail':'bus',...(stop.ferry?{ferry:true,sub:'Ferry terminal'}:{})});return;}if(!map.covers(xy)||!inside(xy,city))return;openPlace({name:'Dropped pin',label:'Dropped pin',xy});}
function openPlace(p){const again=screen==='place';place=p;if(again)enterPlace();else go('place');}
const railMode=s=>s.mode==='MRT'||s.mode==='BART'||s.mode==='Caltrain';
const openStop=s=>openPlace({...s,label:s.name,stop:true});
const compass={N:'Northbound',E:'Eastbound',S:'Southbound',W:'Westbound',NE:'Northeastbound',NW:'Northwestbound',SE:'Southeastbound',SW:'Southwestbound'};
function enterPlace(){
 fixing=null;const p=place,mark=p.stop&&(stopFor(p.name,p.xy,p.kind==='rail')||stopFor(p.name,p.xy,p.kind!=='rail'));map.setRoute(null);map.setPath(null);map.setPin(mark?null:p.xy);map.setFocus(mark?[focusOn(mark,p.xy)]:[]);$('top').replaceChildren(header(p.name,p.sub||(p.stop?(p.kind==='rail'?'Station':'Stop'):here()?walkMinutes(here().xy,p.xy)?walkMinutes(here().xy,p.xy)+' min walk away':distance(meters(here().xy,p.xy))+' away':null)));setSnap('half',true);map.near(p.xy);
 const way=el('p','way');if(here()&&meters(here().xy,p.xy)<2500){const m0=meters(here().xy,p.xy);way.textContent=m0<25?'You’re here.':walkMinutes(here().xy,p.xy)?walkMinutes(here().xy,p.xy)+' min walk from you':distance(m0)+' away';if(m0>=25){const a=here().xy;map.setPath([a,p.xy]);map.fit([a,p.xy]);askWalks(a,[p.xy]).then(()=>{if(place!==p||screen!=='place')return;const min=walkMinutes(a,p.xy);if(min){way.textContent=min+' min walk from you';if(!p.stop&&!p.sub)$('top').replaceChildren(header(p.name,min+' min walk away'));}return walkPath(city,a,p.xy);}).then(w=>{if(!w||place!==p||screen!=='place')return;map.setPath(w.points);map.fit(w.points);if(w.streets.length)way.textContent+=', along '+w.streets.slice(0,3).join(', then ');}).catch(()=>{});}}
 const target={label:p.label,sub:p.sub||'',xy:p.xy},acts=el('div','acts place-acts');
 if(cities[city].engine)acts.append(button('primary',()=>directions(target),icon('next'),'Directions'),button('second',()=>{from=target;to=null;side='to';saveAs=null;go('search');},'Start here'));
 else acts.append(link('Directions in Google Maps','https://www.google.com/maps/dir/?api=1&travelmode=transit&destination='+p.xy.map(v=>v.toFixed(6)).join('%2C'),'primary'),button('second',()=>{to=target;from=null;how='car';go('routes');},icon('car'),'Drive, bike or walk'));
 if(here()&&meters(here().xy,p.xy)>=40&&meters(here().xy,p.xy)<2500)acts.append(button('second',()=>guideTo(p),icon('walk'),'Walk there'));
 if(p.stop&&cities[city].engine)acts.append(keepButton(p));
 for(const k of slots())acts.append(button('second',()=>savePlace(k,target),icon(k),'Save as '+slotName(k)));
 if(!p.stop)acts.append(button('second',()=>{fixing=p;go('pick');},icon('map'),'Move pin'));acts.append(googlePlace(p));
 const list=el('div','near');$('body').replaceChildren(...(way.textContent?[way]:[]),acts,list);
 if(!cities[city].engine){list.append(note('Trip planning for Taichung isn’t built in yet. Google Maps will receive this destination.'));return;}
 fillPlace(p,list);timer=setInterval(()=>{if(idle())fillPlace(p,list);},net()?240000:40000);
}
async function fillPlace(p,list){
 const job=++boardJob,c=city,ok=()=>job===boardJob&&place===p&&screen==='place'&&c===city;if(!list.childNodes.length)list.append(skeleton());
 try{
  if(!p.stop){const got=await cities[c].engine.nearbyLines(p.xy);if(!ok())return;got.rows=await timeRows(p.xy,got.rows);if(!ok())return;list.replaceChildren(el('h2','','Leaving near here'),...byLine(got.rows).slice(0,HOME_LINES).map(lineBlock),...(got.rows.length?[]:[note('Nothing is due to leave near here soon.')]),...(got.note?[note(got.note)]:[]));return;}
  const special=await cities[c].engine.stopInfo?.(p);if(!ok())return;
  if(special){list.replaceChildren(...(special.loop?loopStop(special):special.rail?[el('h2','','Las Vegas Monorail'),note(special.where+(special.open?.open?', until '+clock(special.open.until)+'.':'. Closed right now, opens at '+clock(special.open?.from)+'.')),note('$6.25 a ride at the station, less online.'),link('Tickets and hours','https://www.lvmonorail.com/')]:shuttleStop(special)));return;}
  if(cities[c].net){const got=await cities[c].engine.nearbyLines(p.xy);if(!ok())return;const mine=got.rows.filter(r=>p.ferry?r.ferry&&meters(r.xy,p.xy)<250:r.stop===p.name&&meters(r.xy,p.xy)<60);list.replaceChildren(el('h2','','Departures'),...mine.map(nearRow),...(mine.length?[]:[note('Nothing is due to leave here soon.')]),credit());return;}
  if(c==='sf'){if(!p.live||Date.now()-p.live.at>240000)p.live={at:Date.now(),got:await bay.nearbyLines(p.xy)};const got=p.live.got;if(got.online)await bay.retime(got.rows);if(!ok())return;const mine=got.online?got.rows.filter(r=>p.kind==='rail'?r.kind==='rail'&&meters(r.xy,p.xy)<220&&!apart(p.name,r.stop):meters(r.xy,p.xy)<45):[];if(mine.length){list.replaceChildren(el('h2','','Departures'),...mine.map(nearRow),credit());return;}}
  const all=await cities[c].locations(),simple=p.name.toLowerCase(),points=all.filter(s=>s.name.toLowerCase()===simple&&meters(s.xy,p.xy)<(railMode(s)?170:380)&&(railMode(s)===(p.kind==='rail')||c==='sf')).sort((a,b)=>meters(a.xy,p.xy)-meters(b.xy,p.xy));
  const rail=points.filter(railMode).slice(0,1),groups=[...rail,...points.filter(s=>s.mode==='Bus'||s.mode==='Muni').slice(0,6)],nodes=[];
  const boards=await Promise.all(groups.map(s=>cities[c].engine.board(s).catch(()=>null)));if(!ok())return;
  groups.forEach((s,i)=>{nodes.push(el('h2','',compass[s.bearing]||(s.mode==='Bus'||s.mode==='Muni'?(groups.length>1?'Stop '+(c==='tc'?i+1:s.id||i+1):'Departures'):'Departures')));
   const by=new Map();for(const d of boards[i]||[]){const k=d.name+'|'+d.toward;if(!by.has(k))by.set(k,{...d,times:[]});by.get(k).times.push(d.time);}
   for(const d of by.values()){const badge=lineChip(d);badge.at=s;badge.classList.add('can');nodes.push(el('div','dep',el('span','dep-main',badge,el('strong','','to '+(d.toward||'end of line'))),el('span','dep-time'+(d.live?' is-live':''),el('strong','',until(d.times[0])),d.times.length>1?el('small','','then '+[...new Set(d.times.slice(1,3).map(t=>Math.max(1,minutesTo(t))))].join(', ')):null,d.untracked?el('small','',NOT_TRACKED):null,liveTag(!!d.live&&!d.untracked))));}
   if(!by.size)nodes.push(note(boards[i]===null?'Departures couldn’t load.':'No departure times right now.'));
   if((s.mode==='Bus'||s.mode==='Muni')&&s.routes.length)nodes.push(note('Lines here: '+[...s.routes].sort(new Intl.Collator('en',{numeric:true}).compare).join(', ')));
   if(s.special)nodes.push(note('Highway buses: 1550A, 1728'),link('Official live arrivals for highway buses',tp.officialSouth));});
  if(!groups.length)nodes.push(note('No departures are listed for this stop.'));list.replaceChildren(...nodes);
 }catch{if(ok()&&!list.querySelector('.dep'))list.replaceChildren(note('Departures couldn’t load.'),button('text',()=>fillPlace(p,list),'Try again'));}
}

// A Vegas Loop station: where it is and where the cars go.
function loopStop(s){return [el('h2','','Vegas Loop'),note(s.where+'. The pin is approximate. '+(s.open?.open?'Open until about '+clock(s.open.until)+'.':s.open?'Opens about '+clock(s.open.from)+'.':'Closed right now.')),...s.rides.map(r=>el('div','dep',el('span','dep-main',el('strong','','to '+r.to)),el('span','dep-time',el('strong','','About '+r.min+' min'),el('small','',r.free?'Free':'Ticket')))),note('Tesla cars in tunnels, without a timetable or live wait times. Rides between LVCC halls are free. The LVCC and Encore stations open for conventions; their CES hours aren’t published yet.'),link('Tickets and hours','https://vegasloop.com/tickets')];}
// A CES shuttle stop: which routes, and when.
function shuttleStop(s){
 const now=Date.now(),out=[el('h2','','CES shuttle stop'),note(s.where+'. The pin is approximate, so follow the CES signs. Free with a CES badge.')];
 for(const r of s.routes){const w=ces.nextFor(r,s.hall?'out':'in',now),chip=lineChip({kind:'bus',name:r===9?'Tech Express':'CES '+r,color:ces.colors[r]}),to=r===9?(s.stop==='plaza'?'to Venetian Expo':'to the LVCC'):s.hall?'to '+ces.hotels.filter(h=>h.route===r).map(h=>h.name).join(', '):ces.toExpo(r)?'to the LVCC or Venetian Expo':'to the LVCC';
  out.push(el('div','dep',el('span','dep-main',chip,el('strong','',to)),el('span','dep-time',el('strong','',w?w.now?'Every '+w.every+' min':dayOf(w.from):'Finished'),w?el('small','',(w.now?'until '+clock(w.until):'from '+clock(w.from))):null)));}
 out.push(button('second wide',openCes,icon('ces'),'Open the CES guide'));return out;
}
function openCes(){cesGuide({planner:{open:openPlanner,sync:runSync},m:$('menu'),el,button,link,note,icon,row,lineChip,store,ces,meters,here:()=>me?.city==='lv'?me.xy:null,go:(p,start=null,leave=0)=>{$('menu').close();if(city!=='lv'){cityChosen=true;setCity('lv');}directions(p);if(start||leave>Date.now()+5*60000){from=start;if(leave>Date.now()+5*60000)when=leave;enterRoutes();}},show:p=>{$('menu').close();if(city!=='lv'){cityChosen=true;setCity('lv');}openPlace(p);},
 hotels:async t=>cesData.lodgings((await placesIn('lv',t,me?.city==='lv'?me.xy:cities.lv.start))||[]).map(p=>({label:p.label,sub:p.address||'',xy:p.xy})),
 locate:cesLocate,
 home:p=>{const v=store.get('home.lv'),h=v?.length>=4?{label:v[1],sub:'',xy:v.slice(2,4)}:null;if(p===undefined)return h;if(p&&(!h||store.get('home.lv.ces')))if(store.put('home.lv',['Hotel',p.label,...p.xy]))store.put('home.lv.ces',true);},
 calendar:{available:gcal.available,signedIn:gcal.signedIn,connected:gcal.connected,signIn:connectCalendar,range:gcal.loadEvents}});}
// ---------- My CES days ----------
const cesLocate=async t=>{const p=readLocation(t);if(p.online)return null;if(p.xy)return inside(p.xy,'lv')?{xy:p.xy}:null;for(const [i,x] of p.tries.entries()){const f=await placesIn('lv',x,cities.lv.start)||[],hit=i<p.address?f.find(o=>sameAddress(x,o)):f[0]?.match<=.4?f[0]:null;if(hit)return hit;}return null;};
async function stayFromLink(name){
 if(city!=='lv'){cityChosen=true;setCity('lv');}
 let p=null;try{p=cesData.lodgings(await placesIn('lv',name,cities.lv.start)||[]).find(x=>x.label.toLowerCase().includes(name.toLowerCase()));}catch{}
 const h=ces.hotels.find(q=>q.name.toLowerCase()===name.toLowerCase());
 if(!p&&!h){toast('That hotel wasn’t found. Choose it in the CES guide.');return;}
 store.put('ces.hotel',h?h.name:'none');store.put('ces.stay',h?null:{label:p.label,sub:p.sub||'',xy:p.xy});
 const at=h?cesData.HOTELS[h.name]:p.xy,v=store.get('home.lv');if(at&&(!v||store.get('home.lv.ces')))if(store.put('home.lv',['Hotel',h?h.name:p.label,...at]))store.put('home.lv.ces',true);
 toast('CES hotel set: '+(h?h.name:p.label));if(screen==='home')drawHome();
}
const cesStay=()=>{const name=store.get('ces.hotel'),h=ces.hotels.find(q=>q.name===name),any=store.get('ces.stay');if(h&&cesData.HOTELS[h.name])return {label:h.name,xy:cesData.HOTELS[h.name]};return any||null;};
let syncing=null;
function runSync(){return syncing||=syncCes({calendar:{range:gcal.loadEvents},ces,data:cesData,meters,locate:cesLocate,store,own:gcal.account()}).finally(()=>{syncing=null;});}
// Keeps the planner current on its own: on opening, on coming back, and every ten minutes while the app is open.
async function freshCes(age=600000){
 if(!ces.on(Date.now())||!gcal.connected()||!gcal.signedIn()||Date.now()-(store.get('ces.synced')||0)<age)return false;
 try{if(await runSync()===null)return false;}catch{return false;}redrawPlanner();if(screen==='home')drawHome();return true;
}
function openPlanner(){
 // An expired pass renews on the way in, and the planner opens again on the way back.
 if(!gcal.signedIn()&&gcal.canRenew()&&navigator.onLine){store.put('ces.pm',Date.now());if(gcal.renew())return;}
 if($('menu').open)$('menu').close();
 dayPlanner({el,button,note,icon,createMap,store,ces,meters,walk:vegas.quick,stay:cesStay,here:()=>here()?.xy,account:gcal.account,signedIn:gcal.signedIn,signIn:()=>{store.put('ces.pm',Date.now());connectCalendar();},refresh:()=>freshCes(30000),
  go:x=>{if(city!=='lv'){cityChosen=true;setCity('lv');}directions({label:x.title,sub:x.sub,xy:x.xy,event:{title:x.title,at:x.at}});}});
}
function plannerCard(){
 if(!ces.on(Date.now()))return null;const now=Date.now(),list=[...(store.get('ces.day')||[]),...(store.get('ces.miss')||[])].filter(x=>(x.end||x.at+18e5)>now&&x.at>=ces.vegasMoment('2027-01-04',0)&&x.at<ces.vegasMoment('2027-01-09',0)).sort((a,b)=>a.at-b.at);
 if(city!=='lv'&&!list.length)return null;// Something that began yesterday and is still open, like a two-day showcase, belongs to today.
 const onDay=x=>ces.vegasTime(Math.max(x.at,now)).date,short=list.filter(x=>!x.end||x.end-x.at<=12*36e5),day=list.length?(short.length?short:list).map(onDay).sort()[0]:null,there=list.filter(x=>onDay(x)===day),m=there.filter(fixed).length;
 return button('event tap ces',openPlanner,icon('calendar'),el('span','row-text',el('strong','','My CES days'),el('small','',day?dayOf(ces.vegasMoment(day,720))+': '+m+(m===1?' meeting, ':' meetings, ')+(there.length-m)+(there.length-m===1?' party':' parties'):'Meetings, parties, map and timeline')),el('span','event-go','Open'));
}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')freshCes(60000);});
setInterval(()=>{if(document.visibilityState==='visible')freshCes();},60000);
// Coming back from Google after signing in from the planner opens it again.
if(Date.now()-(store.get('ces.pm')||0)<18e5){store.drop('ces.pm');if(signedBack)setTimeout(openPlanner,0);}
if(launch?.key==='ces'){launch=null;setTimeout(openPlanner,0);}
freshCes(0);
// ---------- city and sources ----------
function openMenu(){
 const m=$('menu'),shut=()=>m.close(),x=button('round',shut,icon('close'));x.setAttribute('aria-label','Close');
 const list=el('div','cities');for(const [k,c] of Object.entries(cities)){const b=button('row',()=>{shut();cityChosen=true;worldwide=k==='w';if(k!==city){pauseFollow(true);setCity(k);}},el('span','row-text',el('strong','',c.name),el('small','',k==='w'?'Trips anywhere, from Transitous':k==='lv'?'Buses, Monorail'+(ces.on(Date.now())?' and CES shuttles':''):k==='la'?'Santa Barbara to Orange County':k==='tc'?'Map only':k==='tp'?'Live buses and MRT timetable':'Muni and BART timetable')));b.setAttribute('aria-pressed',String(k===city));list.append(b);}
 const train=city==='sf'?[link('Caltrain','https://www.caltrain.com/')]:[link('Taiwan Railway (TRA)','https://www.railway.gov.tw/tra-tip-web/tip?lang=EN_US'),link('High Speed Rail','https://en.thsrc.com.tw/')];
 const src=city==='tc'?[link('TDX transport data','https://tdx.transportdata.tw/'),link('Taichung City open data','https://opendata.taichung.gov.tw/')]:city==='sf'?[link('511.org','https://www.511.org/'),link('Caltrain','https://www.caltrain.com/'),link('Transitous and its sources','https://transitous.org/sources/'),link('DataSF addresses','https://data.sf.gov/Geographic-Locations-and-Boundaries/San-Francisco-Addresses-Enterprise-Addressing-Syst/3mea-di5p'),link('DataSF streets','https://data.sf.gov/Geographic-Locations-and-Boundaries/Streets-Active-and-Retired/3psu-pn9h')]:city==='lv'?[link('CES transportation',ces.TRANSPORT),link('Las Vegas Monorail','https://www.lvmonorail.com/')]:net()?[]:city==='tp'?[link('Taipei open data','https://data.taipei/'),link('Taipei city buses','https://data.taipei/dataset/detail?id=62bc76da-6e6b-46ee-8976-c1945092d504'),link('Taipei district boundaries','https://uptilev.gov.taipei/arcgis/rest/services/UrbanPlan2/UrbanPlan2/MapServer/3')]:[link('Taichung buses','https://citybus.taichung.gov.tw/cms/en/')];
 const tongues=el('div','tongues');for(const [k,name] of Object.entries(languages)){const b=asIs(button('chip',()=>{if(k!==lang)setLanguage(k);},name));b.lang=k;b.setAttribute('aria-pressed',String(k===lang));tongues.append(b);}
 m.replaceChildren(...[el('div','bar',el('div','bar-text',el('strong','','City')),x),list,el('h2','','Language'),tongues,...(lang==='en'?[]:[note('Company, booth, event, dish and most street names stay in their original language.')]),ces.on(Date.now())?button('second wide',openCes,icon('ces'),'CES® 2027 guide'):null,...(net()?[]:[el('h2','','Trains this app doesn’t plan'),el('div','links',...train)]),el('h2','','Data sources'),el('div','links',...src,link('Weather data by Open-Meteo.com','https://open-meteo.com/'),link('Transitous (worldwide trips)','https://transitous.org/sources/'),link('High-speed rail times: MOTC TDX','https://tdx.transportdata.tw/'),link('City names: GeoNames (CC BY 4.0)','https://www.geonames.org/'),link('© OpenStreetMap contributors','https://www.openstreetmap.org/copyright'),link('OpenMapTiles','https://www.openmaptiles.org/'),link('OpenFreeMap','https://openfreemap.org/'),link('Overture Maps places','https://overturemaps.org/'),link('ODbL license','https://opendatacommons.org/licenses/odbl/1-0/')),el('h2','','About'),el('div','links',link('Source code and contact','https://github.com/sungmbh/next-stop'),link('Support Transitous','https://transitous.org/donate/')),note('Your saved places and recent places stay on this phone. For trips in the Bay Area, Las Vegas, Los Angeles and worldwide, your start and destination are sent to Transitous, and so are address searches in Las Vegas, Los Angeles and worldwide. In Taipei, that only happens for driving, cycling, long walks and when the built-in timetables have no route. The list of lines near you and a stop’s departures use it too, except in Taipei. Driving times send your start and destination to TomTom.'),note('For places outside the five cities, the app downloads the lists for the area you’re in or search in from its own site.'),note('App version '+(new URL(import.meta.url).searchParams.get('v')||'')+'.')].filter(Boolean));
 m.onclick=e=>{if(e.target===m)shut();};if(!m.open)m.showModal();
}
function setCity(c){
 vegas.useShuttles(shuttlesOn());
 city=c;store.put('city',c);++planJob;++nearJob;near=null;nearAt=null;nearError=false;nearAll=false;result=null;planned='';from=to=trip=place=null;modes=new Set(['bus','metro']);
 if(me)geoState=mine(c)?'on':'elsewhere';map.setCity(c,here()?here().xy:cities[c].start,{map:c==='tp'?tp.graph().catch(()=>{}):null,areas:firstRows});if(here())map.setMe(me.xy,me.acc);
 $('map-credit').textContent=c==='w'?'© OpenStreetMap, OpenMapTiles, Overture Maps':cities[c].away||c==='sf'?'© OpenStreetMap contributors, Overture Maps':'© OpenMapTiles © OpenStreetMap contributors';mapStops=[];endsSoon='';when=null;firstRows.then(()=>city===c?cities[c].engine?.mapData():null).then(d=>{if(!d)return;if(city!==c)return;const list=[],groups=new Map();d.stops.forEach((s,i)=>{const x={...s,key:c+i};if(s.rail){list.push(x);return;}let g=groups.get(s.name);if(!g)groups.set(s.name,g=[]);let m=g.find(k=>meters(k[0].xy,s.xy)<220);if(!m)g.push(m=[]);m.push(x);});
  for(const g of groups.values())for(const m of g){if(m.length===1){list.push(m[0]);continue;}list.push({...m[0],key:m[0].key+'g',group:true,xy:[0,1].map(k=>m.reduce((a,x)=>a+x.xy[k],0)/m.length)});for(const x of m)list.push({...x,single:true});}
  mapStops=list;map.setStops(list);map.setLines(d.lines);if(screen==='home')showNearest();}).catch(()=>{});
 show('home');
}
$('zoom-in').onclick=()=>map.zoom(1.6);$('zoom-out').onclick=()=>map.zoom(1/1.6);
$('locate').onclick=()=>{
 if(follow!=='off'){pauseFollow(true);toast('Location follow paused.');return;}
 askCompass();followState('waiting');if(followFix(here()))return;
 if(me&&!here()){pauseFollow(true);toast(geoMessage());return;}
 // Show the last known position at once; following starts when a good fix arrives.
 const last=here();if(last){guide?map.moveTo(last.xy,zoomFor(guide)):map.near(last.xy);}toast(last?'Your last known position. Waiting for better GPS to follow you…':'Finding your location…');locate();
 if(follow==='waiting')followTimer=setTimeout(()=>{pauseFollow();toast(here()?'GPS is weak here, so the map isn’t following you.':geoMessage());},15000);
};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){hiddenAt=Date.now();keepTrip();pauseFollow();if(!watching())stopWatch();else{watchTick();postStatus();}return;}pannedAt=0;clearStatus();store.drop('trip');if(hiddenAt&&Date.now()-hiddenAt>CITY_HOLD)cityChosen=false;const reset=reopen();if(!cityChosen&&screen==='home'&&me&&me.city!==city&&Date.now()-me.at<60000)setCity(me.city);if(store.get('geo'))locate();checkVersion();loadCalendar();if($('menu').open)sheetNow?.();if(screen==='home'&&!reset||screen==='near')loadNear();if(screen==='routes'||screen==='trip'&&!trip.rode&&!trip.bike)runPlan();});
// A fix has to reach a session that's already open, even mid-trip: look every minute and on return, and load it as soon as
// nothing would be lost. A trip under way is kept and picked up again after the reload.
let newer=false,checked=0;
// Once the first departures are in, this release and the maps and stops you're looking at are kept on the phone, so the app
// opens without a signal too (sw.js).
firstRows.then(()=>setTimeout(async()=>{try{if(navigator.connection?.saveData)return;await navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'});(await navigator.serviceWorker.ready).active.postMessage({keep:performance.getEntriesByType('resource').map(r=>r.name).filter(u=>u.startsWith(location.origin)&&/\.(bin|json|webmanifest|png|jpg)(\?|$)/.test(u))});}catch{}},6000));
// On Wi-Fi, the places around you come along for searching without a signal. Otherwise they're kept once you've searched.
navigator.serviceWorker?.addEventListener('message',e=>{if(e.data!=='kept'||navigator.connection?.type!=='wifi')return;const c=city,at=here()?.xy;setTimeout(()=>{(c==='w'?at&&area.around(at).all:fetchVenues(c))?.catch(()=>{});loadWorld().catch(()=>{});loadFar();},3000);});
async function checkVersion(){if(Date.now()-checked<50000)return;checked=Date.now();try{const mine=new URL(import.meta.url).searchParams.get('v'),v=(await (await fetch('/',{cache:'no-store'})).text()).match(/app\.js\?v=(\d+)/)?.[1];if(!v||!mine||+v<=+mine||sessionStorage.getItem('nextstop.updated')===v)return;newer=v;useNewer();}catch{}}
function useNewer(){
 if(!newer||bringing||mini.pip||document.querySelector('dialog[open]')||document.activeElement?.matches?.('input,textarea'))return;
 const p=standing(),going=!!p&&underWay(p);if(going&&p.trip?.wake)return;if(!going&&(screen!=='home'||pausedTrip()))return;
 if(going)keepTrip();sessionStorage.setItem('nextstop.updated',newer);location.reload();
}
const lookForNewer=()=>{if(document.visibilityState!=='visible')return;checkVersion();useNewer();};
setInterval(lookForNewer,60000);addEventListener('online',lookForNewer);
// Losing or finding the signal shows at once, and live times come back by themselves.
for(const e of ['offline','online'])addEventListener(e,()=>{const back=e==='online';lostAt=back?0:lostAt||Date.now();const draw=()=>{if(back)for(const n of document.querySelectorAll('.no-signal'))n.remove();if(screen==='home'&&!launch)drawHome();else if(screen==='routes')drawRoutes();};touching?owe(draw):draw();if(back&&screen==='home'&&!launch)loadNear();else if(back&&screen==='routes'&&how==='transit')runPlan();});
addEventListener('pageshow',lookForNewer);
history.replaceState({s:'home',d:0},'');setCity(city);loadCalendar(true);if(!launch){checkVersion();bringBack();}
if(signedBack&&signedBack!=='quiet')toast({ok:'Google Calendar connected',denied:'Calendar access wasn’t allowed, so nothing changed',expired:'That sign-in timed out. Please try again.',failed:'Google sign-in didn’t work. Please try again.'}[signedBack]);
// A home-screen shortcut: one tap to routes home, or to 22nd Street Caltrain (the public station, not anyone's address).
function openShortcut(key){
 if(key==='22nd'&&city!=='sf'){cityChosen=true;setCity('sf');}else if(screen!=='home'){history.pushState({s:'home',d:deep()+1},'');show('home');}
 if($('menu').open)$('menu').close();
 if(key==='22nd'){directions({label:'22nd Street Caltrain',sub:'San Francisco',xy:[37.75757,-122.39246]});return;}
 const home=saved('home');if(home)directions(home);else{openSearch('to','home');toast('Set your home once');}
}
function openLaunch(){if(!launch)return;launchedAt=Date.now();const l=launch;launch=null;if(l.stay){stayFromLink(l.stay);return;}if(l.key){openShortcut(l.key);return;}goToText(l.text,{title:l.title,at:l.at});}
addEventListener('hashchange',()=>{readLaunch();if(location.hash)history.replaceState({s:'home',d:0},'',location.pathname+location.search);openLaunch();});openLaunch();
if(store.get('geo'))locate();else navigator.permissions?.query({name:'geolocation'}).then(p=>{if(p.state==='granted')locate();else rowsIn();}).catch(()=>{});
