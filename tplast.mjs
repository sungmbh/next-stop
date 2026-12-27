// The last Taipei MRT train for one ride, from Taipei Metro's published first and last train times. No screen code here.
// A night's service runs past midnight, so anything before 4 AM belongs to the day before. Taipei has no summer time.
const EIGHT=8*36e5,DAY=864e5;
// Nights the MRT never closes, from Taipei Metro's announcements (New Year's Eve 2026: metro.taipei, 18 Dec 2026).
// Add each year's. The Xiaobitan and Xinbeitou branches still stop as usual.
const NONSTOP=['2026-12-31'],BRANCH=['G03A','R22A'];
const serviceDay=now=>Math.floor((now+EIGHT-4*36e5)/DAY)*DAY;
const nonstop=now=>NONSTOP.includes(new Date(serviceDay(now)).toISOString().slice(0,10));
// Why a trip in the small hours has no MRT on it: 'closed', 'allnight' (running, but untimed here) or null.
export function smallHours(now){const h=new Date(now+EIGHT).getUTCHours();return h>=6?null:nonstop(now)?'allnight':'closed';}
export function lastTrain(paths,table,from,to,now){
 // Trains that pass your stop and reach where you get off, whichever end of the line they're bound for.
 const carries=end=>paths.some(p=>{const a=p[2].indexOf(from),b=p[2].indexOf(to);return a>=0&&b>a&&p[2].indexOf(end)>=b;});
 if(nonstop(now)&&!BRANCH.includes(from)&&!BRANCH.includes(to))return null;
 const day=serviceDay(now)-EIGHT;let last=null;
 for(const [end,time] of table?.stations?.[from]||[]){if(!carries(end))continue;const [h,m]=time.split(':').map(Number),at=day+((h<4?24:0)+h)*36e5+m*6e4;if(last===null||at>last)last=at;}
 return last;
}
// How long this trip can be put off and still make every MRT train on it. Below zero means the last one has gone.
export function lastSlack(trip){
 const all=trip.legs.filter(l=>l.lastAt&&l.depart).map(l=>l.lastAt-l.depart);return all.length?Math.min(...all):null;
}
