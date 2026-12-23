const n=(tag,text,cls)=>{let x=document.createElement(tag);if(text)x.textContent=text;if(cls)x.className=cls;return x};
const b=(label,action,cls)=>{const x=n('button',label,cls);x.type='button';x.onclick=action;return x};
const cache=new Map();
const norm=s=>String(s??'').normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').replace(/['’]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').replace(/\b(st|rd|ave|blvd)\b/g,x=>({st:'street',rd:'road',ave:'avenue',blvd:'boulevard'})[x]).trim();
function get(city){if(!cache.has(city))cache.set(city,fetch(`/poi-${city}.bin?v=10`).then(r=>{if(!r.ok||!r.body)throw Error();return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()}).then(data=>({...data,places:data.places.map(row=>({row,keys:[row[0],...row[5].split(' | ')].filter(Boolean).map(norm)})),junctions:data.junctions.map(row=>({row,keys:row[2].map(norm)}))})).catch(e=>{cache.delete(city);throw e}));return cache.get(city);}
const match=(x,q)=>x===q?0:x.startsWith(q)?1:x.includes(q)?2:q.split(' ').every(k=>x.split(' ').some(v=>v.startsWith(k)))?3:Infinity;
const meters=(a,b,c,d)=>Math.hypot((a-c)*111195,(b-d)*111195*Math.cos(a*Math.PI/180));
function junctionAt(items,lat,lon){let best=null,min=155;for(const {row:[a,b,roads]} of items){const m=meters(lat,lon,a,b);if(m<min){min=m;best=roads.slice(0,2).join(' & ');}}return best;}
export async function places(city,raw,addressSearch){
 const key=norm(raw);if(key.length<2)return [];
 const [data,addr]=await Promise.all([get(city),addressSearch?addressSearch(city,raw).catch(()=>[]):[]]);
 const found=data.places.flatMap(({row,keys})=>{const [label,address,lat,lon,kind,,ref]=row,score=Math.min(...keys.map(v=>match(v,key)));return score<Infinity?[{label,address,lat,lon,kind,ref,score}]:[]});
 const q=raw.toLowerCase().replace(/\bintersection\b|\bcross streets?\b/g,'').split(/\s+and\s+|\s*&\s*|\s*\/\s*|\s+at\s+/).map(norm).filter(Boolean);
 if(q.length===2&&q.every(v=>v.length>=2)){for(const {row:[lat,lon,names],keys} of data.junctions){for(let i=0;i<keys.length;i++)for(let j=i+1;j<keys.length;j++){const s=Math.min(match(keys[i],q[0])+match(keys[j],q[1]),match(keys[j],q[0])+match(keys[i],q[1]));if(Number.isFinite(s))found.push({label:names[i]+' & '+names[j],lat,lon,score:s-.3,kind:'intersection'});}}}
 for(const x of addr)found.push({...x,address:x.label,score:x.score-.15,kind:'address'});
 found.sort((a,b)=>a.score-b.score||Number(!b.address)-Number(!a.address)||a.label.length-b.label.length||a.label.localeCompare(b.label));
 const seen=[];for(const x of found){if(seen.some(y=>norm(y.label)===norm(x.label)&&meters(y.lat,y.lon,x.lat,x.lon)<110))continue;x.cross=x.kind==='intersection'?null:junctionAt(data.junctions,x.lat,x.lon);seen.push(x);if(seen.length>=6)break;}return seen;
}
export function placeCaption(x){return [x.address&&x.address!==x.label?x.address:null,x.cross?'Near '+x.cross:null].filter(Boolean).join(' · ')|| (x.kind==='intersection'?'Mapped intersection':x.kind==='address'?'Street address':'Address or cross streets not listed');}
let activeMic,dictationLanguage='en-US';
export function bindMic(input,group,city){
 const status=n('small',null,'voice-state');status.setAttribute('role','status');const R=globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition;
 const mic=b(null,start,'inline-mic');mic.setAttribute('aria-label','Dictate '+(input.dataset.voiceLabel||'place search'));mic.title='Dictate. The browser may process speech online.';mic.setAttribute('aria-pressed','false');
 const image=document.createElementNS('http://www.w3.org/2000/svg','svg');image.setAttribute('viewBox','0 0 24 24');image.setAttribute('aria-hidden','true');const path=document.createElementNS(image.namespaceURI,'path');path.setAttribute('d','M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Zm-6-3a6 6 0 0 0 12 0m-6 6v4m-3 0h6');image.append(path);mic.append(image);
 const lang=n('select',null,'dictation-language');lang.setAttribute('aria-label','Dictation language');for(const [k,v] of [['en-US','English'],['zh-TW','Mandarin']]){const o=n('option',v);o.value=k;lang.append(o);}lang.value=dictationLanguage;lang.onchange=()=>{dictationLanguage=lang.value;};
 const info=n('span','Voice may be processed online.','voice-note');group.append(mic);group.after(status);if(group.classList.contains('map-search-bar')){const meta=n('div',null,'voice-meta');meta.append(lang,info);status.before(meta);}else{status.textContent='';}
 let rec,timer;
 function clear(focus=false){clearTimeout(timer);mic.setAttribute('aria-pressed','false');rec=null;if(activeMic===abort)activeMic=null;if(focus&&input.isConnected)input.focus();}
 function abort(){const x=rec;clear();try{x?.abort();}catch{}}
 input.addEventListener('input',()=>{if(rec)abort();});
 function start(){
  if(rec){abort();status.textContent='Dictation stopped.';return;}
  if(!R||!window.isSecureContext){status.textContent='Dictation is not supported in this browser. You can still type.';input.focus();return;}
  if(activeMic)activeMic();try{const x=new R();rec=x;activeMic=abort;x.lang=dictationLanguage;x.interimResults=false;x.continuous=false;mic.setAttribute('aria-pressed','true');status.textContent='Starting dictation. Your browser may process audio online.';
   x.onstart=()=>{if(rec===x)status.textContent='Listening…';};x.onresult=e=>{if(rec!==x||!input.isConnected)return;const text=String(e.results?.[0]?.[0]?.transcript??'').trim().slice(0,160);clear();if(!text){status.textContent='Nothing was recognized. Try again or type.';return;}input.value=text;input.dispatchEvent(new Event('input',{bubbles:true}));status.textContent='Review the match below.';};
   x.onerror=e=>{if(rec!==x)return;clear();status.textContent=e.error==='not-allowed'||e.error==='service-not-allowed'?'Microphone or voice service not available. You can still type.':'Dictation could not hear a place. Try again or type.';}; x.onend=()=>{if(rec===x){clear();status.textContent='No voice result. Try again or type.';}};
   timer=setTimeout(()=>{if(rec===x){abort();status.textContent='Dictation timed out. Try again or type.';}},11000);x.start();
  }catch{clear();status.textContent='Dictation is unavailable. You can still type.';}
 }
 return {abort};
}
export function stopDictation(){activeMic?.();}
export function bindRich(input,out,city,select,addressSearch){let seq=0,timer;const reset=()=>{++seq;clearTimeout(timer);out.replaceChildren()};
 input.addEventListener('input',()=>{reset();const raw=input.value.trim(),id=seq;if(raw.length<2)return;timer=setTimeout(async()=>{try{const found=await places(city,raw,addressSearch);if(seq!==id||!out.isConnected)return;out.replaceChildren();for(const p of found){const btn=b(null,()=>{reset();select(p);},'place-result');btn.append(n('strong',p.label),n('small',placeCaption(p)));out.append(btn);}if(!found.length)out.append(n('p','No place in this index. Try a street address, intersection, or pin the map.','note'));}catch{if(seq===id&&out.isConnected)out.replaceChildren(n('p','Place search is unavailable. You can still use stops or the map.','note'));}},130);});
 input.addEventListener('keydown',e=>{if(e.key==='Escape')reset();if(e.key==='Enter'&&out.querySelector('button')){e.preventDefault();out.querySelector('button').click();}if(e.key==='ArrowDown'&&out.querySelector('button')){e.preventDefault();out.querySelector('button').focus();}});return reset;
}
export function richField(input,out,city,onPick,addressSearch){const group=n('div',null,'inline-search-group');input.before(group);group.append(input);const mic=bindMic(input,group,city);const clear=bindRich(input,out,city,onPick,addressSearch);return ()=>{clear();mic.abort();};}
export function mapSearch(city,onPick,addressSearch){const wrap=n('section',null,'map-search'), label=n('label','Search this map'),group=n('div',null,'inline-search-group map-search-bar'),i=n('input'),list=n('div',null,'map-search-matches'),sel=n('div',null,'map-selection');label.htmlFor=`map-search-${city}`;i.id=label.htmlFor;i.type='search';i.autocomplete='off';i.placeholder='Place, address, junction';i.maxLength=160;i.dataset.voiceLabel='map search';list.setAttribute('aria-live','polite');group.append(i);wrap.append(label,group,list,sel);i.setAttribute('aria-controls',`map-suggestions-${city}`);list.id=`map-suggestions-${city}`;bindMic(i,group,city);const clear=bindRich(i,list,city,p=>{i.value=p.label;wrap.querySelector('.voice-state').textContent='';onPick(p);},addressSearch);return {element:wrap,dismiss:clear,selected(p){sel.replaceChildren(n('strong',p.label),n('small',placeCaption(p)));},clear(){i.value='';sel.replaceChildren();clear();}};}
export const modes={tp:{bus:'Bus',mixed:'Mixed',metro:'MRT',train:'Train',hsr:'High-speed train'},sf:{bus:'Bus',mixed:'Mixed',metro:'Metro / BART',train:'Train',hsr:'High-speed train'},tc:{bus:'Bus',mixed:'Mixed',metro:'MRT',train:'Train',hsr:'High-speed train'}};
export const modeSet=city=>new Set(city==='tc'?[]:['bus','mixed','metro']);
const outside={tp:{train:['Official Taiwan Railway','https://www.railway.gov.tw/tra-tip-web/tip?lang=EN_US'],hsr:['Official Taiwan High Speed Rail','https://en.thsrc.com.tw/']},tc:{bus:['Official Taichung buses','https://citybus.taichung.gov.tw/cms/en/'],metro:['Official Taichung MRT','https://www.tmrt.com.tw/eng/'],train:['Official Taiwan Railway','https://www.railway.gov.tw/tra-tip-web/tip?lang=EN_US'],hsr:['Official Taiwan High Speed Rail','https://en.thsrc.com.tw/']},sf:{train:['Official Caltrain','https://www.caltrain.com/']}};
export function modePanel(city,state,onChange){const wrap=n('fieldset',null,'mode-filter'), row=n('div',null,'mode-buttons');wrap.append(n('legend','Transportation modes'),row);const available=modeSet(city);for(const [key,label] of Object.entries(modes[city])){const item=n('label',null,'mode-choice'), check=n('input');check.type='checkbox';check.checked=state.has(key);check.disabled=!available.has(key);check.onchange=()=>{if(check.checked)state.add(key);else state.delete(key);onChange();};item.append(check,n('span',label));row.append(item);}
 const out=n('p',city==='tc'?'No in-app trip planner for Taichung yet. Open an official site below.':city==='sf'?'Mixed = bus + rail. Caltrain and high-speed rail aren’t routed here.':'Mixed = bus + MRT. TRA and high-speed rail aren’t routed here.','note');wrap.append(out);const refs=n('div',null,'mode-operator-links');for(const [label,url] of Object.values(outside[city])){const a=n('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';refs.append(a);}wrap.append(refs);return wrap;}
export const sfLegType=l=>Number(l.mode)===3?'bus':'metro';
export const sfRouteMode=r=>new Set(r.legs.map(sfLegType)).size>1?'mixed':sfLegType(r.legs[0]);
export function routeMetrics(walk,stops,changes){const line=n('div',null,'route-summary-strip');for(const s of [`~${Math.ceil(walk)} min walking`,Number.isFinite(stops)?`${stops} ${stops===1?'stop':'stops'} ridden`:'Stops not counted',`${changes} ${changes===1?'transfer':'transfers'}`])line.append(n('span',s));return line;}
