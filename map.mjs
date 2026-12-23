// Full-screen street map drawn on a canvas. It knows about stops, pins and routes, not about screens.
const deg=Math.PI/180,E=100000;
const files={sf:'sf-map.bin',tp:'tpe-map.bin',tc:'tc-map.bin'};
const cached=new Map();
function load(city){if(!cached.has(city))cached.set(city,fetch('/'+files[city]+'?v=1').then(r=>{if(!r.ok)throw Error('Map unavailable');return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();}).then(map=>{
 const ways=map.ways.map(([k,label,coords])=>{let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity;for(let i=0;i<coords.length;i+=2){a=Math.min(a,coords[i]);b=Math.min(b,coords[i+1]);c=Math.max(c,coords[i]);d=Math.max(d,coords[i+1]);}return {k,label,coords,a,b,c,d};});
 return {bounds:map.bounds,layers:[4,5,3,2,1,0].map(k=>[k,ways.filter(w=>w.k===k)])};
}).catch(e=>{cached.delete(city);throw e;}));return cached.get(city);}
const fills=['#ffe9a8','#fff6d8','#ffffff','#ffffff','#a9d3df','#a4b0b8'],edges=['#e0c777','#dfd6b4','#d5dcd6','#e0e5e0'],widths=[4.5,3.5,2.5,1.3,3,1.4];
export function createMap(canvas,{onTap,onMove}){
 let center=[25.04,121.534],scale=.09,data=null,failed=false,city='tp',stops=[],me=null,pin=null,route=null,frame=0,pad={top:90,bottom:200,left:0,right:0},glide=0;
 const cos=()=>Math.cos(center[0]*deg);
 // The point that counts as the middle is the middle of the part not covered by panels.
 const middle=()=>[(pad.left+canvas.clientWidth-pad.right)/2,(pad.top+canvas.clientHeight-pad.bottom)/2];
 const toScreen=(la,lo)=>{const [mx,my]=middle();return [(lo-center[1])*E*scale*cos()+mx,(center[0]-la)*E*scale+my];};
 const toPoint=(x,y)=>{const [mx,my]=middle();return [center[0]-(y-my)/(E*scale),center[1]+(x-mx)/(E*scale*cos())];};
 const clampScale=v=>Math.min(2.5,Math.max(.012,v));
 function clamp(){if(!data)return;const [w,s,e,n]=data.bounds;center=[Math.max(s,Math.min(n,center[0])),Math.max(w,Math.min(e,center[1]))];}
 function soon(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw();});}
 function dot(c,xy,r,fill,ring,w=2){const [x,y]=toScreen(...xy);c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=fill;c.fill();if(ring){c.strokeStyle=ring;c.lineWidth=w;c.stroke();}return [x,y];}
 function draw(){
  const W=canvas.clientWidth,H=canvas.clientHeight;if(!W||!H)return;const px=Math.min(devicePixelRatio||1,2);
  if(canvas.width!==Math.round(W*px)||canvas.height!==Math.round(H*px)){canvas.width=Math.round(W*px);canvas.height=Math.round(H*px);}
  const c=canvas.getContext('2d');c.setTransform(px,0,0,px,0,0);c.fillStyle='#eaf0e8';c.fillRect(0,0,W,H);c.lineJoin=c.lineCap='round';
  if(data){
   const [n0,w0]=toPoint(-12,-12),[s0,e0]=toPoint(W+12,H+12),labels=[];
   for(const [k,ways] of data.layers){if(k===3&&scale<.15||k===2&&scale<.085||k===5&&scale<.05||k===4&&scale<.03)continue;
    const width=widths[k]*(scale<.05?.5:scale<.085?.72:scale>.3?1.6:1);c.beginPath();
    for(const p of ways){if(p.c<w0*E||p.a>e0*E||p.d<s0*E||p.b>n0*E)continue;const q=p.coords;for(let i=0;i<q.length;i+=2){const [x,y]=toScreen(q[i+1]/E,q[i]/E);i?c.lineTo(x,y):c.moveTo(x,y);}if(p.label&&(k<2&&scale>.05||scale>.2))labels.push(p);}
    if(k<=3){c.strokeStyle=edges[k];c.lineWidth=width+1.4;c.stroke();}c.strokeStyle=fills[k];c.lineWidth=width;c.stroke();}
   if(!route){const used=new Set(),taken=[];c.font='10.5px system-ui';c.textAlign='center';c.textBaseline='middle';
    for(const p of labels.sort((a,b)=>a.k-b.k)){if(used.has(p.label))continue;const i=Math.floor(p.coords.length/4)*2,[x,y]=toScreen(p.coords[i+1]/E,p.coords[i]/E),w=Math.min(130,c.measureText(p.label).width)+6;if(x-w/2<3||x+w/2>W-3||y<pad.top||y>H-pad.bottom||taken.some(([u,v,r])=>Math.abs(y-v)<22&&Math.abs(x-u)<(w+r)/2+6))continue;used.add(p.label);taken.push([x,y,w]);c.strokeStyle='#ffffffe6';c.lineWidth=3;c.strokeText(p.label,x,y,w-5);c.fillStyle='#51655b';c.fillText(p.label,x,y,w-5);if(used.size>12)break;}}
  }else{c.fillStyle='#4a6156';c.font='14px system-ui';c.textAlign='center';const [x,y]=middle();c.fillText(failed?'The map couldn’t load. Search still works.':'Loading map…',x,y);}
  if(!route)for(const s of visible())dot(c,s.xy,s.rail?(scale>.12?7:5):4.5,s.rail?'#0b5b46':'#4c8a74','#fff',s.rail?2.5:1.5);
  if(route){
   for(const seg of route){c.beginPath();seg.points.forEach((p,i)=>{const [x,y]=toScreen(...p);i?c.lineTo(x,y):c.moveTo(x,y);});
    if(seg.walk){c.setLineDash([1,9]);c.strokeStyle='#33564a';c.lineWidth=5;c.stroke();c.setLineDash([]);}
    else{c.strokeStyle='#fff';c.lineWidth=9;c.stroke();c.strokeStyle=seg.color;c.lineWidth=6;c.stroke();if(scale>.06)for(const p of seg.points)dot(c,p,2.2,'#fff');}}
   for(const seg of route)if(!seg.walk){dot(c,seg.points[0],6,'#fff',seg.color,3);dot(c,seg.points.at(-1),6,'#fff',seg.color,3);}
  }
  if(me){if(me.acc>40){const [x,y]=toScreen(...me.xy);c.beginPath();c.arc(x,y,Math.min(400,me.acc/111195*E*scale),0,7);c.fillStyle='#2f7bf61f';c.fill();}dot(c,me.xy,8,'#2f7bf6','#fff',3);}
  if(pin){const [x,y]=toScreen(...pin);c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x-4,y-9,x-12,y-14,x-12,y-23);c.arc(x,y-23,12,Math.PI,0);c.bezierCurveTo(x+12,y-14,x+4,y-9,x,y);c.fillStyle='#d4472a';c.fill();c.strokeStyle='#fff';c.lineWidth=2;c.stroke();c.beginPath();c.arc(x,y-23,4.5,0,7);c.fillStyle='#fff';c.fill();}
 }
 function visible(){const [n,w]=toPoint(-8,-8),[s,e]=toPoint(canvas.clientWidth+8,canvas.clientHeight+8);if(scale<.045)return [];return stops.filter(p=>(p.rail||scale>=.2)&&p.xy[0]<n&&p.xy[0]>s&&p.xy[1]>w&&p.xy[1]<e);}
 function moveTo(xy,to=scale,animate=true){cancelAnimationFrame(glide);const a=center.slice(),z=scale;to=clampScale(to);if(!animate||matchMedia('(prefers-reduced-motion: reduce)').matches){center=xy.slice();scale=to;clamp();soon();return;}const t0=performance.now();const tick=t=>{const f=Math.min(1,(t-t0)/280),k=1-(1-f)**3;center=[a[0]+(xy[0]-a[0])*k,a[1]+(xy[1]-a[1])*k];scale=z*(to/z)**k;draw();if(f<1)glide=requestAnimationFrame(tick);};glide=requestAnimationFrame(tick);}
 const pointers=new Map();let old={},moved=false;const at=e=>{const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];};
 const pinch=()=>{const [a,b]=[...pointers.values()];return {d:Math.hypot(a[0]-b[0],a[1]-b[1]),m:[(a[0]+b[0])/2,(a[1]+b[1])/2]};};
 canvas.onpointerdown=e=>{cancelAnimationFrame(glide);canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,at(e));if(pointers.size===1){moved=false;old={p:at(e),start:at(e)};}else if(pointers.size===2){moved=true;const {d,m}=pinch();old={d,scale,anchor:toPoint(...m)};}};
 canvas.onpointermove=e=>{if(!pointers.has(e.pointerId))return;const p=at(e);pointers.set(e.pointerId,p);
  if(pointers.size>=2&&old.anchor){const {d,m}=pinch();scale=clampScale(old.scale*d/Math.max(1,old.d));const now=toPoint(...m);center=[center[0]+old.anchor[0]-now[0],center[1]+old.anchor[1]-now[1]];}
  else{if(!moved&&Math.hypot(p[0]-old.start[0],p[1]-old.start[1])<7)return;moved=true;center=[center[0]+(p[1]-old.p[1])/(E*scale),center[1]-(p[0]-old.p[0])/(E*scale*cos())];old.p=p;}
  clamp();soon();onMove?.();};
 const lift=(e,tap)=>{if(!pointers.has(e.pointerId))return;const p=at(e);pointers.delete(e.pointerId);if(pointers.size===1){const q=[...pointers.values()][0];old={p:q,start:q};return;}if(tap&&!moved&&!pointers.size){const hit=route?null:visible().map(s=>{const [x,y]=toScreen(...s.xy);return [Math.hypot(x-p[0],y-p[1])-(s.rail?4:0),s];}).sort((a,b)=>a[0]-b[0])[0];onTap?.(hit&&hit[0]<18?hit[1]:null,toPoint(...p));}};
 canvas.onpointerup=e=>lift(e,true);canvas.onpointercancel=e=>lift(e,false);
 canvas.addEventListener('wheel',e=>{e.preventDefault();const p=at(e),a=toPoint(...p);scale=clampScale(scale*Math.exp(-e.deltaY*(e.ctrlKey?.01:.0022)));const b=toPoint(...p);center=[center[0]+a[0]-b[0],center[1]+a[1]-b[1]];clamp();soon();onMove?.();},{passive:false});
 canvas.onkeydown=e=>{const a={ArrowUp:[1,0],ArrowDown:[-1,0],ArrowRight:[0,1],ArrowLeft:[0,-1]}[e.key];if(a){e.preventDefault();center=[center[0]+a[0]*50/(scale*E),center[1]+a[1]*50/(scale*E*cos())];clamp();soon();onMove?.();}if(e.key==='+'||e.key==='=')moveTo(center,scale*1.5);if(e.key==='-')moveTo(center,scale/1.5);if(e.key==='Enter'){e.preventDefault();onTap?.(null,center.slice());}};
 new ResizeObserver(soon).observe(canvas);
 return {
  async setCity(next,start){city=next;data=null;failed=false;stops=[];pin=route=me=null;center=start.slice();scale=.09;soon();try{const got=await load(next);if(city===next){data=got;soon();}}catch{if(city===next){failed=true;soon();}}},
  setStops(list){stops=list;soon();},setMe(xy,acc){me=xy?{xy,acc}:null;soon();},setPin(xy){pin=xy;soon();},setRoute(r){route=r;soon();},setPad(p){pad={...pad,...p};soon();},
  center:()=>center.slice(),moveTo,near:xy=>moveTo(xy,Math.max(scale,.24)),zoom:f=>moveTo(center,scale*f),
  covers:xy=>!data||(xy[0]>=data.bounds[1]&&xy[0]<=data.bounds[3]&&xy[1]>=data.bounds[0]&&xy[1]<=data.bounds[2]),
  fit(points){const la=points.map(p=>p[0]),lo=points.map(p=>p[1]),a=[Math.min(...la),Math.max(...la)],b=[Math.min(...lo),Math.max(...lo)],mid=[(a[0]+a[1])/2,(b[0]+b[1])/2],w=Math.max(80,canvas.clientWidth-pad.left-pad.right-60),h=Math.max(60,canvas.clientHeight-pad.top-pad.bottom-60);moveTo(mid,Math.min(.45,w/Math.max(1,(b[1]-b[0])*E*Math.cos(mid[0]*deg)),h/Math.max(1,(a[1]-a[0])*E)));}
 };
}
