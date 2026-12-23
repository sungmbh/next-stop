// Spoken directions, using the voice built into the phone. Nothing is sent anywhere by this app.
const synth=globalThis.speechSynthesis;let voice=null;
const pick=()=>{const all=synth?.getVoices?.()||[],en=all.filter(v=>/^en/i.test(v.lang));voice=en.find(v=>v.default&&v.localService)||en.find(v=>/US/i.test(v.lang)&&v.localService)||en.find(v=>v.localService)||en[0]||null;};
if(synth){pick();synth.addEventListener?.('voiceschanged',pick);}
export const canSpeak=()=>!!synth&&typeof SpeechSynthesisUtterance==='function';
const cjk='\\u3040-\\u30ff\\u3400-\\u9fff\\uac00-\\ud7af',local=new RegExp(' (?:along|onto) [^.]*?['+cjk+'][^.]*?(?=,? on your|,? at the|[.]|$)','g'),left=new RegExp('['+cjk+']+','g');
// Written directions, turned into words an English voice can say.
export function spoken(t){
 return t.replace(local,'').replace(/(Section \d+), ([A-Z][^,.]*?)(?= at the| now|[,.]|$)/g,'$2 $1').replace(left,' ').replace(/\bRd\b\.?/g,'Road').replace(/\bSt\b(?!\.? [A-Z])\.?/g,'Street').replace(/\bSta\b\.?/g,'Station').replace(/\bBldg\b\.?/g,'Building').replace(/\bAve\b\.?/g,'Avenue').replace(/\bBlvd\b\.?/g,'Boulevard').replace(/\bLn\b\.?/g,'Lane').replace(/\bSec\b\.?/g,'Section')
  .replace(/(\d(?:[\d.]*)) km\b/g,(_,n)=>n+(n==='1'||n==='1.0'?' kilometer':' kilometers')).replace(/(\d+) m\b/g,'$1 meters').replace(/(\d+) min\b/g,(_,n)=>n+(n==='1'?' minute':' minutes')).replace(/(\d+) hr\b/g,(_,n)=>n+(n==='1'?' hour':' hours')).replace(/\s+([,.])/g,'$1').replace(/\s+/g,' ').trim();
}
export function say(text,cut=false){if(!canSpeak())return;const t=spoken(text);if(!t)return;if(cut)synth.cancel();const u=new SpeechSynthesisUtterance(t);u.lang=voice?.lang||'en-US';if(voice)u.voice=voice;u.rate=1;synth.speak(u);}
export const hush=()=>synth?.cancel();
// When to speak, in meters before a turn: a heads-up, then the turn itself.
const ahead={walk:[45,14],bike:[130,30],car:[450,70]};
const rounded=m=>m<1000?Math.max(10,Math.round(m/(m<100?10:50))*(m<100?10:50))+' m':(m/1000).toFixed(1).replace(/\.0$/,'')+' km';
// What to say now, or null. g.told remembers what was already said on this path.
export function cue(g,{goal,arrived,summary}){
 const w=g.way,p=g.at;if(!w)return null;
 if(g.toldWay!==w){const again=!!g.toldWay;g.toldWay=w;g.told=new Set();const s=w.steps[0];return (again?'New route. ':'')+summary+'. '+(s?s.text+'.':'');}
 if(!p)return null;const once=(k,t)=>g.told.has(k)?null:(g.told.add(k),t);
 if(p.left<(g.mode==='car'?35:g.mode==='bike'?28:22))return once('end',arrived);
 // Carrying straight on isn't worth saying; the next real action is.
 const act=s=>s.icon!=='ahead'||/^Turn/.test(s.text),[far,near]=ahead[g.mode||'walk'],k=p.step;let n=k+1;while(n<w.steps.length&&!act(w.steps[n]))n++;const next=w.steps[n],now=w.steps[k];
 if(k&&now&&act(now)&&!g.told.has('near'+k)&&p.done-now.from<near+15)return once('near'+k,now.text+'.');
 if(next){
  const d=next.from-p.done;
  if(d<=near){g.told.add('far'+n);return once('near'+n,next.text+' now.');}
  if(d<=far&&d>near*1.6)return once('far'+n,'In '+rounded(d)+', '+next.text[0].toLowerCase()+next.text.slice(1)+'.');
  return null;
 }
 return p.left<=far*1.2?once('ahead',goal+' in '+rounded(p.left)+'.'):null;
}
