// The CES 2027 guide: one search for companies, booths, events and hotels, a day planner, hotel shuttles, badge pickup and getting around.
import * as data from './cesdata.mjs?v=91';
import {quick,boarding} from './vegas.mjs?v=86';
import {partyMap,isMeeting} from './cesmap.mjs?v=1';
let typed='';
// The two authoritative campus PDFs, linked from the CES LVCC and Venetian campus pages.
const MAPS=[
 ['LVCC campus map','https://www.ces.tech/media/1kqatmqa/lvcc-map-ces-2027.pdf?v=639268197088570000'],
 ['Venetian campus map','https://www.ces.tech/media/nc4b3iqn/venetian-map-ces2027.pdf?v=639268197086570000'],
];
// The guide's own badge: a visitor pass on a lanyard that is also a map pin, with Next Stop's three bars.
// Our own drawing. Keep it free of the show's logo and lettering.
export function mark(){
 const ns='http://www.w3.org/2000/svg',s=document.createElementNS(ns,'svg'),add=(tag,o)=>{const x=document.createElementNS(ns,tag);for(const k in o)x.setAttribute(k,o[k]);s.append(x);};
 s.setAttribute('viewBox','0 0 48 48');s.setAttribute('aria-hidden','true');s.setAttribute('class','ces-badge');
 add('rect',{width:48,height:48,rx:12,fill:'#3a35c9'});
 add('path',{d:'M9.700-4L24 11 38.300-4',fill:'none',stroke:'#fff','stroke-width':4,'stroke-linejoin':'round'});
 add('path',{d:'M14 10h20a5 5 0 0 1 5 5v13.500a5 5 0 0 1-1.500 3.500L26.100 43.300a3 3 0 0 1-4.200 0L10.500 32A5 5 0 0 1 9 28.500V15a5 5 0 0 1 5-5z',fill:'#d5ee79'});
 for(const x of [17.200,23.900,30.600])add('path',{d:`M${x} 17h4.700l-4.200 14h-4.700z`,fill:'#231f8f'});
 return s;
}
export function cesGuide({m,el,button,link,note,icon,lineChip,store,ces,meters,here,go,show,hotels,locate,home,calendar,createMap,autoMap}){
 const fmt=o=>t=>new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',...o}).format(new Date(t)).replace(':00',''),clock=fmt({hour:'numeric',minute:'2-digit'}),dayOf=fmt({weekday:'short',month:'short',day:'numeric'});
 const now=Date.now(),day=ces.showDay(now),x=button('second ces-close',()=>m.close(),'Close guide');
 const place=(label,sub,xy)=>({label,sub,xy}),chip=r=>lineChip({kind:'bus',name:r===9?'Tech Express':'CES '+r,color:ces.colors[r]});
 const part=(title,...kids)=>{const d=el('details','ces-part',el('summary','',title,icon('down')),el('div','',...kids));d.dataset.part=title;return d;};
 const today=ces.days.find(d=>d[0]===day),left=Math.ceil((ces.vegasMoment('2027-01-06',600)-now)/864e5);
 const status=el('p','ces-now',today?'Today: '+today[2]:left>1?'Exhibits open in '+left+' days: Wed, Jan 6, 10 AM':'Exhibits open Wed, Jan 6, 10 AM');

 // ---- your hotel ----
 // Either one with its own shuttle stop, from the list, or any other hotel by name.
 const listed=()=>ces.hotels.find(q=>q.name===store.get('ces.hotel')),stay=()=>{const h=listed();if(h){const [where,xy]=STOP[h.stop];return {label:h.name,sub:where,xy:HOME[h.name]||xy};}return store.get('ces.hotel')==='none'||!store.get('ces.hotel')?store.get('ces.stay')||home()||null:null;};
 const setStay=p=>{const h=ces.hotels.find(q=>plain(q.name)===plain(p.label)||also(q.name).includes(plain(p.label)));if(h){store.put('ces.hotel',h.name);store.put('ces.stay',null);}else{store.put('ces.hotel','none');store.put('ces.stay',{label:p.label,sub:p.sub||'',xy:p.xy});}pick.value=h?h.name:'none';home(stay());draw();drawDay();};

 // ---- search ----
 const input=el('input'),found=el('div','ces-found');input.type='search';input.placeholder='Company, event or hotel';input.setAttribute('aria-label','Search the show');input.autocomplete='off';input.maxLength=60;found.setAttribute('aria-live','polite');
 const tag=t=>el('span','ces-tag',t),result=(p,title,small,acts=[],wide=false,open=null)=>el('div','ces-row'+(wide?' wide':''),button('ces-main'+(open?' opens':''),open||(()=>go(p)),el('strong','',title),...small.filter(Boolean).map(t=>typeof t==='string'?el('small','',t):t)),el('span','ces-acts',...acts,button('event-go',()=>go(p),'Go')));
 const plus=fn=>{const b=button('round small',fn,icon('plus'));b.setAttribute('aria-label','Add to my day');return b;};
 // A name opens its page. Only "Go" and "Directions" start a trip.
 const count=(n,one)=>n===1?'1 '+one:n+' '+one.replace(/y$/,'ie')+'s';
 const hallRow=(h,extra)=>{const n=data.inHall(h.id).length,e=data.eventsIn(h.id,Date.now()).length;return result(place(h.name,h.what,h.xy),h.name,[extra||h.what,n||e?el('small','ces-count',[n?count(n,'company'):'',e?count(e,'event'):''].filter(Boolean).join(' · ')):null],[],false,()=>hallPage(h));};
 const companyRow=c=>result(place(c.name,c.where,c.xy),c.name,[c.where,c.access?tag(c.access):null],[plus(()=>ask(c.name,c.where,c.xy))],false,()=>companyPage(c));
 const eventRow=(e,full=true)=>result(place(e.name,e.where,e.xy),e.name,[(full?dayOf(e.at)+', ':'')+clock(e.at)+(e.end?'–'+clock(e.end):''),e.where,tag(e.access),e.tip?el('small','ces-tip',e.tip):null],[e.url?link('Details',e.url,'ces-link'):null,plus(()=>{put({title:e.name,sub:e.where,xy:e.xy,at:e.at,end:e.end||0});})].filter(Boolean),true,()=>eventPage(e));
 // ---- pages inside the guide ----
 let root=null;const trail=[];
 const paint=()=>{
  const page=trail.at(-1);
  if(!page){m.replaceChildren(...root);root=null;form.replaceChildren();return;}
  form.replaceChildren();status2.textContent='';
  const {title,sub,kids}=page.make(),back=button('second ces-back',goBack,icon('back'),trail.length===1?'Back to CES overview':'Back'),shut=button('round',goBack,icon('close'));
  shut.setAttribute('aria-label','Close card');
  const label=el('strong','',title);label.tabIndex=-1;
  m.replaceChildren(el('div','ces-page-nav',back,shut),el('div','bar ces-page',el('div','bar-text',label,sub?el('small','',sub):null)),...kids.filter(Boolean));
  label.focus({preventScroll:true});m.scrollTop=0;
 };
 const goBack=()=>{const page=trail.pop();if(!page)return;paint();m.scrollTop=page.top;if(page.trigger?.isConnected)page.trigger.focus({preventScroll:true});};
 const openPage=make=>{if(!root)root=[...m.childNodes];trail.push({make,top:m.scrollTop,trigger:document.activeElement});paint();};
 const acts=(p,add)=>el('div','acts ces-go',button('primary',()=>go(p),icon('next'),'Directions'),button('second',add,icon('plus'),'Add to my day'));
 const line=(k,v)=>el('p','ces-line',el('b','',k+': '),v),hallOf=id=>ces.halls.find(h=>h.id===id);
 // Opening hours of a hall, with days that share them on one line.
 const openHours=h=>{const l=[];for(const d of [6,7,8,9]){const w=ces.openToday(h.open,ces.vegasMoment('2027-01-0'+d,720)),t=w?ces.span(w):'Closed',n=dayOf(ces.vegasMoment('2027-01-0'+d,720));l.push(el('p','ces-line'+(d===day?' ces-open':''),el('b','',n+': '),t));}return l;};
 const hallPage=h=>openPage(()=>{const d=data.HALLS[h.id],list=data.inHall(h.id),ev=data.eventsIn(h.id,Date.now()),b=h.id==='plaza'?'Booths CP100 to CP999':h.booths.map(([a,z])=>'Booths '+a+' to '+z).join(', ');
  return {title:h.name,sub:b,kids:[el('p','ces-about',d.about),el('div','ces-see',...d.see.map(tag)),acts(place(h.name,h.what,h.xy),()=>ask(h.name,'',h.xy)),form,status2,
   ...(list.length?[el('h2','','Companies here'),...list.map(companyRow),note('These are the companies whose booth has been announced. The official directory has everyone.'),link('Official exhibitor directory',data.DIRECTORY)]:[el('h2','','Companies here'),note('No company with a public booth here yet.'),link('Official exhibitor directory',data.DIRECTORY)]),
   ...(ev.length?[el('h2','','Events here'),...ev.map(e=>eventRow(e))]:[]),
   el('h2','','Good to know'),...d.inside.map(([k,v])=>line(k,v)),el('h2','','Opening hours'),...openHours(h),el('div','links',link('Hall map (PDF)',d.map))]};});
 const seeHall=id=>{const h=hallOf(id);return h?button('second wide',()=>hallPage(h),icon('flag'),'What else is in '+h.name):null;};
 const companyPage=c=>openPage(()=>{const n=parseInt(c.no),near=n?data.inHall(c.hall).filter(x=>x!==c&&parseInt(x.no)).sort((a,b)=>Math.abs(parseInt(a.no)-n)-Math.abs(parseInt(b.no)-n)).slice(0,4):[],ev=/^CES/.test(c.name)?[]:data.events(c.name.split(/[ ,]/)[0],Date.now()).slice(0,3);
  return {title:c.name,sub:c.where,kids:[c.access?tag(c.access):null,acts(place(c.name,c.where,c.xy),()=>ask(c.name,c.where,c.xy)),form,status2,c.url?el('div','links',link('What they’ve announced',c.url)):null,...(ev.length?[el('h2','','Their events'),...ev.map(e=>eventRow(e))]:[]),...(near.length?[el('h2','','Closest booths'),...near.map(companyRow)]:[]),seeHall(c.hall),note('The pin is the hall. Follow the booth numbers inside. Booths can move, so check the official directory.')]};});
 const eventPage=e=>openPage(()=>({title:e.name,sub:dayOf(e.at)+', '+clock(e.at)+(e.end?'–'+clock(e.end):''),kids:[el('p','ces-about',e.where),tag(e.access),e.tip?el('p','ces-line',e.tip):null,acts(place(e.name,e.where,e.xy),()=>put({title:e.name,sub:e.where,xy:e.xy,at:e.at,end:e.end||0})),form,status2,e.url?el('div','links',link('Official page',e.url)):null,seeHall(e.hall),note('Times can change, so check the page before you go.')]}));
 // The phone's back button goes one page back before it closes the guide.
 // Other windows share this dialog, so only act while a page of the guide is showing.
 m.oncancel=e=>{if(trail.length&&m.querySelector('.ces-page-nav')){e.preventDefault();goBack();}};
 const official=t=>el('div','missing',note('Not every company is listed here. Look it up in the official directory, then type the booth number above.'),link('Official exhibitor directory',data.DIRECTORY));
 let job=0,wait;
 const search=()=>{const t=input.value.trim(),id=++job;typed=t;clearTimeout(wait);if(t.length<2){found.replaceChildren();return;}
  const b=ces.booth(t);if(b){found.replaceChildren(...(b.halls.length>1?[note('The CES map uses this number range in two halls. Check your booth listing.')]:[]),...b.halls.map(h=>hallRow({...h},'Booth '+b.label+' · '+h.what)),...data.atBooth(b.label).map(companyRow));return;}
  if(/^\D{0,8}\d{4,}\D?$/.test(t)){found.replaceChildren(note('No hall uses that number. Check it against your booth listing.'),official(t));return;}
  const jump=t=>button('second wide',()=>{const d=[...m.querySelectorAll('.ces-part')].find(d=>d.dataset.part===t);d.open=true;d.scrollIntoView({block:'start'});},icon('down'),t);
  const local=[...data.topic(t).map(jump),...data.companies(t).slice(0,6).map(companyRow),...data.events(t,Date.now()).slice(0,5).map(e=>eventRow(e)),...ces.findHalls(t).slice(0,3).map(h=>hallRow(h))];found.replaceChildren(...local,...(local.length?[]:[note('Searching…')]));
  wait=setTimeout(async()=>{const h=await hotels(t).catch(()=>[]);if(id!==job)return;const rows=h.slice(0,local.length?3:5).map(p=>result(p,p.label,[p.sub],[button('ces-link',()=>{setStay(p);input.value='';typed='';found.replaceChildren();box.scrollIntoView({block:'center'});},'My hotel')]));found.replaceChildren(...local,...rows,...(local.length||rows.length?[]:[note('No match for that name.')]),official(t));},250);};
 input.oninput=search;

 // ---- my day ----
 const plan=el('div',''),form=el('div',''),items=()=>(store.get('ces.day')||[]).filter(x=>(x.end||x.at+18e5)>Date.now()-36e5).sort((a,b)=>a.at-b.at),save=l=>{store.put('ces.day',l.slice(0,150));drawDay();};
 const put=x=>{const l=items();if(l.some(y=>y.title===x.title&&y.at===x.at)){say('Already in your day');return;}save([...l,{...x,id:Date.now().toString(36)+l.length}]);say('Added to your day');};
 const say=t=>{status2.textContent=t;clearTimeout(say.t);say.t=setTimeout(()=>{status2.textContent='';},4000);},status2=el('p','ces-said','');status2.setAttribute('role','status');
 const ask=(title,sub,xy)=>{
  const d=el('select','time'),t=el('input','time'),first=Math.max(4,day||4);for(let k=first;k<=9;k++){const o=el('option','',dayOf(ces.vegasMoment('2027-01-0'+k,720)));o.value=k;d.append(o);}d.value=String(Math.max(first,6));d.setAttribute('aria-label','Day');t.type='time';t.value='10:00';t.setAttribute('aria-label','Time in Las Vegas');
  form.replaceChildren(el('div','catch',el('strong','',title),el('small','',sub||'When are you going?'),el('div','ces-when',d,t),el('div','acts',button('primary',()=>{const [h,mi]=t.value.split(':').map(Number);if(!Number.isFinite(h))return;form.replaceChildren();put({title,sub,xy,at:ces.vegasMoment('2027-01-0'+d.value,h*60+mi)});},'Add to my day'),button('second',()=>form.replaceChildren(),'Cancel'))));form.scrollIntoView({block:'center'});};
 const dayItems=k=>items().filter(x=>ces.vegasTime(x.at).date===k);
 const savedPage=(x,route)=>openPage(()=>({title:x.title,sub:dayOf(x.at)+', '+clock(x.at)+(x.end?'–'+clock(x.end):''),kids:[x.sub?el('p','ces-about',x.sub):null,button('primary',route,icon('next'),'Directions')]}));
 const dayPage=(k,title)=>{
  const content=el('div','ces-day-items');drawDayItems(k,content);
  openPage(()=>({title,sub:'My CES day',kids:[content]}));
 };
 const backHome=()=>{const h=stay();return h&&here()&&meters(here(),h.xy)>200?button('second wide',()=>go(place(h.label,h.sub,h.xy)),icon('home'),'Take me back to '+h.label):null;};
 const drawDayItems=async(k,content)=>{
  const l=dayItems(k),h=stay(),parts=[],id=(content.drawId||0)+1;content.drawId=id;
  let prev=h?{title:h.label,xy:h.xy,end:0,start:true}:null;
  for(const x of l){
   const hop=prev&&meters(prev.xy,x.xy)>40?await quick(prev.xy,x.xy,x.at-20*60000).catch(()=>null):null;if(id!==content.drawId)return;
   let leave=0;
   if(hop){const spare=prev.end?Math.round((x.at-prev.end)/60000):null,tight=spare!==null&&spare<hop.min+5;leave=x.at-(hop.min+5)*60000;
    parts.push(el('p','ces-hop'+(tight?' tight':''),icon(hop.by==='walk'?'walk':hop.by==='taxi'?'car':'bus'),el('span','','About '+hop.min+' min '+(hop.by==='walk'?'on foot':hop.by==='taxi'?'by taxi':'with '+hop.name)+(prev.start?' from your hotel':'')+(tight?'. Too tight: you have '+Math.max(0,spare)+' min':'. Leave by '+clock(leave)))));}
   const from=prev,route=()=>go(place(x.title,x.sub,x.xy),here()?null:from&&place(from.title,'',from.xy),leave);
   const gone=button('round small',()=>{if(x.cal)store.put('ces.gone',[...(store.get('ces.gone')||[]),x.title+'|'+x.at].slice(-200));save(items().filter(y=>y.id!==x.id));drawDayItems(k,content);},icon('trash'));gone.setAttribute('aria-label','Remove '+x.title);
   parts.push(el('div','ces-row',button('ces-main opens',()=>savedPage(x,route),el('strong','',clock(x.at)+' '+x.title),x.sub?el('small','',x.sub):null),el('span','ces-acts',gone,button('event-go',route,'Go'))));
   prev={title:x.title,xy:x.xy,end:x.end||x.at+18e5};
  }
  content.replaceChildren(...[backHome(),...parts,l.length?note('Times between stops are estimates. They assume 30 minutes for anything without an end time.'):note('Nothing saved for this day.')].filter(Boolean));
 };
 const drawDay=()=>{
  const byDay=new Map();for(const x of items()){const k=ces.vegasTime(x.at).date;const entry=byDay.get(k);if(entry)entry.total++;else byDay.set(k,{title:dayOf(x.at),total:1});}
  const days=[...byDay].map(([k,{title,total}])=>button('row ces-day',()=>dayPage(k,title),icon('calendar'),el('span','row-text',el('strong','',title),el('small','',total===1?'1 saved stop':total+' saved stops')),icon('next')));
  plan.replaceChildren(...[backHome(),...days,days.length?null:note('Add companies, halls and events with the + button. You’ll see how long each move takes and when to leave.'),
   calendar&&calendar.available()?button('second',async()=>{if(!calendar.signedIn()){calendar.signIn();return;}say('Checking your calendar…');say(await sync());},icon('calendar'),calendar.signedIn()?'Add meetings from my calendar':'Connect Google Calendar'):null].filter(Boolean));
 };

 // ---- calendar and party map ----
 // Calendar entries are replaced each time, so moved and declined ones don't linger. Ones you removed stay removed.
 const vegas=[36.115,-115.17],spot=async e=>{
  const online=/teams|zoom|google meet|meet\.google|https?:/i.test(e.where),w=online?'':e.where.trim();if(/^las vegas(, ?nv)?( \d{5})?(, ?(usa|united states))?$/i.test(w))return data.placeIn(e.title);
  let p=(w&&data.placeIn(w))||data.placeIn(e.title);if(!p&&w&&(/las vegas|nevada|\bNV\b|paradise/i.test(w)||!w.includes(',')))p=await locate(w).catch(()=>null);return p&&meters(vegas,p.xy)<30000?p:null;};
 const sync=async()=>{try{
  const got=await calendar.range(Math.max(Date.now()-6*36e5,ces.vegasMoment('2027-01-04',0)),ces.vegasMoment('2027-01-09',0));if(got===null)return 'Google needs a quick sign-in again';
  const gone=new Set(store.get('ces.gone')||[]),open=got.filter(e=>!gone.has(e.title+'|'+e.at)&&(e.where||data.placeIn(e.title)||isMeeting(e.title))),found=await Promise.all(open.map(spot)),cal=[],miss=[];
  open.forEach((e,i)=>{const x={title:e.title,sub:e.where.replace(/\s+/g,' ').slice(0,90),at:e.at,end:e.end,meet:isMeeting(e.title,e.where)};if(found[i])cal.push({...x,xy:found[i].xy,id:'c'+e.at+'.'+i,cal:true});else if(!/teams|zoom|google meet|meet\.google/i.test(e.where))miss.push(x);});
  save([...items().filter(x=>!x.cal&&!/^c\d/.test(x.id)&&!cal.some(c=>c.title===x.title&&c.at===x.at)),...cal].sort((a,b)=>a.at-b.at));store.put('ces.miss',miss.slice(0,60));store.put('ces.synced',Date.now());
  return cal.length+miss.length?'Updated from your calendar: '+cal.length+' on the map'+(miss.length?', '+miss.length+' without a place':''):'No events with an address during the show';
 }catch{return 'Your calendar couldn’t load';}};
 const usable=calendar&&calendar.available()&&createMap;
 const openMap=()=>{
  const update=usable?async()=>{if(!calendar.signedIn()){store.put('ces.pm',Date.now());calendar.signIn();return '';}return sync();}:null;
  if(update)update.label=()=>calendar.signedIn()||calendar.connected()?'Update from my calendar':'Connect Google Calendar';
  const view=partyMap({el,button,note,icon,createMap,store,ces,meters,walk:quick,stay,here,events:items,homeless:()=>(store.get('ces.miss')||[]).filter(x=>(x.end||x.at)>Date.now()-36e5),update,go:x=>go(place(x.title,x.sub,x.xy))});
  if(update&&calendar.signedIn())view.refresh();
 };
 const mapButton=createMap?button('primary wide',openMap,icon('map'),'Meetings and parties map'):null;

 // ---- hotel shuttle ----
 const box=el('div',''),pick=el('select','time');pick.setAttribute('aria-label','Your hotel');
 const add=(v,t)=>{const o=el('option','',t);o.value=v;pick.append(o);};add('','Choose your hotel');for(const h of ces.hotels)add(h.name,h.name);add('none','My hotel isn’t listed');pick.value=store.get('ces.hotel')||'';
 const other=el('input'),list2=el('div','ces-found');other.type='search';other.placeholder='Or type any hotel';other.setAttribute('aria-label','Any hotel by name');other.autocomplete='off';let turn=0,pause;
 other.oninput=()=>{const t=other.value.trim(),id=++turn;clearTimeout(pause);if(t.length<3){list2.replaceChildren();return;}pause=setTimeout(async()=>{const h=await hotels(t).catch(()=>[]);if(id!==turn)return;list2.replaceChildren(...h.slice(0,5).map(p=>button('row',()=>{other.value='';list2.replaceChildren();setStay(p);},el('span','row-text',el('strong','',p.label),el('small','',p.sub||'')))),...(h.length?[]:[note('No hotel by that name. Try part of it.')]));},250);};
 const when=w=>!w?'finished for this show':w.now?'every '+w.every+' min until '+clock(w.until):'next '+dayOf(w.from)+' from '+clock(w.from)+', every '+w.every+' min';
 const HOME=data.HOTELS,plain=t=>t.toLowerCase().replace(/[^a-z0-9]+/g,' ').replace(/\b(the|hotel|las vegas|resort|casino|and)\b/g,' ').replace(/ +/g,' ').trim(),also=n=>data.ALSO[n]||[];
 const STOP={aria:['Tour bus area',[36.10704,-115.17726]],bellagio:['Tour bus area',[36.11160,-115.17630]],nugget:['Golden Nugget, Carson Tower entrance',[36.16955,-115.14530]],cosmo:['Tiffany Lot',[36.10935,-115.17540]],wynn:['Bus area at the Wynn South Gate',[36.12482,-115.16614]],excalibur:['Excalibur tour bus area at the Rotunda',[36.09823,-115.17629]],mandalay:['Mandalay Bay, Shark Reef entrance',[36.08906,-115.17590]],mgm:['MGM Grand, Grand Garden entrance',[36.10480,-115.16790]],nyny:['Valet',[36.10190,-115.17575]],ti:['Tour bus area',[36.12436,-115.17300]]};
 // A hotel without its own stop: the closest shuttle and Monorail station on foot.
 const nearest=async()=>{
  const p=stay();if(!p){box.replaceChildren(...(pick.value==='none'?[note('Type your hotel’s name to see the closest shuttle.')]:[]));return;}
  const b=await boarding(p.xy).catch(()=>null);if(!b||stay()?.label!==p.label)return;const halls=ces.halls.filter(q=>['west','south','expo'].includes(q.id)),foot=q=>Math.ceil(meters(p.xy,q.xy)*1.3/74),close=halls.map(q=>({q,w:foot(q)})).filter(x=>x.w<=20).sort((x,y)=>x.w-y.w),near=b.shuttles.filter(x=>x.walk<=25).filter((x,i,a)=>a.findIndex(y=>y.route===x.route)===i).slice(0,2);
  box.replaceChildren(el('div','catch',el('strong','',p.label),el('small','','No CES shuttle stop of its own.'),...close.map(x=>el('p','ces-line',el('b','','On foot: '),'about '+x.w+' min to '+x.q.name)),
   ...near.map(x=>el('div','ces-near',el('span','board',chip(x.route),el('span','','about '+x.walk+' min walk to '+x.name)),el('p','ces-line',el('b','','To the show: '),when(ces.nextFor(x.route,'in',now))),el('p','ces-line',el('b','','Back: '),when(ces.nextFor(x.route,'out',now))),button('second',()=>show({name:'CES shuttle, '+x.name,label:'CES shuttle, '+x.name,xy:x.xy,stop:true,kind:'bus'}),'Show the stop'))),
   ...(b.mono.walk<=20?[el('p','ces-line',el('b','','Monorail: '),b.mono.name+' station, about '+b.mono.walk+' min walk. It stops at the LVCC.')]:[]),
   ...(near.length||b.mono.walk<=20||close.length?[]:[el('p','ces-line','Too far to walk to a shuttle or the Monorail. The routes below use city buses, or take a taxi.')]),
   el('div','acts',...halls.map(q=>button('second',()=>go(place(q.name,q.what,q.xy),here()?null:place(p.label,p.sub,p.xy)),{west:'To West Hall',south:'To South Hall',expo:'To Venetian Expo'}[q.id])))));
 };
 const draw=()=>{
  const h=ces.hotels.find(q=>q.name===pick.value);if(!h){nearest();return;}
  const [where,xy]=STOP[h.stop],start=place(h.name+' shuttle stop',where,xy),halls=ces.halls.filter(q=>q.id==='west'||q.id==='south'||q.id==='expo'&&ces.toExpo(h.route));
  box.replaceChildren(el('div','catch',el('span','board',chip(h.route),el('span','','from '+where)),
   el('p','ces-line',el('b','','To the show: '),when(ces.nextFor(h.route,'in',now))),el('p','ces-line',el('b','','Back to the hotel: '),when(ces.nextFor(h.route,'out',now))),
   el('small','','Goes to both the South and West Hall stops at the LVCC'+(ces.toExpo(h.route)?', and to Venetian Expo.':' only. For Venetian Expo, change to the Tech Express at the LVCC.')),
   el('div','acts',...halls.map(q=>button('second',()=>go(place(q.name,q.what,q.xy),here()?null:start),{west:'To West Hall',south:'To South Hall',expo:'To Venetian Expo'}[q.id])),button('second',()=>show({name:'CES shuttle, '+({nugget:'Golden Nugget',wynn:'Wynn',excalibur:'Excalibur',mandalay:'Mandalay Bay',mgm:'MGM Grand',aria:'ARIA'}[h.stop]||h.name),label:h.name+' shuttle stop',xy,stop:true,kind:'bus'}),'Show the stop'))),
   ...(h.route===7?[]:[note('On show days this route runs in the morning and late afternoon only. Around midday, use the Monorail, the Tech Express or the ARIA shuttle.')]));
 };
 pick.onchange=()=>{store.put('ces.hotel',pick.value);if(pick.value!=='none')store.put('ces.stay',null);if(listed())home(stay());draw();drawDay();if(pick.value==='none')other.focus();};draw();drawDay();

 // ---- badges ----
 const at=here(),v=ces.vegasTime(now),open=b=>{const w=day&&b.open[day];return !!w&&v.min>=w[0]&&v.min<w[1];};
 const hours=b=>{const w=day&&b.open[day];if(w&&v.min<w[1])return (open(b)?'Open now, ':'Today ')+ces.span(w);const next=Object.keys(b.open).map(Number).find(d=>now<ces.vegasMoment('2027-01-0'+d,b.open[d][0]));return next?ces.vegasTime(now).date<'2027-01-01'||next!==day?'Opens '+['Sat','Sun','Mon','Tue','Wed','Thu','Fri','Sat'][next-2]+', Jan '+next+', '+ces.span(b.open[next]):'':'Closed';};
 const spots=[...ces.badges].sort((a,b)=>Number(open(b))-Number(open(a))||(at?meters(at,a.xy)-meters(at,b.xy):0));
 const badge=b=>button('row',()=>go(place(b.name+' badge pickup',b.where,b.xy)),el('span','row-text',el('strong','',b.name),el('small','',b.where),el('small',open(b)?'ces-open':'',hours(b))),at?el('span','away',meters(at,b.xy)<950?Math.round(meters(at,b.xy)/10)*10+' m':(meters(at,b.xy)/1000).toFixed(1)+' km'):null);

 const eventDays=()=>{const l=data.events('',Date.now()),out=[];let last='';for(const e of l){const k=dayOf(e.at);if(k!==last){out.push(el('h3','',k));last=k;}out.push(eventRow(e,false));}return [note('Each event shows who can get in. Times can change, so check its page first.'),...out];};
 m.replaceChildren(el('div','bar ces-top',mark(),el('div','bar-text',el('strong','','CES® 2027 guide'),el('small','','Las Vegas, January 6–9')),x),status,mapButton||'',
  input,found,form,status2,el('h2','','Venue maps'),el('div','ces-maps',...MAPS.map(([name,url])=>{const a=link('',url,'ces-map');a.append(icon('map'),el('span','row-text',el('strong','',name),el('small','','Official CES PDF')),icon('next'));return a;})),el('h2','','My CES day'),plan,el('h2','','Shuttle from your hotel'),pick,other,list2,box,
  el('h2','','More'),
  part('Events',...eventDays()),part('Companies',note('From company announcements and press guides. Booths can move, so check the official directory.'),...data.all().map(companyRow),official('')),
  part('Pick up your badge',note('Bring your registration confirmation and a government photo ID. The airport desks open Sunday, Jan 3 at noon.'),...spots.map(badge)),
  part('Halls and what’s in them',...ces.halls.map(h=>{const w=ces.openToday(h.open,now);return hallRow(h,h.what+(w?'. Today '+ces.span(w):''));})),
  part('Between the halls',el('div','catch',el('span','board',chip(9),el('span','','LVCC Central Plaza ↔ Venetian Expo, Sands Ave')),el('p','ces-line',when(ces.nextFor(9,'in',now)))),
   note('Vegas Loop: free Tesla rides between the LVCC halls, about 2 to 3 minutes instead of a 20-minute walk. Encore, Resorts World and Westgate cost a small fare. Routes in this app now include it, with a 5-minute wait assumed because there’s no live feed. Lines are longest when halls open and close.'),note('Monorail: MGM Grand to the LVCC in about 9 minutes, trains every 4 to 8 minutes. $6.25 a ride at the station, $5.75 online. It doesn’t stop at Venetian Expo.'),note('Free tram: Mandalay Bay, Luxor and Excalibur, 6:30 AM–10:30 PM.'),
   el('div','links',link('Loop tickets','https://www.lvloop.com/tickets'),link('Monorail tickets','https://www.lvmonorail.com/'))),
  part('Taxi, rideshare and airport',el('b','','Rideshare pickup'),...ces.pickup.map(([n,w])=>el('p','ces-line',el('b','',n+': '),w)),el('b','','Shuttle to the airport'),note(ces.airport),note('There’s no public parking at the LVCC or Venetian Expo during the show.')),
  part('Bags, first aid and other help',...data.HELP.map(([n,t])=>el('p','ces-line',el('b','',n+': '),t)),el('p','ces-line',el('b','','LVCC emergencies: '),link('702-892-7400','tel:+17028927400')),el('p','ces-line',el('b','','Venetian Expo emergencies: '),link('702-733-5196','tel:+17027335196'))),
  part('Free rides, fares and robotaxis',...data.RIDES.map(([n,t,u,l])=>el('div','ces-ride',el('p','ces-line',el('b','',n+': '),t),u?link(l,u):null)),note('Collected in December 2026. Hours can change, so check the page before you count on one.')),
  part('Days and busy times',...ces.days.map(([d,n,t])=>el('p','ces-line'+(d===day?' ces-open':''),el('b','',n+': '),t)),el('b','','Expect crowds'),...ces.crowds.map(([,n,t])=>el('p','ces-line',el('b','',n+': '),t))),
  part('Official pages and help',el('div','links',link('Shuttle flyer (PDF)',ces.FLYER),link('Media day shuttles (PDF)',ces.MEDIA),link('Badge pickup (PDF)',ces.BADGES),link('Transportation',ces.TRANSPORT),link('Maps',ces.MAPS)),el('p','ces-line',el('b','','Transportation questions: '),link('312-566-7996','tel:+13125667996')),el('p','ces-line',el('b','','Accessible rides: '),link('877-899-0986','tel:+18778990986'),' (call 30 minutes ahead)')),
  note('From the CES flyers of September 29 and October 22, 2026. Details can change, so check the official pages on the day. CES® is a registered trademark of the Consumer Technology Association. This app isn’t affiliated with or endorsed by it.'));
 if(typed){input.value=typed;search();}
 m.onclick=e=>{if(e.target!==m)return;const r=m.getBoundingClientRect();if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)return;if(trail.length)goBack();else m.close();};if(!m.open)m.showModal();m.scrollTop=0;
 if(autoMap&&createMap)openMap();
}
