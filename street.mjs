// Routes on streets the whole way: on foot, by bike or by car. They come from Transitous (OpenStreetMap roads, no traffic).
import {ask,decode} from './globe.mjs?v=145';
import {wayFrom,englishStreets,nameStreets,metersApart} from './walk.mjs?v=140';
const point=xy=>xy.map(v=>v.toFixed(5)).join(','),fine={WALK:14,BIKE:18,CAR:25};
const freeways={中山高速公路:'National Freeway 1',福爾摩沙高速公路:'National Freeway 3'};
// The closest spot around b that a car can reach.
async function curb(a,b){
 const k=Math.cos(b[0]*Math.PI/180),spots=[];for(const m of [150,300,500,800])for(let d=0;d<8;d++)spots.push([m,[b[0]+m/111195*Math.cos(d*Math.PI/4),b[1]+m/111195/k*Math.sin(d*Math.PI/4)]]);
 const pair=p=>p.map(v=>v.toFixed(5)).join(';'),got=await ask('v1/one-to-many',{one:pair(a),many:spots.map(s=>pair(s[1])).join(','),mode:'CAR',max:21600,maxMatchingDistance:40,arriveBy:false});
 return spots.map(([m,xy],n)=>({m,xy,s:got[n]?.duration})).filter(x=>x.s>0).sort((p,q)=>p.m-q.m||p.s-q.s)[0]?.xy||null;
}
const pickOne=(d,mode)=>(d.direct||[]).find(x=>x.legs.length&&x.legs.every(l=>l.mode===mode))||null;
// mode: WALK, BIKE or CAR. city: whose map to read English street names from, or null.
export async function street(mode,a,b,city=null){
 const d=await ask('v6/plan',{fromPlace:point(a),toPlace:point(b),transitModes:'',directModes:mode,maxDirectTime:mode==='CAR'?21600:10800,numItineraries:1});
 let i=pickOne(d,mode);
 // Piers, beaches and parks can be away from any road: drive to the closest street around them instead.
 let short=0;if(!i&&mode==='CAR'){const c=await curb(a,b).catch(()=>null);if(c){i=pickOne(await ask('v6/plan',{fromPlace:point(a),toPlace:point(c),transitModes:'',directModes:mode,maxDirectTime:21600,numItineraries:1}),mode);short=Math.round(metersApart(c,b)/50)*50;}}
 if(!i)return null;
 const pieces=[];for(const s of i.legs.flatMap(l=>l.steps||[])){const p=decode(s.polyline.points,s.polyline.precision);if(p.length<2)continue;const name=s.streetName||'',last=pieces.at(-1);pieces.push({name,stairs:mode==='WALK'&&s.relativeDirection==='STAIRS',points:last&&metersApart(last.points.at(-1),p[0])<3?[last.points.at(-1),...p.slice(1)]:p,meters:s.distance});}
 if(!pieces.length)return null;
 // The service also answers for a spot no road reaches, and quietly stops at the nearest street. Say how far off that is.
 if(mode==='CAR'&&!short){const gap=metersApart(pieces.at(-1).points.at(-1),b);if(gap>=100)short=Math.round(gap/50)*50;}
 // A few unnamed meters inside a street, such as a junction, belong to that street.
 for(let k=1;k<pieces.length-1;k++)if(!pieces[k].name&&pieces[k].meters<40){let n=k+1;while(n<pieces.length-1&&!pieces[n].name&&pieces[n].meters<40)n++;if(pieces[n].name&&pieces[n].name===pieces[k-1].name)pieces[k].name=pieces[n].name;}
 for(const p of pieces)p.name=freeways[p.name]||p.name;
 if(city)try{const names=await englishStreets(city,pieces);for(const p of pieces)p.name=names.get(p.name)||p.name;}catch{}
 if(city&&mode==='WALK')try{await nameStreets(city,pieces);}catch{}
 const way=wayFrom(pieces,fine[mode]);return way&&{mode,way,short,points:way.points,meters:way.meters,minutes:Math.max(1,Math.round(i.duration/60))};
}
