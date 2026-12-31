// The app's language. Every screen is written in English. This file swaps in the translation the moment
// text appears, so the rest of the app doesn't need to know about languages.
// Phrases live in lang-*.mjs: {"English with {0}":"Translation with {0}"}. What has no translation stays in English.
const KEY='nextstop.lang';
export const languages={en:'English','zh-TW':'繁體中文','zh-CN':'简体中文',de:'Deutsch',ko:'한국어'};
const packs={'zh-TW':'./lang-zh-tw.mjs?v=148','zh-CN':'./lang-zh-cn.mjs?v=148',de:'./lang-de.mjs?v=148',ko:'./lang-ko.mjs?v=148'};
export function guess(list){
 for(const l of list||[]){const s=String(l).toLowerCase();if(s.startsWith('en'))return 'en';if(s.startsWith('de'))return 'de';if(s.startsWith('ko'))return 'ko';if(s.startsWith('zh')||s.startsWith('yue'))return /hans|-cn|-sg/.test(s)||s==='zh'?'zh-CN':'zh-TW';}
 return 'en';
}
let picked=null;try{picked=JSON.parse(globalThis.localStorage?.getItem(KEY)??'null');}catch{}
export let lang=Object.hasOwn(languages,picked)?picked:guess(globalThis.navigator?.languages||[globalThis.navigator?.language]);
export const chosen=()=>Object.hasOwn(languages,picked)?picked:'';
export function setLanguage(l){try{if(l)localStorage.setItem(KEY,JSON.stringify(l));else localStorage.removeItem(KEY);}catch{return;}location.reload();}

// ---------- phrases ----------
let words={},names=null,rules=[];
const CLOCK='(?:(?:\\w{3}, \\w{3} \\d+, )?\\d{1,2}(?::\\d\\d)?\\s?[AP]M)',LINE='(?:[A-Z]{0,3}\\d\\S*(?: \\S+)?|[A-Z][\\w ]* Line|CES \\d|Tech Express|Monorail|Vegas Loop|YouBike|[A-Z]{1,2}|BART[^,]*|Caltrain[^,]*|HSR[^,]*|Bus \\S+)';
// Short phrases that would also match ordinary names, so their blanks only accept a time or a line.
const TYPES={'{0} from {1}':{0:'\\d[\\d.,]* ?(?:m|km|ft|mi)'},'Booths {0} to {1}':{0:'(?:CP)?\\d+',1:'(?:CP)?\\d+'},'{0} companies':{0:'\\d+'},'{0} events':{0:'\\d+'},'{0} saved stops':{0:'\\d+'},'to catch the {0} {1}':{0:CLOCK},'Leave in {0} to catch the {1} {2}':{1:CLOCK},'Take {0}':{0:LINE},'{0} at {1}':{1:CLOCK},'{0} to {1}':{0:LINE},'Bus {0} to {1}':{0:'\\S+'},'Bus {0}':{0:'\\S+'},'at {0}':{0:'(?!\\d).+'},'until {0}':{0:CLOCK},'{0} late':{0:'\\d.*'},'{0} early':{0:'\\d.*'},'{0} away':{0:'\\d.*'},'{0} walk':{0:'\\d.*'},'{0}, then {1}':{0:'[^,.]+(?:, then [^,.]+)*'},'then {0}':{0:'\\d.*'},'Taxi {0}':{0:'\\d+'},'Stop {0}':{0:'\\S+'},'Next {0}':{0:'\\d.*'},'{0} in {1} min':{0:'[^,]+'},'{0} after {1}':{1:'\\w+ \\d+'},'Exit {0}':{0:'\\S{1,3}'},'the {0}':{0:'[^,.]+'},'For {0}':{0:'\\d.*'},'In {0}':{0:'\\d.*'},'Leave {0}':{0:'(?:'+CLOCK+'|\\w{3}, .*)'},'{0} now':{0:'(?:Turn|Bear|Head|Cross|Take|turn|bear|head|cross|take) ?.*'},'Set {0}':{0:'(?:Home|Hotel|Office)'},'Search {0}':{0:'.+'},'About {0}':{0:'\\d.*'},'City · {0}':{0:'.+'}};
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),upper=s=>s&&s[0].toUpperCase()+s.slice(1),lower=s=>s&&s[0].toLowerCase()+s.slice(1);
function compile(key,to){
 const parts=key.split(/\{(\d)\}/),order=[];let re='';
 for(let i=0;i<parts.length;i++){
  if(i%2){const before=parts[i-1],after=parts[i+1],n=parts[i],own=TYPES[key]?.[n];order.push(+n);
   re+='('+(own||(/^ ?(min|hr|km|m|days|stops?|electric|ready|buses|lines)\b/.test(after)||/(booths?|CES) $/i.test(before)?'~?\\d[\\d.,– ]*':'.+?'))+')';
  }else re+=i||!/^[A-Za-z]/.test(parts[0])?esc(parts[i]):'['+parts[0][0].toUpperCase()+parts[0][0].toLowerCase()+']'+esc(parts[0].slice(1));
 }
 return {re:new RegExp('^'+re+'$'),order,to,dot:key.endsWith('.'),weight:key.replace(/\{\d\}/g,'').length};
}
export function load(pack){words=pack;rules=Object.entries(pack).filter(([k])=>/\{\d\}/.test(k)).map(([k,v])=>compile(k,v)).sort((a,b)=>b.weight-a.weight);memo.clear();}
export function loadNames(list){names=list;memo.clear();}

