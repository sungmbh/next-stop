// Random trips through the app's own planners, each option checked for things that can't be right.
//   node tools/test-trips.mjs <sf|tp|tc> <trips> <seed> <out.json>
// Runs on the files in this repo and asks no outside service, so it can run as often as you like. A trip the city's own
// planner can't make counts as "no ride found" here; the app then asks the worldwide planner.
import fs from 'node:fs';import {gunzipSync} from 'node:zlib';
const R=new URL('../',import.meta.url).pathname,blocked={};
globalThis.fetch=async u=>{const s=String(u?.url||u);if(/^https?:/.test(s)){const h=new URL(s).host;blocked[h]=(blocked[h]||0)+1;throw Error('no network');}const n=s.replace(/\?.*/,'').replace(/^.*\//,'');if(s.includes('/api/')){blocked.api=(blocked.api||0)+1;throw Error('no relay');}if(fs.existsSync(R+n))return new Response(fs.readFileSync(R+n));return new Response('',{status:404});};
globalThis.localStorage={getItem:()=>null,setItem(){},removeItem(){}};globalThis.document??={hidden:false,addEventListener(){},documentElement:{lang:'en'}};try{globalThis.navigator??={language:'en'};}catch{}

const [,,c,N,seed,out]=process.argv;let s=+seed;const rnd=()=>(s=(s*1103515245+12345)%2147483648)/2147483648;
const e=await import(R+c+'.mjs'),{sensible}=await import(R+'trips.mjs');
const km=(a,b)=>Math.hypot((a[0]-b[0])*111.195,(a[1]-b[1])*111.195*Math.cos(a[0]*Math.PI/180));
// Real places people go: stops of the network, moved up to 500 m.
const J=n=>JSON.parse(gunzipSync(fs.readFileSync(R+n)));let pts=[];
if(c==='sf'){const x=await e.indexes();const grab=o=>{for(const v of Object.values(o||{}))if(Array.isArray(v)&&v.length>=3&&typeof v[0]==='string'&&Math.abs(v[1])>10)pts.push([v[1],v[2]]);};for(const p of (Array.isArray(x)?x:Object.values(x)))for(const k of ['stops','stations'])grab(p?.data?.[k]||p?.[k]);if(pts.length<100)for(const f of ['sf-muni.bin','sf-ba.bin','sf-ct.bin'])grab(J(f).stops);}
else{const l=await e.findStops? (c==='tp'?Object.values(J('taipei.bin').bus.stops):(await e.locations()).map(p=>[p.label,...p.xy])):[];for(const v of l){const a=v.slice(1,3);if(Math.abs(a[0])>10)pts.push(a);}}
const box={sf:[37.2,38.1,-122.6,-121.7],tp:[24.94,25.2,121.38,121.67],tc:[24.05,24.3,120.52,120.78]}[c];pts=pts.filter(p=>p[0]>box[0]&&p[0]<box[1]&&p[1]>box[2]&&p[1]<box[3]);if(pts.length<50)throw Error('no places '+pts.length);
const pick=()=>{const p=pts[Math.floor(rnd()*pts.length)],r=rnd()*.5,a=rnd()*6.283;return [p[0]+r*Math.cos(a)/111,p[1]+r*Math.sin(a)/111/Math.cos(p[0]*Math.PI/180)];};
const tz=c==='sf'?'-08:00':'+08:00',soon=(d,h)=>{const t=new Date();t.setUTCDate(t.getUTCDate()+1);while(t.getUTCDay()!==d)t.setUTCDate(t.getUTCDate()+1);return t.toISOString().slice(0,10)+'T'+h+':00';},times=[soon(3,'08:10'),soon(3,'12:35'),soon(3,'18:05'),soon(6,'10:20'),soon(0,'21:45'),soon(3,'23:40')],modes=new Set(['bus','metro']);
const res=[],t0=Date.now();
for(let i=0;i<+N;i++){const a=pick();let b=pick(),g=0;while(g++<60&&(km(a,b)<1||km(a,b)>(c==='sf'?45:14)))b=pick();const when=Date.parse(times[i%times.length]+tz),d=km(a,b),t1=Date.now();let r;
 try{r=await e.plan(a,b,modes,when);}catch(x){res.push({a,b,when,d,bad:['error '+x.message]});continue;}
 const trips=sensible(r.trips,when),bad=new Set(),MIN=60000,direct=d*1.35/4.8*60;
 for(const t of trips){const L=t.legs||[];if(!L.length)continue;const walkKm=m=>m*.08;
  if(km(a,L[0].from.xy)>(t.walkIn+2)*.1+.05)bad.add('first walk too short for the distance');
  if(km(b,L.at(-1).to.xy)>(t.walkOut+2)*.1+.05)bad.add('last walk too short for the distance');
  if(t.leaveBy<when-6*MIN)bad.add('leaves before asked');
  L.forEach((l,k)=>{if(!(l.arrive>l.depart))bad.add('ride with no time');if(l.arrive-l.depart>3.2*3600e3)bad.add('ride over 3 hours');if(km(l.from.xy,l.to.xy)<.12)bad.add('gets off where it got on');const v=km(l.from.xy,l.to.xy)/((l.arrive-l.depart)/3600e3);if(v>130)bad.add('faster than any train');const S=l.stops||[];if(S.length>1){if(km(S[0].xy,l.from.xy)>.35)bad.add('stop list starts elsewhere');if(km(S.at(-1).xy,l.to.xy)>.35)bad.add('stop list ends elsewhere');}
   const n=L[k+1];if(n){const w=km(l.to.xy,n.from.xy);if(n.depart<l.arrive+w/.1*MIN*.8-MIN)bad.add('change too short to make');if(w>1.6)bad.add('change walk over 1.6 km');if(n.name===l.name&&n.toward===l.toward)bad.add('same line twice');if(n.depart-l.arrive>75*MIN)bad.add('waits over 75 minutes');}});
  if(t.arrive<L.at(-1).arrive)bad.add('arrives before the last ride ends');if(Math.abs((t.arrive-L.at(-1).arrive)/MIN-t.walkOut)>2.5)bad.add('last walk differs from arrival');
  if(t.walk>75)bad.add('walks over 75 minutes');}
 const best=trips.filter(t=>t.legs?.length).sort((x,y)=>x.arrive-y.arrive)[0];
 if(!best&&d>2.5)bad.add(r.untimed?.length?'only rides without times':'no ride found');if(best&&(best.arrive-when)/MIN>direct+20)bad.add('slower than walking');
 res.push({a,b,when,d:+d.toFixed(1),n:trips.length,ms:Date.now()-t1,min:best?Math.round((best.arrive-when)/MIN):null,bad:[...bad],best:best&&best.legs.map(l=>l.name).join('>')});
 if(Date.now()-t0>+(process.env.STOP||60)*1000)break;}
fs.writeFileSync(out,JSON.stringify(res));const cnt={};for(const x of res)for(const y of x.bad)cnt[y]=(cnt[y]||0)+1;const ms=res.map(x=>x.ms||0).sort((x,y)=>x-y);
console.log(c,res.length,'trips, clean',res.filter(x=>!x.bad.length).length,JSON.stringify(cnt),'median',ms[ms.length>>1],'ms',JSON.stringify(blocked));
