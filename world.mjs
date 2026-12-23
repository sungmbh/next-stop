// Cities around the world, looked up on this device. Names from GeoNames (CC BY 4.0).
let job=null;
const norm=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').normalize('NFC').replace(/臺/g,'台').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
async function load(){
 const r=await fetch('/poi-world.bin?v=2');if(!r.ok)throw Error('World list '+r.status);
 const d=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json(),names=new Intl.DisplayNames(['en'],{type:'region'});
 const regions=d.regions.map(k=>{const [code,area,state='']=k.split('|');let country=code;try{country=names.of(code)||code;}catch{}return {country,area,code,words:norm(area+' '+state+' '+country+' '+code+(code==='US'?' usa america':code==='GB'?' uk':''))};});
 return {...d,regions,keys:d.n.map(norm)};
}
// What people call these at home.
const local={munchen:'munich',cologne:'koln',nuremberg:'nurnberg',wien:'vienna',genf:'geneve',geneva:'geneve',roma:'rome',milano:'milan',firenze:'florence',venezia:'venice',napoli:'naples',torino:'turin',praha:'prague',warszawa:'warsaw',lisboa:'lisbon',kobenhavn:'copenhagen',bruxelles:'brussels',brussel:'brussels',athina:'athens',moskva:'moscow','東京':'tokyo','大阪':'osaka','京都':'kyoto','上海':'shanghai','北京':'beijing','香港':'hong kong','서울':'seoul',nyc:'new york city','new york':'new york city',sf:'san francisco',la:'los angeles'};
export const loadWorld=()=>job||=load().catch(e=>{job=null;throw e;});
// "Taichung", "Taichung City", "Portland Maine", "Paris, France" and "台中" all work.
export async function findCities(text){
 const d=await loadWorld(),typed=norm(text),q=local[typed]||typed,short=q.replace(/[市縣]$/u,'');if(q.length<2)return [];const hits=[];
 for(let i=0;i<d.keys.length;i++){
  const k=d.keys[i],R=d.regions[d.r[i]];let exact=k===q||k===typed||d.zh[i]===short;
  if(!exact&&q.startsWith(k+' ')){const rest=q.slice(k.length+1).split(' ').filter(w=>w!=='city');exact=rest.every(w=>R.words.split(' ').some(x=>x===w||w.length>2&&x.startsWith(w)));}
  if(!exact&&!(q.length>2&&k.startsWith(q)&&d.p[i]>=50))continue;
  hits.push({label:d.n[i],sub:[R.area&&norm(R.area)!==k&&R.area!==R.country&&R.code!=='TW'?R.area:'',R.country].filter(Boolean).join(', '),country:R.country,area:R.area,code:R.code,people:d.p[i],xy:[d.y[i]/100,d.x[i]/100],exact});
 }
 return hits.sort((a,b)=>b.exact-a.exact||b.people-a.people).slice(0,4);
}