// ---------- times and dates ----------
const pad=n=>String(n).padStart(2,'0'),DAYS=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const day={'zh-TW':(d,m,n)=>m+'月'+n+'日 週'+'一二三四五六日'[d],'zh-CN':(d,m,n)=>m+'月'+n+'日 周'+'一二三四五六日'[d],de:(d,m,n)=>['Mo','Di','Mi','Do','Fr','Sa','So'][d]+', '+n+'. '+['Jan.','Feb.','März','Apr.','Mai','Juni','Juli','Aug.','Sept.','Okt.','Nov.','Dez.'][m-1],ko:(d,m,n)=>m+'월 '+n+'일 '+'월화수목금토일'[d]+'요일'};
const time=(h,m,p)=>{h=+h%12+(p==='PM'?12:0);if(lang==='de')return h+':'+(m||'00');if(lang==='ko')return (h<12?'오전 ':'오후 ')+(h%12||12)+(m&&m!=='00'?':'+m:'시');return pad(h)+':'+(m||'00');};
const T='(\\d{1,2})(?::(\\d\\d))?\\s?([AP]M)',span=new RegExp('\\b'+T+' ?– ?'+T,'g'),one=new RegExp('\\b'+T+'(?![A-Za-z])','g'),date=new RegExp('\\b('+DAYS.join('|')+'), ('+MONTHS.join('|')+') (\\d{1,2})\\b','g');
const local=s=>{
 s=s.replace(date,(_,d,m,n)=>day[lang](DAYS.indexOf(d),MONTHS.indexOf(m)+1,n));
 if(/[AP]M/.test(s)){const end=lang==='de'?' Uhr':'';s=s.replace(span,(_,a,b,c,d,e,f)=>time(a,b,c)+'–'+time(d,e,f)+end).replace(one,(_,a,b,c)=>time(a,b,c)+end);}
 return lang==='de'?s.replace(/(\d)\.(\d+)(?= km\b)/g,'$1,$2'):s;
};

// Chinese reads better with a space between it and Latin letters or numbers.
const tidy=s=>lang.startsWith('zh')?s.replace(/([\u3400-\u9fff])([A-Za-z0-9])/g,'$1 $2').replace(/([A-Za-z0-9])([\u3400-\u9fff])/g,'$1 $2').replace(/(\d) ([月日])/g,'$1$2').replace(/([月週周]) (\d)/g,'$1$2'):s;

