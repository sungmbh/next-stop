import {tidy} from './places.mjs?v=110';
import {tr} from './i18n.mjs?v=147';
// Full-screen street map drawn on a canvas. It knows about stops, pins and routes, not about screens.
const deg=Math.PI/180,E=100000;
const files={sf:'poi-map-sf.bin',tp:'tpe-map.bin',tc:'tc-map.bin',lv:'poi-map-lv.bin',la:'poi-map-la.bin'},smallest={w:.00002,la:.0012,sf:.002};
// Worldwide borrows the streets of these areas [south, north, west, east] once you're close to them.
const regions={sf:[37.1,38.36,-123.02,-121.45],la:[33.36,34.62,-119.95,-117.4],lv:[35.95,36.31,-115.36,-114.98],tp:[24.939,25.218,121.43,121.698],tc:[24.033,24.295,120.548,120.807]};
const regionAt=([la,lo])=>Object.keys(regions).find(k=>{const b=regions[k];return la>=b[0]&&la<=b[1]&&lo>=b[2]&&lo<=b[3];});
const cached=new Map();
const unzip=async url=>{const r=await fetch(url);if(!r.ok)throw Error('Map unavailable');return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();};
// Newer maps store each point as the step from the one before.
const unpack=m=>m.packed?m.packed.map(([k,n,d])=>{const c=d.slice();for(let i=2;i<c.length;i++)c[i]+=c[i-2];return [k,m.names[n],c];}):m.ways;
const measure=ways=>ways.map(([k,label,coords])=>{let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity;for(let i=0;i<coords.length;i+=2){a=Math.min(a,coords[i]);b=Math.min(b,coords[i+1]);c=Math.max(c,coords[i]);d=Math.max(d,coords[i+1]);}return {k,label:label&&tidy(label),coords,a,b,c,d};});
export function loadMap(city){if(city==='w')return Promise.resolve({bounds:[-180,-85,180,85],layers:[]});if(!cached.has(city))cached.set(city,unzip('/'+files[city]+'?v=1').then(map=>{const ways=measure(unpack(map));return {bounds:map.bounds,layers:[4,5,3,2,1,0].map(k=>[k,ways.filter(w=>w.k===k)]),cells:map.cells?new Set(map.cells):null,loaded:new Map()};}).catch(e=>{cached.delete(city);throw e;}));return cached.get(city);}
// A large map keeps its small streets in squares of 0.1 degrees, loaded when you zoom in on them.
function loadCells(city,data,[w,s,e,n],done){
 const now=[];for(let x=Math.floor(w*10);x<=Math.floor(e*10);x++)for(let y=Math.floor(s*10);y<=Math.floor(n*10);y++){const id=x+'-'+y;if(!data.cells.has(id))continue;const got=data.loaded.get(id);if(got){if(got.ways){now.push(got.ways);got.used=performance.now();}continue;}
  const job={used:performance.now()};data.loaded.set(id,job);unzip('/poi-map-'+city+'-'+id+'.bin?v=1').then(m=>{const g={};for(const p of measure(unpack(m)))(g[p.k]||=[]).push(p);job.ways=g;if(data.loaded.size>30)for(const [k] of [...data.loaded].filter(x=>x[1].ways).sort((a,b)=>a[1].used-b[1].used).slice(0,8))data.loaded.delete(k);done();}).catch(()=>setTimeout(()=>data.loaded.delete(id),5000));}
 return now;
}
const areaCache=new Map();
function loadAreas(city){if(city==='w')return Promise.resolve([]);if(!areaCache.has(city))areaCache.set(city,fetch('/poi-areas-'+city+'.bin?v='+(city==='sf'?2:1)).then(r=>{if(!r.ok)throw Error();return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();}).then(d=>d.areas.map(([k,rings,name])=>{let a=Infinity,b=Infinity,c=-Infinity,e=-Infinity;if(d.steps)for(const q of rings)for(let i=2;i<q.length;i++)q[i]+=q[i-2];const o=rings[0];for(let i=0;i<o.length;i+=2){a=Math.min(a,o[i]);c=Math.max(c,o[i]);b=Math.min(b,o[i+1]);e=Math.max(e,o[i+1]);}return {k,rings,name,a,b,c,d:e};})).catch(()=>{areaCache.delete(city);return [];}));return areaCache.get(city);}
const fills=['#fbe7b2','#ffffff','#ffffff','#ffffff','#a9d6e8','#c3cac9'],edges=['#e3cc8f','#d3d9d4','#dde2dd','#e4e8e4'],widths=[4.5,3.5,2.5,1.3,3,1.4];
export function createMap(canvas,{onTap,onMove,onMark}){
 let marks=[],pins=[];
 let center=[25.04,121.534],scale=.09,data=null,failed=false,city='tp',stops=[],me=null,pin=null,route=null,lines=[],focus=[],path=null,guide=null,heading=null,areas=[],frame=0,pad={top:90,bottom:200,left:0,right:0},glide=0;
 const cos=()=>Math.cos(center[0]*deg);
 // The point that counts as the middle is the middle of the part not covered by panels.
 const middle=()=>[(pad.left+canvas.clientWidth-pad.right)/2,(pad.top+canvas.clientHeight-pad.bottom)/2];
 const toScreen=(la,lo)=>{const [mx,my]=middle();return [(lo-center[1])*E*scale*cos()+mx,(center[0]-la)*E*scale+my];};
 const toPoint=(x,y)=>{const [mx,my]=middle();return [center[0]-(y-my)/(E*scale),center[1]+(x-mx)/(E*scale*cos())];};
 const clampScale=v=>Math.min(4,Math.max(smallest[city]||.012,v));
 // A trip can start or end outside the street map. You can still drag along all of it.
 let reach=null;const boxOf=points=>points.reduce((b,[la,lo])=>[Math.min(b[0],lo),Math.min(b[1],la),Math.max(b[2],lo),Math.max(b[3],la)],[Infinity,Infinity,-Infinity,-Infinity]);
 const area=()=>{const b=data.bounds.slice();for(const x of [reach,me&&boxOf([me.xy]),pin&&boxOf([pin])])if(x){b[0]=Math.min(b[0],x[0]);b[1]=Math.min(b[1],x[1]);b[2]=Math.max(b[2],x[2]);b[3]=Math.max(b[3],x[3]);}return b;};
 let under=null,ground=areas,gliding=false;
 function borrowed(){
  // Without a place to show, Worldwide is only waiting for your location.
  if(city!=='w'||scale<.0015||!(me||route||pin||guide||path))return null;const k=regionAt(center);if(!k)return null;
  // Not for places the map only slides past.
  if(under?.city!==k){if(gliding)return null;const u=under={city:k,data:null,areas:[]};loadMap(k).then(d=>{u.data=d;soon();}).catch(()=>setTimeout(()=>{if(under===u)under=null;},5000));loadAreas(k).then(a=>{u.areas=a;soon();});}
  return under;
 }
 function clamp(){if(!data)return;const [w,s,e,n]=area();center=[Math.max(s,Math.min(n,center[0])),Math.max(w,Math.min(e,center[1]))];}
 function soon(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw();});}
 function dot(c,xy,r,fill,ring,w=2){const [x,y]=toScreen(...xy);c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=fill;c.fill();if(ring){c.strokeStyle=ring;c.lineWidth=w;c.stroke();}return [x,y];}
 // Train lines that share a track are drawn side by side.
 function drawLines(c){
  const w=scale<.05?2.5:scale<.2?3.5:5,[n,west]=toPoint(-20,-20),[south,e]=toPoint(canvas.clientWidth+20,canvas.clientHeight+20),drawn=[];
  for(const s of lines){
   const b=s.box||=boxOf(s.points||[s.a,s.b]);if(b[2]<west||b[0]>e||b[3]<south||b[1]>n)continue;
   const q=[];for(const xy of s.points||[s.a,s.b]){const p=toScreen(...xy),l=q.at(-1);if(!l||Math.abs(p[0]-l[0])+Math.abs(p[1]-l[1])>1.5)q.push(p);}
   if(q.length<2)continue;const o=s.shift*(w+.5);
   drawn.push([s.color,s.ferry,o?q.map((p,i)=>{const a=q[i-1]||p,z=q[i+1]||p,d=Math.hypot(z[0]-a[0],z[1]-a[1])||1;return [p[0]-(z[1]-a[1])/d*o,p[1]+(z[0]-a[0])/d*o];}):q]);
  }
  for(const under of [true,false])for(const [color,boat,q] of drawn){c.beginPath();q.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=under?'#fff':color;c.lineWidth=boat?under?w:w-1.5:under?w+2:w;if(boat&&!under)c.setLineDash([8,6]);c.stroke();c.setLineDash([]);}
 }
 function box(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
 function busSign(c,x,y,r,strong,sign){const ink=sign?'#3a35c9':strong?'#07533f':'#4f7f70';box(c,x-r,y-r,r*2,r*2,r*.45);c.fillStyle=ink;c.fill();c.strokeStyle='#fff';c.lineWidth=strong?2.5:1.5;c.stroke();const k=r*.5;c.fillStyle='#fff';box(c,x-k,y-k*1.15,k*2,k*1.9,k*.35);c.fill();c.fillStyle=ink;c.fillRect(x-k*.7,y-k*.8,k*1.4,k*.7);c.fillStyle='#fff';c.fillRect(x-k*.75,y+k*.7,k*.45,k*.45);c.fillRect(x+k*.3,y+k*.7,k*.45,k*.45);}
 function station(c,x,y,r,colors){c.beginPath();c.arc(x,y,r,0,7);c.fillStyle='#fff';c.fill();c.lineWidth=r*.5;colors.forEach((k,i)=>{c.beginPath();c.arc(x,y,r,i/colors.length*2*Math.PI-Math.PI/2,(i+1)/colors.length*2*Math.PI-Math.PI/2);c.strokeStyle=k;c.stroke();});}
 // Names are placed most important first; any that would overlap are skipped.
 function tag(c,taken,text,x,y0,bold,sub,must){text=tr(text);sub=sub&&tr(sub);c.font=(bold?'700 13px':'600 11.5px')+' system-ui';const w=Math.max(c.measureText(text).width,sub?c.measureText(sub).width:0),h=sub?30:16,W=canvas.clientWidth;for(const strict of must?[true,false]:[true])for(const [sx,sy] of [[1,0],[-1,0],...(must?[[0,-1],[0,1]]:[])]){const lx=sx?sx>0?x+13:x-13-w:x-w/2,y=y0+sy*(h/2+13);if(lx<4||lx+w>W-4||y-h/2<pad.top||y+h/2>canvas.clientHeight-pad.bottom)continue;if(taken.some(b=>(strict||b[4])&&lx<b[2]&&lx+w>b[0]&&y-h/2<b[3]&&y+h/2>b[1]))continue;taken.push([lx-4,y-h/2-2,lx+w+4,y+h/2+2,true]);c.textAlign='left';c.textBaseline='middle';c.lineJoin='round';c.strokeStyle='#fffffff2';c.lineWidth=4;const ty=sub?y-7:y;c.strokeText(text,lx,ty);c.fillStyle=bold?'#0b2e25':'#35564a';c.fillText(text,lx,ty);if(sub){c.font='600 11.5px system-ui';c.strokeText(sub,lx,y+8);c.fillStyle='#0b6b4f';c.fillText(sub,lx,y+8);}return true;}return false;}
 function drawStops(c,taken){
  const shown=guide?visible().filter(s=>s.rail):visible(),near=new Set(focus.map(f=>f.key));
  for(const f of focus){const [x,y]=toScreen(...f.xy);taken.push([x-12,y-12,x+12,y+12]);}
  for(const s of shown){if(s.rail||near.has(s.key))continue;const [x,y]=toScreen(...s.xy);if(s.sign)busSign(c,x,y,scale<.12?5.5:8.5,true,true);else if(scale<.3)dot(c,s.xy,2.6,'#7fa396','#fff',1);else busSign(c,x,y,scale<.5?6.5:8,false);}
  for(const s of shown){if(!s.rail||near.has(s.key))continue;const [x,y]=toScreen(...s.xy);station(c,x,y,scale<.09?4:scale<.2?5.5:7.5,s.colors);}
  for(const f of focus){const [x,y]=toScreen(...f.xy);f.rail?station(c,x,y,10,f.colors):busSign(c,x,y,10.5,true,f.sign);}
  for(const f of focus){const [x,y]=toScreen(...f.xy);tag(c,taken,f.name,x,y,true,f.walk,true);}
  if(scale>=.085)for(const s of shown)if(s.rail&&!near.has(s.key)){const [x,y]=toScreen(...s.xy);tag(c,taken,s.name,x,y,true);}
  if(scale>=.2)for(const s of shown)if(s.sign&&!near.has(s.key)){const [x,y]=toScreen(...s.xy);tag(c,taken,s.name.replace(/^CES shuttle, /,''),x,y,true);}
  if(scale>=.45)for(const s of shown)if(!s.sign&&!s.rail&&!near.has(s.key)){const [x,y]=toScreen(...s.xy);tag(c,taken,s.name,x,y,false);}
 }
 // A pale line colour, such as Caltrain Local's grey, would vanish inside a white edge on a light map.
 const pale=h=>/^#[0-9a-f]{6}$/i.test(h||'')&&[299,587,114].reduce((a,w,i)=>a+w*parseInt(h.slice(1+i*2,3+i*2),16),0)/1000>190,casing=h=>pale(h)?'#4a5a54':'#fff';
 function draw(){
  const W=canvas.clientWidth,H=canvas.clientHeight;if(!W||!H)return;const px=Math.min(devicePixelRatio||1,2);
  if(canvas.width!==Math.round(W*px)||canvas.height!==Math.round(H*px)){canvas.width=Math.round(W*px);canvas.height=Math.round(H*px);}
  const c=canvas.getContext('2d');c.setTransform(px,0,0,px,0,0);c.fillStyle='#eef1ec';c.fillRect(0,0,W,H);c.lineJoin=c.lineCap='round';
  const [n0,w0]=toPoint(-12,-12),[s0,e0]=toPoint(W+12,H+12);
  // Points closer than a pixel to the last one add nothing, so zoomed-out maps skip them.
  const [mx,my]=middle(),ky=E*scale,kx=ky*cos(),[la0,lo0]=center,tiny=.9/scale,trace=q=>{const last=q.length-2;let a=0,b=0;for(let i=0;i<=last;i+=2){if(i&&i<last&&Math.abs(q[i]-a)<tiny&&Math.abs(q[i+1]-b)<tiny)continue;a=q[i];b=q[i+1];const x=(a/E-lo0)*kx+mx,y=(la0-b/E)*ky+my;i?c.lineTo(x,y):c.moveTo(x,y);}};
  const loan=borrowed(),land=loan?.city||city,streets=loan?.data||data;ground=loan?loan.areas:areas;
  for(const kind of [1,0,2]){if(kind===2&&scale<.05)continue;c.beginPath();for(const p of ground){if(p.k!==kind||(p.c-p.a)*scale<1.5||p.c<w0*E||p.a>e0*E||p.d<s0*E||p.b>n0*E)continue;for(const q of p.rings){trace(q);c.closePath();}}c.fillStyle=['#b9dfee','#dbebd2','#e2ddd3'][kind];c.fill(kind===1?'nonzero':'evenodd');}
  if(data){
   const labels=[],cells=streets.cells&&scale>=.085?loadCells(land,streets,[w0,s0,e0,n0],soon):[];
   for(const [k,ways] of streets.layers){if(k===3&&scale<(land==='sf'?.1:.15)||k===2&&scale<.085||k===5&&scale<.05||k===4&&scale<.03||k===1&&scale<.008)continue;
    const width=widths[k]*(scale<.05?.5:scale<.085?.72:scale>.3?1.6:1);c.beginPath();
    for(const list of [ways,...cells.map(x=>x[k]||[])])for(const p of list){if(p.c<w0*E||p.a>e0*E||p.d<s0*E||p.b>n0*E||p.c-p.a<tiny&&p.d-p.b<tiny)continue;trace(p.coords);if(p.label&&(k<2&&scale>.05||scale>.2))labels.push(p);}
    if(k<=3){c.strokeStyle=edges[k];c.lineWidth=width+1.4;c.stroke();}c.strokeStyle=fills[k];c.lineWidth=width;c.stroke();}
   if(!route){drawLines(c);drawPath(c);const taken=[];if(guide){drawGuide(c);for(let i=1;i<guide.points.length;i++){const [x,y]=toScreen(...guide.points[i]);taken.push([x-7,y-7,x+7,y+7]);}}
    if(me){const [x,y]=toScreen(...me.xy);taken.push([x-12,y-12,x+12,y+12]);}
    if(path)for(let i=1;i<path.length;i++){const [ax,ay]=toScreen(...path[i-1]),[bx,by]=toScreen(...path[i]),n=Math.min(60,Math.ceil(Math.hypot(bx-ax,by-ay)/12)||1);for(let k=0;k<=n;k++){const x=ax+(bx-ax)*k/n,y=ay+(by-ay)*k/n;taken.push([x-5,y-5,x+5,y+5]);}}
    if(guide)drawExits(c,taken);drawStops(c,taken);if(guide)drawExits(c,taken);drawNames(c,taken);const used=new Set();c.font='10.5px system-ui';c.textAlign='center';c.textBaseline='middle';
    for(const p of labels.sort((a,b)=>a.k-b.k)){if(used.has(p.label))continue;const i=Math.floor(p.coords.length/4)*2,[x,y]=toScreen(p.coords[i+1]/E,p.coords[i]/E),w=Math.min(130,c.measureText(p.label).width)+6;if(x-w/2<3||x+w/2>W-3||y<pad.top||y>H-pad.bottom||taken.some(b=>x-w/2<b[2]&&x+w/2>b[0]&&y-9<b[3]&&y+9>b[1]))continue;used.add(p.label);taken.push([x-w/2-6,y-13,x+w/2+6,y+13]);c.strokeStyle='#ffffffe6';c.lineWidth=3;c.strokeText(p.label,x,y,w-5);c.fillStyle='#7b8982';c.fillText(p.label,x,y,w-5);if(used.size>9)break;}}
  }else{c.fillStyle='#4a6156';c.font='14px system-ui';c.textAlign='center';const [x,y]=middle();c.fillText(tr(failed?'The map couldn’t load. Search still works.':'Loading map…'),x,y);}
  if(route){
   for(const seg of route){c.beginPath();seg.points.forEach((p,i)=>{const [x,y]=toScreen(...p);i?c.lineTo(x,y):c.moveTo(x,y);});
    if(seg.taxi){c.setLineDash([12,7]);c.strokeStyle='#5d6b76';c.lineWidth=5;c.stroke();c.setLineDash([]);}
    else if(seg.walk){c.setLineDash([1,9]);c.strokeStyle='#2f7bf6';c.lineWidth=5.5;c.stroke();c.setLineDash([]);}
    else{c.strokeStyle=casing(seg.color);c.lineWidth=9;c.stroke();c.strokeStyle=seg.color;c.lineWidth=6;c.stroke();if(scale>.06)for(const p of seg.dots||seg.points)dot(c,p,2.2,'#fff');}}
   for(const seg of route)if(!seg.walk){const ring=pale(seg.color)?casing(seg.color):seg.color;dot(c,seg.points[0],6,'#fff',ring,3);dot(c,seg.points.at(-1),6,'#fff',ring,3);}
   {const taken=[];if(city==='w'||city==='lv'||city==='la')for(const seg of route)if(seg.ends?.[0])for(const [i,xy] of [seg.points[0],seg.points.at(-1)].entries()){const [x,y]=toScreen(...xy);tag(c,taken,seg.ends[i],x,y,true,null,true);}drawNames(c,taken);
    // Stops worth naming while you ride: the next one and the one where you get off.
    for(const seg of route)for(const m of seg.marks||[]){const [x,y]=toScreen(...m.xy);dot(c,m.xy,m.last?9:6,'#fff',seg.color,m.last?5:3);taken.push([x-9,y-9,x+9,y+9]);tag(c,taken,m.name,x,y,true,m.sub,true);}}
  }
  if(marks.length)drawMarks(c);drawFacing(c);if(me){if(me.acc>40){const [x,y]=toScreen(...me.xy);c.beginPath();c.arc(x,y,Math.min(400,me.acc/111195*E*scale),0,7);c.fillStyle='#2f7bf61f';c.fill();}heading===null?dot(c,me.xy,8,'#2f7bf6','#fff',3):drawArrow(c);}
  if(pin){const [x,y]=toScreen(...pin);c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x-4,y-9,x-12,y-14,x-12,y-23);c.arc(x,y-23,12,Math.PI,0);c.bezierCurveTo(x+12,y-14,x+4,y-9,x,y);c.fillStyle='#d4472a';c.fill();c.strokeStyle='#fff';c.lineWidth=2;c.stroke();c.beginPath();c.arc(x,y-23,4.5,0,7);c.fillStyle='#fff';c.fill();}
 }
 // Names of large buildings such as resorts and halls, where they fit.
 function drawNames(c,taken){if(scale<.09)return;c.font='600 11px system-ui';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';const W=canvas.clientWidth,H=canvas.clientHeight,seen=new Set();for(const p of ground){if(!p.name||seen.has(p.name))continue;const [x,y]=toScreen((p.b+p.d)/2/E,(p.a+p.c)/2/E),room=(p.c-p.a)*scale*cos(),text=p.name.replace(/^Hotel /,'').replace(/ (Resort|Spa|Hotel|Las Vegas|Casino|&|and|A Caesars.*|Expansion|- .*)(?= |$)/g,'').trim()||p.name,w=c.measureText(text).width;if(w>Math.max(room*1.5,64)||x-w/2<4||x+w/2>W-4||y<pad.top||y>H-pad.bottom||taken.some(b=>x-w/2<b[2]&&x+w/2>b[0]&&y-8<b[3]&&y+8>b[1]))continue;seen.add(p.name);taken.push([x-w/2-4,y-9,x+w/2+4,y+9]);c.strokeStyle='#ffffffd9';c.lineWidth=3;c.strokeText(text,x,y);c.fillStyle='#74654f';c.fillText(text,x,y);}}
 // Numbered pins with a time. Ones that would sit on top of each other share a pin until you zoom in.
 function drawMarks(c){pins=[];for(const m of marks){const [x,y]=toScreen(...m.xy),near=pins.find(p=>Math.hypot(p.x-x,p.y-y)<30);near?near.items.push(m):pins.push({x,y,items:[m]});}
  const taken=pins.map(p=>[p.x-14,p.y-14,p.x+14,p.y+14]);pins.sort((a,b)=>a.items.some(m=>m.on||m.pick||m.meet)-b.items.some(m=>m.on||m.pick||m.meet));
  for(const p of pins){const on=p.items.some(m=>m.on),meet=p.items.some(m=>m.meet),pick=p.items.some(m=>m.pick),n=p.items.map(m=>m.n),text=n.length>2?n[0]+' +'+(n.length-1):n.join(' ');c.font='800 13px system-ui';const w=Math.max(26,c.measureText(text).width+14);p.r=w/2;
   c.beginPath();meet?c.roundRect(p.x-w/2-1,p.y-14,w+2,28,4):c.roundRect(p.x-w/2,p.y-13,w,26,13);c.fillStyle=on?'#d4472a':meet?'#f2b600':p.items[0].color||'#3a35c9';c.fill();c.strokeStyle=pick?'#0b2e25':'#fff';c.lineWidth=pick?3.5:2.5;c.stroke();c.fillStyle=meet&&!on?'#221a00':'#fff';c.textAlign='center';c.textBaseline='middle';c.fillText(text,p.x,p.y+.5);}
  for(const p of [...pins].reverse()){const t=[...new Set(p.items.map(m=>m.time))];tag(c,taken,t.length>2?t[0]+' +'+(t.length-1):t.join(', '),p.x+p.r-13,p.y,p.items.some(m=>m.on||m.pick||m.meet),p.items[0].where);}}
 function drawPath(c){if(path){c.beginPath();path.forEach((p,i)=>{const [x,y]=toScreen(...p);i?c.lineTo(x,y):c.moveTo(x,y);});c.strokeStyle='#fff';c.lineWidth=9;c.stroke();c.setLineDash([1,10]);c.strokeStyle='#2f7bf6';c.lineWidth=6;c.stroke();c.setLineDash([]);}}
 // Walking guide: a solid line with the part already walked in grey, turns marked, and station exits numbered.
 function drawGuide(c){const line=(pts,color,w)=>{c.beginPath();pts.forEach((p,i)=>{const [x,y]=toScreen(...p);i?c.lineTo(x,y):c.moveTo(x,y);});c.strokeStyle=color;c.lineWidth=w;c.stroke();};line(guide.points,'#fff',13);line(guide.points,'#2f7bf6',8);if(guide.walked?.length>1)line(guide.walked,'#9db4c9',8);for(const t of guide.turns)dot(c,t,3.6,'#fff');}
 function drawExits(c,taken){if(scale<.35)return;for(const x of guide.exits){const [a,b]=toScreen(...x.xy),t=x.number,r=x.use?14:10;if(!t&&!x.use)continue;c.font='800 '+(x.use?14:11)+'px system-ui';const w=Math.max(r,c.measureText(t||tr('Exit')).width/2+6);box(c,a-w,b-r,w*2,r*2,5);c.fillStyle=x.use?'#ffd21f':'#fff3b8';c.fill();c.strokeStyle=x.use?'#0b2e25':'#8a7a2a';c.lineWidth=x.use?2.5:1;c.stroke();c.fillStyle='#0b2e25';c.textAlign='center';c.textBaseline='middle';c.fillText(t||tr('Exit'),a,b+.5);taken.push([a-w,b-r,a+w,b+r]);}}
 // The arrow on the blue dot, with a soft beam in the same direction.
 function drawFacing(c){if(!me||heading===null)return;const [x,y]=toScreen(...me.xy),a=heading*deg-Math.PI/2,g=c.createRadialGradient(x,y,8,x,y,58);g.addColorStop(0,'#2f7bf680');g.addColorStop(1,'#2f7bf600');c.beginPath();c.moveTo(x,y);c.arc(x,y,58,a-.48,a+.48);c.closePath();c.fillStyle=g;c.fill();}
 function drawArrow(c){const [x,y]=toScreen(...me.xy);c.save();c.translate(x,y);c.rotate(heading*deg);c.beginPath();c.arc(0,0,13,0,7);c.fillStyle='#fff';c.shadowColor='#10302666';c.shadowBlur=6;c.fill();c.shadowBlur=0;c.beginPath();c.moveTo(0,-25);c.lineTo(9.5,-9.5);c.lineTo(-9.5,-9.5);c.closePath();c.fillStyle='#fff';c.fill();c.beginPath();c.arc(0,0,10.5,0,7);c.fillStyle='#2f7bf6';c.fill();c.beginPath();c.moveTo(0,-21.5);c.lineTo(6.6,-10);c.lineTo(-6.6,-10);c.closePath();c.fill();c.restore();}
 function visible(){const [n,w]=toPoint(-8,-8),[s,e]=toPoint(canvas.clientWidth+8,canvas.clientHeight+8);if(scale<.03)return [];return stops.filter(p=>(p.rail||p.sign&&scale>=.05||scale>=.2)&&(p.rail||p.sign||(scale>=.6?!p.group:!p.single))&&p.xy[0]<n&&p.xy[0]>s&&p.xy[1]>w&&p.xy[1]<e);}
 function moveTo(xy,to=scale,animate=true){cancelAnimationFrame(glide);gliding=false;const a=center.slice(),z=scale;to=clampScale(to);if(!animate||matchMedia('(prefers-reduced-motion: reduce)').matches){center=xy.slice();scale=to;clamp();soon();return;}gliding=true;const t0=performance.now();const tick=t=>{const f=Math.min(1,(t-t0)/280),k=1-(1-f)**3;center=[a[0]+(xy[0]-a[0])*k,a[1]+(xy[1]-a[1])*k];scale=z*(to/z)**k;gliding=f<1;draw();if(f<1)glide=requestAnimationFrame(tick);};glide=requestAnimationFrame(tick);}
 const pointers=new Map();let old={},moved=false;const at=e=>{const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];};
 const pinch=()=>{const [a,b]=[...pointers.values()];return {d:Math.hypot(a[0]-b[0],a[1]-b[1]),m:[(a[0]+b[0])/2,(a[1]+b[1])/2]};};
 canvas.onpointerdown=e=>{cancelAnimationFrame(glide);gliding=false;canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,at(e));if(pointers.size===1){moved=false;old={p:at(e),start:at(e)};}else if(pointers.size===2){moved=true;const {d,m}=pinch();old={d,scale,anchor:toPoint(...m)};}};
 canvas.onpointermove=e=>{if(!pointers.has(e.pointerId))return;const p=at(e);pointers.set(e.pointerId,p);
  if(pointers.size>=2&&old.anchor){const {d,m}=pinch();scale=clampScale(old.scale*d/Math.max(1,old.d));const now=toPoint(...m);center=[center[0]+old.anchor[0]-now[0],center[1]+old.anchor[1]-now[1]];}
  else{if(!moved&&Math.hypot(p[0]-old.start[0],p[1]-old.start[1])<7)return;moved=true;center=[center[0]+(p[1]-old.p[1])/(E*scale),center[1]-(p[0]-old.p[0])/(E*scale*cos())];old.p=p;}
  clamp();soon();onMove?.();};
 const lift=(e,tap)=>{if(!pointers.has(e.pointerId))return;const p=at(e);pointers.delete(e.pointerId);if(pointers.size===1){const q=[...pointers.values()][0];old={p:q,start:q};return;}if(tap&&!moved&&!pointers.size){const pinned=marks.length&&pins.find(q=>Math.abs(q.x-p[0])<=q.r+8&&Math.abs(q.y-p[1])<=21);if(pinned){onMark?.(pinned.items);return;}const hit=route?null:[...focus.map(f=>f.stop),...visible()].map(s=>{const [x,y]=toScreen(...s.xy);return [Math.hypot(x-p[0],y-p[1])-(s.rail?4:0),s];}).sort((a,b)=>a[0]-b[0])[0];const own=me&&!route?(([x,y])=>Math.hypot(x-p[0],y-p[1]))(toScreen(...me.xy)):99;onTap?.(hit&&hit[0]<24?hit[1]:null,toPoint(...p),own<24&&(!hit||own<=hit[0]+10));}};
 canvas.onpointerup=e=>lift(e,true);canvas.onpointercancel=e=>lift(e,false);
 canvas.addEventListener('wheel',e=>{e.preventDefault();const p=at(e),a=toPoint(...p);scale=clampScale(scale*Math.exp(-e.deltaY*(e.ctrlKey?.01:.0022)));const b=toPoint(...p);center=[center[0]+a[0]-b[0],center[1]+a[1]-b[1]];clamp();soon();onMove?.();},{passive:false});
 canvas.onkeydown=e=>{const a={ArrowUp:[1,0],ArrowDown:[-1,0],ArrowRight:[0,1],ArrowLeft:[0,-1]}[e.key];if(a){e.preventDefault();center=[center[0]+a[0]*50/(scale*E),center[1]+a[1]*50/(scale*E*cos())];clamp();soon();onMove?.();}if(e.key==='+'||e.key==='=')moveTo(center,scale*1.5);if(e.key==='-')moveTo(center,scale/1.5);if(e.key==='Enter'){e.preventDefault();onTap?.(null,center.slice());}};
 new ResizeObserver(soon).observe(canvas);
 return {
  // On a slow connection the departures go first. `wait` holds back the street map, or only its parks and water, until then.
  async setCity(next,start,wait={}){city=next;data=null;failed=false;stops=[];lines=[];focus=[];areas=[];pin=route=me=path=guide=reach=null;marks=[];center=start.slice();scale=.14;soon();if(wait.map&&!cached.has(next)){await Promise.race([wait.map,new Promise(done=>setTimeout(done,5000))]);if(city!==next)return;}
   Promise.resolve(areaCache.has(next)?0:wait.areas).then(()=>city===next?loadAreas(next).then(a=>{if(city===next){areas=a;soon();}}):0);try{const got=await loadMap(next);if(city===next){data=got;soon();}}catch{if(city===next){failed=true;soon();}}},
  setStops(list){stops=list;soon();},setLines(list){lines=list;soon();},setFocus(list){focus=list;soon();},setPath(p){path=p;soon();},setMarks(list){marks=list;soon();},setMe(xy,acc){me=xy?{xy,acc}:null;soon();},setPin(xy){pin=xy;soon();},setRoute(r){route=r;reach=r?.length?boxOf(r.flatMap(x=>x.points)):null;soon();},setGuide(g){guide=g;if(g?.points?.length)reach=boxOf([...g.points,...(reach?[[reach[1],reach[0]],[reach[3],reach[2]]]:[])]);soon();},setHeading(h){heading=h;soon();},setPad(p){pad={...pad,...p};soon();},
  redraw:draw,center:()=>center.slice(),scale:()=>scale,moveTo,near:xy=>moveTo(xy,Math.max(scale,.33)),zoom:f=>moveTo(center,scale*f),
  onRoute:xy=>!!reach&&xy[0]>=reach[1]-.02&&xy[0]<=reach[3]+.02&&xy[1]>=reach[0]-.02&&xy[1]<=reach[2]+.02,
  covers:xy=>!data||(xy[0]>=data.bounds[1]&&xy[0]<=data.bounds[3]&&xy[1]>=data.bounds[0]&&xy[1]<=data.bounds[2]),
  fit(points,max=.8,animate=true){const la=points.map(p=>p[0]),lo=points.map(p=>p[1]),a=[Math.min(...la),Math.max(...la)],b=[Math.min(...lo),Math.max(...lo)],mid=[(a[0]+a[1])/2,(b[0]+b[1])/2],edge=guide?116:60,w=Math.max(80,canvas.clientWidth-pad.left-pad.right-edge),h=Math.max(60,canvas.clientHeight-pad.top-pad.bottom-(guide?84:60));moveTo(mid,Math.min(max,w/Math.max(1,(b[1]-b[0])*E*Math.cos(mid[0]*deg)),h/Math.max(1,(a[1]-a[0])*E)),animate);},screen:xy=>toScreen(...xy),draw(){soon();}
 };
}
