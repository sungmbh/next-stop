// Street addresses from the cities' own address files, so a house number lands on its door:
// San Francisco (Enterprise Addressing System, data.sf.gov, public domain) and Taipei (Civil Affairs door-number
// points, Open Government Data License). Files are built by tools/build-addresses-sf.py and -tp.py.
import {addresses} from './places.mjs?v=109';
const files=new Map();
const load=name=>{if(!files.has(name))files.set(name,fetch('/'+name+'.bin?v=1').then(r=>{if(!r.ok||!r.body)throw Error('Addresses are not available');return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();}).catch(e=>{files.delete(name);throw e;}));return files.get(name);};
const shard=(s,n)=>{let h=0;for(const c of s)h=(h*31+c.codePointAt(0))%1000003;return h%n;};
const kinds={street:'ST',st:'ST',avenue:'AVE',ave:'AVE',av:'AVE',boulevard:'BLVD',blvd:'BLVD',drive:'DR',dr:'DR',court:'CT',ct:'CT',terrace:'TER',ter:'TER',lane:'LN',ln:'LN',place:'PL',pl:'PL',road:'RD',rd:'RD',circle:'CIR',cir:'CIR',highway:'HWY',hwy:'HWY',alley:'ALY',aly:'ALY',way:'WAY',loop:'LOOP',park:'PARK',plaza:'PLZ',plz:'PLZ',walk:'WALK',row:'ROW',stairway:'STWY',hill:'HL'};
const spelled={FIRST:'1ST',SECOND:'2ND',THIRD:'3RD',FOURTH:'4TH',FIFTH:'5TH',SIXTH:'6TH',SEVENTH:'7TH',EIGHTH:'8TH',NINTH:'9TH',TENTH:'10TH'};
const title=t=>t.toLowerCase().replace(/(^|[\s-])([a-z])/g,(m,a,b)=>a+b.toUpperCase()).replace(/\bMc([a-z])/g,(m,c)=>'Mc'+c.toUpperCase());