// ---------- translating ----------
const memo=new Map(),zh=()=>lang.startsWith('zh'),stop=()=>zh()?'。':'.';
// Country names in search results come from the phone itself.
let lands=null;
const country=s=>{if(!lands){lands={};try{const [a,b]=['en',lang].map(l=>new Intl.DisplayNames([l],{type:'region',fallback:'none'})),A='ABCDEFGHIJKLMNOPQRSTUVWXYZ';for(const x of A)for(const y of A){const n=a.of(x+y);if(n)lands[n]=b.of(x+y)||n;}}catch{}}return Object.hasOwn(lands,s)?lands[s]:null;};
const exact=s=>Object.hasOwn(words,s)?words[s]:names&&Object.hasOwn(names,s)?names[s]:Object.hasOwn(words,upper(s))?words[upper(s)]:Object.hasOwn(words,lower(s))?words[lower(s)]:null;
function find(s,deep=0){
 const hit=exact(s);if(hit!==null)return hit;if(deep>5||!/[A-Za-z]/.test(s))return null;
 const list=s.split(', ');if(list.length>1&&list.every(x=>/^\S.* in \d+ min$/.test(x)))return list.map(x=>find(x,deep+1)??x).join(zh()?'、':', ');
 if(zh()){const m=/^[A-Za-z][A-Za-z' .()/-]* ([\u3400-\u9fff（）]+)$/.exec(s);if(m)return m[1];}
 // A full stop belongs to the sentence, except after a short form such as "Sta."
 const ends=s.endsWith('.')&&!/\b(?:Sta|St|Rd|Ave|Blvd|Ln|Aly|Sec|Bldg|Str|Dr|Pl|Hwy|Jr|No|[NSEW])\.$/.test(s);
 for(const r of rules){const m=r.re.exec(s);if(m&&!(ends&&!r.dot)){const got=m.slice(1).map(x=>find(x,deep+1)??x);return r.to.replace(/\{(\d)\}/g,(_,n)=>got[r.order.indexOf(+n)]??'');}}
 for(const [cut,glue] of [[/ · /,' · '],[/(?<=[.?!”]) (?=[A-Z“$\d])/,zh()?'':' ']]){const p=s.split(cut);if(p.length>1){let any=false;const out=p.map(x=>{const t=find(x,deep+1);if(t!==null)any=true;return t??x;});if(any)return out.join(glue);}}
 if(s.startsWith('· ')){const t=find(s.slice(2),deep+1);return t===null?null:'· '+t;}
 if(s.endsWith(':')&&s.length>2){const t=find(s.slice(0,-1),deep+1);if(t!==null)return t+(zh()?'：':':');}
 if(s.endsWith('.')&&s.length>2){const t=find(s.slice(0,-1),deep+1);if(t!==null)return /[.。]$/.test(t)?t:t+stop();}
 {const p=s.split(', ');if(p.length>1){const out=p.map(x=>/^[\d.,–~+ ]+(?: ?k?m)?$/.test(x)?x:find(x,deep+1));if(out.some(x=>x!==null)&&p.every((x,i)=>out[i]!==null||/^[^a-z]/.test(x)))return out.map((x,i)=>x??p[i]).join(zh()?'，':', ');}}
 return country(s);
}
// The phrase in your language, or the same text if there's no translation.
export function tr(text){
 if(lang==='en'||typeof text!=='string'||!/[A-Za-z]/.test(text))return text;
 const old=memo.get(text);if(old!==undefined)return old;
 const [,a,s,b]=/^(\s*)([\s\S]*?)(\s*)$/.exec(text),out=a+tidy(local(find(s)??s))+b;if(memo.size>6000)memo.clear();memo.set(text,out);return out;
}

// ---------- the page ----------
const ATTR=['aria-label','placeholder','title'],kept=new WeakMap();
// Each text keeps its English original, so it can be translated again once station names arrive.
const swap=(n,key,v,set,again)=>{
 if(!v)return;const all=kept.get(n)||{},old=all[key],from=old&&old.out===v?(again?old.from:null):v;if(from===null)return;
 const out=tr(from);all[key]={from,out};kept.set(n,all);if(out!==v)set(out);
};
const swapText=(n,again)=>swap(n,'text',n.data,t=>{n.data=t;},again),swapAttr=(n,a,again)=>swap(n,a,n.getAttribute(a),t=>n.setAttribute(a,t),again);
const raw=n=>!!n?.closest?.('[data-raw]');
function walk(n,again=false){
 if(n.nodeType===3){if(!raw(n.parentElement))swapText(n,again);return;}
 if(n.nodeType!==1||/^(SCRIPT|STYLE)$/i.test(n.tagName)||raw(n))return;
 for(const a of ATTR)if(n.hasAttribute(a))swapAttr(n,a,again);for(const c of n.childNodes)walk(c,again);
}
function watch(){
 document.documentElement.lang=lang;walk(document.documentElement);
 new MutationObserver(list=>{for(const m of list){if(m.type==='childList')m.addedNodes.forEach(n=>walk(n));else if(m.type==='attributes'){if(!raw(m.target))swapAttr(m.target,m.attributeName);}else walk(m.target);}}).observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTR});
}
if(lang!=='en'&&globalThis.document){
 try{load((await import(packs[lang])).default);watch();}catch{lang='en';}
 // Station and stop names in Chinese, for Taipei and Taiwan's railways.
 if(zh())fetch('/poi-names-tp.bin?v=35').then(r=>{if(!r.ok)throw Error();return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();}).then(d=>{loadNames(d[lang]);walk(document.documentElement,true);}).catch(()=>{});
}
