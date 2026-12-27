// "Wake me": a full-screen colour, vibration and a beep shortly before your stop. No ride logic here.
let audio=null,box=null,timer=null;
function beep(){
 if(!audio)return;audio.resume?.().catch(()=>{});
 for(const i of [0,1,2]){const o=audio.createOscillator(),g=audio.createGain(),at=audio.currentTime+i*.25;o.type='square';o.frequency.value=i===1?1175:880;g.gain.value=.25;o.connect(g).connect(audio.destination);o.start(at);o.stop(at+.18);}
}
// Call from a tap: phones only let a page make sound or vibrate after one. The short beep shows it can be heard.
export function arm(){
 try{if(navigator.audioSession)navigator.audioSession.type='playback';const A=globalThis.AudioContext||globalThis.webkitAudioContext;if(A)audio||=new A();beep();}catch{}
 navigator.vibrate?.(200);
}
export function ring(title,sub,done){
 if(box)return;
 box=document.createElement('dialog');box.className='wake-alarm';box.setAttribute('role','alertdialog');
 const add=(tag,text)=>{const x=document.createElement(tag);x.textContent=text;box.append(x);return x;};
 add('p',done.head);box.title_=add('strong',title);add('span',sub);const ok=add('button',done.ok);ok.type='button';ok.onclick=()=>box?.close();
 box.onclose=()=>stop();document.body.append(box);box.showModal();
 const pulse=()=>{try{navigator.vibrate?.([600,200,600]);beep();}catch{}};pulse();timer=setInterval(pulse,1600);
}
export function update(title){if(box&&box.title_.textContent!==title)box.title_.textContent=title;}
export function stop(){clearInterval(timer);timer=null;navigator.vibrate?.(0);const b=box;box=null;if(b){b.onclose=null;if(b.open)b.close();b.remove();}}
