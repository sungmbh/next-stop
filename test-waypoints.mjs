import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {findAirports,landmarks,rankWaypoints,geocodedAirport,misplaced,wantsAirport,trad} from './waypoints.mjs';
import {plan,findStops} from './tp.mjs';
const files=new URL('./',import.meta.url);
globalThis.fetch=async path=>new Response(await readFile(new URL(path.split('?')[0].slice(1),files)));
const downtown=[25.05024,121.51519],main=landmarks('Taipei Main Station','tp')[0].xy;
for(const q of ['Airport taoyua','Taiwan Taoyuan International Airport','Taiwan Taoyuan International','TPE','桃園機場']){
 const airports=await findAirports(q,downtown),fake={label:'Taiwan Taoyuan International Airport',xy:downtown,kind:'venue',type:'Airport',match:0};
 const rows=rankWaypoints(q,[fake,...airports],downtown);
 assert.deepEqual(rows.slice(0,2).map(p=>p.group),['TPE','TPE'],q);
 assert(rows[0].xy[1]<121.25&&rows[1].xy[1]<121.25,q);
 assert(!rows.includes(fake),q);
}
for(const [query,code,lat,lon] of [
 ['Songshan Airport','TSA',25.06,121.55],['San Francisco International Airport','SFO',37.62,-122.37],
 ['Los Angeles International Airport','LAX',33.94,-118.41],['Harry Reid International Airport','LAS',36.09,-115.15],
 ['JFK','JFK',40.64,-73.78],['Heathrow Airport','LHR',51.47,-.46],['Paris Charles de Gaulle Airport','CDG',49.01,2.55],
 ['Haneda Airport','HND',35.55,139.79],['Singapore Changi Airport','SIN',1.35,103.99],['Seoul Incheon Airport','ICN',37.46,126.44],
 ['Dubai International Airport','DXB',25.25,55.36]]){
 const [r]=await findAirports(query,downtown);assert.equal(r?.group,code,query);assert(Math.abs(r.xy[0]-lat)<.05&&Math.abs(r.xy[1]-lon)<.05,query);
}
assert.deepEqual((await findAirports('TPE Terminal 2',downtown)).map(p=>p.label),['Taiwan Taoyuan International Airport, Terminal 2']);
assert.deepEqual(await findAirports('Taoyuan Airport MRT Sanchong Station',downtown),[]);
assert.deepEqual(await findAirports('Taoyuan Airport hotel',downtown),[]);
assert(!geocodedAirport({label:'Charles de Gaulle - Étoile',category:null},'Paris Charles de Gaulle Airport'));
const rail={kind:'rail',label:'Taipei Main Station',xy:[25.04631,121.517415],score:0};
assert.equal(rankWaypoints('Taipei Main Station',[rail,...landmarks('Taipei Main Station','tp')],main)[0].waypoint,'station');
assert.match(landmarks('Airport MRT Taipei Main Station','tp').sort((a,b)=>a.match-b.match)[0].label,/Airport MRT A1/);
const venue={kind:'venue',label:'Taipei Main Library',xy:[25.029132,121.538306],match:0};
assert.equal(rankWaypoints(venue.label,[rail,venue],main)[0],venue);
const addr={kind:'pin',type:'address',label:'125 Section 2, Jianguo South Road',xy:venue.xy,match:0};
assert.equal(rankWaypoints(addr.label,[rail,venue,addr],main)[0],addr);
// People type a short name, a code in any case, half a word, or simplified characters.
const tp=xy=>xy[0]>24.74&&xy[0]<25.32&&xy[1]>121.2&&xy[1]<121.86,sf=xy=>xy[0]>37.36&&xy[0]<38.16&&xy[1]>-123&&xy[1]<-121.5,lv=xy=>xy[0]>35.95&&xy[0]<36.31&&xy[1]>-115.36&&xy[1]<-114.98,la=xy=>xy[0]>33.36&&xy[0]<34.62&&xy[1]>-119.95&&xy[1]<-117.4;
const bay=[37.7793,-122.4193],strip=[36.1212,-115.1697],dtla=[34.0522,-118.2437];
for(const [q,near,inside,code] of [
 ['taoyuan',main,tp,'TPE'],['tpe',main,tp,'TPE'],['taoyuan air',main,tp,'TPE'],['taoyuan inter',main,tp,'TPE'],['桃园机场',main,tp,'TPE'],['桃園',main,tp,'TPE'],['松山機場',main,tp,'TSA'],
 ['sfo',bay,sf,'SFO'],['oak',bay,sf,'OAK'],['san jose airport',bay,sf,'SJC'],['mccarran',strip,lv,'LAS'],['harry reid',strip,lv,'LAS'],['las',strip,lv,'LAS'],
 ['lax',dtla,la,'LAX'],['burbank airport',dtla,la,'BUR'],['john wayne',dtla,la,'SNA'],['long beach airport',dtla,la,'LGB'],['heathrow',[51.5,-.12],()=>false,'LHR'],['ohare',main,tp,'ORD'],['schiphol',main,tp,'AMS'],['changi',main,tp,'SIN'],['台中機場',[24.137,120.687],()=>false,'RMQ']])
 assert.equal((await findAirports(q,near,inside))[0]?.group,code,q);
