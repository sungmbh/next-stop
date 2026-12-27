// The CES party map: every event of a show day pinned with its time, and a plan made of the starred ones.
// Events come from this device (the calendar and "My CES day"). Nothing about them is in this file.
// A company meeting, as opposed to a party or a show event. Meetings come first: they're always in the plan.
const SOCIAL=/party|mixer|happy hour|drinks|dinner|breakfast|social|night|reception|after ?(hours|party|dark)|tailgate|rodeo|lounge|forum|summit|showcase|launch|tech world|investor|meet-?up|pitch|experience|club|unplugged|gathering/i;
export const isMeeting=(title,where='')=>!SOCIAL.test(title)&&(/\bmeeting\b|\bmeet\b|<>|\sx\s|face to face|\bsync\b|\b(lunch|coffee) with\b|\band \S+ at CES\b/i.test(title)||/\b(meeting room|room \d|booth|suite)\b/i.test(where));

export function partyMap({el,button,note,icon,createMap,store,ces,meters,walk,go,stay,here,events,homeless,update}){
 const fmt=o=>t=>new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',...o}).format(new Date(t)).replace(':00',''),clock=fmt({hour:'numeric',minute:'2-digit'}),week=fmt({weekday:'short'}),num=fmt({day:'numeric'}),tab=t=>week(t)+' '+num(t),meet=x=>x.meet??isMeeting(x.title,x.sub),inPlan=(x,p)=>meet(x)||p.has(x.title+'|'+x.at);
 const date=t=>ces.vegasTime(t).date,key=x=>x.title+'|'+x.at,long=x=>x.end&&x.end-x.at>12*36e5,until=x=>x.end||x.at+18e5;
 const times=x=>!x.end?clock(x.at):long(x)?clock(x.at)+' until '+tab(x.end)+', '+clock(x.end):clock(x.at)+'–'+clock(x.end);
 const venue=x=>(x.sub||'').split(/,| - /)[0];
 const shut=()=>{map.setMarks([]);d.close();d.remove();},d=el('dialog','pm');d.oncancel=e=>{e.preventDefault();shut();};
 const canvas=el('canvas','pm-canvas'),days=el('div','pm-days'),list=el('div','pm-list'),said=el('p','ces-said','');canvas.tabIndex=0;canvas.setAttribute('aria-label','Map of this day’s events');said.setAttribute('role','status');
 const picks=()=>new Set(store.get('ces.pick')||[]);
 let day=null,rows=[],chosen=[],turn=0;
 d.append(el('div','pm-top',el('div','bar',el('div','bar-text',el('strong','','Meetings and parties')),button('second ces-close',shut,'Close')),days),canvas,list);
 document.body.append(d);d.showModal();
 const map=createMap(canvas,{onMark:hit=>{chosen=hit.map(m=>m.key);if(new Set(hit.map(m=>m.xy.join())).size>1)map.moveTo(hit[0].xy,map.scale()*2.2);marks();paint();const first=list.querySelector('.pm-row.on');first?.scrollIntoView({block:'start',behavior:'smooth'});}});
 map.setPad({top:26,bottom:14,left:14,right:14});
 const dayList=()=>events().filter(x=>date(x.at)===day).sort((a,b)=>a.at-b.at||until(a)-until(b));
 const marks=()=>{const p=picks();rows=dayList();map.setMarks(rows.map((x,i)=>({key:key(x),xy:x.xy,n:i+1,time:clock(x.at),where:venue(x).replace(/(Las Vegas Convention Center|LVCC).*$/,'LVCC').replace(/ (Las Vegas|Hotel, Casino).*$/,'').slice(0,24),on:chosen.includes(key(x)),pick:p.has(key(x)),meet:meet(x)})));const line=rows.filter(x=>inPlan(x,p)&&!long(x));map.setPath(line.length>1?line.map(x=>x.xy):null);};
 const frame=()=>{if(rows.length)map.fit(rows.map(x=>x.xy),.6);};
 // The starred events in order, with how long each move takes and when to leave.
 const plan=async(box,job)=>{
  const p=picks(),l=rows.filter(x=>inPlan(x,p)),none=homeless().filter(x=>date(x.at)===day&&meet(x));if(!l.length&&!none.length){box.replaceChildren(note('Star the events you want to go to. They become your route on the map, with travel times.'));return;}
  const home=stay(),parts=[el('h2','','My plan'),...(rows.some(x=>!p.has(key(x))&&!meet(x))?[note('Meetings are always in it. Star the parties you want to add.')]:[])];let prev=home?{xy:home.xy,hotel:true}:null;
  for(const x of l){
   if(prev&&meters(prev.xy,x.xy)>40){const hop=await walk(prev.xy,x.xy,x.at-20*60000).catch(()=>null);if(job!==turn)return;
    if(hop){const leave=x.at-(hop.min+5)*60000,busy=prev.meet&&prev.end&&leave<prev.end,tight=busy||!prev.hotel&&leave<prev.at+20*60000;
     parts.push(el('p','ces-hop'+(tight?' tight':''),icon(hop.by==='walk'?'walk':hop.by==='taxi'?'car':'bus'),el('span','','About '+hop.min+' min '+(hop.by==='walk'?'on foot':hop.by==='taxi'?'by taxi':'with '+hop.name)+(prev.hotel?' from your hotel':'')+(busy?'. Your meeting runs until '+clock(prev.end)+', so you’d arrive about '+clock(prev.end+hop.min*60000):tight?'. Too tight: the one before starts at '+clock(prev.at):'. Leave by '+clock(leave)))));}}
   else if(prev&&!prev.hotel)parts.push(el('p','ces-hop',icon('walk'),el('span','','Same venue')));
   parts.push(el('p','pm-step'+(meet(x)?' meet':''),el('b','',clock(x.at)+' '),x.title));prev={...x,meet:meet(x)};
  }
  box.replaceChildren(...parts,...(none.length?[note('Also a meeting with no place yet: '+none.map(x=>clock(x.at)+' '+x.title).join(', '))]:[]));
 };
 const paint=()=>{
  const p=picks(),job=++turn,box=el('div','pm-plan'),none=homeless().filter(x=>date(x.at)===day).sort((a,b)=>a.at-b.at);
  list.replaceChildren(said,box,el('h2','','All events'),...rows.map((x,i)=>{
   const k=key(x),m=meet(x),others=long(x)?[]:rows.concat(homeless().filter(y=>date(y.at)===day)).filter(y=>y!==x&&!long(y)&&y.at<until(x)&&x.at<until(y)),over=others.length,clash=!m&&others.some(meet),star=button('pm-star',()=>{const s=picks();s.has(k)?s.delete(k):s.add(k);store.put('ces.pick',[...s].slice(-200));marks();paint();},'★');
   star.setAttribute('aria-pressed',String(p.has(k)));star.setAttribute('aria-label',(p.has(k)?'Remove from my plan: ':'Add to my plan: ')+x.title);
   return el('div','pm-row'+(chosen.includes(k)?' on':'')+(m?' meet':''),el('span','pm-n'+(m?' meet':p.has(k)?' picked':''),String(i+1)),
    button('ces-main',()=>{chosen=[k];marks();paint();map.moveTo(x.xy,Math.max(map.scale(),.3));},el('strong','',times(x)),m?el('span','pm-tag','Meeting'):null,el('span','pm-title',x.title),el('small','',venue(x)+(over?' · overlaps '+over:'')),clash?el('small','pm-clash','Clashes with a meeting'):null),
    el('span','ces-acts',m?null:star,button('event-go',()=>{shut();go(x);},'Go')));}),
   ...(none.length?[el('h2','','Not on the map'),...none.map(x=>el('p','pm-step'+(meet(x)?' meet':''),el('b','',clock(x.at)+' '),meet(x)?el('span','pm-tag','Meeting'):null,x.title,el('small','',x.sub||'No address on the calendar')))]:[]),
   ...(rows.length||none.length?[]:[note('No events yet. Update from your calendar, or add events in the CES guide.')]),
   update?button('second wide',async()=>{said.textContent='Checking your calendar…';const t=await update();if(!d.isConnected)return;said.textContent=t;draw();},icon('calendar'),update.label()):'');
  plan(box,job);
 };
 const draw=()=>{
  const all=[...events(),...homeless()],keys=[...new Set(all.map(x=>date(x.at)))].sort(),today=date(Date.now());
  if(!keys.includes(day))day=keys.includes(today)?today:keys[0]||null;
  days.replaceChildren(...keys.map(k=>{const sample=all.find(x=>date(x.at)===k),b=button('pm-day',()=>{day=k;chosen=[];draw();list.scrollTop=0;},el('strong','',tab(sample.at)),el('small','',String(all.filter(x=>date(x.at)===k).length)));b.setAttribute('aria-pressed',String(k===day));return b;}));
  marks();paint();requestAnimationFrame(frame);
 };
 map.setCity('lv',[36.1215,-115.168]).then(()=>{if(d.isConnected)frame();});draw();
 return {refresh:async()=>{if(!update)return;said.textContent='Checking your calendar…';const t=await update();if(!d.isConnected)return;said.textContent=t;draw();}};
}
