// Every US business by name, wherever you are. The list is sorted by name and cut into small files,
// so a search only downloads the few that can hold what you typed. Built by tools/places/11-names.py.
import {loadWorld} from './world.mjs?v=20';
const unzip=async u=>{const r=await fetch(u);if(!r.ok||!r.body)throw Error('Names '+r.status);return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();};
// Must match the build: no accents, no punctuation, no leading "the", no "and".
export function nameKey(s){
 let k=String(s??'').normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').replace(/['’.]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 if(k.startsWith('the '))k=k.slice(4);
 return k.split(' ').filter(w=>w!=='and').join(' ')||k;
}
let job=null;const index=()=>job||=unzip('/poi-n.bin?v=2').catch(e=>{job=null;throw e;});
const files=new Map(),KEEP=12;
function chunk(n,v){
 let f=files.get(n);if(f)files.delete(n);else f=unzip(`/poi-n-${n}.bin?v=${v}`).then(d=>{let a=0,o=0;const names=d.n.split('\n'),streets=d.s.split('\n');return names.map((name,i)=>({name,key:nameKey(name),street:streets[i],xy:[(a+=d.a[i])/1e5,(o+=d.o[i])/1e5],type:d.kinds[d.k[i]]}));}).catch(e=>{files.delete(n);throw e;});
 files.set(n,f);while(files.size>KEEP)files.delete(files.keys().next().value);return f;
}
const apart=(a,b)=>Math.hypot((a[0]-b[0])*111195,(a[1]-b[1])*111195*Math.cos(a[0]*Math.PI/180));
const MOST=8;
// "Cooley LLP" and "Cooley" are the same name.
const tail=new Set('llp llc pc pllc inc law firm offices office attorneys lawyers group co company corp pa apc lp ltd pllp at'.split(' '));
export const baseName=s=>{const w=nameKey(s).split(' ');while(w.length>1&&tail.has(w.at(-1)))w.pop();return w.join(' ');};
const generic=new Set('coffee cafe cafes restaurant restaurants food pizza sushi bank atm gym hotel hotels motel pharmacy drugstore grocery supermarket bar bars pub park parking gas school church hospital doctor dentist lawyer law bakery market store shop mall museum library airport station theater cinema movies'.split(' '));
// Which town a spot is in, from the city list already on the phone.
export async function townAt(xy){
 const d=await loadWorld();let best=-1,far=Infinity;const k=Math.cos(xy[0]*Math.PI/180);
 for(let i=0;i<d.y.length;i++){const a=d.y[i]/100-xy[0];if(a>.6||a<-.6)continue;const b=(d.x[i]/100-xy[1])*k,m=Math.hypot(a,b)*111-3*Math.log10(Math.max(d.p[i],1));if(m<far){far=m;best=i;}}
 if(best<0)return '';const area=d.regions[d.r[best]].area;return [d.n[best],area!==d.n[best]&&!/D\.?C\.?$/.test(d.n[best])&&area!=='District of Columbia'?area:''].filter(Boolean).join(', ');
}
// All places whose name starts with what was typed. "town" keeps the ones in and around it; "at" puts the closest first.
// "Powell's Books" in Portland is also Powell's City of Books, its main store: every word typed, with more in between.
const within=(k,ws)=>{const w=k.split(' ');let i=0;for(const x of w)if(x===ws[i])i++;return i===ws.length;};
export async function findNames(text,{town=null,at=null,reach=40000,done=false}={}){
 const q=nameKey(text),none={list:[],main:0,more:false};if(q.length<3||generic.has(q)||/^\d+[a-z]? .*\b(st|street|ave|avenue|blvd|boulevard|rd|road|dr|drive|way|ln|lane|ct|court|pl|place|pkwy|hwy)\b/.test(q))return none;
 const d=await index(),first=d.first;let lo=0,b=first.length;while(lo<b){const m=(lo+b)>>1;first[m]<q?lo=m+1:b=m;}lo=Math.max(0,lo-1);
 let hi=lo;while(hi+1<first.length&&first[hi+1]<=q+'\uffff')hi++;
 const got=await Promise.all(Array.from({length:Math.min(MOST,hi-lo+1)},(_,i)=>chunk(lo+i,d.v)));
 const whole=[],start=[];
 for(const c of got)for(const p of c){
  if(!p.key.startsWith(q))continue;
  const word=p.key.length===q.length||p.key[q.length]===' ';
  if(!word&&q.length<5)continue;if(town&&apart(p.xy,town)>reach)continue;
  (word?whole:start).push(p);
 }
 const list=whole.length||done?whole:start,from=town||at,base=baseName(q),ws=q.split(' ');
 if(town&&done&&whole.length&&ws.length>1&&ws[0].length>4){const f=ws[0]+' ';let a=0,z=first.length;while(a<z){const m=(a+z)>>1;first[m]<f?a=m+1:z=m;}a=Math.max(0,a-1);let e=a;while(e+1<first.length&&first[e+1]<=f+'\uffff')e++;
  if(e-a<3){const near=Math.min(...whole.map(p=>apart(p.xy,town)));for(const c of await Promise.all(Array.from({length:e-a+1},(_,i)=>chunk(a+i,d.v))))for(const p of c)if(!p.key.startsWith(q)&&p.key.startsWith(f)&&within(p.key,ws)&&apart(p.xy,town)<Math.min(near-2000,8000))list.push({...p,main:true});}}
 if(from)list.sort((x,y)=>apart(x.xy,from)-apart(y.xy,from));
 // One office is often on file twice, a few doors apart. Keep the entry that has a street.
 const kept=[];
 for(const p of list){p.base=baseName(p.name);const same=kept.findIndex(o=>o.base===p.base&&apart(o.xy,p.xy)<500);if(same<0)kept.push(p);else if(!kept[same].street&&p.street)kept[same]=p;}
 // A pin with no street, near one of the same name that has one, is often a stray: it never comes before that one.
 const rank=p=>{const far=apart(p.xy,from),twin=!p.street&&kept.find(o=>o.street&&o.base===p.base&&apart(o.xy,p.xy)<2000);return twin?Math.max(far,apart(twin.xy,from)+1):far;};
 if(from)kept.sort((x,y)=>rank(x)-rank(y));
 // The name itself first ("Cooley LLP"), longer names after it ("Cooley Landing Park").
 const own=kept.filter(p=>p.base===base||p.main),rest=kept.filter(p=>p.base!==base&&!p.main);
 const ordered=[...own,...rest];
 // With more than one word typed, a nearby longer name beats the exact one a long way off.
 if(at&&q.includes(' ')){const band=p=>apart(p.xy,at)>100000?1:0;ordered.sort((x,y)=>band(x)-band(y)||(x.base===base?0:1)-(y.base===base?0:1)||rank(x)-rank(y));}
 return {list:ordered.map(p=>({label:p.name,address:p.street,xy:p.xy,type:p.type,own:p.base===base})),main:q.includes(' ')||!own.length?kept.length:own.length,more:hi-lo+1>MOST};
}
