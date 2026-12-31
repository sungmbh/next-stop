// San Francisco Bay timetables: Muni, BART and Caltrain, routing and departures. No screen code here.
import {oneWay,addReturns} from './both.mjs?v=1';
import {optionsForSF} from './rank.mjs?v=127';
import {sfRouteMode,sfLegType} from './entry.mjs?v=139';
import {timetableFeed,tripTimes,serviceDays,runs,usual} from './sf-schedule.mjs?v=146';
import {predictions,SOON} from './live.mjs?v=4';
import {unpack} from './tp.mjs?v=146';
let indexesJob,worker,serial=0;
const pending=new Map();
function planSF(indexes,when,origin,destination,modes,rt){
 if(!globalThis.Worker)return Promise.resolve(optionsForSF(indexes.map(x=>({...x,feed:timetableFeed(x.index,when,rt?.trips[x.provider])})),origin,destination,when,x=>modes.includes(sfRouteMode(x))));
 if(!worker){worker=new Worker(new URL('./sf-router-worker.mjs?v=146',import.meta.url),{type:'module'});worker.onmessage=e=>{const mark=pending.get(e.data.id);if(mark){pending.delete(e.data.id);clearTimeout(mark.timer);if(e.data.error)mark.error(Error('Route calculation failed'));else mark.done(e.data.trips);}};worker.onerror=()=>{for(const x of pending.values()){clearTimeout(x.timer);x.error(Error('Route calculation failed'));}pending.clear();worker.terminate();worker=null;};worker.postMessage({type:'init',indexes});}
 return new Promise((done,error)=>{const id=++serial,timer=setTimeout(()=>{pending.delete(id);error(Error('Routing timed out'));},18000);pending.set(id,{done,error,timer});worker.postMessage({type:'plan',id,when,origin,destination,modes,rt});});
}
async function indexes(){if(indexesJob)return indexesJob; indexesJob=Promise.all([['SF','sf-muni.bin?v=1'],['BA','sf-ba.bin?v=1'],['CT','sf-ct.bin?v=1']].map(async ([provider,url])=>{const r=await fetch('/'+url);if(!r.ok||!r.body)throw Error('Schedule unavailable');const i=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();return {provider,index:i};})).catch(e=>{indexesJob=null;throw e;});return indexesJob;}