assert.match((await findAirports('第二航廈',main,tp)).filter(p=>p.group==='TPE')[0].label,/Terminal 2/);
assert.match((await findAirports('lax',dtla,la))[0].label,/Terminals/);
// A search for an airport never offers a station, or a pin with the airport's name in the middle of town.
for(const q of ['taoyuan airport','桃園機場','TPE']){
 const wrong=[{label:'Taoyuan International Airport',xy:downtown,kind:'venue',type:'Airport',match:0},{label:'Airport Terminal 1 (A12)',xy:[25.0813,121.2375],kind:'rail',match:.5},{label:'桃園機場',xy:downtown,kind:'venue',type:'Airport',match:0}];
 const got=rankWaypoints(q,[...wrong,...await findAirports(q,main,tp)]);assert(got.length&&got.every(p=>p.waypoint==='airport'),q);
}
assert((await findAirports('heathrow',main,tp))[0].asked&&!(await findAirports('taoyuan',main,tp))[0].asked);
{const pin={label:'Embarcadero',xy:[37.7929,-122.3969],kind:'venue',known:true,match:0},stop={label:'Embarcadero',xy:[37.7930,-122.3970],kind:'rail',match:0};assert.deepEqual(rankWaypoints('embarcadero',[pin,stop]),[stop]);}
assert(wantsAirport('taoyuan airport')&&!wantsAirport('Taoyuan Airport MRT')&&!wantsAirport('airport hotel'));
assert.equal(trad('桃园机场'),'桃園機場');
assert(await misplaced({label:'Taiwan Taoyuan International Airport',xy:downtown}));
assert(!await misplaced({label:'Taiwan Taoyuan International Airport, Terminal 1',xy:[25.0825323,121.2373371]}));
assert(!await misplaced({label:'Taipei 101',xy:[25.0337,121.5645]}));
const t1=(await findAirports('Taoyuan Airport Terminal 1',main))[0].xy,t2=(await findAirports('TPE Terminal 2',main))[0].xy;
for(const [a,b,end,min] of [[main,t1,'A12',32],[main,t2,'A13',36],[t2,main,'A1',36]]){
 const r=await plan(a,b,new Set(['metro']),Date.parse('2026-12-25T10:00:00+08:00'));
 const t=r.trips.find(t=>t.legs.some(l=>l.name==='Airport MRT Express'));
 assert(t?.legs.at(-1).to.name.includes('('+ (end==='A1'?'Airport MRT A1':end)+')'),end);
 assert((t.arrive-t.leaveBy)/60000>=min,end);
 assert(Math.hypot(t.legs.at(-1).to.xy[0]-b[0],t.legs.at(-1).to.xy[1]-b[1])<.007,end);
}
const t1ToT2=await plan(t1,t2,new Set(['metro']),Date.parse('2026-12-25T10:00:00+08:00'));
assert(t1ToT2.trips.some(t=>t.legs.some(l=>l.to.name.includes('A13'))));
assert((await findStops('Sanchong')).some(p=>p.kind==='bus'||p.kind==='rail'));
// Worldwide place list: a stray pin with a landmark's name goes after the real one, a chain's closest branch stays first.
const paris=[48.8566,2.3522],pin=(label,xy,more)=>({label,xy,kind:'venue',type:'Place',match:0,...more});
const tower=pin('Eiffel Tower',[48.8584,2.2945],{kind:'pin'}),stray=pin('Eiffel Tower',[48.8606,2.3522],{loose:true});
assert.equal(rankWaypoints('Eiffel Tower',[stray,tower],paris)[0],tower);
const branch=pin('Paul',[48.8606,2.3522]),others=[[48.87,2.30],[48.84,2.38],[48.88,2.36],[48.83,2.32]].map(xy=>pin('Paul',xy));
assert.equal(rankWaypoints('Paul',[...others,pin('Paul',[48.87,2.30],{kind:'pin'}),branch],paris)[0],branch);
assert.equal(rankWaypoints('Eiffel Tower',[stray],paris)[0],stray);
// "Ichiran Shibuya": the neighborhood and the rest, with or without a space or a small word in between.
const {cuts,bare}=await import('./hoods.mjs?v=145'),cut=(t,k,rest)=>assert(cuts(t).some(c=>c.k===k&&c.rest===rest),t);
cut('Ichiran Shibuya','shibuya','Ichiran');cut('coffee in Kreuzberg','kreuzberg','coffee');cut('一蘭渋谷店','渋谷','一蘭');cut('鼎泰豐 信義區','信義','鼎泰豐');cut('Starbucks Shibuya Station','shibuya','Starbucks');cut('tim ho wan mong kok','mong kok','tim ho wan');
assert.equal(bare('Gangnam-gu'),'gangnam');assert.equal(bare('The Mission District'),'mission');assert.equal(bare("Da'an District"),'daan');
for(const t of ['Xinyi Road','Shibuya Station','Starbucks','123 Main Street'])assert.equal(cuts(t).length,0,t);
console.log('Waypoint and Airport MRT regression checks passed.');
// A pin that borrows a landmark's name from somewhere else is dropped, and the real one and its neighbors stay.
{const {wrongPin}=await import('./venues.mjs?v=145'),mark={names:['santa monica pier'],xy:[34.00892,-118.49789],fame:16},at=(label,xy,type='Place')=>wrongPin([mark],{label,xy,type});
 assert(at('Santa Monica Pier, CA',[33.9461,-118.3816],'Beach'));assert(at('Santa Monica Pier Los Angeles',[33.9802,-118.4587],'Amusement park'));assert(at('Santa Monica Pier and 3rd St Promenade',[34.1737,-118.5355],'Pier'));
 assert(!at('Santa Monica Pier',[34.0089,-118.4979]));assert(!at('Santa Monica Pier Surf Shop',[34.0153,-118.4942],'Beach'));assert(!at('Santa Monica Pier Dental',[34.1,-118.3],'Dentist'));}
