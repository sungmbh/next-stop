// Relay for Bay Area live predictions (every agency in the regional feed) from 511.org. The key stays here (Pages secret KEY_511),
// and the answer is shared for 90 seconds so the hourly limit on the key isn't used up. Nothing about the
// person asking is sent on. Only /api/* comes here (see _routes.json).
const TTL=90;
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
export default {async fetch(request,env,ctx){
 const path=new URL(request.url).pathname;
 if(path==='/api/geo')try{return await addresses(request);}catch{return new Response('',{status:502,headers:{'cache-control':'no-store'}});}
 if(path!=='/api/rt')return env.ASSETS.fetch(request);
 if(!env.KEY_511)return new Response('',{status:503});
 try{return await predictions(env,ctx);}catch{return new Response('',{status:502,headers:{'cache-control':'no-store'}});}
}};