const muniColor={J:'#a96614',K:'#437c93',L:'#942d83',M:'#008547',N:'#005b95',T:'#bf2b45',F:'#8a6d1c'};
const bartColor={Red:['#d3131b'],Orange:['#f28c1b',1],Yellow:['#ffd91a',1],Green:['#33863a'],Blue:['#0077b3'],Grey:['#6d7f86']};
function look(provider,label,mode){
 if(provider==='BA'){const k=label.replace(/-[NSEW]$/,''),[color,dark]=bartColor[k]||['#0077b3'];return {kind:'rail',name:'BART '+k,color,dark:!!dark};}
 if(provider==='CT')return {kind:'rail',name:'Caltrain '+label,color:'#b5121b',dark:false};
 const rail=sfLegType({mode})!=='bus';return {kind:rail?'rail':'bus',name:label,color:(rail&&muniColor[label])||(rail?'#7a3b52':'#22443a'),dark:false};
}
const meters=(a,b)=>Math.hypot((a[0]-b[0])*111195,(a[1]-b[1])*111195*Math.cos(a[0]*Math.PI/180));
// The track or street a line really follows, one piece per pair of stops, from the agencies' own shapes. Straight where there is none.
let paths=null;
const loadPaths=()=>paths||=fetch('/poi-paths-sf.bin?v=1').then(r=>{if(!r.ok)throw Error();return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();}).catch(e=>{paths=null;throw e;});
const piece=(p,route,a,b)=>{const t=p&&(p[route+'|'+a+'|'+b]||p[a+'|'+b]);return t?unpack(t):null;};
export async function traced(l){
 const w=l.way;if(!w?.ids)return null;const p=await loadPaths(),out=[];
 for(let i=1;i<w.ids.length;i++)out.push(...(piece(p,w.route,w.ids[i-1],w.ids[i])||[l.stops[i-1].xy,l.stops[i].xy]));return out.length>1?out:null;
}
function legView(all,l,rt){
 const index=all.find(x=>x.provider===l.provider).index,pattern=index.patterns[index.tripIndex[l.trip][0]];
 const ids=pattern[3].slice(l.i,l.j+1).map(x=>x[0]),stops=ids.map(id=>({name:index.stops[id][0],xy:index.stops[id].slice(1,3)}));
 return {...look(l.provider,l.label,l.mode),toward:l.headsign||'',from:stops[0],to:stops.at(-1),stops,way:{route:pattern[0],ids},count:l.stopsRidden,depart:l.start*1000,arrive:l.end*1000,live:!!rt?.trips[l.provider]?.[l.trip],
  // Other lines that make the same ride from the same stop.
  ...(l.also?{lines:[l,...l.also].map(x=>({...look(x.provider,x.label,x.mode),times:[{at:x.start*1000,live:!!rt?.trips[x.provider]?.[x.trip]}]}))}:{})};
}
export async function plan(from,to,modes,when=null){
 const all=await indexes(),now=Math.floor((when||Date.now())/1000),wanted=[...modes];if(modes.has('bus')&&modes.has('metro'))wanted.push('mixed');
 const rt=await predictions(),r=await planSF(all,now,from,to,wanted,rt),trips=[...new Set([r.recommended,r.fastest,r.leastWalking,r.fewestStops,...r.alternatives].filter(Boolean))].map(x=>{const legs=x.legs.map(l=>legView(all,l,rt)),first=x.legs[0];
  return {legs,walkIn:x.walkIn/60,walkOut:x.walkOut/60,transferWalk:x.transferWalk/60,walk:x.walk/60,stops:legs.reduce((a,l)=>a+l.count,0),changes:x.changes,arrive:(x.legs.at(-1).end+x.walkOut)*1000,leaveBy:(first.start-x.walkIn-30)*1000,tooSoon:false,live:legs[0].live};});
 return {now:now*1000,trips,untimed:[],note:'',realtime:!!rt};
}
// Where the BART and Caltrain stations really are.
export async function railStations(){return (await indexes()).flatMap(({provider,index})=>provider==='BA'||provider==='CT'?Object.values(index.stops).map(s=>({provider,name:s[0],xy:s.slice(1,3)})):[]);}
export async function findStops(raw){
 // Station names have slashes and plus signs in them that nobody types.
 const plain=x=>x.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim(),q=plain(raw);if(q.length<2)return [];const all=await indexes(),seen=new Set(),rows=[];
 const code=/^(?:(?:muni|bus) )?stop (?:(?:id|number|no) )?(\d{5})$/.exec(q)?.[1];
 // "Richmond BART": the station is just "Richmond" in the timetable.
 const [,town,line]=/^(.+?) (bart|caltrain)(?: station)?$/.exec(q)||[],agency={bart:'BA',caltrain:'CT'}[line];
 for(const {provider,index} of all)if(code&&provider==='SF'&&index.stops[code]){const s=index.stops[code];return [{label:s[0],xy:s.slice(1,3),kind:'bus',code,score:0,sub:'Muni stop '+code}];}
 for(const {provider,index} of all)for(const s of Object.values(index.stops)){const name=plain(s[0]);if(!name.includes(q))continue;const key=provider+name;if(seen.has(key))continue;seen.add(key);rows.push({label:s[0],xy:s.slice(1,3),kind:provider==='SF'?'bus':'rail',score:name===q?0:name.startsWith(q)?2:5,sub:provider==='BA'?'BART station':provider==='CT'?'Caltrain station':'Muni stop'});}
 if(agency)for(const {provider,index} of all)if(provider===agency)for(const s of Object.values(index.stops)){const name=plain(s[0]).replace(/ (bart|caltrain)(?: station)?$/,''),label=s[0].replace(/ (BART|Caltrain)( Station)?$/i,'')+(line==='bart'?' BART':' Caltrain');if(!(' '+name+' ').includes(' '+town+' ')||rows.some(x=>x.kind==='rail'&&meters(x.xy,s.slice(1,3))<400))continue;const exact=name.replace(/ (st|street)$/,'')===town;rows.push({label:exact?label.replace(/ (St|Street)(?= (BART|Caltrain)$)/,''):label,xy:s.slice(1,3),kind:'rail',score:exact?0:/^downtown |city center/.test(name)?1:2,sub:provider==='BA'?'BART station':'Caltrain station'});}
 rows.sort((a,b)=>a.score-b.score||a.label.length-b.label.length);return [...rows.filter(x=>x.kind==='rail').slice(0,4),...rows.filter(x=>x.kind==='bus').slice(0,5)];
}
// Every line that stops at one spot, whatever the time of day, one for each way it goes. From the built-in timetables.
export async function linesAt(xy,rail){
 const all=await indexes(),found=new Map();
 for(const {provider,index} of all){const trips=new Map();for(const [pi] of Object.values(index.tripIndex))trips.set(pi,(trips.get(pi)||0)+1);
  index.patterns.forEach(([route,dir,to,stops],pi)=>{for(let i=0;i<stops.length-1;i++){if(!stops[i][1])continue;const s=index.stops[stops[i][0]];if(!s||meters(xy,s.slice(1,3))>(rail?220:45))continue;
   const [label,mode]=index.routes[route]||[route,3],v=look(provider,label,mode);if((v.kind==='rail')!==rail)break;
   const key=v.name+'|'+(provider==='CT'?to:dir),n=trips.get(pi)||0;if(!found.has(key)||found.get(key).n<n)found.set(key,{n,...v,toward:sign(index,provider,pi),...(provider==='CT'?{}:{dir}),...(provider==='SF'?{muni:true}:{}),stop:s[0],xy:s.slice(1,3),stopId:stops[i][0]});break;}});}
 return [...found.values()].map(({n,...x})=>x);
}
// Upcoming departures for a set of pattern positions: Map(patternIndex -> stop position).
// Each time is kept with whether it is a live prediction. A vehicle that has passed the stop isn't listed.
function upcoming(index,wanted,now,horizon,rt){
 const days=serviceDays(now),found=new Map();
 for(const [id,[pi,service,,begin,off]] of Object.entries(index.tripIndex)){const pos=wanted.get(pi);if(pos===undefined||!Number.isFinite(begin)||!off)continue;
  for(const day of days){if(!runs(index,service,day))continue;const due=day.base+begin+off[2*pos+1];if(!(due>=now-3600&&due<=now+horizon+3600))continue;
   const x=tripTimes(index,id,day,rt,true);if(!x)continue;const t=x.at(pos,1);if(t>=now&&t<=now+horizon){if(!found.has(pi))found.set(pi,new Map());
    // null: due soon but the live feed leaves it out. A tracked run at the same minute wins.
    if(!found.get(pi).get(t))found.get(pi).set(t,x.live?true:x.untracked&&t<Date.now()/1000+SOON?null:false);}}}
 return found;
}
export async function nearbyLines(xy){
 const rows=await linesWithin(xy,0),all=oneWay(rows).size?addReturns(rows,await linesWithin(xy,400)):rows;
 return {rows:all.sort((a,b)=>a.distance-b.distance||a.times[0]-b.times[0]),note:''};
}
// A saved line always has a next time, however far off: look a day and a half ahead in the timetable.
export async function nextRuns(xy){return linesWithin(xy,0,129600);}
// Every Muni line, and every BART line at its San Francisco stations, from the stop nearest to you, however far.
// Each comes with its next times; a line that isn't running today is looked up to a week ahead.
const inSF=s=>s[1]>37.70&&s[1]<37.84&&s[2]>-122.53&&s[2]<-122.35;
// BART signs one direction several ways ("SFO / SF / Antioch", "Antioch"), so its lines are grouped by direction
// and the sign says where the train in question is going.
function sign(index,provider,pi){
 const [,,to]=index.patterns[pi];if(provider!=='BA')return to||'';
 return String(to||'').replace(/^(?:SFO? \/ )+/,'').replace(/ \([^)]*\)/,'');
}
// A run that finishes where you're standing takes you nowhere. Loops, which start there too, stay.
function endsHere(index,stops,to,xy){
 // Signed for the station you're at, even if it carries on a few blocks.
 if(/(BART|Station)$/.test(to||'')&&stops.some(([id])=>{const s=index.stops[id];return s&&s[0].includes(to)&&meters(xy,s.slice(1,3))<400;}))return true;
 const a=index.stops[stops[0][0]],z=index.stops[stops.at(-1)[0]];return !!z&&meters(xy,z.slice(1,3))<400&&!(a&&meters(a.slice(1,3),z.slice(1,3))<400);
}
export async function everyLine(xy){
 const all=await indexes(),now=Math.floor(Date.now()/1000),rt=await predictions(),out=[];
 for(const {provider,index} of all){if(provider==='CT')continue;
  const groups=new Map(),wanted=new Map();
  index.patterns.forEach(([route,dir,to,stops],pi)=>{if(endsHere(index,stops,to,xy))return;let best=null;for(let i=0;i<stops.length-1;i++){if(!stops[i][1])continue;const s=index.stops[stops[i][0]];if(!s||provider==='BA'&&!inSF(s))continue;const d=meters(xy,s.slice(1,3));if(!best||d<best.d)best={d,i,s,pi,dir,to,route,id:stops[i][0]};}
   if(!best)return;const label=(index.routes[route]||[route])[0].replace(/-[NSEW]$/,''),key=label+'|'+(provider==='CT'?to:dir);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(best);wanted.set(pi,best.i);});
  const times=new Map();
  for(let day=0;day<8&&wanted.size;day++){for(const [pi,found] of upcoming(index,wanted,now+day*86400,86400,day?undefined:rt?.trips[provider])){times.set(pi,found);}
   for(const list of groups.values())if(list.some(x=>times.has(x.pi)))for(const x of list)wanted.delete(x.pi);}
  for(const list of groups.values()){const due=list.filter(x=>times.has(x.pi)),near=Math.min(...(due.length?due:list).map(x=>x.d)),first=x=>times.has(x.pi)?Math.min(...times.get(x.pi).keys()):Infinity;
   const x=(due.length?due:list).filter(x=>x.d<=near+250).sort((a,b)=>first(a)-first(b)||a.d-b.d)[0],merged=new Map();
   for(const o of list)if(o.id===x.id)for(const [t,live] of times.get(o.pi)||[])merged.set(t,{live,pi:o.pi,i:o.i});
   const sorted=[...merged.keys()].sort((a,b)=>a-b),[label,mode]=index.routes[x.route]||[x.route,3],next=merged.get(sorted[0])||x;
   out.push({...look(provider,label,mode),...(provider==='CT'?{}:{dir:x.dir}),...(provider==='SF'?{muni:true}:{}),listed:true,toward:sign(index,provider,next.pi),stop:x.s[0],xy:x.s.slice(1,3),stopId:x.id,distance:Math.round(x.d),ref:{provider,pattern:next.pi,from:next.i},times:sorted.slice(0,6).map(t=>t*1000),liveTimes:sorted.slice(0,6).filter(t=>merged.get(t).live).map(t=>t*1000),untracked:sorted.slice(0,6).filter(t=>merged.get(t).live===null).map(t=>t*1000),live:!!merged.get(sorted[0])?.live});}}
 return out;
}
async function linesWithin(xy,extra,horizon=5400){
 const all=await indexes(),now=Math.floor(Date.now()/1000),rows=new Map(),rt=await predictions(),indexesBy=Object.fromEntries(all.map(x=>[x.provider,x.index]));
 for(const {provider,index} of all){const max=(provider==='SF'?500:1200)+extra,wanted=new Map(),info=new Map();
  index.patterns.forEach(([route,,to,stops],pi)=>{if(endsHere(index,stops,to,xy))return;let best=null;for(let i=0;i<stops.length-1;i++){if(!stops[i][1])continue;const s=index.stops[stops[i][0]];if(!s)continue;const d=meters(xy,s.slice(1,3));if(d<=max&&(!best||d<best.d))best={d,i,s};}if(best){wanted.set(pi,best.i);info.set(pi,{...best,route,to,pi,id:stops[best.i][0]});}});
  for(const [pi,found] of upcoming(index,wanted,now,horizon,rt?.trips[provider])){const times=[...found.keys()].sort((a,b)=>a-b),live=found.get(times[0]);const x=info.get(pi),[label,mode]=index.routes[x.route]||[x.route,3],key=provider+'|'+label.replace(/-[NSEW]$/,'')+'|'+(provider==='BA'?index.patterns[pi][1]:x.to),old=rows.get(key),d=Math.round(x.d);
   if(old&&old.distance<d-1)continue;const same=old&&Math.abs(old.distance-d)<=1,merged=new Map([...(same?old.all:[]),...times.map(t=>[t,{pi:x.pi,i:x.i,live:found.get(t)}])]);
   rows.set(key,{...look(provider,label,mode),...(provider==='CT'?{}:{dir:index.patterns[x.pi][1]}),toward:x.to||'',stop:x.s[0],xy:x.s.slice(1,3),stopId:x.id,distance:d,ref:{provider,pattern:x.pi,from:x.i},all:merged,live:same?old.live||live:live});}}
 return [...rows.values()].map(({all,...x})=>{const sorted=[...all.keys()].sort((a,b)=>a-b),next=all.get(sorted[0]),index=all.size&&indexesBy[x.ref.provider];
  return {...x,...(x.ref.provider==='BA'&&next?{toward:sign(index,'BA',next.pi),ref:{provider:'BA',pattern:next.pi,from:next.i},live:next.live}:{}),times:sorted.slice(0,12).map(t=>t*1000),liveTimes:sorted.slice(0,12).filter(t=>all.get(t).live).map(t=>t*1000),untracked:sorted.slice(0,12).filter(t=>all.get(t).live===null).map(t=>t*1000)};});
}
// When these runs leave these stops, from the built-in timetable and the live feed, which have every stop.
// Each ask is {provider,stop,trips}. null: nothing to say, so keep what the trip service gave.
export async function departures(asks){
 const rt=await predictions();if(!rt)return asks.map(()=>null);
 const all=await indexes(),now=Math.floor(Date.now()/1000),days=serviceDays(now);
 return asks.map(({provider,stop,trips})=>{const index=all.find(x=>x.provider===provider)?.index;if(!index)return null;const out=[];
  for(const id of trips){const row=index.tripIndex[id];if(!row)continue;const [pi,service]=row,seq=index.patterns[pi][3];
   seq.forEach(([at,board],pos)=>{if(at!==stop||!board||pos===seq.length-1)return;for(const day of days){if(!runs(index,service,day))continue;const x=tripTimes(index,id,day,rt.trips[provider]),t=x?.at(pos,1);if(t>=now-30&&t<=now+14400)out.push({at:t*1000,live:x.live,trip:id});}});}
  return out.length?out.sort((a,b)=>a.at-b.at):null;});
}
// Every stop of the run you're looking at, also the ones before yours, and the path it takes.
export async function allStops(ref){
 const {index}=(await indexes()).find(x=>x.provider===ref.provider),[route,,,seq]=index.patterns[ref.pattern],ids=seq.map(x=>x[0]),stops=ids.map(id=>{const s=index.stops[id];return {name:s[0],xy:s.slice(1,3)};});
 return {stops,line:await traced({way:{route,ids},stops}).catch(()=>null)};
}
// A line's two directions near one spot. The two sides usually board at different stops, so each gets its own.
// Nothing when the line doesn't stop near here: AC Transit's 22 in Hayward is not Muni's 22.
export async function directions(name,xy,kind=null){
 const out=new Map();
 for(const {provider,index} of await indexes()){const trips=new Map();for(const [pi] of Object.values(index.tripIndex))trips.set(pi,(trips.get(pi)||0)+1);
  index.patterns.forEach(([route,dir,,stops],pi)=>{const [label,mode]=index.routes[route]||[route,3],v=look(provider,label,mode);if(v.name!==name||kind&&v.kind&&v.kind!==kind)return;
   let best=null;for(let i=0;i<stops.length-1;i++){if(!stops[i][1])continue;const s=index.stops[stops[i][0]];if(!s)continue;const d=meters(xy,s.slice(1,3));if(!best||d<best.d)best={d,i,s,id:stops[i][0]};}
   // The usual run of that direction, unless only a variant comes by here.
   if(!best)return;const rank=best.d<40?2:best.d<=400?1:0,n=trips.get(pi)||0,old=out.get(dir);if(old&&(old.rank>rank||old.rank===rank&&old.n>=n))return;
   out.set(dir,{rank,n,row:{...v,dir:Number(dir),...(provider==='SF'?{muni:true}:{}),toward:sign(index,provider,pi),stop:best.s[0],xy:best.s.slice(1,3),stopId:best.id,distance:Math.round(best.d),ref:{provider,pattern:pi,from:best.i}}});});}
 if(![...out.values()].some(x=>x.rank))return [];
 return [...out.values()].map(x=>x.row).sort((a,b)=>b.dir-a.dir);
}
// The next departures of one line, one way, at one stop on it (short turns included). Live where the feed has them.
export async function stopTimes(ref,pos){
 const {provider,index}=(await indexes()).find(x=>x.provider===ref.provider),[route,dir,,seq]=index.patterns[ref.pattern],id=seq[pos][0],wanted=new Map();
 index.patterns.forEach(([r,d,,stops],pi)=>{if(r!==route||d!==dir)return;const i=stops.findIndex(([x,on])=>on&&x===id);if(i>=0&&i<stops.length-1)wanted.set(pi,i);});
 const rt=(await predictions())?.trips[provider],out=new Map();
 for(const [,times] of upcoming(index,wanted,Math.floor(Date.now()/1000),5400,rt))for(const [t,live] of times)if(!out.get(t)?.live)out.set(t,{at:t*1000,live:!!live,untracked:live===null});
 return [...out.values()].sort((a,b)=>a.at-b.at).slice(0,4);
}
// Where a line near you goes, with the times of the next one.
export async function onward(r){
 const {provider,pattern,from}=r.ref,{index}=(await indexes()).find(x=>x.provider===provider),seq=index.patterns[pattern][3],first=Math.round(r.times[0]/1000),rt=(await predictions())?.trips[provider];let run=null;
 for(const [id,[pi,service]] of Object.entries(index.tripIndex)){if(pi!==pattern)continue;for(const day of serviceDays(first)){if(!runs(index,service,day))continue;const x=tripTimes(index,id,day,rt,true);if(x&&Math.abs(x.at(from,1)-first)<1){run=k=>x.at(from+k,0);break;}}if(run)break;}
 const stops=seq.slice(from).map(([id],k)=>{const s=index.stops[id],t=k?run?.(k):first;return {name:s[0],xy:s.slice(1,3),at:Number.isFinite(t)?t*1000:null};});
 return {stops,line:await traced({way:{route:index.patterns[pattern][0],ids:seq.slice(from).map(x=>x[0])},stops}).catch(()=>null)};
}
// The next departures from the stop where a ride starts: this line first, then others that go to the same stop.
export async function later(l,after){
 const all=await indexes(),start=Math.floor(after/1000),code=l.name.startsWith('BART ')?'BA':l.name.startsWith('Caltrain ')?'CT':'SF',{provider,index}=all.find(x=>x.provider===code),lines=new Map(),days=serviceDays(start),rt=(await predictions())?.trips[code];
 const same=(s,p)=>s&&(meters(s.slice(1,3),p.xy)<25||s[0]===p.name&&meters(s.slice(1,3),p.xy)<170),rides=new Map();
 index.patterns.forEach(([,,,seq],pi)=>{let i=-1;for(let k=0;k<seq.length;k++){const s=index.stops[seq[k][0]];if(seq[k][1]&&same(s,l.from))i=k;else if(i>=0&&same(s,l.to)){rides.set(pi,[i,k]);break;}}});
 for(const [id,[pi,service,,begin,off]] of Object.entries(index.tripIndex)){const r=rides.get(pi);if(!r||!Number.isFinite(begin)||!off)continue;
  for(const day of days){if(!runs(index,service,day))continue;const due=day.base+begin+off[2*r[0]+1];if(!(due>=start-3600&&due<=start+68400))continue;
   const x=tripTimes(index,id,day,rt,true);if(!x)continue;const at=x.at(r[0],1),end=x.at(r[1],0);if(!(at>=start&&at<=start+64800))continue;
   const [route,,to]=index.patterns[pi],[label,mode]=index.routes[route]||[route,3],v=look(provider,label,mode);if(!lines.has(v.name))lines.set(v.name,{...v,times:new Map()});lines.get(v.name).times.set(at+'|'+to,{at:at*1000,arrive:Number.isFinite(end)?end*1000:null,toward:to||'',live:x.live,untracked:x.untracked&&at<Date.now()/1000+SOON});}}
 const rows=[...lines.values()].map(x=>({...x,times:[...x.times.values()].sort((a,b)=>a.at-b.at)}));
 const mine=rows.find(x=>x.name===l.name)?.times||[],n=rows.flatMap(x=>x.times).filter(x=>x.live).length;
 return {times:mine,others:rows.filter(x=>x.name!==l.name),source:n?'some':'timetable'};
}
export async function board(st){
 const all=await indexes(),now=Math.floor(Date.now()/1000),holder=all.find(x=>x.provider===(st.mode==='BART'?'BA':st.mode==='Caltrain'?'CT':'SF')),out=[];if(!holder)return out;const {index,provider}=holder,wanted=new Map();
 const rt=(await predictions())?.trips[provider];
 index.patterns.forEach(([,,,stops],pi)=>{const i=stops.findIndex(([id,on])=>{const x=index.stops[id];return on&&x&&(id===st.id||(st.mode!=='Muni'&&x[0]===st.name&&meters(x.slice(1,3),st.xy)<170));});if(i>=0&&i<stops.length-1)wanted.set(pi,i);});
 for(const [pi,times] of upcoming(index,wanted,now,7200,rt)){const [route]=index.patterns[pi],to=sign(index,provider,pi),[label,mode]=index.routes[route]||[route,3];for(const [t,live] of times)out.push({...look(provider,label,mode),toward:to||'',time:t*1000,live:!!live,untracked:live===null});}
 return out.sort((a,b)=>a.time-b.time);
}
// Stops and train lines for the map. One direction per line keeps the drawing clean.
export async function mapData(){
 const [all,p]=await Promise.all([indexes(),loadPaths().catch(()=>null)]),stops=[],tracks=new Map();
 for(const {provider,index} of all){const rail=new Map(),bus=new Map();
  for(const [route,dir,,list] of index.patterns){const [label,mode]=index.routes[route]||[route,3],l=look(provider,label,mode),train=l.kind==='rail';let last=null;
   for(const [id] of list){const s=index.stops[id];if(!s)continue;const xy=s.slice(1,3);
    if(train){const k=provider==='SF'?id:s[0];if(!rail.has(k))rail.set(k,{name:s[0],xy,rail:true,colors:[]});const at=rail.get(k);if(!at.colors.includes(l.color))at.colors.push(l.color);
     if(last&&(provider!=='SF'||dir==='0')&&last.k!==k){const key=[last.k,k].sort().join('|')+provider;if(!tracks.has(key))tracks.set(key,{points:piece(p,route,last.id,id)||[last.xy,xy],colors:[]});const t=tracks.get(key);if(!t.colors.includes(l.color))t.colors.push(l.color);}last={k,xy,id};}
    else if(!bus.has(id))bus.set(id,{name:s[0],xy,rail:false});}}
  stops.push(...rail.values(),...[...bus].filter(([id])=>!rail.has(id)).map(x=>x[1]));}
 return {stops,lines:[...tracks.values()].flatMap(t=>t.colors.sort().map((color,i)=>({points:t.points,color,shift:i-(t.colors.length-1)/2})))};
}
// The last day each timetable still covers every day of the week it runs.
const agency={SF:'Muni',BA:'BART',CT:'Caltrain'};
export async function timetableEnds(){return (await indexes()).map(({provider,index})=>{const e=usual(index).end;return {provider,name:agency[provider],end:`${e.slice(0,4)}-${e.slice(4,6)}-${e.slice(6)}`};});}
// What to say about times on a date after the published timetable, and nothing before that.
export async function past(t,only=null){
 const day=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles'}).format(new Date(t)),out=(await timetableEnds()).filter(e=>e.end<day&&(!only||only.has(e.provider)));
 return {names:out.map(e=>e.name),note:out.map(e=>`${e.name}’s timetable is out through ${new Intl.DateTimeFormat('en-US',{month:'long',day:'numeric',timeZone:'UTC'}).format(new Date(e.end))}. Later times follow its usual week.`).join(' ')};
}
export {indexes};
