// CES 2027 in Las Vegas: halls, booths, badge pickup and shuttles.
// Copied from the show's own flyers and pages (ces.tech), the shuttle flyer dated October 22, 2026. This app isn't affiliated with CES.
const TZ='America/Los_Angeles',Y='2027-01-0';
const parts=t=>Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(t)).map(p=>[p.type,p.value]));
// The date and minute of the day in Las Vegas, wherever the phone is.
export const vegasTime=t=>{const p=parts(t);return {date:p.year+'-'+p.month+'-'+p.day,min:+p.hour*60+ +p.minute};};
// The moment a clock time happens in Las Vegas. Minutes past 1440 belong to the next day.
export const vegasMoment=(date,min)=>{let t=Date.parse(date+'T00:00:00Z')+(min+480)*60000;const v=vegasTime(t),d=(Date.parse(v.date)-Date.parse(date))/60000+v.min-min;return t-d*60000;};
const day=date=>date.startsWith(Y)?+date.at(-1):0;
export const ends=vegasMoment('2027-01-10',0);
export const on=now=>now<ends;                       // the guide shows until the show is over
export const showDay=now=>day(vegasTime(now).date);  // 1–9 for January 1–9, 2027, otherwise 0
export const FLYER='https://www.ces.tech/media/ujcpm5xz/final-ces-2027-transportation-flyer_1022.pdf',MEDIA='https://www.ces.tech/media/kyeokwbt/cesmediadaysshuttleflyer_2027.pdf',BADGES='https://www.ces.tech/media/2bgnt0uj/ces-2027-badgepickup_929.pdf',TRANSPORT='https://www.ces.tech/attendee-guides/transportation/',MAPS='https://www.ces.tech/explore-ces/maps-and-locations/';

// ---------- opening hours ----------
const H=h=>h*60;
const hours={exhibits:{6:[H(10),H(18)],7:[H(9),H(18)],8:[H(9),H(18)],9:[H(9),H(16)]},cspace:{6:[H(9),H(18)],7:[H(9),H(18)],8:[H(9),H(18)]},foundry:{6:[H(10),H(18)],7:[H(9),H(18)],8:[H(9),H(18)]}};
export const days=[[4,'Mon, Jan 4','Media day at Mandalay Bay. Media badges only.'],[5,'Tue, Jan 5','Media day at Mandalay Bay. Talks at C Space 9 AM–6 PM. Halls closed.'],[6,'Wed, Jan 6','Halls 10 AM–6 PM. C Space 9 AM–6 PM. Foundry 10 AM–6 PM.'],[7,'Thu, Jan 7','Halls, C Space and Foundry 9 AM–6 PM.'],[8,'Fri, Jan 8','Halls, C Space and Foundry 9 AM–6 PM. Last day for C Space and Foundry.'],[9,'Sat, Jan 9','Halls 9 AM–4 PM, last day. C Space and Foundry closed.']];
export const openToday=(what,now)=>hours[what][showDay(now)]||null;

