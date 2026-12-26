// Hand a trip to ride apps, and estimate a San Francisco taxi. No prices are fetched from any company:
// Uber, Lyft and Waymo don't let an app like this show their fares, so each shows its price in its own app.
const within=([lat,lon],[s,n,w,e])=>lat>=s&&lat<=n&&lon>=w&&lon<=e;
// Where Uber and Lyft are offered: the app's own city areas. Lyft doesn't run in Taiwan.
const UBER=['sf','la','lv','tp','tc'],LYFT=['sf','la','lv'];
// Rough outlines of Waymo's service areas (December 2026). Its app has the exact ones.
const WAYMO=[[37.25,37.83,-122.52,-121.84],[33.90,34.15,-118.52,-118.15],[36.07,36.19,-115.21,-115.12]];
const SF=[37.705,37.833,-122.517,-122.355],SFO=[37.605,37.640,-122.405,-122.365];
// area: the city the pickup is in, or undefined.
export function services(area,a,b){
 return {uber:UBER.includes(area),lyft:LYFT.includes(area),waymo:WAYMO.some(box=>within(a,box)&&within(b,box)),obi:LYFT.includes(area)};
}
// Uber's documented link: https://developer.uber.com/docs/riders/ride-requests/tutorials/deep-links/introduction
export function uberLink(a,b,from,to){
 const place=(xy,name)=>encodeURIComponent(JSON.stringify({latitude:+xy[0].toFixed(6),longitude:+xy[1].toFixed(6),addressLine1:name}));
 return 'https://m.uber.com/looking?pickup='+place(a,from)+'&drop%5B0%5D='+place(b,to);
}
// Parameters from Lyft's own SDKs. On Android the plain web address can open inside the browser with no trip,
// so hand the trip straight to the Lyft app (the Play Store opens if it isn't installed). Elsewhere, lyft.com/ride.
export function lyftLink(a,b,android){
 const p=new URLSearchParams({id:'lyft','pickup[latitude]':a[0].toFixed(6),'pickup[longitude]':a[1].toFixed(6),'destination[latitude]':b[0].toFixed(6),'destination[longitude]':b[1].toFixed(6)});
 if(!android)return 'https://lyft.com/ride?'+p;
 return 'intent://ridetype?'+p+'#Intent;scheme=lyft;package=me.lyft.android;S.browser_fallback_url='+encodeURIComponent('https://play.google.com/store/apps/details?id=me.lyft.android')+';end';
}
// Obi's Android app answers obi://widget/search (its home screen widget's link) by opening its own search.
// It takes no start or destination. The Play Store opens if Obi isn't installed.
export const obiLink=android=>android?'intent://widget/search#Intent;scheme=obi;package=com.bellhop.app;S.browser_fallback_url='+encodeURIComponent('https://play.google.com/store/apps/details?id=com.bellhop.app')+';end':null;
// Neither Waymo nor Obi publishes a link that fills in a trip. Waymo's button only opens its page.
export const storeLink=(app,apple)=>apple?{waymo:'https://apps.apple.com/us/app/waymo/id1343524838',obi:'https://apps.apple.com/us/app/obi-get-the-cheapest-ride/id1081008679'}[app]:'https://play.google.com/store/apps/details?id='+{waymo:'com.waymo.carapp',obi:'com.bellhop.app'}[app];
// San Francisco's meter rates, https://www.sfmta.com/getting-around/taxi/taxi-fares (checked December 26, 2026).
export const taxiRates='https://www.sfmta.com/getting-around/taxi/taxi-fares';
const miles=(a,b)=>Math.hypot(a[0]-b[0],(a[1]-b[1])*Math.cos(a[0]*Math.PI/180))*69.09;
const fromBox=(xy,[s,n,w,e])=>miles(xy,[Math.min(n,Math.max(s,xy[0])),Math.min(e,Math.max(w,xy[1]))]);
// meters: driving distance. slowMinutes: extra minutes in average traffic, which the meter also charges.
// Returns null where these rates don't apply or the special airport rule would.
export function sfTaxi(a,b,meters,slowMinutes){
 const airport=within(a,SFO);if(!airport&&!within(a,SF)||!(meters>0))return null;
 const home=within(b,SF),far=!home&&fromBox(b,SF)>15;
 if(airport&&!home&&miles(a,b)>15)return null;
 const fifths=Math.max(0,Math.ceil((meters/1609.344-.2)/.2-1e-9)),meter=4.15+fifths*.65,rate=far?1.5:1,fee=airport?6:0;
 const total=extra=>Math.round((meter+extra*.65)*rate+fee);
 return {low:total(0),high:total(Math.max(0,slowMinutes||0)),airport,far};
}