// The same everywhere in the world, from the list of world-famous places.
{const {loadFar,borrowed,readings}=await import('./marks.mjs?v=143'),{apart}=await import('./venues.mjs?v=145'),far=await loadFar(),fake=(label,xy,type,address='')=>borrowed(far,{label,xy,type,address,kind:'venue'},apart);
 assert(fake('Eiffel Tower',[48.8700,2.3500],'Monument'));assert(fake('Eiffel Tower, Paris, France',[48.8700,2.3500],'Place'));assert(fake('Louvre Museum in Paris France',[48.8640,2.3650],'Art museum','Rue De Malte'));assert(fake('Paris Louvre Museum',[48.8640,2.3650],'Museum'));
 assert(fake('Taronga Zoo',[-33.86,151.05],'Zoo','Bradley Heads Road'));assert(fake('St. Peter\u2019s Basilica Vatican City',[41.9010,12.4830],'Church'));
 // The real one, a restaurant of that name, a copy on another continent, a zoo gate, a branch, another parish and another fort all stay.
 assert(!fake('Eiffel Tower',[48.8586,2.2950],'Monument'));assert(!fake('Eiffel Tower',[48.8700,2.3050],'Restaurant'));assert(!fake('Eiffel Tower',[36.1125,-115.1720],'Attraction'));assert(!fake('Bronx Zoo',[40.8420,-73.8770],'Zoo'));
 assert(!fake('Museo Nazionale Romano',[41.9010,12.4728],'Art museum',"Piazza di Sant'Apollinare"));assert(!fake('St. Peters',[41.9200,12.5200],'Church'));assert(!fake('Fort Clinton',[40.7980,-73.9520],'Historic site'));
 assert(readings('Trevi Fountain, Rome').includes('trevi fountain'));assert(readings('彩虹眷村 Rainbow Village').includes('rainbow village'));
 // Places named after where they are keep their whole name.
 assert(readings('London Eye').includes('london eye'));assert(!fake('London Eye',[51.5033,-0.1196],'Attraction'));
 // The famous one leads and shows once. OpenStreetMap's Checkpoint Charlie makes the other "sight" of that name in town a wrong pin.
 const at=[48.8566,2.3522],star={label:'Eiffel Tower',xy:[48.8583,2.29448],kind:'pin',match:0,known:true,star:true},shop={label:'Eiffel Tower',xy:[48.8700,2.3050],kind:'venue',type:'Restaurant',match:0},twin={label:'Eiffel Tower',xy:[48.8580,2.2950],kind:'pin'};
 assert.deepEqual(rankWaypoints('eiffel tower',[shop,twin,star],at),[star,shop]);
 const real={label:'Checkpoint Charlie',xy:[52.5075,13.3904],kind:'pin'},other={label:'Checkpoint Charlie, Berlin',xy:[52.5100,13.3700],kind:'venue',type:'Travel service'},cafe={...other,label:'Checkpoint Charlie',type:'Café'};
 assert.deepEqual(rankWaypoints('checkpoint charlie',[other,real,cafe],[52.52,13.405]).map(p=>p.type),[undefined,'Café']);}
