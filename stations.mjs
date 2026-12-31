// Train and metro stations and ferry terminals anywhere, by name: "高雄車站", "Nangang high speed rail station", "Alameda ferry".
// The list comes from OpenStreetMap by way of Overture Maps (tools/places/14-stations.py). It's only read when the
// text you typed has a word for a station in it.
import {moreFiles} from './more.mjs?v=146';
import {norm} from './venues.mjs?v=146';
import {townAt} from './names.mjs?v=139';
const latin=/\b(?:high[ -]speed(?: rail| train)?|hsr|thsr|tra|railway|railroad|rail|trains?|amtrak|bart|caltrain|metro|mrt|subway|station|hauptbahnhof|hbf|bahnhof|gare(?: (?:de|du|d))?|estaci[oó]n(?: de)?|estacio|stazione(?: di)?|ferry|ferries|terminal|ferry building|dock|landing|stop|the|to)\b/giu;
const cjk=/高速鐵路|高鐵|台鐵|臺鐵|火車站|車站|火車|捷運站|捷運|地鐵站|地鐵|渡輪碼頭|渡輪|碼頭|駅|站$|역$/gu;
const asks=/\b(?:high[ -]speed|hsr|thsr|railway|rail|trains?|amtrak|metro|mrt|subway|station|hauptbahnhof|hbf|bahnhof|gare|estaci[oó]n|stazione|ferry|ferries)\b|高鐵|火車|車站|捷運|地鐵|渡輪|碼頭|駅|站$|역$/iu;
const core=s=>norm(s.replace(latin,' ').replace(cjk,' ')).replace(/ (?=\p{Script=Han})/gu,'');
const apart=(a,b)=>Math.hypot((a[0]-b[0])*111195,(a[1]-b[1])*111195*Math.cos(a[0]*Math.PI/180));
export const asksStation=q=>asks.test(q)&&core(q).length>1;
// `inCity` splits "Union Station Los Angeles" into the name and the town: then it's the one in that town.
export async function findStations(q,at,inCity){
 if(!asksStation(q))return [];
 const [plain,named]=await Promise.all([find(q,at),inCity?inCity(q).catch(()=>null):null]);
 if(plain.some(p=>!p.match&&p.whole))return plain;
 let there=[];if(named&&asksStation(named.rest))there=(await find(named.rest,named.town.xy)).filter(p=>!p.match&&apart(p.xy,named.town.xy)<60000);
 // A smaller town isn't in that list: drop the last words and keep the stations that really are near a town called that.
 const w=q.trim().split(/[\s,]+/);for(let n=1;inCity&&!there.length&&n<4&&n<w.length;n++){const rest=w.slice(0,-n).join(' ');if(asksStation(rest))there=(await find(rest,at,norm(w.slice(-n).join(' ')))).filter(p=>!p.match);}
 for(const p of there)p.sure=true;
 return [...there,...plain.filter(p=>there.every(t=>apart(t.xy,p.xy)>700))].slice(0,4);
}
async function find(q,at,town=''){
 const whole=norm(q).replaceAll(' ',''),base=core(q),ferry=/ferr(?:y|ies)|渡輪|碼頭/iu.test(q),fast=/high[ -]speed|\bt?hsr\b|高鐵/iu.test(q),han=/\p{Script=Han}/u.test(q),out=[];
 const files=new Set((await Promise.all([moreFiles('st',q),moreFiles('st',base)])).flat());
 for(const f of files)for(let i=0;i<f.size;i++){
  const type=f.kinds[f.kind[i]],boat=type==='Ferry terminal';if(boat!==ferry)continue;
  let score=Infinity;for(const n of [f.names[i],f.english[i]])if(n){const k=norm(n),b=core(n);score=Math.min(score,k.replaceAll(' ','')===whole?0:b===base?.2:(b+' ').startsWith(base+' ')||han&&b.startsWith(base)?1:(' '+b).endsWith(' '+base)?(b.split(' ').length-base.split(' ').length<3?.6:1.2):boat&&(' '+b+' ').includes(' '+base+' ')?1.2:Infinity);}// "New York Penn", "London King's Cross"
  if(score===Infinity||fast&&type!=='High-speed rail station')continue;
  if(town&&score>=1)continue;const xy=[f.lat[i],f.lon[i]];out.push({name:f.names[i],en:f.english[i],type,xy,score,far:apart(xy,at),langs:+f.street?.[i]||0,other:!fast&&/高鐵|\bHSR\b/i.test(f.names[i]+' '+f.english[i])});
 }
 if(town){const at=await Promise.all(out.slice(0,60).map(p=>townAt(p.xy).catch(()=>'')));out.splice(0,out.length,...out.filter((p,i)=>at[i]&&norm(at[i].split(',')[0])===town));}
 // The exact name near you first, then well-known stations anywhere (Union Station, King's Cross in London), then parts of names near you.
 const step=p=>p.score<1?0:1,near=p=>p.far<100000,big={'High-speed rail station':0,'Train station':1,'Metro station':2,'Ferry terminal':1},worth=p=>(p.other?-20:0)+(near(p)?step(p)?10:100:Math.min(p.langs,30)*1.5+(p.score===0?12:p.score===.6?-2:0)-step(p)*6-Math.min(10,p.far/1e6));// "台中車站" is the one in town, not the high-speed stop outside it.
 out.sort((a,b)=>worth(b)-worth(a)||a.far-b.far);
 // The railway comes before the metro stop below it.
 out.forEach((p,i)=>{const j=out.findIndex(o=>step(o)===step(p)&&apart(o.xy,p.xy)<1500);if(j<i&&!p.other&&big[p.type]<big[out[j].type]){out.splice(i,1);out.splice(j,0,p);}});
 const kept=[];for(const p of out){if(kept.some(k=>apart(k.xy,p.xy)<700))continue;kept.push(p);if(kept.length===4)break;}
 // With one near you, a namesake far away is only an extra: Alameda in the Bay, not in Cuba.
 const sure=(p,i)=>p.score<1&&!(i&&near(kept[0])&&!near(p))||!i&&near(p);
 return Promise.all(kept.map(async(p,i)=>{
  const known=near(p)||p.langs>=4,show=!han&&p.en?p.en:p.name,named=/station|terminal|ferry|bahnhof|hbf|gare|estaci|stazione|pier|dock|landing|站|駅|역|碼頭/iu.test(show),label=named?show:/\p{Script=Han}/u.test(show)?(p.type==='Ferry terminal'?show:/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(p.name)?show+'駅':show+'車站'):p.type==='Ferry terminal'?show+' Ferry Terminal':show+' Station';
  const town=await townAt(p.xy).catch(()=>''),other=show===p.name?p.en:p.name;
  return {label,english:other||undefined,sub:[other&&core(other)!==core(show)?other:'',p.type,town&&'near '+town].filter(Boolean).join(' · '),xy:p.xy,kind:'pin',type:p.type,match:sure(p,i)?0:1,whole:p.score<.5,sure:sure(p,i)&&known,cost:-1,world:true,station:true,base:core(show)};
 }));
}
// The other name of a station at this spot: Wanhua for 萬華.
export async function otherName(name,xy){
 const k=core(name);let best='',far=1500;for(const f of await moreFiles('st',k))for(let i=0;i<f.size;i++)if(f.english[i]&&f.kinds[f.kind[i]]!=='High-speed rail station'&&core(f.names[i])===k){const m=apart([f.lat[i],f.lon[i]],xy);if(m<far){far=m;best=f.english[i];}}return best;
}
// A shop or a stray pin that only borrows the station's name isn't the station.
export const poses=(p,stations)=>p.kind==='venue'&&/^(?:Train|Metro|Subway|Light rail|High-speed rail) station$|^Travel and transportation$/.test(p.type)&&stations.some(s=>!s.match)||!p.station&&p.kind!=='rail'&&/station$/i.test(p.type||'')&&stations.some(s=>!s.match&&![p.label,p.english].some(n=>n&&core(n).includes(s.base)))||!p.station&&p.kind!=='rail'&&!p.waypoint&&stations.some(s=>!s.match&&[p.label,p.english].some(n=>n&&(norm(n)===norm(s.label)||core(n)===s.base&&asks.test(n))));
// "Taipei 101 MRT Station" on a pin at Taipei Main, "Gare du Nord" 14 km out of town: a listing that says it's a
// station, where that station isn't. Left alone when the name is a street's (New York has four at 28th Street) or when
// the only station by that name is so far away that it may be another one.
const isStation=/^(?:Train|Metro|Subway|Light rail|High-speed rail) station$/,saysStation=/\b(?:mrt|metro|subway|railway|train|tube|underground|bart|caltrain)\s+station$|捷運\S*站$|(?:火車|高鐵|車)站$|駅$/iu,street=/\d(?:st|nd|rd|th)\b|(?:street|avenue|ave|road|boulevard|blvd|st)$|stra(?:ss|ß)e$/i;
const claims=p=>{
 if(p.kind!=='venue')return [];const names=[p.label,p.english].filter(Boolean).map(n=>n.split(/[,(]/)[0].trim());
 if(!isStation.test(p.type)&&!(/^place$|travel|transport|landmark|histor/i.test(p.type||'')&&names.some(n=>saysStation.test(n))))return [];
 return [...new Set(names.map(n=>core(n.replace(/ヶ/g,'ケ'))))].filter(n=>n.length>(/\p{Script=Han}/u.test(n)?1:3)&&!street.test(n));
};
const spots=new Map();
function spotsOf(name){
 if(!spots.has(name))spots.set(name,moreFiles('st',name).then(files=>{const out=[],long=name.includes(' ');for(const f of files)for(let i=0;i<f.size;i++){if(f.kinds[f.kind[i]]==='Ferry terminal')continue;for(const n of [f.names[i],f.english[i]]){if(!n)continue;const k=core(n.replace(/ヶ/g,'ケ'));if(k===name||long&&k.startsWith(name+' ')){out.push([f.lat[i],f.lon[i]]);break;}}}return out;}).catch(()=>{spots.delete(name);return [];}));
 return spots.get(name);
}
export async function withoutFalseStations(list,wait=900){
 const asked=(list||[]).map(p=>[p,claims(p)]).filter(([,n])=>n.length).slice(0,20);if(!asked.length)return list;const wrong=new Set();
 await Promise.race([Promise.all(asked.map(async([p,names])=>{const far=(await Promise.all(names.map(spotsOf))).flat().map(xy=>apart(xy,p.xy));if(far.length&&Math.min(...far)>1500&&Math.min(...far)<30000)wrong.add(p);})),new Promise(done=>setTimeout(done,wait))]);
 return wrong.size?list.filter(p=>!wrong.has(p)):list;
}