// ---------- halls and booths ----------
export const halls=[
 {id:'west',name:'LVCC West Hall',what:'Vehicle tech and advanced mobility',booths:[[3000,7999]],xy:[36.13290,-115.15770],campus:'LVCC',open:'exhibits'},
 {id:'north',name:'LVCC North Hall',what:'Enterprise and AI, energy, IoT, micromobility',booths:[[1000,16999]],xy:[36.13225,-115.15245],campus:'LVCC',open:'exhibits'},
 {id:'central',name:'LVCC Central Hall',what:'Audio and video, gaming, XR and the big brands',booths:[[20000,28999]],xy:[36.13110,-115.15250],campus:'LVCC',open:'exhibits'},
 {id:'plaza',name:'LVCC Central Plaza',what:'Outdoor exhibits, food and the Tech Express stop',booths:[],xy:[36.13030,-115.15400],campus:'LVCC',open:'exhibits'},
 {id:'south',name:'LVCC South Hall 1 and 2',what:'Accessories, design and source, global pavilions',booths:[[30000,36999]],xy:[36.12830,-115.15300],campus:'LVCC',open:'exhibits'},
 {id:'south3',name:'LVCC South Hall 3',what:'Robotics and components',booths:[[40000,41999]],xy:[36.12880,-115.15290],campus:'LVCC',open:'exhibits'},
 {id:'expo',name:'Venetian Expo, Halls A–D',what:'Smart home, digital health, food tech, lifestyle, global pavilions. Level 2',booths:[[50000,56999]],xy:[36.12210,-115.16550],campus:'Venetian',open:'exhibits'},
 {id:'eureka',name:'Eureka Park, Venetian Expo Hall G',what:'Startups. Downstairs from Halls A–D',booths:[[60000,63999]],xy:[36.12190,-115.16540],campus:'Venetian',open:'exhibits'},
 {id:'cspace',name:'C Space at ARIA',what:'Advertising, media and entertainment',booths:[],xy:[36.10590,-115.17800],campus:'ARIA',open:'cspace'},
 {id:'foundry',name:'CES Foundry at Fontainebleau',what:'AI and quantum. Next to West Hall',booths:[],xy:[36.13670,-115.15890],campus:'LVCC',open:'foundry'}
];
// Which hall a booth number belongs to. The show's map prints overlapping ranges for West and North Hall, so some numbers give both.
export function booth(text){
 const m=String(text).trim().match(/^(?:booth\s*)?(?:#|no\.?|number)?\s*(cp\s*-?)?(\d{3,5})[a-z]?$/i);if(!m)return null;const n=+m[2];
 if(m[1])return n>=100&&n<=999?{label:'CP'+n,halls:halls.filter(h=>h.id==='plaza')}:null;
 const found=halls.filter(h=>h.booths.some(([a,b])=>n>=a&&n<=b));return found.length?{label:String(n),halls:found}:null;
}
const also={west:'mobility cars vehicles',north:'ai energy',central:'tv gaming',plaza:'tech express garden',south:'accessories',south3:'robotics robots',expo:'smart home digital health innovation awards',eureka:'startups',cspace:'c space aria',foundry:'quantum ai fontainebleau'};
const fold=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
// Halls for the normal search box: "eureka", "c space", "booth 60123".
export function findHalls(text){
 const b=/booth|^cp|^\s*#?\d{4,5}\s*$/i.test(text)?booth(text):null;if(b)return b.halls.map(h=>({...h,booth:b.label,unsure:b.halls.length>1}));
 const q=fold(text);if(q.length<3)return [];const words=q.split(' ');return halls.filter(h=>{const t=(' '+fold(h.name)+' '+also[h.id]+' ces');return words.every(w=>t.includes(' '+w));}).slice(0,q==='ces'?10:5);
}

// ---------- badge pickup ----------
const N=[H(12),H(24)],D=[H(7),H(24)],A=[450,H(18)],E=[H(8),H(18)];
const hotel={4:E,5:E,6:A,7:E},lvcc={2:A,3:A,4:A,5:A,6:A,7:A,8:E};
export const badges=[
 ['Harry Reid Airport, Terminal 1','Baggage claim',[36.08455,-115.14866],{3:N,4:D,5:D,6:D,7:[H(7),H(19)]}],
 ['Harry Reid Airport, Terminal 3','Baggage claim, West (United) and International',[36.08541,-115.13695],{3:N,4:D,5:D,6:D,7:[H(7),H(19)]}],
 ['LVCC Central Hall 1','Level 1, room N107 near the C5 entrance',[36.13180,-115.14900],{...lvcc,9:[H(8),H(16)]}],
 ['LVCC Central Hall 2','Patio',[36.13020,-115.15300],lvcc],
 ['LVCC South Hall 1','Patio',[36.12810,-115.15340],{...lvcc,9:[H(8),H(16)]}],
 ['LVCC South Hall 2','Lobby',[36.12845,-115.14697],lvcc],
 ['LVCC West Hall 4','Patio',[36.13380,-115.15860],lvcc],
 ['MGM Grand','VIP Studio check-in, near the arena entrance',[36.10380,-115.16880],{...hotel,8:[H(9),H(13)]}],
 ['ARIA','East convention space, Level 2, Mariposa foyer',[36.10590,-115.17800],{...hotel,8:E}],
 ['Bellagio','Registration desk 1',[36.11260,-115.17620],hotel],
 ['Cosmopolitan','Level 2, Condesa registration desk',[36.10983,-115.17613],hotel],
 ['Encore at Wynn','Near the Vegas Loop station entrance',[36.12860,-115.16430],hotel],
 ['Excalibur','Shuttle bus rotunda',[36.09823,-115.17629],hotel],
 ['Fontainebleau','South lobby kiosk',[36.13670,-115.15890],{...hotel,8:[H(9),H(18)]}],
 ['Mandalay Bay','Front desk check-in',[36.09180,-115.17481],hotel],
 ['Mandalay Bay Convention Center','Level 1, Bayside foyer',[36.08950,-115.17640],{3:[H(12),H(18)],4:E,5:E}],
 ['The Palazzo','Level 1, across from Bazaar Meats',[36.12411,-115.16826],hotel],
 ['The Venetian','Venetian Theatre entrance',[36.12176,-115.16928],hotel],
 ['Westgate','Ballroom foyer',[36.13535,-115.15163],hotel],
 ['Wynn','Registration desk 3, across from the bus lobby',[36.12482,-115.16614],{...hotel,8:[H(9),H(13)]}]
].map(([name,where,xy,open])=>({name,where,xy,open}));

// ---------- shuttles ----------
// Every hotel with a stop, its route, and where the bus is. Hotels without their own stop use a neighbor's.
export const hotels=[['ARIA',7,'aria'],['Bellagio',6,'bellagio'],['Circa',5,'nugget'],['Cosmopolitan',6,'cosmo'],['Encore at Wynn',1,'wynn'],['Excalibur',8,'excalibur'],['Fremont Hotel',5,'nugget'],['Golden Nugget',5,'nugget'],['Luxor',8,'excalibur'],['Mandalay Bay',4,'mandalay'],['MGM Grand',3,'mgm'],['New York-New York',3,'nyny'],['Park MGM',7,'aria'],['Signature at MGM',3,'mgm'],['The Plaza',5,'nugget'],['Treasure Island',2,'ti'],['Vdara',7,'aria'],['W Las Vegas',4,'mandalay'],['Wynn',1,'wynn']].map(([name,route,stop])=>({name,route,stop}));
export const colors={1:'#0b1038',2:'#2e3a8c',3:'#4a5fd8',4:'#5566d6',5:'#b23fd0',6:'#1b86b8',7:'#0a7fd0',8:'#1230e0',9:'#0a7d86'};
const AM=[450,630],PM=[H(16),1110],MID=[H(8),H(18)];
// When a route runs: 'in' is hotel to hall, 'out' is hall to hotel. Each window is [from, until, minutes between buses].
export function windows(route,dir,d){
 if(d<5||d>9)return [];
 if(route===9)return [d===5?[H(8),H(18),10]:d===9?[450,990,10]:[450,1110,10]];
 if(route==='air')return d===7||d===8?[[H(12),H(19),30]]:d===9?[[H(12),H(17),30]]:[];
 if(d===5)return [[...MID,30]];const late=d===9?[H(14),990]:PM,noon=[630,late[0]];
 return route===7?dir==='in'?[[...AM,20],[...noon,30]]:[[...noon,30],[...late,20]]:dir==='in'?[[...AM,20]]:[[...late,20]];
}
// The window a bus runs in at time t, or the next one that starts within `wait` minutes.
export function service(route,dir,t,wait=0){
 const v=vegasTime(t),d=day(v.date);for(const [a,b,every] of windows(route,dir,d))if(v.min<b&&v.min>=a-wait)return {from:vegasMoment(v.date,a),until:vegasMoment(v.date,b),every,open:v.min>=a};return null;
}
// What's running for a hotel now, and when it starts next.
export function nextFor(route,dir,now){
 const at=service(route,dir,now);if(at)return {...at,now:true};const v=vegasTime(now),today=day(v.date),first=v.date<'2027-01-05'?5:today;
 for(let d=first;d>=5&&d<=9;d++)for(const [a,b,every] of windows(route,dir,d)){const from=vegasMoment(Y+d,a);if(from>now)return {from,until:vegasMoment(Y+d,b),every,day:d,now:false};}return null;
}
export const toExpo=route=>route>2;                    // routes 1 and 2 only go to the LVCC
export const airport='Thursday and Friday noon–7 PM, Saturday noon–5 PM, on the hour and half hour. $10 one way. From the South Hall shuttle area at the LVCC and the underground shuttle area at Venetian Expo.';
export const pickup=[['LVCC','Outside South Hall, between the Bronze Lot and the Renaissance, or in the Diamond Lot next to West Hall'],['Venetian Expo','Main entrance drive on Sands Ave'],['The Venetian','Valet area in the parking garage'],['ARIA','Lower level of the North Valet lobby'],['Fontainebleau','South Valet area'],['Westgate','Sportsbook entrance']];
export const crowds=[[6,'Wed, Jan 6','Lenovo keynote at Sphere, 5 PM. Expect crowds around Sands Ave.'],[7,'Thu, Jan 7','Golden Knights game at T-Mobile Arena, 6:30 PM. Expect heavy traffic at the south end of the Strip.'],[9,'Sat, Jan 9','Golden Knights game at T-Mobile Arena, 7 PM.'],[10,'Sun, Jan 10','Las Vegas Marathon with road closures. Leave for the airport early. The Monorail runs all night from Saturday 7 AM to Monday 3 AM.']];
export const span=([a,b])=>{const f=m=>{const h=Math.floor(m/60)%24,x=m%60;return m===720?'noon':m%1440===0?'midnight':(h%12||12)+(x?':'+String(x).padStart(2,'0'):'')+(h<12?' AM':' PM');};return f(a)+'–'+f(b);};

// Why a hotel shuttle might be missing from the routes right now.
export function gap(t){
 const v=vegasTime(t),d=day(v.date);if(d<6||d>9)return '';const late=d===9?H(14):PM[0];
 return v.min>=AM[1]&&v.min<late?'Most hotel shuttles pause between 10:30 AM and '+(d===9?'2':'4')+' PM. The ARIA shuttle and the Tech Express between the LVCC and Venetian Expo keep running.':'';
}
