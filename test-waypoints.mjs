import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {findAirports,landmarks,rankWaypoints,geocodedAirport} from './waypoints.mjs';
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
console.log('Waypoint and Airport MRT regression checks passed.');
