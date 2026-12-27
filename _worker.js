// Relay for Bay Area live predictions (every agency in the regional feed) from 511.org. The key stays here (Pages secret KEY_511),
// and the answer is shared for 70 seconds so the hourly limit on the key isn't used up. Nothing about the
// person asking is sent on. Only /api/* comes here (see _routes.json).
const TTL=70;
// Just enough protobuf to read a GTFS-realtime feed.
function* fields(b){let i=0;const num=()=>{let n=0,s=1,c;do{c=b[i++];n+=(c&127)*s;s*=128;}while(c>127);return n;};
 while(i<b.length){const tag=num(),f=tag>>>3,w=tag&7;if(w===0)yield [f,num()];else if(w===2){const n=num();yield [f,b.subarray(i,i+=n)];}else if(w===5)i+=4;else if(w===1)i+=8;else throw Error('feed');}}
const get=(b,id)=>{for(const [f,v] of fields(b))if(f===id)return v;};
const text=b=>b?new TextDecoder().decode(b):'';
export function read(bytes){
 const out={at:0,trips:{},routes:{}};
 for(const [f,v] of fields(bytes)){
  if(f===1)out.at=get(v,3)||0;
  if(f!==2)continue;const update=get(v,3);if(!update)continue;
  let id='',route='',rel=0;const stops=[];
  for(const [k,x] of fields(update)){
   if(k===1)for(const [a,y] of fields(x)){if(a===1)id=text(y);if(a===4)rel=y;if(a===5)route=text(y);}
   if(k===2){let seq=0,stop='',arr=0,dep=0,skip=0;for(const [a,y] of fields(x)){if(a===1)seq=y;if(a===4)stop=text(y);if(a===2)arr=get(y,2)||0;if(a===3)dep=get(y,2)||0;if(a===5)skip=y===1;}stops.push(skip?[seq,stop,-1,-1]:[seq,stop,arr,dep]);}
  }
  const at=id.indexOf(':'),agency=id.slice(0,at);if(at<1)continue;
  (out.trips[agency]||={})[id.slice(at+1)]=rel===3?0:stops;
  if(route)(out.routes[agency]||={})[route.slice(route.indexOf(':')+1)]=1;
 }
 return out;
}
let last=null,pending=null;
async function load(env){
 const r=await fetch('https://api.511.org/transit/TripUpdates?agency=RG&api_key='+encodeURIComponent(env.KEY_511),{signal:AbortSignal.timeout(12000)});
 if(!r.ok)throw Error('511 '+r.status);return read(new Uint8Array(await r.arrayBuffer()));
}
async function predictions(env,ctx){
 const key=new Request('https://next-stop.internal/rt'),cache=globalThis.caches?.default;
 const held=cache&&await cache.match(key);if(held)return held;
 if(!last||Date.now()-last.at>TTL*1000){pending||=load(env).then(data=>{last={at:Date.now(),body:JSON.stringify(data)};}).finally(()=>{pending=null;});
  // If 511 is busy or over the hourly limit, a slightly older answer still beats none. The app drops it after a few minutes.
  try{await pending;}catch(e){if(!last)throw e;}}
 const res=new Response(last.body,{headers:{'content-type':'application/json','cache-control':'public, max-age='+TTL}});
 if(cache)ctx.waitUntil(cache.put(key,res.clone()));return res;
}
// Muni and Caltrain service alerts, from the same 511.org key. One answer is shared for ten minutes, so this adds at
// most a few requests an hour to the key's limit.
const AGENCIES=new Set(['SF','CT']);
function phrase(b){let any='';if(b)for(const [f,v] of fields(b)){if(f!==1)continue;const t=text(get(v,1)),l=text(get(v,2));if(!l||l.startsWith('en'))return t.trim();any||=t.trim();}return any;}
export function readAlerts(bytes,now=Date.now()/1000){
 const list=[];
 for(const [f,v] of fields(bytes)){
  if(f!==2)continue;const alert=get(v,5);if(!alert)continue;
  const periods=[],who=[];
  for(const [k,x] of fields(alert)){
   if(k===1)periods.push([get(x,1)||0,get(x,2)||0]);
   if(k===5){let a='',r='',s='';for(const [n,y] of fields(x)){if(n===1)a=text(y);if(n===2)r=text(y);if(n===5)s=text(y);}
    const cut=id=>{const i=id.indexOf(':');if(i<1)return id;a||=id.slice(0,i);return id.slice(i+1);};r=cut(r);s=cut(s);if(AGENCIES.has(a))who.push({a,r,s});}
  }
  if(!who.length||periods.length&&!periods.some(([from,to])=>from<=now&&(!to||to>=now)))continue;
  const head=phrase(get(alert,10)),body=phrase(get(alert,11));if(head||body)list.push({id:text(get(v,1)),who,head:(head||body).slice(0,300),body:head?body.slice(0,900):''});
 }
 return list;
}
let notices=null,asking=null,tried=0;
async function alerts(env,ctx){
 const key=new Request('https://next-stop.internal/alerts'),cache=globalThis.caches?.default,held=cache&&await cache.match(key);if(held)return held;
 if((!notices||Date.now()-notices.at>600000)&&Date.now()-tried>120000){asking||=(async()=>{
   const r=await fetch('https://api.511.org/transit/servicealerts?agency=RG&api_key='+encodeURIComponent(env.KEY_511),{signal:AbortSignal.timeout(12000)});
   if(!r.ok)throw Error('511 '+r.status);notices={at:Date.now(),body:JSON.stringify({at:Math.round(Date.now()/1000),list:readAlerts(new Uint8Array(await r.arrayBuffer()))})};
  })().catch(()=>{tried=Date.now();}).finally(()=>{asking=null;});await asking;}
 if(!notices||Date.now()-notices.at>36e5)throw Error('no alerts');
 const res=new Response(notices.body,{headers:{'content-type':'application/json','cache-control':'public, max-age=300'}});
 if(cache)ctx.waitUntil(cache.put(key,res.clone()));return res;
}
// Rain for the next three hours from Open-Meteo (free for non-commercial use, no key). Only a position rounded to about
// a kilometre is passed on, sent here in the request body, and one answer per square is shared for ten minutes.
async function rain(request,ctx){
 const no=status=>new Response('',{status,headers:{'cache-control':'no-store'}}),site=request.headers.get('sec-fetch-site');
 if(request.method!=='POST'||site&&site!=='same-origin')return no(403);
 const p=(await request.text()).split(',').map(Number);
 if(p.length!==2||!p.every(Number.isFinite)||Math.abs(p[0])>90||Math.abs(p[1])>180)return no(400);
 const [lat,lon]=p.map(v=>v.toFixed(2)),key=new Request('https://next-stop.internal/rain/'+lat+','+lon),cache=globalThis.caches?.default,held=cache&&await cache.match(key);if(held)return held;
 const r=await fetch('https://api.open-meteo.com/v1/forecast?latitude='+lat+'&longitude='+lon+'&minutely_15=precipitation,precipitation_probability&forecast_minutely_15=12&timeformat=unixtime',{signal:AbortSignal.timeout(8000)});
 if(!r.ok)return no(502);const m=(await r.json()).minutely_15;if(!m?.time)return no(502);
 const res=new Response(JSON.stringify({t:m.time,mm:m.precipitation,p:m.precipitation_probability}),{headers:{'content-type':'application/json','cache-control':'public, max-age=600'}});
 if(cache)ctx.waitUntil(cache.put(key,res.clone()));return res;
}
// Relay for US street addresses: the US Census Bureau's geocoder can't be asked from a web page. Only the typed address
// is passed on, in the request body so it isn't part of any web address here, and nothing is kept.
async function addresses(request){
 const no=status=>new Response('',{status,headers:{'cache-control':'no-store'}}),site=request.headers.get('sec-fetch-site');
 if(request.method!=='POST'||site&&site!=='same-origin')return no(403);
 const q=(await request.text()).trim();if(q.length<5||q.length>160)return no(400);
 const r=await fetch('https://geocoding.geo.census.gov/geocoder/locations/onelineaddress?benchmark=Public_AR_Current&format=json&address='+encodeURIComponent(q),{signal:AbortSignal.timeout(8000)});
 if(!r.ok)return no(502);const matches=(await r.json()).result?.addressMatches||[];
 return new Response(JSON.stringify({matches:matches.slice(0,50).map(m=>({matchedAddress:m.matchedAddress,coordinates:m.coordinates}))}),{headers:{'content-type':'application/json','cache-control':'no-store'}});
}
// Relay for Taichung live bus predictions from TDX. The key stays here (Pages secrets TDX_ID and TDX_SECRET), one
// answer is shared for a minute, and nothing about the person asking is sent on.
let pass=null,taichung=null,fetching=null;
async function predictTaichung(env){
 if(!pass||Date.now()>pass.until){
  const r=await fetch('https://tdx.transportdata.tw/auth/realms/TDXConnect/protocol/openid-connect/token',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'client_credentials',client_id:env.TDX_ID,client_secret:env.TDX_SECRET}),signal:AbortSignal.timeout(9000)});
  if(!r.ok)throw Error('TDX sign-in '+r.status);const x=await r.json();pass={token:x.access_token,until:Date.now()+(x.expires_in-300)*1000};
 }
 const r=await fetch('https://tdx.transportdata.tw/api/basic/v2/Bus/EstimatedTimeOfArrival/City/Taichung?%24format=JSON&%24select=StopUID,SubRouteUID,Direction,EstimateTime,SrcUpdateTime&%24filter=EstimateTime%20ne%20null',{headers:{authorization:'Bearer '+pass.token,'accept-encoding':'gzip'},signal:AbortSignal.timeout(12000)});
 if(!r.ok)throw Error('TDX '+r.status);const eta={},now=Date.now();
 for(const x of await r.json()){const age=Math.max(0,(now-Date.parse(x.SrcUpdateTime))/1000)||0;if(age>600)continue;const k=x.SubRouteUID+'|'+x.Direction,line=eta[k]||={},s=Math.round(x.EstimateTime-age);if(s>=-30&&!(line[x.StopUID]<=s))line[x.StopUID]=s;}
 return JSON.stringify({at:Math.round(now/1000),eta});
}
async function taichungLive(env,ctx){
 const key=new Request('https://next-stop.internal/tc'),cache=globalThis.caches?.default,held=cache&&await cache.match(key);if(held)return held;
 if(!taichung||Date.now()-taichung.at>60000){fetching||=predictTaichung(env).then(body=>{taichung={at:Date.now(),body};}).finally(()=>{fetching=null;});try{await fetching;}catch(e){if(!taichung)throw e;}}
 const res=new Response(taichung.body,{headers:{'content-type':'application/json','cache-control':'public, max-age=60'}});
 if(cache)ctx.waitUntil(cache.put(key,res.clone()));return res;
}
// Relay for driving times with live traffic from TomTom. The key stays here (Pages secret KEY_TOMTOM). Only the two points
// are passed on, sent here in the request body so they aren't part of any web address on this site, and nothing is kept.
async function drive(request,env){
 const no=status=>new Response('',{status,headers:{'cache-control':'no-store'}}),site=request.headers.get('sec-fetch-site');
 if(request.method!=='POST'||site&&site!=='same-origin')return no(403);
 if(!env.KEY_TOMTOM)return no(503);
 const p=(await request.text()).split(',').map(Number);
 if(p.length!==4||!p.every(Number.isFinite)||Math.abs(p[0])>90||Math.abs(p[2])>90||Math.abs(p[1])>180||Math.abs(p[3])>180)return no(400);
 const r=await fetch('https://api.tomtom.com/routing/1/calculateRoute/'+p[0]+','+p[1]+':'+p[2]+','+p[3]+'/json?traffic=true&travelMode=car&routeRepresentation=summaryOnly&key='+encodeURIComponent(env.KEY_TOMTOM),{signal:AbortSignal.timeout(8000)});
 if(!r.ok)return no(502);const s=(await r.json()).routes?.[0]?.summary;if(!s)return no(502);
 return new Response(JSON.stringify({seconds:s.travelTimeInSeconds,meters:s.lengthInMeters}),{headers:{'content-type':'application/json','cache-control':'no-store'}});
}
// Pictures for the CES planner. The app only loads images from its own address, so the event page's own picture and a
// company's site icon are passed through here. Only these sign-up sites and picture hosts are ever asked.
const PAGE_HOSTS=/^(www\.)?(luma\.com|lu\.ma|eventbrite\.com|partiful\.com)$/,ART_HOSTS=/(^|\.)(lumacdn\.com|luma\.com|eventbrite\.com|evbuc\.com|partiful\.com|partifulusercontent\.com)$/;
const gone=()=>new Response('',{status:404,headers:{'cache-control':'public, max-age=3600'}});
async function picture(url){
 const r=await fetch(url,{headers:{'user-agent':'Mozilla/5.0 (Next Stop)',accept:'image/*'},signal:AbortSignal.timeout(8000)}),type=r.headers.get('content-type')||'';
 if(!r.ok||!/^image\/(png|jpe?g|webp|gif|avif|x-icon|vnd\.microsoft\.icon)/.test(type))return gone();
 const body=await r.arrayBuffer();if(body.byteLength>4e6)return gone();
 return new Response(body,{headers:{'content-type':type,'cache-control':'public, max-age=86400','x-content-type-options':'nosniff'}});
}
async function art(request){
 const u=new URL(new URL(request.url).searchParams.get('u')||'');if(u.protocol!=='https:'||!PAGE_HOSTS.test(u.hostname))return gone();
 const r=await fetch(u.origin+u.pathname,{headers:{'user-agent':'Mozilla/5.0 (Next Stop)',accept:'text/html'},signal:AbortSignal.timeout(8000)});
 if(!r.ok||!PAGE_HOSTS.test(new URL(r.url||u).hostname))return gone();
 const tag=(await r.text()).match(/<meta[^>]+property="og:image"[^>]*>/i)?.[0],src=tag?.match(/content="([^"]+)"/)?.[1]?.replace(/&amp;/g,'&');if(!src)return gone();
 const img=new URL(src);return img.protocol==='https:'&&ART_HOSTS.test(img.hostname)?picture(img.href):gone();
}
async function logo(request){
 const d=new URL(request.url).searchParams.get('d')||'';if(!/^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(d)||d.length>80)return gone();
 return picture('https://www.google.com/s2/favicons?sz=128&domain='+d);
}
export default {async fetch(request,env,ctx){
 const path=new URL(request.url).pathname;
 if(path==='/api/art')try{return await art(request);}catch{return gone();}
 if(path==='/api/logo')try{return await logo(request);}catch{return gone();}
 if(path==='/api/geo')try{return await addresses(request);}catch{return new Response('',{status:502,headers:{'cache-control':'no-store'}});}
 if(path==='/api/tc'){if(!env.TDX_ID||!env.TDX_SECRET)return new Response('',{status:503});try{return await taichungLive(env,ctx);}catch{return new Response('',{status:502,headers:{'cache-control':'no-store'}});}}
 if(path==='/api/drive')try{return await drive(request,env);}catch{return new Response('',{status:502,headers:{'cache-control':'no-store'}});}
 if(path==='/api/rain')try{return await rain(request,ctx);}catch{return new Response('',{status:502,headers:{'cache-control':'no-store'}});}
 if(path==='/api/alerts'){if(!env.KEY_511)return new Response('',{status:503});try{return await alerts(env,ctx);}catch{return new Response('',{status:502,headers:{'cache-control':'no-store'}});}}
 if(path!=='/api/rt')return env.ASSETS.fetch(request);
 if(!env.KEY_511)return new Response('',{status:503});
 try{return await predictions(env,ctx);}catch{return new Response('',{status:502,headers:{'cache-control':'no-store'}});}
}};