// "3483 18th Street #2, San Francisco, CA 94110" -> {number, words, zip}. null if it isn't an address here.
export function sfQuery(raw){
 let s=String(raw).normalize('NFKC').trim().replace(/\./g,'').replace(/(?:,?\s*(?:usa|united states))$/i,'');
 const zip=s.match(/[\s,](\d{5})(?:-\d{4})?$/)?.[1]||'';if(zip)s=s.slice(0,s.lastIndexOf(zip)).replace(/[,\s]+$/,'');
 if(zip&&!zip.startsWith('941'))return null;
 s=s.replace(/[,\s]+(?:ca|california)$/i,'').replace(/[,\s]+(?:san francisco|sf)$/i,'').replace(/,?\s*(?:#|\b(?:apt|unit|suite|ste)\b)\s*[\w-]+$/i,'').replace(/,$/,'');
 const m=s.match(/^(\d{1,5})(?:\s?([a-z])(?=\s))?\s+([a-z0-9' -]+)$/i);if(!m)return null;
 return {number:m[1]+(m[2]||'').toUpperCase(),words:m[3].trim().split(/\s+/),zip};
}
export async function sfAddresses(raw){
 const q=sfQuery(raw);if(!q)return [];
 const tries=[],last=q.words.at(-1).toLowerCase(),up=w=>w.map(x=>spelled[x.toUpperCase()]||x.toUpperCase()).join(' ').replace(/'/g,'');
 if(q.words.length>1&&kinds[last])tries.push([up(q.words.slice(0,-1)),kinds[last]]);
 tries.push([up(q.words),'']);
 for(const [name,kind] of tries){
  const streets=(await load('poi-addr-sf-'+shard(name,16)))[name];if(!streets)continue;
  const out=[];
  for(const [type,numbers] of Object.entries(streets)){
   if(kind&&type!==kind)continue;const at=numbers[q.number];if(!at)continue;
   const street=title(name+(type?' '+type:''));
   out.push({label:q.number+' '+street,sub:'San Francisco, CA · City address record',xy:[at[0]/1e5,at[1]/1e5],kind:'pin',type:'address',match:0,exact:true,official:true,number:q.number,street});
  }
  if(out.length)return out;
 }
 return [];
}

const towns={'010':'松山區','020':'信義區','030':'大安區','040':'中山區','050':'中正區','060':'大同區','070':'萬華區','080':'文山區','090':'南港區','100':'內湖區','110':'士林區','120':'北投區'};
const numerals=['','一','二','三','四','五','六','七','八','九','十'];
// "台北市信義區市府路1號", "忠孝東路4段216巷11弄3號2樓" -> {road, lane, alley, number, town}.
export function tpQuery(raw){
 let s=String(raw).normalize('NFKC').replace(/台/g,'臺').replace(/\s+/g,'').replace(/^\d{3,6}/,'').replace(/^臺灣/,'').replace(/^\d{3,6}/,'').replace(/^臺北市/,'');
 if(/^(新北|桃園|基隆|臺中|臺南|高雄|新竹)/.test(s))return null;
 let town=null;for(const [code,name] of Object.entries(towns))if(s.startsWith(name)){town=code;s=s.slice(name.length);break;}
 s=s.replace(/^\p{Script=Han}{1,3}里(\d+鄰)?/u,m=>/[路街道段]/.test(m)?m:'').replace(/(\d)段/g,(_,n)=>(numerals[n]||n)+'段');
 const m=s.match(/^(\D*?(?:段|路|街|道|村|莊)|\D+?)(?:(\d+)巷)?(?:(\d+)弄)?(\d+)(?:(?:之|-)(\d+))?號(?:之(\d+))?/);
 return m?{road:m[1],lane:m[2]||'',alley:m[3]||'',number:m[4]+(m[5]||m[6]?'-'+(m[5]||m[6]):''),town}:null;
}
export async function tpAddresses(raw){
 const q=tpQuery(raw);if(!q)return [];
 const districts=(await load('poi-addr-tp-'+shard(q.road,64)))[q.road]||{},out=[];
 for(const [code,lanes] of Object.entries(districts)){
  if(q.town&&code!==q.town)continue;const at=lanes[q.lane+'|'+q.alley]?.[q.number];if(!at)continue;
  const tail=(q.lane?q.lane+'巷':'')+(q.alley?q.alley+'弄':'')+q.number.replace('-','之')+'號';
  out.push({label:q.road+tail,sub:'臺北市'+towns[code]+' · City address record',xy:[at[0]/1e5,at[1]/1e5],kind:'pin',type:'address',match:0,exact:true,official:true,number:q.number,street:q.road});
 }
 return out;
}
// "No. 7, Section 5, Xinyi Road, Taipei": find the road's Chinese name, then ask the city file.
async function tpEnglish(raw){
 if(/\p{Script=Han}/u.test(raw)||/new taipei/i.test(raw))return [];
 const section=/\bsec(?:tion|\.)?\s*(\d)/i.exec(raw)?.[1],lane=/\b(?:lane|ln)\b/i.test(raw),alley=/\b(?:alley|aly)\b/i.test(raw);
 const hit=(await addresses('tp',raw)).find(p=>p.score<20&&p.zh&&(!section||p.name.includes('Sec. '+section))&&lane===/\bLane\b/.test(p.name)&&alley===/\bAlley\b/.test(p.name));
 if(!hit)return [];
 const no=hit.label.split(' ')[0];
 return (await tpAddresses(hit.zh+no.replace('-','之')+'號')).map(p=>({...p,label:hit.label,sub:p.label+' · '+p.sub}));
}
export const officialAddresses=async(city,raw)=>{
 if(/\btaipei\b/i.test(raw)||city==='tp'){const t=await tpEnglish(raw).catch(()=>[]);if(t.length)return t;}
 if(/[臺台]北市/.test(raw)||city==='tp'){const t=await tpAddresses(raw);if(t.length)return t;}
 return city==='sf'||/san francisco|\bsf\b|\b941\d\d\b/i.test(raw)?sfAddresses(raw):[];
};
