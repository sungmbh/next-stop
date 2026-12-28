// Turns the calendar into the CES day list. Everything is read and kept on this device; nothing about it is in this file.
const SOCIAL=/party|mixer|happy hour|drinks|dinner|breakfast|social|night|reception|after ?(hours|party|dark)|tailgate|rodeo|lounge|forum|summit|showcase|launch|investor|meet-?up|pitch|experience|club|unplugged|gathering/i;
// Addresses that belong to a sign-up service, not to a person you're meeting.
const SYSTEM=/^(calendar|invit|events?@|no-?reply|response|notifications?|rsvp|info@|hello@)|calendar-(invite|response)|@(lu\.ma|luma\.com|partiful\.com|eventbrite\.com|splashthat\.com)|calendar\.google\.com$/i;
const ONLINE=/teams|zoom|google meet|meet\.google|https?:/i;
const VEGAS=[36.115,-115.17],AIRPORT=[36.0840,-115.1537];
export const isMeeting=(title,where='')=>!SOCIAL.test(title)&&(/\bmeeting\b|\bmeet\b|<>|\sx\s|face to face|\bsync\b|\b(lunch|coffee) with\b|\band \S+ at CES\b/i.test(title)||/\b(meeting room|room \d|booth|suite)\b/i.test(where));
// A meeting is one with people in it, or one that reads like it. Parties and show events are the rest.
export function kindOf(e){
 if(/^LAS ?[-–→] ?[A-Z]{3}\b/.test(e.title))return 'flight';if(/keynote|tech world/i.test(e.title))return 'keynote';
 const people=(e.people||[]).filter(a=>!SYSTEM.test(a)).length;return people>0&&people<=12||isMeeting(e.title,e.where)?'meeting':'party';
}
// Company sites of the people in an event, for their logos. Mail services and sign-up sites aren't companies.
const NOT_COMPANY=/(^|\.)(gmail|googlemail|hotmail|outlook|yahoo|icloud|google|lu\.ma|luma|eventbrite|partiful|splashthat)(\.|$)|^lu\.ma$/;
export function domainsOf(e,own=''){
 const root=d=>{const p=d.toLowerCase().split('.');return p.slice(p.length>2&&/^(co|com|org|net)$/.test(p.at(-2))?-3:-2).join('.');};
 const mine=own.split('@')[1];return [...new Set([...(e.people||[]),e.host||''].map(a=>a.split('@')[1]).filter(Boolean).map(root))].filter(d=>d!==mine&&!NOT_COMPANY.test(d)).slice(0,3);
}
export const fixed=x=>x.kind?x.kind!=='party':x.meet??isMeeting(x.title,x.sub);
export async function syncCes({calendar,ces,data,meters,locate,store,own=''}){
 const got=await calendar.range(ces.vegasMoment('2027-01-04',0),ces.vegasMoment('2027-01-09',0));if(got===null)return null;
 const spot=async(e,w,kind)=>{
  if(kind==='flight')return {xy:AIRPORT};if(/^las vegas(, ?nv)?( \d{5})?(, ?(usa|united states))?$/i.test(w))return data.placeIn(e.title);
  let p=(w&&data.placeIn(w))||data.placeIn(e.title);if(!p&&w&&(/las vegas|nevada|\bNV\b|paradise/i.test(w)||!w.includes(',')))p=await locate(w).catch(()=>null);return p&&meters(VEGAS,p.xy)<30000?p:null;};
 const gone=new Set(store.get('ces.gone')||[]),open=got.map(e=>({...e,kind:kindOf(e),w:ONLINE.test(e.where)?'':e.where.trim()})).filter(e=>!gone.has(e.title+'|'+e.at)&&(e.where||e.kind!=='party'||data.placeIn(e.title)));
 const found=await Promise.all(open.map(e=>spot(e,e.w,e.kind))),cal=[],miss=[];
 open.forEach((e,i)=>{const x={title:e.title,sub:e.where.replace(/\s+/g,' ').slice(0,90),at:e.at,end:e.end,kind:e.kind,meet:e.kind!=='party',link:e.link||'',doms:domainsOf(e,own),...(e.kind==='party'?{}:{who:(e.who||[]).filter(w=>!SYSTEM.test(w.email)).slice(0,20).map(w=>(w.name||w.email)+(w.optional?' (optional)':''))})};
  if(found[i])cal.push({...x,xy:found[i].xy,id:'c'+e.at+'.'+i,cal:true});else if(!ONLINE.test(e.where)||e.kind!=='party'&&e.w)miss.push(x);});
 const manual=(store.get('ces.day')||[]).filter(x=>!x.cal&&!/^c\d/.test(x.id)&&!cal.some(c=>c.title===x.title&&c.at===x.at));
 store.put('ces.day',[...manual,...cal].sort((a,b)=>a.at-b.at).slice(0,150));store.put('ces.miss',miss.slice(0,60));store.put('ces.synced',Date.now());
 return {on:cal.length,off:miss.length};
}
export const said=r=>r===null?'Google needs a quick sign-in again':r.on+r.off?'Updated from your calendar: '+r.on+' on the map'+(r.off?', '+r.off+' without a place':''):'No events with an address during the show';
