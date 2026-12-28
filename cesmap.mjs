// The CES day planner: meetings as fixed points, the open time between them, parties in the gaps, a map and a timeline.
// Events come from this device (the calendar and "My CES day"). Nothing about them is in this file.
import {fixed} from './cessync.mjs?v=128';
const AREAS=[['North Strip','#d6336c'],['Resorts World','#c96a00'],['Convention Center side','#0f8a80'],['Venetian / Caesars','#2563c9'],['Paris to MGM','#7b3fc4'],['Off the Strip','#4f7a0d']];
export const areaOf=([la,lo])=>AREAS[lo>-115.140||lo<-115.185||la>36.155||la<36.095?5:la>36.143?0:lo>-115.160&&la>36.120?2:la>36.130?1:la>36.114?3:4];
let shown=null;
export function redrawPlanner(){shown?.draw();}
// Venue photos from Wikimedia Commons, picked by where an event is.
const PHOTOS=[['venetian',36.1217,-115.1694],['resortsworld',36.1340,-115.1657],['aria',36.1069,-115.1767],['paris',36.1125,-115.1720],['mgm',36.1024,-115.1703],['parkmgm',36.1030,-115.1755],['sphere',36.1212,-115.1621]];
const CREDITS='Venue photos from Wikimedia Commons: King of Hearts (ARIA, CC BY-SA 3.0; Resorts World, CC BY-SA 4.0), Tuxyso (Paris, MGM Grand, CC BY-SA 3.0), Frank Schulenburg (Venetian, CC BY-SA 4.0), Toohool (Park MGM, CC BY-SA 4.0), Nigel Hoult (Sphere, CC BY 2.0). Cropped. Event pictures belong to their organizers.';
const MARKS=[['STRAT',36.1474,-115.1556],['RESORTS WORLD',36.1345,-115.1680],['LVCC',36.1310,-115.1520],['WYNN',36.1265,-115.1660],['VENETIAN',36.1215,-115.1697],['SPHERE',36.1207,-115.1617],['CAESARS',36.1162,-115.1745],['PARIS',36.1125,-115.1707],['ARIA',36.1069,-115.1767],['MGM GRAND',36.1024,-115.1700]];
export function dayPlanner({el,button,note,icon,createMap,store,ces,meters,walk,go,stay,here,refresh,account,signedIn,signIn}){
 shown?.shut();
 const fmt=o=>t=>new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',...o}).format(new Date(t)).replace(':00',''),clock=fmt({hour:'numeric',minute:'2-digit'}),week=fmt({weekday:'short'}),num=fmt({day:'numeric'}),tab=t=>week(t)+' '+num(t);
 const date=t=>ces.vegasTime(t).date,key=x=>x.title+'|'+x.at,long=x=>x.end&&x.end-x.at>12*36e5,until=x=>x.end||x.at+18e5;
 const times=x=>!x.end?clock(x.at):long(x)?clock(x.at)+' until '+tab(x.end)+', '+clock(x.end):clock(x.at)+'–'+clock(x.end);
 const venue=x=>x.kind==='flight'?'Harry Reid airport':(x.sub||(x.xy?'':'No place on the calendar')).split(/,| - /)[0];
 const all=()=>[...(store.get('ces.day')||[]),...(store.get('ces.miss')||[])].filter(x=>x.at>=ces.vegasMoment('2027-01-04',0)&&x.at<ces.vegasMoment('2027-01-09',0));
 // A meeting of three hours or more with other meetings inside it, like a walk through the halls, is time you can step out of.
 const loose=x=>fixed(x)&&x.kind!=='keynote'&&x.kind!=='flight'&&x.end-x.at>=3*36e5&&rows.some(y=>fixed(y)&&y.at>x.at&&y.at<x.end);
 // For a flight, what matters is when to be at the airport: an hour and a half before.
 const due=x=>x.kind==='flight'?x.at-54e5:x.at;
 const picks=()=>new Set(store.get('ces.pick')||[]),inRoute=(x,p)=>fixed(x)||p.has(key(x));
 let day=null,view='day',rows=[],chosen=null,turn=0;
 const d=el('dialog','pm'),days=el('div','pm-days'),views=el('div','pm-views'),stamp=el('p','pm-stamp',''),canvas=el('canvas','pm-canvas'),list=el('div','pm-list'),pins=el('div','pm-pins'),flatButton=button('pm-flat',()=>{tilted=!tilted;draw();},''),mapBox=el('div','pm-map',canvas,pins,flatButton);let tilted=true;
 const shut=()=>{map.setMarks([]);d.close();d.remove();shown=null;};d.oncancel=e=>{e.preventDefault();shut();};
 canvas.tabIndex=0;canvas.setAttribute('aria-label','Map of this day’s events');stamp.setAttribute('role','status');
 d.append(el('div','pm-top',el('div','bar',el('div','bar-text',el('strong','','My CES days'),stamp),button('second ces-close',shut,'Close')),days,views),mapBox,list);
 document.body.append(d);d.showModal();
 const map=createMap(canvas,{onMark:hit=>{chosen=hit[0].key;if(new Set(hit.map(m=>m.xy.join())).size>1)map.moveTo(hit[0].xy,map.scale()*2.2);draw(false);list.querySelector('.pm-row.on')?.scrollIntoView({block:'nearest',behavior:'smooth'});}});
 map.setPad({top:26,bottom:14,left:14,right:14});
 // Meetings are A1, A2…; parties are 1, 2…, both in time order.
 const label=()=>{let a=0,n=0;rows=all().filter(x=>date(x.at)===day).sort((x,y)=>x.at-y.at||until(x)-until(y)).map(x=>({...x,tag:fixed(x)?'A'+(++a):String(++n)}));};
 const go_=x=>{shut();go(x.kind==='flight'?{...x,at:due(x)}:x);};
 const img=(src,fallback,cls='')=>{const i=el('img',cls);i.alt='';i.loading='lazy';i.decoding='async';i.onerror=()=>{if(fallback){i.src=fallback;fallback='';}else{const box=i.closest('.pm-art');i.remove();if(box&&!box.querySelector('img'))box.remove();}};i.src=src;return i;};
 const photo=x=>{if(!x.xy)return '';const p=PHOTOS.map(([n,la,lo])=>[meters(x.xy,[la,lo]),n]).sort((a,b)=>a[0]-b[0])[0];return p[0]<350?'/venue-'+p[1]+'.jpg?v=1':'';};
 const logo=d=>'/api/logo?d='+encodeURIComponent(d);
 const art=x=>{const own=x.link?'/api/art?u='+encodeURIComponent(x.link):'',venuePic=photo(x),src=own||venuePic,logos=(x.doms||[]).map(d=>img(logo(d),''));if(!src&&!logos.length)return null;
  if(!src)return el('div','pm-logos inline',...logos);
  return el('div','pm-art',img(src,own?venuePic:''),logos.length?el('span','pm-logos',...logos):null);};
 const star=x=>{const k=key(x),p=picks(),b=button('pm-star',()=>{const s=picks();s.has(k)?s.delete(k):s.add(k);store.put('ces.pick',[...s].slice(-200));draw(false);},'★');b.setAttribute('aria-pressed',String(p.has(k)));b.setAttribute('aria-label',(p.has(k)?'Remove from my plan: ':'Add to my plan: ')+x.title);return b;};
 const select=x=>{chosen=key(x);if(view==='map'&&x.xy){draw(false);map.moveTo(x.xy,Math.max(map.scale(),.3));}else draw(false);};
 const card=(x,extra)=>{
  const m=fixed(x),p=picks(),area=x.xy?areaOf(x.xy):null,over=!m&&!long(x)&&rows.some(y=>fixed(y)&&!loose(y)&&y.at<until(x)&&x.at<until(y)),who=m&&x.who?.length?el('small','pm-who','With '+x.who.slice(0,6).join('; ')+(x.who.length>6?' and '+(x.who.length-6)+' more':'')):null,dot=el('span','pm-n'+(m?' meet':''),x.tag);if(!m&&area)dot.style.background=area[1];
  const row=el('div','pm-row'+(m?' meet':'')+(p.has(key(x))?' picked':'')+(chosen===key(x)?' on':'')+(until(x)<Date.now()?' past':''),dot,
   button('ces-main',()=>select(x),el('strong','',times(x)),x.kind==='keynote'?el('span','pm-tag','Keynote'):x.kind==='flight'?el('span','pm-tag','Flight'):m?el('span','pm-tag',loose(x)?'Flexible':'Meeting'):null,el('span','pm-title',x.title),el('small','',venue(x)+(area?' · '+area[0]:'')),who,x.kind==='flight'?el('small','pm-clash','Be at the airport by '+clock(due(x))):null,over?el('small','pm-clash','Clashes with a meeting'):null),
   el('span','ces-acts',m?null:star(x),x.xy?button('event-go',()=>go_(x),'Go'):null));
  const pic=view==='day'?art(x):null;return extra||pic?el('div','',...[pic,row,extra].filter(Boolean)):row;
 };
 const gap=(title,parties,hops)=>[el('p','pm-gap',title),...parties.map(x=>card(x,hops.get(key(x))))];
 // Travel between the stops of your plan, with when to leave. Filled in once worked out.
 const travel=async(hops,job)=>{
  const p=picks(),home=stay();let prev=home?{xy:home.xy,hotel:true}:null;
  for(const x of rows.filter(x=>inRoute(x,p)&&x.xy&&!long(x))){const slot=hops.get(key(x));
   if(prev&&slot){if(meters(prev.xy,x.xy)<=40){if(!prev.hotel)slot.replaceChildren(icon('walk'),el('span','','Same venue'));}else{const hop=await walk(prev.xy,x.xy,due(x)-20*60000).catch(()=>null);if(job!==turn)return;
     if(hop){const leave=due(x)-(hop.min+5)*60000,busy=prev.meet&&leave<prev.end,tight=busy||!prev.hotel&&leave<prev.at+20*60000;slot.classList.toggle('tight',!!tight);
      slot.replaceChildren(icon(hop.by==='walk'?'walk':hop.by==='taxi'?'car':'bus'),el('span','','About '+hop.min+' min '+(hop.by==='walk'?'on foot':hop.by==='taxi'?'by taxi':'with '+hop.name)+(prev.hotel?' from your hotel':'')+(busy?'. Your meeting runs until '+clock(prev.end)+', so you’d arrive about '+clock(prev.end+hop.min*60000):tight?'. Too tight: the one before starts at '+clock(prev.at):'. Leave by '+clock(leave))));}}}
   prev={xy:x.xy,at:x.at,end:loose(x)?x.at:until(x),meet:fixed(x)&&!loose(x)};
  }
 };
 const dayView=job=>{
  const anchors=rows.filter(fixed),parties=rows.filter(x=>!fixed(x)),hops=new Map(rows.map(x=>[key(x),el('p','ces-hop')])),blocks=[];
  for(const a of anchors){const b=blocks.at(-1);if(b&&a.at<=b.end){b.items.push(a);b.end=Math.max(b.end,until(a));}else blocks.push({at:due(a),end:until(a),items:[a]});}
  const out=[];let free=-Infinity;const between=(a,z)=>parties.filter(x=>x.at>=a&&x.at<z);
  for(const b of blocks){
   const before=between(free,b.at);if(free===-Infinity)out.push(...gap('Free until '+clock(b.at),before,hops));else out.push(...gap('Open '+clock(free)+' to '+clock(b.at),before,hops));
   out.push(...b.items.map(x=>card(x,hops.get(key(x)))));
   const during=between(b.at,b.end);if(during.length)out.push(...gap(during.every(p=>b.items.every(a=>loose(a)||p.at<a.at||p.at>=until(a)))?'Starting during your longer block':'Starting while you’re in a meeting',during,hops));free=b.end;
  }
  const after=between(free,Infinity);out.push(...(blocks.length?gap('Free from '+clock(free),after,hops):gap('No meetings. Free all day',after,hops)));
  travel(hops,job);return out;
 };
 const timeline=()=>{
  if(!rows.length)return [];const hour=36e5,lo=Math.floor(Math.min(...rows.map(x=>x.at))/hour)*hour,hi=Math.min(lo+22*hour,Math.ceil(Math.max(...rows.map(x=>long(x)?x.at+2*hour:until(x)))/hour)*hour),pc=t=>Math.max(0,Math.min(100,(t-lo)/(hi-lo)*100)),step=hi-lo>10*hour?3*hour:2*hour;
  const ticks=[];for(let t=lo;t<hi;t+=step){const s=el('span','',clock(t));s.style.left=pc(t)+'%';ticks.push(s);}
  const bands=rows.filter(fixed).map(x=>{const b=el('i','pm-band');b.style.left=pc(x.at)+'%';b.style.width=Math.max(1.5,pc(until(x))-pc(x.at))+'%';return b;});
  return [el('div','pm-ticks',...ticks),el('div','pm-time',el('div','pm-bands',...bands),...rows.map(x=>{const bar=el('i','pm-bar'),m=fixed(x);bar.style.left=pc(x.at)+'%';bar.style.width=Math.max(2.5,pc(until(x))-pc(x.at))+'%';bar.style.background=m?'#f2b600':x.xy?areaOf(x.xy)[1]:'#7d8a83';
    const who=el('span','pm-bar-name',el('b','',x.tag+' '),x.title,el('small','',' '+times(x)));return button('pm-lane'+(m?' meet':'')+(chosen===key(x)?' on':''),()=>{chosen=key(x);draw(false);},who,el('span','pm-track',bar));})),
   ...(rows.some(x=>key(x)===chosen)?[el('div','pm-picked',card(rows.find(x=>key(x)===chosen)))]:[note('Gold is fixed. Colored bars are parties, colored by area. Tap one for directions.')])];
 };
 const marks=()=>{const p=picks(),placed=rows.filter(x=>x.xy);mapBox.classList.toggle('tilt',tilted);flatButton.textContent=tilted?'Flat, to zoom':'3D view';map.setMarks(tilted?[]:placed.map(x=>({key:key(x),xy:x.xy,n:x.tag,time:clock(x.at),where:venue(x).replace(/(Las Vegas Convention Center|LVCC).*$/,'LVCC').replace(/ (Las Vegas|Hotel, Casino).*$/,'').slice(0,24),on:chosen===key(x),pick:p.has(key(x)),meet:fixed(x),color:areaOf(x.xy)[1]})));const line=placed.filter(x=>inRoute(x,p)&&!long(x));map.setPath(line.length>1?line.map(x=>x.xy):null);};
 // The picture frames the Strip and the convention center. Places farther out sit on the edge, with an arrow.
 const near=x=>x.xy[0]>36.098&&x.xy[0]<36.150&&x.xy[1]>-115.182&&x.xy[1]<-115.143;
 const frame=()=>{const placed=rows.filter(x=>x.xy),core=placed.filter(near),p=core.length?core:placed,w=canvas.clientWidth,h=canvas.clientHeight;map.setPad(tilted?{top:Math.round(h*.16),bottom:Math.round(h*.06),left:Math.round(w*.1),right:Math.round(w*.1)}:{top:26,bottom:14,left:14,right:14});if(p.length)map.fit(p.map(x=>x.xy),tilted?.3:.6,false);place();};
 // In 3D the streets are tilted and the labels stand upright on stems, so each point is projected the same way.
 const place=()=>{
  if(!tilted||view!=='map'){pins.replaceChildren();return;}
  const w=canvas.clientWidth,h=canvas.clientHeight,cx=canvas.offsetLeft+w/2,cy=canvas.offsetTop+h/2,W=mapBox.clientWidth,H=mapBox.clientHeight,t=42*Math.PI/180;
  const on=xy=>{const [x,y]=map.screen(xy),dx=x-w/2,dy=y-h/2,s=800/(800-dy*Math.sin(t));return [cx+dx*s,cy+dy*Math.cos(t)*s];},inside=([x,y])=>x>8&&x<W-8&&y>8&&y<H-4;
  const out=[],boxes=[],short=t=>clock(t).replace(' AM','a').replace(' PM','p');
  const groups=[];for(const x of rows.filter(x=>x.xy)){let [px,py]=on(x.xy),arrow='';if(px<30){px=30;arrow='‹ ';}else if(px>W-30){px=W-30;arrow='› ';}if(py<44){py=44;arrow='↑ ';}else if(py>H-10){py=H-10;arrow='↓ ';}
   const g=groups.find(g=>Math.hypot(g.at[0]-px,g.at[1]-py)<26&&fixed(g.items[0])===fixed(x));g?g.items.push(x):groups.push({at:[px,py],items:[x],arrow});}
  groups.sort((a,b)=>fixed(b.items[0])-fixed(a.items[0])||a.at[1]-b.at[1]);
  // Each label takes the free spot closest to its point: straight above it first, then a little to either side.
  const free=b=>b[1]>2&&b[0]>2&&b[2]<W-2&&!boxes.some(o=>b[0]<o[2]&&b[2]>o[0]&&b[1]<o[3]&&b[3]>o[1]);
  for(const g of groups){const x=g.items[0],[px,py]=g.at,text=g.arrow+(g.items.length>2?x.tag+' +'+(g.items.length-1):g.items.map(y=>y.tag).join(' '))+' · '+short(x.at),width=text.length*7+22+(x.doms?.[0]?20:0),mid=Math.max(width/2+3,Math.min(W-width/2-3,px));
   let spot=null;for(const [dx,stem] of [10,34,58,82,106].flatMap(s=>[[0,s],[-width*.6,s],[width*.6,s]])){const cx_=Math.max(width/2+3,Math.min(W-width/2-3,mid+dx)),box=[cx_-width/2,py-stem-24,cx_+width/2,py-stem];if(free(box)){spot={x:cx_,stem,box};break;}}
   spot||={x:mid,stem:10,box:[mid-width/2,py-34,mid+width/2,py-10]};boxes.push(spot.box);
   const dot=el('u',''),pin=button('pm-pin'+(fixed(x)?' meet':'')+(g.items.some(y=>key(y)===chosen)?' on':''),()=>{const i=g.items.findIndex(y=>key(y)===chosen);chosen=key(g.items[(i+1)%g.items.length]);draw(false);list.querySelector('.pm-row.on')?.scrollIntoView({block:'nearest',behavior:'smooth'});},el('b','',(x.doms?.[0]?img(logo(x.doms[0]),''):null)||'',text));
   const dx=spot.x-px,len=Math.hypot(dx,spot.stem),line=el('i','pm-stem');line.style.left=px+'px';line.style.top=(py-len)+'px';line.style.height=len+'px';line.style.transform='rotate('+Math.atan2(dx,spot.stem)+'rad)';dot.style.left=px+'px';dot.style.top=py+'px';
   pin.style.left=spot.x+'px';pin.style.top=(py-spot.stem)+'px';for(const n of [pin,dot])n.style.setProperty('--pin',fixed(x)?'#f2b600':areaOf(x.xy)[1]);pin.setAttribute('aria-label',g.items.map(y=>y.title+' '+times(y)).join(', '));out.push(line,dot,pin);}
  const marks_=MARKS.map(([n,la,lo])=>{const at=on([la,lo]);if(!inside(at)||boxes.some(b=>at[0]>b[0]-30&&at[0]<b[2]+30&&at[1]>b[1]-10&&at[1]<b[3]+10))return null;const s=el('span','pm-mark',n);s.style.left=at[0]+'px';s.style.top=at[1]+'px';return s;}).filter(Boolean);
  pins.replaceChildren(...marks_,...out.filter(n=>n.tagName!=='BUTTON'),...out.filter(n=>n.tagName==='BUTTON'));
 };
 const draw=(reframe=true)=>{
  const items=all(),keys=[...new Set(items.map(x=>date(x.at)))].sort(),today=date(Date.now());if(!keys.includes(day))day=keys.includes(today)?today:keys[0]||null;
  days.replaceChildren(...keys.map(k=>{const sample=items.find(x=>date(x.at)===k),there=items.filter(x=>date(x.at)===k),m=there.filter(fixed).length,b=button('pm-day',()=>{day=k;chosen=null;draw();list.scrollTop=0;},el('strong','',tab(sample.at)),el('small','',m+'+'+(there.length-m)));b.setAttribute('aria-pressed',String(k===day));return b;}));
  views.replaceChildren(...[['day','Day'],['map','Map'],['time','Timeline']].map(([v,name])=>{const b=button('pm-view',()=>{view=v;draw();list.scrollTop=0;},name);b.setAttribute('aria-pressed',String(v===view));return b;}));
  label();const job=++turn,at=store.get('ces.synced'),who=account();
  stamp.textContent=at?'Updated '+(date(at)===today?'':tab(at)+', ')+clock(at)+(who?' from '+who:''):'';
  mapBox.hidden=view!=='map';marks();
  const empty=rows.length?null:note('Nothing here yet. It fills in from your calendar.');
  const keep=list.scrollTop;
  list.replaceChildren(...[...[signedIn()?null:button('primary wide',signIn,icon('calendar'),at?'Sign in to Google to update':'Connect Google Calendar'),empty,...(view==='day'?dayView(job):view==='time'?timeline():rows.map(x=>card(x)))],el('p','pm-credits',CREDITS)].filter(Boolean));
  if(!reframe){list.scrollTop=keep;if(view==='map')place();}else if(view==='map')requestAnimationFrame(frame);
 };
 shown={draw:()=>draw(false),shut};
 map.setCity('lv',[36.1215,-115.168]).then(()=>{if(d.isConnected&&view==='map')frame();});draw();
 refresh().then(changed=>{if(d.isConnected&&changed)draw();});
}
