const tz='America/Los_Angeles';const part=new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
const weekdays=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
const parse=t=>Object.fromEntries(part.formatToParts(new Date(t*1000)).map(x=>[x.type,Number(x.value)]));
const epoch=(y,m,d,h=0,mm=0,ss=0)=>Date.UTC(y,m-1,d,h,mm,ss)/1000;
const key=d=>String(d.getUTCFullYear())+String(d.getUTCMonth()+1).padStart(2,'0')+String(d.getUTCDate()).padStart(2,'0');
export function serviceDays(t){const a=parse(t);return [-1,0,1].map(off=>{const d=new Date((epoch(a.year,a.month,a.day)+off*86400)*1000),y=d.getUTCFullYear(),m=d.getUTCMonth()+1,j=d.getUTCDate();const noon=epoch(y,m,j,12),local=parse(noon),adjust=noon-epoch(local.year,local.month,local.day,local.hour,local.minute,local.second);return {date:key(d),weekday:weekdays[d.getUTCDay()],base:noon+adjust-43200};});}
export function runs(index,id,d){const ex=index.exceptions?.[id]?.[d.date];if(ex!==undefined)return ex===1;const row=index.calendar?.[id];return Boolean(row&&row[1]<=d.date&&row[2]>=d.date&&row[0][d.weekday]);}
export function timetableFeed(index,now){const entries=[], days=serviceDays(now);
 for(const [id,[p,service,seq,first,offset]] of Object.entries(index.tripIndex)){
  if(!Number.isFinite(first)||!offset)continue; const pat=index.patterns[p]; if(!pat)continue;
  for(const d of days){const start=d.base+first;if(start>now+5400||start+Math.max(offset.at(-1)??0,offset.at(-2)??0)<now||!runs(index,service,d))continue;
   const events=[];for(let i=0;i<seq.length;i++){const ar=offset[i*2],dep=offset[i*2+1];if(ar===null&&dep===null)continue;events.push({stop:pat[3][i][0],seq:seq[i],arrival:ar===null?null:start+ar,departure:dep===null?null:start+dep});}
   if(events.length>1)entries.push({id,route:pat[0],day:d.date,events});
  }
 }
 return {snapshot:now,entries};
}