console.log('Wrong-pin checks passed.');
// Only a kind of station was typed: the closest ones come first, whatever else has those words in its name.
{const {stationKind,nearestStations,stationRow}=await import('./nearest.mjs?v=145'),id=q=>stationKind(q)?.id;
 for(const [q,k] of Object.entries({'caltrain station':'caltrain','Caltrain sta':'caltrain','the nearest BART station':'bart','mrt station':'metro','捷運站':'metro','地铁站':'metro','subway station':'metro','U-Bahnhof':'metro','지하철역':'metro','hsr station':'hsr','高铁站':'hsr','train station':'train','火車站':'train','nächster Bahnhof':'train','estación de tren':'train','기차역':'train','S-Bahn':'sbahn','monorail':'monorail','amtrak station':'amtrak'}))assert.equal(id(q),k,q);
 // A name in it, or a word that's mostly something else.
 for(const q of ['union station','caltrain station palo alto','gare du nord','Bahnhofstraße','Bartlett','subway','metro','station','trader joes','king street station'])assert.equal(stationKind(q),null,q);
 assert.equal(stationKind('bart').asked,false);assert.equal(stationKind('bart station').asked,true);
 const at=[37.7936,-122.3958],stops={a:['San Jose Diridon Caltrain',37.3297,-121.9030],b:['San Francisco Caltrain',37.7764,-122.3950],c:['San Francisco Caltrain',37.7763,-122.3949],d:['22nd Street Caltrain',37.7576,-122.3919]},engine={indexes:async()=>[{provider:'CT',index:{stops}},{provider:'SF',index:{stops:{x:['22nd St Caltrain Station/Iowa',37.7575,-122.3920]}}}]};
 const got=await nearestStations('sf',stationKind('caltrain station'),at,engine);assert.deepEqual(got.map(p=>p.label),['San Francisco Caltrain (4th & King)','22nd Street Caltrain','San Jose Diridon Caltrain']);
 assert(stationRow({label:'22nd St Caltrain Station/Iowa',kind:'bus'}));assert(stationRow({label:'Bart Station',kind:'venue',type:'Train station'}));assert(!stationRow({label:'Bart Information Booth',kind:'venue',type:'Travel service'}));
 // Elsewhere the trip service says what stops where. Buses don't count, and a station's platforms are one row.
 const real=globalThis.fetch,stop=(name,lat,lon,modes,importance=0,stopId='de-VBB_1')=>({name,lat,lon,modes,importance,stopId});
 globalThis.fetch=async()=>new Response(JSON.stringify([stop('Alexanderplatz/Bus',52.5201,13.4051,['BUS']),stop('U Alexanderplatz (Berlin)',52.5215,13.4111,['SUBWAY'],2),stop('U Alexanderplatz (Berlin)',52.5217,13.4113,['SUBWAY'],1),stop('U Rotes Rathaus (Berlin)',52.5188,13.4080,['SUBWAY'],1),stop('Spandauer Str.',52.5200,13.4060,['TRAM'],1)]));
 const u=await nearestStations('w',stationKind('U-Bahnhof'),[52.52,13.405],{});globalThis.fetch=real;assert.deepEqual(u.map(p=>p.label),['U Rotes Rathaus','U Alexanderplatz']);}
{const {apart}=await import('./venues.mjs'),sf=[37.7749,-122.4194];assert(Math.abs(apart([25.033,121.5654],sf)-10370000)<60000);assert(Math.abs(apart(sf,[25.033,121.5654])-10370000)<60000);assert(Math.abs(apart(sf,[37.7936,-122.3958])-2940)<60);}
console.log('Closest-station checks passed.');
// A store and a part of town.
{const {cuts,isStop,nextDoor}=await import('./hoods.mjs?v=145'),{otherBrand}=await import('./brands.mjs?v=145'),{nameMatch}=await import('./waypoints.mjs?v=145');
 // "in n out" keeps its "in". A small word in front of anything else goes.
 assert(cuts('in n out spring valley').some(c=>c.k==='spring valley'&&c.rest==='in n out'));assert(cuts('coffee in noe valley').some(c=>c.k==='noe valley'&&c.rest==='coffee'));
 // Transit stops share the files with the neighborhoods.
 const h=(name,km=1,rank=3)=>({name,km,rank,xy:[0,0],keys:[]});
 for(const n of ['UCSF/Mission Bay station','MUNI Metro Stop - Church & Market','士林3號廣場|Shilin Plaza No. 3','渋谷駅'])assert(isStop(h(n)),n);
 for(const n of ['Mission Bay','Castro District','信義區|Xinyi','Friedrichshain-Kreuzberg','Prenzlauer Berg'])assert(!isStop(h(n)),n);
 assert(isStop(h('Muni Market & Dolores',.8,1)));
 // Chains in Taiwan are on file in either language.
 assert.equal(otherBrand('din tai fung').name,'鼎泰豐');assert.equal(otherBrand('鼎泰丰').name,'Din Tai Fung');assert.equal(otherBrand("mcdonald's").name,'麥當勞');assert.equal(otherBrand('starbu').name,'星巴克');assert.equal(otherBrand('noodles'),null);assert.equal(otherBrand('台北'),null);
 assert.equal(nameMatch('The UPS Store','ups store'),0);}
console.log('Store and neighborhood checks passed.');
