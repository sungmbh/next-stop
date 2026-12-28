// Reads your next event from Google Calendar. It talks straight from this device to Google:
// there's no server in between, and it can only read events on calendars you own.
export const CLIENT_ID='525699953419-896nugh29p0rfuc45oc4cp37188nk2ku.apps.googleusercontent.com';
const SCOPE='https://www.googleapis.com/auth/calendar.events.owned.readonly',KEY='nextstop.gcal',WAIT='nextstop.gcal.wait',TRIED='nextstop.gcal.tried';
const read=k=>{try{return JSON.parse(localStorage.getItem(k));}catch{return null;}},write=(k,v)=>{try{v===null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v));return true;}catch{return false;}};
const ready=id=>/^[\w-]+\.apps\.googleusercontent\.com$/.test(id);
export const available=(id=CLIENT_ID)=>ready(id);
export const connected=()=>!!read(KEY);
export const signedIn=()=>{const s=read(KEY);return !!s?.token&&s.exp>Date.now()+30000;};
export function signIn(id=CLIENT_ID,silent=false){
 const state=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('');if(!ready(id)||!write(WAIT,{state,at:Date.now(),silent}))return false;
 const q=new URLSearchParams({client_id:id,redirect_uri:location.origin+'/',response_type:'token',scope:SCOPE,state}),hint=read(KEY)?.hint;if(hint)q.set('login_hint',hint);
 if(silent)q.set('prompt','none');
 location[silent?'replace':'assign']('https://accounts.google.com/o/oauth2/v2/auth?'+q);return true;
}
// Google's pass for a web app lasts about an hour. While this browser is still signed in to Google, a quick trip there and
// back renews it with nothing to tap. If Google wants a tap after all, we ask, and don't try again for a while.
export const canRenew=(now=Date.now())=>{const s=read(KEY);return !!s?.hint&&!signedIn()&&!(now-s.ask<216e5)&&!(now-(read(TRIED)||0)<6e5);};
export const renew=()=>canRenew()&&write(TRIED,Date.now())&&signIn(CLIENT_ID,true);
// Handles the return from Google. Only an answer to a sign-in started here is accepted.
export function finishSignIn(hash){
 const p=new URLSearchParams(hash.replace(/^#/,''));if(!p.has('state')||!(p.has('access_token')||p.has('error')))return null;
 const wait=read(WAIT);write(WAIT,null);if(!wait||wait.state!==p.get('state')||Date.now()-wait.at>18e5)return 'expired';
 const no=p.has('error')?p.get('error')==='access_denied'?'denied':'failed':(p.get('scope')||'').split(' ').includes(SCOPE)?null:'denied';
 if(no){if(wait.silent){write(KEY,{...read(KEY),ask:Date.now()});return 'quiet';}return no;}
 const life=Number(p.get('expires_in'));return write(KEY,{token:p.get('access_token'),exp:Date.now()+(life>0?life:3000)*1000,hint:read(KEY)?.hint||null})?wait.silent?'quiet':'ok':'failed';
}
export const account=()=>read(KEY)?.hint||'';
export const signOut=()=>{write(KEY,null);write(WAIT,null);write(TRIED,null);};
const HOURS=12;
export async function loadEvents(now=Date.now(),until=now+HOURS*36e5){
 const s=read(KEY);if(!signedIn())return null;
 const q=new URLSearchParams({timeMin:new Date(now).toISOString(),timeMax:new Date(until).toISOString(),singleEvents:'true',orderBy:'startTime',maxResults:'250',fields:'summary,items(id,status,summary,location,description,organizer(email),start,end,attendees(email,displayName,optional,self,resource,responseStatus))'});
 const r=await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events?'+q,{headers:{Authorization:'Bearer '+s.token},cache:'no-store',referrerPolicy:'no-referrer'});
 if(r.status===401){write(KEY,{hint:s.hint});return null;}if(!r.ok)throw Error('Calendar '+r.status);
 const d=await r.json();if(/^\S+@\S+$/.test(d.summary||'')&&d.summary!==s.hint&&connected())write(KEY,{...s,hint:d.summary});
 return (d.items||[]).filter(e=>e.status!=='cancelled'&&e.start?.dateTime&&!(e.attendees||[]).some(a=>a.self&&a.responseStatus==='declined')).map(e=>({title:(e.summary||'Calendar event').slice(0,80),where:(e.location||'').trim(),at:Date.parse(e.start.dateTime),end:Date.parse(e.end?.dateTime||e.start.dateTime),people:(e.attendees||[]).filter(a=>!a.self&&!a.resource&&a.email).map(a=>a.email),who:(e.attendees||[]).filter(a=>!a.self&&!a.resource&&a.email).map(a=>({email:a.email,name:a.displayName||'',optional:!!a.optional})),host:e.organizer?.email||'',link:(e.description||'').match(/https:\/\/(?:www\.)?(?:luma\.com|lu\.ma|eventbrite\.com|partiful\.com)\/[\w\-\/.]+/i)?.[0]||''}));
}
// Starting within the hour comes first, then one that's on now, then the next one later on.
export function nextEvent(events,now=Date.now()){
 const open=(events||[]).filter(e=>e.where&&(e.end>now||e.at>now)),up=open.filter(e=>e.at>now).sort((a,b)=>a.at-b.at),on=open.filter(e=>e.at<=now).sort((a,b)=>b.at-a.at);
 return up[0]&&up[0].at-now<=36e5?up[0]:on[0]||up[0]||null;
}
// For the search screen: the best suggestion first, then what follows. Events without an address only count when they're close.
export function upNext(events,now=Date.now()){
 const first=nextEvent(events,now),rest=(events||[]).filter(e=>e!==first&&(e.where?e.at>now:e.at>now-6e5&&e.at-now<=54e5)).sort((a,b)=>a.at-b.at);return first?[first,...rest]:rest;
}
