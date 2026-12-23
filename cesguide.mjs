// The CES 2027 guide: booth finder, your hotel's shuttle, badge pickup, halls and getting around.
export function cesGuide({m,el,button,link,note,icon,lineChip,store,ces,meters,here,go,show}){
 const fmt=o=>t=>new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',...o}).format(new Date(t)).replace(':00',''),clock=fmt({hour:'numeric',minute:'2-digit'}),dayOf=fmt({weekday:'short',month:'short',day:'numeric'});
 const now=Date.now(),day=ces.showDay(now),x=button('round',()=>m.close(),icon('close'));x.setAttribute('aria-label','Close');
 const place=(label,sub,xy)=>({label,sub,xy}),chip=r=>lineChip({kind:'bus',name:r===9?'Tech Express':'CES '+r,color:ces.colors[r]});
 const part=(title,...kids)=>{const d=el('details','ces-part',el('summary','',title,icon('down')),el('div','',...kids));return d;};
 const today=ces.days.find(d=>d[0]===day),left=Math.ceil((ces.vegasMoment('2027-01-06',600)-now)/864e5);
 const status=el('p','ces-now',today?'Today: '+today[2]:left>1?'Exhibits open in '+left+' days: Wed, Jan 6, 10 AM':'Exhibits open Wed, Jan 6, 10 AM');

 // ---- booths ----
 const input=el('input'),found=el('div','ces-found');input.type='search';input.placeholder='Booth number, such as 50243';input.setAttribute('aria-label','Booth number');input.autocomplete='off';input.maxLength=20;found.setAttribute('aria-live','polite');
 const hallRow=(h,extra)=>button('row',()=>go(place(h.name,h.what,h.xy)),el('span','row-text',el('strong','',h.name),el('small','',extra||h.what)),el('span','event-go','Go'));
 input.oninput=()=>{const t=input.value.trim(),b=ces.booth(t);if(!b){found.replaceChildren(...(t.replace(/\D/g,'').length>3?[note('No hall uses that number. Check it against your booth listing.')]:[]));return;}
  found.replaceChildren(...(b.halls.length>1?[note('The CES map uses this number range in two halls. Check your booth listing.')]:[]),...b.halls.map(h=>hallRow(h,'Booth '+b.label+' · '+h.what)));};

 // ---- hotel shuttle ----
 const box=el('div',''),pick=el('select','time');pick.setAttribute('aria-label','Your hotel');
 const add=(v,t)=>{const o=el('option','',t);o.value=v;pick.append(o);};add('','Choose your hotel');for(const h of ces.hotels)add(h.name,h.name);add('none','My hotel isn’t listed');pick.value=store.get('ces.hotel')||'';
 const when=w=>!w?'finished for this show':w.now?'every '+w.every+' min until '+clock(w.until):'next '+dayOf(w.from)+' from '+clock(w.from)+', every '+w.every+' min';
 const STOP={aria:['Tour bus area',[36.10704,-115.17726]],bellagio:['Tour bus area',[36.11160,-115.17630]],nugget:['Golden Nugget, Carson Tower entrance',[36.16955,-115.14530]],cosmo:['Tiffany Lot',[36.10935,-115.17540]],wynn:['Bus area at the Wynn South Gate',[36.12482,-115.16614]],excalibur:['Excalibur tour bus area at the Rotunda',[36.09823,-115.17629]],mandalay:['Mandalay Bay, Shark Reef entrance',[36.08906,-115.17590]],mgm:['MGM Grand, Grand Garden entrance',[36.10480,-115.16790]],nyny:['Valet',[36.10190,-115.17575]],ti:['Tour bus area',[36.12436,-115.17300]]};
 const draw=()=>{
  const h=ces.hotels.find(q=>q.name===pick.value);if(!h){box.replaceChildren(...(pick.value==='none'?[note('Take the Monorail or a taxi, or walk to the nearest hotel with a shuttle stop. From Fontainebleau, West Hall is next door.')]:[]));return;}
  const [where,xy]=STOP[h.stop],start=place(h.name+' shuttle stop',where,xy),halls=ces.halls.filter(q=>q.id==='west'||q.id==='south'||q.id==='expo'&&ces.toExpo(h.route));
  box.replaceChildren(el('div','catch',el('span','board',chip(h.route),el('span','','from '+where)),
   el('p','ces-line',el('b','','To the show: '),when(ces.nextFor(h.route,'in',now))),el('p','ces-line',el('b','','Back to the hotel: '),when(ces.nextFor(h.route,'out',now))),
   el('small','','Goes to both the South and West Hall stops at the LVCC'+(ces.toExpo(h.route)?', and to Venetian Expo.':' only. For Venetian Expo, change to the Tech Express at the LVCC.')),
   el('div','acts',...halls.map(q=>button('second',()=>go(place(q.name,q.what,q.xy),here()?null:start),{west:'To West Hall',south:'To South Hall',expo:'To Venetian Expo'}[q.id])),button('second',()=>show({name:'CES shuttle, '+({nugget:'Golden Nugget',wynn:'Wynn',excalibur:'Excalibur',mandalay:'Mandalay Bay',mgm:'MGM Grand',aria:'ARIA'}[h.stop]||h.name),label:h.name+' shuttle stop',xy,stop:true,kind:'bus'}),'Show the stop'))),
   ...(h.route===7?[]:[note('On show days this route runs in the morning and late afternoon only. Around midday, use the Monorail, the Tech Express or the ARIA shuttle.')]));
 };
 pick.onchange=()=>{store.put('ces.hotel',pick.value);draw();};draw();

 // ---- badges ----
 const at=here(),v=ces.vegasTime(now),open=b=>{const w=day&&b.open[day];return !!w&&v.min>=w[0]&&v.min<w[1];};
 const hours=b=>{const w=day&&b.open[day];if(w&&v.min<w[1])return (open(b)?'Open now, ':'Today ')+ces.span(w);const next=Object.keys(b.open).map(Number).find(d=>now<ces.vegasMoment('2027-01-0'+d,b.open[d][0]));return next?ces.vegasTime(now).date<'2027-01-01'||next!==day?'Opens '+['Sat','Sun','Mon','Tue','Wed','Thu','Fri','Sat'][next-2]+', Jan '+next+', '+ces.span(b.open[next]):'':'Closed';};
 const spots=[...ces.badges].sort((a,b)=>Number(open(b))-Number(open(a))||(at?meters(at,a.xy)-meters(at,b.xy):0));
 const badge=b=>button('row',()=>go(place(b.name+' badge pickup',b.where,b.xy)),el('span','row-text',el('strong','',b.name),el('small','',b.where),el('small',open(b)?'ces-open':'',hours(b))),at?el('span','away',meters(at,b.xy)<950?Math.round(meters(at,b.xy)/10)*10+' m':(meters(at,b.xy)/1000).toFixed(1)+' km'):null);

 m.replaceChildren(el('div','bar',el('div','bar-text',el('strong','','CES 2027 guide'),el('small','','Las Vegas, January 6–9')),x),status,
  el('h2','','Find a booth'),input,found,el('h2','','Shuttle from your hotel'),pick,box,
  el('h2','','More'),
  part('Pick up your badge',note('Bring your registration confirmation and a government photo ID. The airport desks open Sunday, Jan 3 at noon.'),...spots.map(badge)),
  part('Halls and what’s in them',...ces.halls.map(h=>{const w=ces.openToday(h.open,now);return hallRow(h,h.what+(w?'. Today '+ces.span(w):''));})),
  part('Between the halls',el('div','catch',el('span','board',chip(9),el('span','','LVCC Central Plaza ↔ Venetian Expo, Sands Ave')),el('p','ces-line',when(ces.nextFor(9,'in',now)))),
   note('Vegas Loop: free rides between West, Central and South Hall at the LVCC. It costs a small fare to Encore, Fontainebleau, Resorts World, SAHARA and Westgate. This app has no Loop wait times.'),note('Monorail: MGM Grand to the LVCC in about 9 minutes, trains every 4 to 8 minutes. $6.25 a ride at the station, $5.75 online. It doesn’t stop at Venetian Expo.'),note('Free tram: Mandalay Bay, Luxor and Excalibur, 6:30 AM–10:30 PM.'),
   el('div','links',link('Loop tickets','https://www.lvloop.com/tickets'),link('Monorail tickets','https://www.lvmonorail.com/'))),
  part('Taxi, rideshare and airport',el('b','','Rideshare pickup'),...ces.pickup.map(([n,w])=>el('p','ces-line',el('b','',n+': '),w)),el('b','','Shuttle to the airport'),note(ces.airport),note('There’s no public parking at the LVCC or Venetian Expo during the show.')),
  part('Days and busy times',...ces.days.map(([d,n,t])=>el('p','ces-line'+(d===day?' ces-open':''),el('b','',n+': '),t)),el('b','','Expect crowds'),...ces.crowds.map(([,n,t])=>el('p','ces-line',el('b','',n+': '),t))),
  part('Official pages and help',el('div','links',link('Shuttle flyer (PDF)',ces.FLYER),link('Media day shuttles (PDF)',ces.MEDIA),link('Badge pickup (PDF)',ces.BADGES),link('Transportation',ces.TRANSPORT),link('Maps',ces.MAPS)),el('p','ces-line',el('b','','Transportation questions: '),link('312-566-7996','tel:+13125667996')),el('p','ces-line',el('b','','Accessible rides: '),link('877-899-0986','tel:+18778990986'),' (call 30 minutes ahead)')),
  note('From the CES flyers of September 29 and October 22, 2026. Details can change, so check the official pages on the day. This app isn’t affiliated with CES.'));
 m.onclick=e=>{if(e.target===m)m.close();};if(!m.open)m.showModal();m.scrollTop=0;
}
