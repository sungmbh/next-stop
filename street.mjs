// Routes on streets the whole way: on foot, by bike or by car. They come from Transitous (OpenStreetMap roads, no traffic).
import {ask,decode} from './globe.mjs?v=26';
import {wayFrom,englishStreets,metersApart} from './walk.mjs?v=26';
const point=xy=>xy.map(v=>v.toFixed(5)).join(','),fine={WALK:14,BIKE:18,CAR:25};
const freeways={中山高速公路:'National Freeway 1',福爾摩沙高速公路:'National Freeway 3'};
// mode: WALK, BIKE or CAR. city: whose map to read English street names from, or null.
export async function street(mode,a,b,city=null){
 const d=await ask('v6/plan',{fromPlace:point(a),toPlace:point(b),transitModes:'',directModes:mode,maxDirectTime:mode==='CAR'?21600:10800,numItineraries:1});
 const i=(d.direct||[]).find(x=>x.legs.length&&x.legs.every(l=>l.mode===mode));if(!i)return null;
 const pieces=[];for(const s of i.legs.flatMap(l=>l.steps||[])){const p=decode(s.polyline.points,s.polyline.precision);if(p.length<2)continue;const name=s.streetName||'',last=pieces.at(-1);pieces.push({name,stairs:mode==='WALK'&&s.relativeDirection==='STAIRS',points:last&&metersApart(last.points.at(-1),p[0])<3?[last.points.at(-1),...p.slice(1)]:p,meters:s.distance});}
 if(!pieces.length)return null;
 // A few unnamed meters inside a street, such as a junction, belong to that street.
 for(let k=1;k<pieces.length-1;k++)if(!pieces[k].name&&pieces[k].meters<40){let n=k+1;while(n<pieces.length-1&&!pieces[n].name&&pieces[n].meters<40)n++;if(pieces[n].name&&pieces[n].name===pieces[k-1].name)pieces[k].name=pieces[n].name;}
 for(const p of pieces)p.name=freeways[p.name]||p.name;
 if(city)try{const names=await englishStreets(city,pieces);for(const p of pieces)p.name=names.get(p.name)||p.name;}catch{}
 const way=wayFrom(pieces,fine[mode]);return way&&{mode,way,points:way.points,meters:way.meters,minutes:Math.max(1,Math.round(i.duration/60))};
}
