// Taichung door numbers, from the city's own door list (門牌資料, open government data). Files are built by
// tools/ingest-taichung-doors.py: one small index of road names, and 64 files of doors, loaded as needed.
const SHARDS=64,files=new Map();
const load=name=>{if(!files.has(name))files.set(name,fetch('/'+name+'.bin?v=1').then(r=>{if(!r.ok)throw Error('Addresses are not available');return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();}).catch(e=>{files.delete(name);throw e;}));return files.get(name);};
export const shard=road=>{let h=0;for(const c of road)h=(h*31+c.codePointAt(0))%1000003;return h%SHARDS;};
const towns={1:'中區',2:'東區',3:'南區',4:'西區',5:'北區',6:'西屯區',7:'南屯區',8:'北屯區',9:'豐原區',10:'東勢區',11:'大甲區',12:'清水區',13:'沙鹿區',14:'梧棲區',15:'后里區',16:'神岡區',17:'潭子區',18:'大雅區',19:'新社區',20:'石岡區',21:'外埔區',22:'大安區',23:'烏日區',24:'大肚區',25:'龍井區',26:'霧峰區',27:'太平區',28:'大里區',29:'和平區'};
const townsEn={1:'central',2:'east',3:'south',4:'west',5:'north',6:'xitun',7:'nantun',8:'beitun',9:'fengyuan',10:'dongshi',11:'dajia',12:'qingshui',13:'shalu',14:'wuqi',15:'houli',16:'shengang',17:'tanzi',18:'daya',19:'xinshe',20:'shigang',21:'waipu',22:'daan',23:'wuri',24:'dadu',25:'longjing',26:'wufeng',27:'taiping',28:'dali',29:'heping'};
const numerals=['','一','二','三','四','五','六','七','八','九','十'];
const han=raw=>{
 let s=String(raw).normalize('NFKC').replace(/台/g,'臺').replace(/\s+/g,'').replace(/^\d{3,6}/,'').replace(/^臺灣(?!大道)/,'').replace(/^\d{3,6}/,'').replace(/^臺中市/,'').replace(/^臺中(?!路|港)/,'');
 let town=null;for(const [code,name] of Object.entries(towns))if(s.startsWith(name)){town=+code;s=s.slice(name.length);break;}
 s=s.replace(/^\p{Script=Han}{1,3}里(\d+鄰)?/u,m=>/[路街道段]/.test(m)?m:'').replace(/(\d)段/g,(_,n)=>(numerals[n]||n)+'段');
 const m=s.match(/^(.*?)(?:(\d+)巷)?(?:(\d+)弄)?(\d+(?:[-之]\d+)?)(?:號|$)/);
 return m&&m[1]?{road:m[1],lane:m[2]||'',alley:m[3]||'',number:m[4].replace('之','-'),town}:null;
};
// "Sec. 3, Taiwan Blvd", "Taiwan Boulevard Section 3" and "taiwan blvd sec 3" are one road.
const kinds={rd:'road',st:'street',blvd:'boulevard',ave:'avenue',dr:'drive'};
export function roadKey(t){
 let s=String(t).toLowerCase().replace(/['’.]/g,''),section='';
 s=s.replace(/\b(?:section|sec)\s*(\d+)\b/,(_,n)=>{section=n;return ' ';});
 const words=s.split(/[^a-z0-9]+/).filter(Boolean).map(w=>kinds[w]||w);
 return words.join('')+(section?'|'+section:'');
}
function english(raw){
 let s=String(raw).normalize('NFKC').replace(/,?\s*\(?r\.?o\.?c\.?\)?\s*$/i,'').replace(/[,\s]+taiwan\s*$/i,'').replace(/[,\s]+taichung(\s+city)?(\s+\d{3,6})?(?=\s*(,|$))/ig,'').replace(/,\s*\d{3,6}\s*$/,'');
 let town=null;s=s.replace(/,\s*([a-z'’]+)\s+(district|dist\.?)(?=\s*(,|$))/i,(m,name)=>{const code=Object.keys(townsEn).find(k=>townsEn[k]===name.toLowerCase().replace(/['’]/g,''));if(code)town=+code;return '';});
 let lane='',alley='',number='';
 s=s.replace(/,?\s*\b(\d+\s*f|\d+(st|nd|rd|th) floor)\b\.?/i,'').replace(/\b(?:lane|ln\.?)\s*(\d+)\b,?/i,(_,n)=>{lane=n;return '';}).replace(/\b(?:alley|aly\.?)\s*(\d+)\b,?/i,(_,n)=>{alley=n;return '';});
 s=s.replace(/^\s*(?:no\.?\s*)?(\d+(?:-\d+)?)\b,?\s*/i,(_,n)=>{number=n;return '';});
 if(!number)s=s.replace(/,?\s*\bno\.?\s*(\d+(?:-\d+)?)\b/i,(_,n)=>{number=n;return '';});
 const road=roadKey(s);return number&&road.length>3?{road,lane,alley,number,town}:null;
}
// Is this text meant for Taichung? Asked from other screens too, when the city is named.
export const taichung=q=>/[臺台]中市|taichung/i.test(q);
export async function taichungDoors(raw){
 const han_=/\p{Script=Han}/u.test(raw),q=han_?han(raw):english(raw);if(!q)return [];
 const {roads}=await load('poi-tc-roads');
 const names=han_?roads.filter(([zh])=>zh===q.road):roads.filter(([,en])=>en&&roadKey(en)===q.road);
 const out=[];
 for(const [zh,en] of names){
  const towns_=(await load('poi-tc-door-'+shard(zh)))[zh]||{};
  for(const [code,lanes] of Object.entries(towns_)){
   if(q.town&&+code!==q.town)continue;
   const at=lanes[q.lane+'|'+q.alley]?.[q.number];if(!at)continue;
   const tail=(q.lane?q.lane+'巷':'')+(q.alley?q.alley+'弄':'')+q.number.replace('-','之')+'號';
   out.push({label:han_||!en?zh+tail:'No. '+q.number+', '+(q.alley?'Alley '+q.alley+', ':'')+(q.lane?'Lane '+q.lane+', ':'')+en,sub:towns[code]+' · '+(han_||!en?'臺中市':zh+tail),xy:[at[0]/1e5,at[1]/1e5],kind:'pin',type:'address',match:0,exact:true,tc:true});
  }
 }
 return out.slice(0,6);
}
