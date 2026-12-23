import {mapSearch} from './entry.mjs?v=10';
const el=(tag,text,cl)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cl)n.className=cl;return n};
const button=(text,fn,cl)=>{const b=el('button',text,cl);b.type='button';b.onclick=fn;return b};
const cached=new Map(), natural=new Intl.Collator('en',{numeric:true,sensitivity:'base'}), hex=/^[a-z0-9]$/;
const url=(name)=>'/'+name+'?v=1';
function load(name){if(!cached.has(name))cached.set(name,fetch(url(name)).then(r=>{if(!r.ok)throw Error('Data is not available');return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()}).catch(e=>{cached.delete(name);throw e}));return cached.get(name)}
const normalize=s=>s.normalize('NFKD').normalize('NFKC').toLowerCase().replace(/[.']/g,'').replace(/[^\p{L}\p{N}-]+/gu,' ').trim();
const ign=new Set(['st','street','rd','road','ave','avenue','blvd','boulevard','ln','lane','alley','section','sec','dr','drive','ct','court','pl','place','way','no','sf','taipei','california']);
const directional={n:'north',e:'east',s:'south',w:'west'};
const wordset=s=>normalize(s).split(' ').map(w=>directional[w]||w).filter(w=>w&&!ign.has(w));
function parse(raw){
 let s=normalize(raw).replace(/^(san francisco|taipei city|taipei)\s+/, '').replace(/^(臺北市|台北市)/u,'').trim();
 const han=/\p{Script=Han}/u.test(s);
 if(han){const m=s.match(/(\d+(?:[-之]\d+)?)\s*號?$/);if(!m)return null;const lead=s.slice(0,m.index).replace(/[區市]\s*/u,'區').split('區').at(-1).trim();return lead.length>=2?{number:m[1].replace('之','-'),lead,words:[lead],key:'c'+(lead.codePointAt(0)%12),han:true}:null;}
 const m=s.match(/^(?:no\s+)?(\d{1,7}(?:-[0-9]+|[a-z])?)\s+(?=[a-z])/i);let number, street;
 if(m){number=m[1];street=s.slice(m[0].length);}else{const end=s.match(/^(.*?[a-z])\s+(\d{1,7}(?:-[0-9]+|[a-z])?)$/i);if(!end)return null;street=end[1];number=end[2];}
 const words=wordset(street);const first=words.find(w=>/^[a-z]/.test(w));if(!first||first.length<1||!hex.test(first[0]))return null;
 return {number,words,key:first[0],han:false};
}
export async function addresses(city,raw){
 const q=parse(raw);if(!q)return [];
 let rows;try{rows=await load(`places-${city}-${q.key}.bin`);}catch(err){if(q.han&&city==='sf')return [];throw err;}
 const out=[];
 for(const [name,alias,points] of rows){
  const parts=wordset(name), queryText=q.words.filter(w=>/^[a-z]+$/.test(w)).join(''), joinedText=parts.filter(w=>/^[a-z]+$/.test(w)).join('');
  const splitMatch=queryText.length>=3&&joinedText.startsWith(queryText)&&q.words.filter(w=>/^\d/.test(w)).every(w=>parts.includes(w));
  if(q.han?!alias.startsWith(q.lead):!splitMatch&&!q.words.every(w=>parts.some(t=>/^\d/.test(w)?t===w:t.startsWith(w))))continue;
  let pref=(q.han?alias===q.lead:q.words.every(w=>parts.includes(w)))?0:1;
  for(const [n,la,lo,area] of points){const a=n.toLowerCase();if(a!==q.number&&!a.startsWith(q.number))continue;
    out.push({label:n+' '+name,area,lat:la/100000,lon:lo/100000,score:(a===q.number?0:20)+pref,name});
  }
 }
 out.sort((a,b)=>a.score-b.score||a.name.length-b.name.length||natural.compare(a.label,b.label));
 const seen=new Set();return out.filter(x=>{const label=x.label.toLowerCase()+'|'+x.area+'|'+x.lat.toFixed(3)+'|'+x.lon.toFixed(3);if(seen.has(label))return false;seen.add(label);return true;}).slice(0,7);
}
export function bindAddressInput(input,extras,city,onPick){
 let seq=0,timer;
 input.addEventListener('input',()=>{
  const raw=input.value,id=++seq;clearTimeout(timer);extras.replaceChildren();
  if(!parse(raw))return;
  extras.append(el('p','Looking up addresses on this device…','note'));timer=setTimeout(async()=>{
   try{const rows=await addresses(city,raw);if(id!==seq||!extras.isConnected||input.value!==raw)return;extras.replaceChildren();if(!rows.length){extras.append(el('p','No matching address in this city. Add a street name, house number or section.','note'));return;}
     for(const x of rows){const b=button(x.label,()=>{++seq;extras.replaceChildren();onPick(x)},'match address-match');if(x.area)b.append(el('small',' · '+x.area));extras.append(b);}
   }catch{if(id===seq&&extras.isConnected)extras.replaceChildren(el('p','Address suggestions are unavailable for this search. You can still find a stop or use the map.','note'));}
  },120);
 });
 return ()=>{++seq;clearTimeout(timer);extras.replaceChildren()};
}
const deg=Math.PI/180, meters=(a,b)=>{
 const dy=(a[0]-b[0])*111195,dx=(a[1]-b[1])*111195*Math.cos((a[0]+b[0])*deg/2);
 return Math.round(Math.hypot(dx,dy));
};
const sfMemo=new WeakMap();
export function sfLocations(indexes){
 if(sfMemo.has(indexes))return sfMemo.get(indexes);
 const places=[];
 for(const {provider,index} of indexes){
  const routeStops=new Map();
  for(const [route,,headsign,stops] of index.patterns){const [short,mode]=index.routes[route]||[route,''];for(const [sid,on] of stops){if(!on)continue;let p=routeStops.get(sid);if(!p)routeStops.set(sid,p=new Set());p.add(short);}}
  for(const [sid,rs] of routeStops){const x=index.stops[sid];if(!x)continue;places.push({id:sid,name:x[0],xy:x.slice(1,3),routes:[...rs],mode:provider==='BA'?'BART':'Muni'});}
 }
 sfMemo.set(indexes,places);return places;
}
const mrtLines={BR:'Wenhu Line',R:'Tamsui-Xinyi Line',G:'Songshan-Xindian Line',O:'Zhonghe-Xinlu Line',BL:'Bannan Line',Y:'Circular Line'};
export function taipeiLocations(g){const serving=new Map();for(const [line,,stops] of g.rail.paths){const label=mrtLines[line.split('-')[0]];if(!label)continue;for(const i of stops){if(!serving.has(i))serving.set(i,new Set());serving.get(i).add(label);}}return [
 ...g.cityStops.map(([name,lat,lon,bearing,routes,,special])=>({name,xy:[lat,lon],routes,mode:'Bus',bearing,special})),
 ...Object.entries(g.rail.stops).map(([id,x])=>({id,name:x[0],xy:x.slice(1,3),routes:[...(serving.get(id)||[])],mode:'MRT'}))
];}
const compass={N:'Northbound',E:'Eastbound',S:'Southbound',W:'Westbound',NE:'Northeastbound',NW:'Northwestbound',SE:'Southeastbound',SW:'Southwestbound'};
const osm=['© OpenStreetMap contributors','https://www.openstreetmap.org/copyright'];
const sourceMap={tc:[osm],tp:[['© OpenStreetMap contributors','https://www.openstreetmap.org/copyright'],['ODbL','https://opendatacommons.org/licenses/odbl/1-0/'],['Taipei district boundaries','https://uptilev.gov.taipei/arcgis/rest/services/UrbanPlan2/UrbanPlan2/MapServer/3']],sf:[['Street and address data: DataSF','https://data.sf.gov/Geographic-Locations-and-Boundaries/San-Francisco-Addresses-Enterprise-Addressing-Syst/3mea-di5p'],['Street centerlines','https://data.sf.gov/Geographic-Locations-and-Boundaries/Streets-Active-and-Retired/3psu-pn9h']]};
const servicesMap={tc:[['Official Taichung buses','https://citybus.taichung.gov.tw/cms/en/']],tp:[['Taipei city buses','https://data.taipei/dataset/detail?id=62bc76da-6e6b-46ee-8976-c1945092d504']],sf:[['Data provided by 511.org','https://www.511.org/']]};
function credit(pairs){const p=el('p',undefined,'map-credit');for(const [caption,href] of pairs){if(p.childNodes.length)p.append(' · ');const a=el('a',caption);a.href=href;a.target='_blank';a.rel='noopener noreferrer';p.append(a)}return p;}
const defaults={tc:[24.1511,120.6723],tp:[25.0400,121.5340],sf:[37.7635,-122.4480]};
const fillStyles=['#fcefcd','#fbf7ed','#ffffff','#f8f7f1','#8ec2d0','#8b9eab'];
const borders=['#c9b990','#d8d2ba','#d7dbce','#e4e4dc','#7cb8c8','#8b9eab'];
const layerOrder=[4,5,3,2,1,0];
const baseWidths=[4.5,3.5,2.5,1.3,3,1.4];
export function departureControl(loadDepartures){const bar=el('div',undefined,'nearby-actions'), panel=el('div',undefined,'next-board');panel.hidden=true;const next=button('Departures',async()=>{if(!panel.hidden){panel.hidden=true;next.setAttribute('aria-expanded','false');return;}panel.hidden=false;next.setAttribute('aria-expanded','true');panel.replaceChildren(el('p','Checking departures…','note'));try{const found=await loadDepartures();if(panel.hidden||!panel.isConnected)return;panel.replaceChildren();const seen=new Set();for(const d of found){const k=[d.label,d.to,d.time,d.source].join('|');if(seen.has(k)||seen.size>=7)continue;seen.add(k);const row=el('p',undefined,'departure-row');const time=el('span',d.minutes===0?'Due now':d.minutes+' min','departure-eta'), meta=el('span',undefined,'departure-meta');meta.append(el('strong',d.label+' toward '+d.to),el('span',d.time+' · '+d.source,d.source==='Live bus prediction'?'next-data verified-live':'next-data'));row.append(meta,time);panel.append(row);}if(!seen.size)panel.append(el('p','No upcoming departure available here. The routes above are still listed at this stop.','note'));}catch{if(!panel.hidden)panel.replaceChildren(el('p','Departure times could not load. The stop and its routes are still available.','note'));}},'nearby-action');next.setAttribute('aria-expanded','false');bar.append(next);const wrap=el('div',undefined,'departure-control');wrap.append(bar,panel);return wrap;}
export function areaPanel(city,getLocations,onPick,opts={}){
 const wrap=el('section',undefined,'area-tools'), result=el('div',undefined,'nearby-name-list'), box=el('div',undefined,'map-area'), canvas=el('canvas',undefined,'map-picture'), desc=el('p',undefined,'note'), focus=el('div',undefined,'map-controls');
 result.setAttribute('aria-live','polite');box.hidden=true;canvas.tabIndex=0;canvas.setAttribute('role','region');canvas.setAttribute('aria-label','Street map. Arrow keys pan; Enter pins the center.');
 let center=defaults[city].slice(), selected=null, scale=0.081, dataset=null, cityStops=[], close=[], frame=0, stamp=0, dragging=false, old={}, loadError=false;
 const inputPicker=button('Show map',async()=>{box.hidden=!box.hidden;inputPicker.textContent=box.hidden?'Show map':'Hide map';if(!box.hidden){drawSoon();if(!dataset)try{desc.textContent='Loading street map…';const map=await load(({sf:'sf-map.bin',tp:'tpe-map.bin',tc:'tc-map.bin'})[city]);const points=map.ways.map(([k,label,coords])=>{let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity;for(let i=0;i<coords.length;i+=2){a=Math.min(a,coords[i]);b=Math.min(b,coords[i+1]);c=Math.max(c,coords[i]);d=Math.max(d,coords[i+1]);}return {k,label,coords,a,b,c,d};});const byLayer=layerOrder.map(k=>[k,points.filter(p=>p.k===k)]);dataset={bounds:map.bounds,byLayer};desc.textContent='Drag to move. Pinch or use + / − to zoom. Tap to drop a pin.';drawSoon();}catch{desc.textContent='The street map couldn’t load. Address search and nearby stops still work.';loadError=true;drawSoon();}}},'map-toggle');inputPicker.setAttribute('aria-expanded','false');inputPicker.addEventListener('click',()=>inputPicker.setAttribute('aria-expanded',String(!box.hidden)));
 function xyToScreen(la,lo,W,H){return [(lo-center[1])*100000*scale*Math.cos(center[0]*deg)+W/2,(center[0]-la)*100000*scale+H/2];}
 function screenToXY(x,y,W,H){return [center[0]-(y-H/2)/(100000*scale),center[1]+(x-W/2)/(100000*scale*Math.cos(center[0]*deg))];}
 function clamp(){if(!dataset)return;const [w,s,e,n]=dataset.bounds;center=[Math.max(s+0.0007,Math.min(n-0.0007,center[0])),Math.max(w+0.0007,Math.min(e-0.0007,center[1]))];}
 function drawSoon(){if(frame)return;frame=requestAnimationFrame(()=>{frame=0;if(!box.hidden)draw()})}
 function draw(){
  const W=canvas.clientWidth,H=canvas.clientHeight;if(!W||!H)return;const px=Math.min(devicePixelRatio||1,2);
  if(canvas.width!==Math.round(W*px)||canvas.height!==Math.round(H*px)){canvas.width=Math.round(W*px);canvas.height=Math.round(H*px);}
  const c=canvas.getContext('2d');c.setTransform(px,0,0,px,0,0);c.fillStyle='#edf2e7';c.fillRect(0,0,W,H);
  if(!dataset){c.fillStyle='#335447';c.font='14px system-ui';c.textAlign='center';c.fillText(loadError?'Street map unavailable':'Loading map…',W/2,H/2);return;}
  const upper=screenToXY(-12,-12,W,H),lower=screenToXY(W+12,H+12,W,H);const xmin=upper[1]*100000,xmax=lower[1]*100000,ymin=lower[0]*100000,ymax=upper[0]*100000;
  const used=new Set, occupied=[];c.lineJoin='round';c.lineCap='round';
  function path(q){for(let i=0;i<q.length;i+=2){const [x,y]=xyToScreen(q[i+1]/100000,q[i]/100000,W,H);if(i)c.lineTo(x,y);else c.moveTo(x,y)}}
  const labels=[];
  for(const [k,group] of dataset.byLayer){if(k===3&&scale<0.15||k===2&&scale<0.037)continue;const near=group.filter(o=>o.c>=xmin&&o.a<=xmax&&o.d>=ymin&&o.b<=ymax);if(!near.length)continue;
   const width=baseWidths[k]*(scale<0.045?.73:scale>0.30?1.22:1);c.beginPath();for(const p of near){path(p.coords);if(p.label&&(k===0||k===1||scale>0.13))labels.push(p);}
   if(k<=3){c.strokeStyle=borders[k];c.lineWidth=width+1.4;c.stroke();}c.strokeStyle=fillStyles[k];c.lineWidth=width;c.stroke();
  }
  c.font='10px system-ui';c.textAlign='center';c.textBaseline='middle';for(const p of labels.sort((a,b)=>a.k-b.k)){const ix=Math.floor(p.coords.length/4)*2;const [x,y]=xyToScreen(p.coords[ix+1]/100000,p.coords[ix]/100000,W,H);const w=Math.min(128,c.measureText(p.label).width)+6;if(used.has(p.label)||x-w/2<3||x+w/2>W-3||y<9||y>H-7||occupied.some(([u,v,r])=>Math.abs(y-v)<15&&Math.abs(x-u)<(w+r)/2))continue;used.add(p.label);occupied.push([x,y,w]);c.fillStyle='#f9faf5ed';c.fillRect(x-w/2,y-7,w,13);c.fillStyle='#354b3d';c.fillText(p.label,x,y,w-5);if(used.size>18)break;}
  for(const st of close){const [x,y]=xyToScreen(...st.location.xy,W,H);c.beginPath();c.arc(x,y,6,0,2*Math.PI);c.fillStyle='#1f573f';c.fill();c.strokeStyle='#fff';c.lineWidth=2;c.stroke();}
  if(selected){const [x,y]=xyToScreen(...selected.xy,W,H);c.beginPath();c.arc(x,y,9,0,2*Math.PI);c.fillStyle='#bc4c2a';c.fill();c.strokeStyle='white';c.lineWidth=2.5;c.stroke();}
 }
 const pointers=new Map();
 function at(e){const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];}
 canvas.onpointerdown=e=>{if(!dataset)return;canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,at(e));if(pointers.size===1){dragging=false;old={first:at(e),center:center.slice()};}if(pointers.size===2){const [a,b]=[...pointers.values()];old.dist=Math.hypot(a[0]-b[0],a[1]-b[1]);old.scale=scale;dragging=true;}};
 canvas.onpointermove=e=>{if(!pointers.has(e.pointerId))return;const pt=at(e);pointers.set(e.pointerId,pt);if(pointers.size>=2){const [a,b]=[...pointers.values()];scale=Math.min(2.5,Math.max(.018,old.scale*Math.hypot(a[0]-b[0],a[1]-b[1])/Math.max(1,old.dist)));}else{const dx=pt[0]-old.first[0],dy=pt[1]-old.first[1];if(Math.hypot(dx,dy)>6)dragging=true;if(!dragging)return;center=[old.center[0]+dy/(scale*100000),old.center[1]-dx/(scale*100000*Math.cos(old.center[0]*deg))];clamp();}drawSoon();};
 canvas.onpointercancel=e=>{pointers.delete(e.pointerId);dragging=true;};
 canvas.onpointerup=e=>{if(!pointers.has(e.pointerId))return;const [x,y]=at(e);pointers.delete(e.pointerId);if(!dragging&&!pointers.size){const W=canvas.clientWidth,H=canvas.clientHeight;const marker=close.map(v=>{const [u,w]=xyToScreen(...v.location.xy,W,H);return [Math.hypot(x-u,y-w),v.location];}).sort((a,b)=>a[0]-b[0])[0];if(marker?.[0]<11)choose(marker[1].name,marker[1].xy,false);else usePin(screenToXY(x,y,W,H));}if(pointers.size===1)old={first:[...pointers.values()][0],center:center.slice()};};
 function zoom(f){scale=Math.min(2.5,Math.max(.018,scale*f));drawSoon();}
 canvas.addEventListener('wheel',e=>{if(e.ctrlKey||(selected&&document.activeElement===canvas)){e.preventDefault();zoom(e.deltaY<0?1.2:1/1.2)}},{passive:false});
 canvas.onkeydown=e=>{const a={ArrowUp:[1,0],ArrowDown:[-1,0],ArrowRight:[0,1],ArrowLeft:[0,-1]}[e.key];if(a){e.preventDefault();center=[center[0]+a[0]*36/(scale*100000),center[1]+a[1]*36/(scale*100000*Math.cos(center[0]*deg))];clamp();drawSoon();}if(e.key==='Enter'){e.preventDefault();usePin(center.slice());}if(e.key==='+')zoom(1.45);if(e.key==='-')zoom(1/1.45);};
 function usePin(xy){if(!dataset)return;const [w,s,e,n]=dataset.bounds;if(xy[0]<s||xy[0]>n||xy[1]<w||xy[1]>e){desc.textContent='Choose a place inside the displayed city map.';return;}choose('Dropped pin',xy,false);}
 focus.append(button('−',()=>zoom(1/1.45),'map-control'),button('+',()=>zoom(1.45),'map-control'),button('Pin map center',()=>usePin(center.slice()),'map-control pin-center'));
 focus.children[0].setAttribute('aria-label','Zoom out');focus.children[1].setAttribute('aria-label','Zoom in');
 const attribution=credit(city==='sf'?[...sourceMap[city],osm]:sourceMap[city]);const legend=el('p',undefined,'map-caption');legend.append(el('span','Orange:'),' selected point · ',el('span','Green:'),' nearby stop');box.append(canvas,focus,desc,legend,attribution);
 const finder=mapSearch(city,p=>choose(p.label,[p.lat,p.lon],true,p),city==='tc'?null:addresses);finder.element.hidden=true;
 canvas.addEventListener('pointerdown',()=>finder.dismiss());
 const trans=button('Transportation',()=>{if(selected)opts.onDestination?.(selected.label,selected.xy);},'strong place-transport');trans.hidden=true;finder.element.append(trans);wrap.append(inputPicker,finder.element,box,result);if(globalThis.ResizeObserver)new ResizeObserver(drawSoon).observe(canvas);
 const pickRows=async(label,xy,reveal)=>{
  const id=++stamp;if(city==='tc'){result.replaceChildren(el('h3','Transportation near '+label),el('p','Map and place search are available here. Live stop boards and routes are not available in this no-login edition.','note'),credit(servicesMap.tc));return;}result.replaceChildren(el('h3','Nearby transit stops'),el('p','Finding stops near '+label+'…','note'));
  try{if(!cityStops.length)cityStops=await getLocations();if(id!==stamp)return;
   const all=cityStops.map(location=>({location,dist:meters(location.xy,xy)})).filter(x=>x.dist<1100).sort((a,b)=>a.dist-b.dist);const merged=new Map();for(const x of all){const s=x.location,k=s.mode+'|'+s.name+'|'+(s.bearing||'')+'|'+s.xy.map(v=>v.toFixed(s.mode==='BART'||s.mode==='MRT'?3:4)).join(',');let p=merged.get(k);if(!p)merged.set(k,p={...x,routes:new Set()});for(const r of s.routes)p.routes.add(r);if(s.special){p.routes.add('1550A');p.routes.add('1728');}}
   close=[...merged.values()].slice(0,10);result.replaceChildren(el('h3','Nearby transit stops'),el('p',label+' · '+close.length+' closest boarding points within 1.1 km. Straight-line distances.','note'));
   if(opts.onPlan){const actions=el('div',undefined,'place-actions');actions.append(button('Plan a trip from here',()=>{onPick(label,xy);opts.onPlan();},'nearby-action nearby-plan'));if(opts.onDestination)actions.append(button('Go here',()=>opts.onDestination(label,xy),'nearby-action nearby-to'));result.append(actions);}
   for(const x of close){const s=x.location, li=el('article',undefined,'nearby-card');li.append(el('h4',s.name),el('p',(compass[s.bearing]?compass[s.bearing]+' · ':'')+s.mode+(s.mode==='Muni'&&s.id?' stop '+s.id:'')+' · '+(x.dist<=15?'at this point':x.dist+' m'),'note'));
    if(x.routes.size){const routes=el('ul',undefined,'stop-routes');routes.setAttribute('aria-label','Serving routes');for(const r of [...x.routes].sort(natural.compare))routes.append(el('li',r));li.append(routes);}
    if(opts.departures)li.append(departureControl(()=>opts.departures(s)));
    result.append(li);
   }
   if(!close.length)result.append(el('p','No stops found within 1.1 km. Try a nearby street or a different pin.','note'));result.append(credit([...servicesMap[city],...sourceMap[city]]));if(reveal&&box.hidden){const title=result.querySelector('h3');title.tabIndex=-1;title.focus({preventScroll:true});title.scrollIntoView({block:'nearest'});}drawSoon();
  }catch{if(id===stamp)result.replaceChildren(el('p','Nearby stop data could not load. Try again.','note'));}
 };
 function choose(label,xy,recenter=true,place=null){selected={xy,label,place};if(!box.hidden){finder.selected(place??{label,kind:"pin"});trans.hidden=!opts.onDestination;}if(recenter){center=xy.slice();clamp();scale=Math.max(scale,.24);}drawSoon();pickRows(label,xy,recenter);}
 function clear(){++stamp;selected=null;trans.hidden=true;finder.clear();close=[];result.replaceChildren();drawSoon();}
 return {element:wrap,choose,clear,open(){finder.element.hidden=false;if(box.hidden)inputPicker.click();if(selected){finder.selected(selected.place??{label:selected.label,kind:"pin"});trans.hidden=!opts.onDestination;}},hide(){finder.element.hidden=true;if(!box.hidden)inputPicker.click();}};
}
