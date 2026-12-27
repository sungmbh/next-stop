// Ways onto each station platform, read from OpenStreetMap, so walks end where you can really get in and
// never at a timetable pin. Run from the repo root: node tools/ingest-platforms.mjs  (writes platforms-sf.json)
// It works for any timetable file with stop positions; add it to FEEDS.
import fs from 'fs';import zlib from 'zlib';
const FEEDS=['sf-ct.bin'],OUT='platforms-sf.json';
const flat=(a,b)=>Math.hypot(a[0]-b[0],(a[1]-b[1])*Math.cos(a[0]*Math.PI/180))*111195;
const toLine=(p,g)=>{const c=Math.cos(p[0]*Math.PI/180);let best=1e9;for(let i=1;i<g.length;i++){const a=g[i-1],b=g[i],dx=(b[1]-a[1])*c,dy=b[0]-a[0],t=Math.max(0,Math.min(1,((p[1]-a[1])*c*dx+(p[0]-a[0])*dy)/(dx*dx+dy*dy||1)));best=Math.min(best,flat(p,[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]));}return best;};
const stops=FEEDS.flatMap(f=>Object.values(JSON.parse(zlib.gunzipSync(fs.readFileSync(f))).stops).map(v=>[v[1],v[2]]));
const query='[out:json][timeout:90];('+stops.map(([a,o])=>`way(around:200,${a},${o})["railway"="platform"];way(around:200,${a},${o})["public_transport"="platform"];way(around:200,${a},${o})["highway"];`).join('')+');out tags geom;';
const res=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',headers:{'User-Agent':'next-stop-ingest'},body:new URLSearchParams({data:query})});
if(!res.ok)throw Error('Overpass '+res.status);
const ways=(await res.json()).elements.filter(e=>e.type==='way'&&e.geometry).map(e=>({...e.tags,line:e.geometry.map(q=>[q.lat,q.lon])}));
const isPlatform=w=>(w.railway==='platform'||w.public_transport==='platform')&&w.bus!=='yes'&&w.highway!=='bus_stop';
const platforms=ways.filter(isPlatform),paths=ways.filter(w=>/^(footway|steps|pedestrian|path|corridor)$/.test(w.highway||'')&&!isPlatform(w)&&!/^(private|no)$/.test(w.access||'')&&w.foot!=='no');
const out=[];
for(const pin of stops){
 const near=platforms.map(w=>({line:w.line,d:toLine(pin,w.line)})).filter(x=>x.d<130).sort((a,b)=>a.d-b.d);if(!near.length)continue;
 const mine=near.filter(x=>x.d<near[0].d+5),doors=[];
 // A way in is where a walkway coming from outside first touches this stop's platform.
 for(const w of paths){const on=w.line.map(p=>mine.some(x=>toLine(p,x.line)<2.5));w.line.forEach((p,i)=>{if(on[i]&&((i&&!on[i-1])||(i<w.line.length-1&&!on[i+1]))&&!doors.some(q=>flat(p,q)<15))doors.push(p);});}
 if(!doors.length)continue;
 // Keep up to eight, spread along the platform (the router takes eight at most).
 const keep=[doors.reduce((a,b)=>flat(pin,b)<flat(pin,a)?b:a)];
 while(keep.length<Math.min(8,doors.length))keep.push(doors.reduce((a,b)=>Math.min(...keep.map(k=>flat(k,b)))>Math.min(...keep.map(k=>flat(k,a)))?b:a));
 out.push([pin[0],pin[1],keep.map(p=>p.map(v=>+v.toFixed(6)))]);
}
fs.writeFileSync(OUT,JSON.stringify(out));
console.log(out.length+' of '+stops.length+' stops have a mapped way in');
