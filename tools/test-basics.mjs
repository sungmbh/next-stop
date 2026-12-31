// Checks of the parts everything else stands on: timetables after their last day, Taiwan's holidays, real district
// borders, and which timetables a place needs. Run: node tools/test-basics.mjs
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {readFileSync,readdirSync} from 'node:fs';
const root=new URL('../',import.meta.url);
globalThis.fetch=async path=>{try{return new Response(await readFile(new URL(String(path).split('?')[0].slice(1),root)));}catch{return new Response('',{status:404});}};
const at=(f,v='')=>import(new URL(f,root).href+v),file=f=>JSON.parse(gunzipSync(readFileSync(new URL(f,root))));

// Every timetable goes on after its last day, and with about as many trips as that weekday usually has.
{const {usual,runs}=await at('sf-schedule.mjs'),week=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
 const on=(d,t)=>{const day=new Date(t),x={date:day.toISOString().slice(0,10).replaceAll('-',''),weekday:week[day.getUTCDay()]};return Object.values(d.tripIndex).filter(([,s])=>runs(d,s,x)).length;};
 for(const f of ['sf-muni.bin','sf-ba.bin','sf-ct.bin',...readdirSync(root).filter(f=>/^tt-.*\.bin$/.test(f))]){
  const d=file(f),{end,day}=usual(d);assert(/^20\d{6}$/.test(end),f);const last=Date.UTC(+end.slice(0,4),end.slice(4,6)-1,+end.slice(6));
  for(let i=1;i<=45;i++){const t=last+i*864e5,name=week[new Date(t).getUTCDay()],from=day[name];if(!from)continue;const n=on(d,t),was=on(d,Date.UTC(+from[0].slice(0,4),from[0].slice(4,6)-1,+from[0].slice(6)));assert(n>0&&n===was,`${f} ${i} days after its end: ${n} trips, usually ${was}`);}
  // Dates inside the timetable still follow its own calendar to the letter.
  const row=Object.entries(d.calendar||{}).find(([id,r])=>r&&Object.values(r[0]).some(Boolean)&&r[2]<=end&&!d.exceptions?.[id]);
  if(row){const [id,[days,,to]]=row,w=week[new Date(Date.UTC(+to.slice(0,4),to.slice(4,6)-1,+to.slice(6))).getUTCDay()];assert.equal(runs(d,id,{date:to,weekday:w}),!!days[w],f+' '+id);}}}

// Taiwan: holidays run like a Sunday, the days around them don't.
{const {dayOff}=await at('twdays.mjs'),noon=d=>Date.parse(d+'T12:00:00+08:00');
 for(const d of ['2027-01-01','2027-02-04','2027-02-05','2027-02-08','2027-02-10','2027-03-01','2027-04-06','2027-06-09','2027-10-25','2027-12-31','2028-10-10'])assert(dayOff(noon(d)),d);
 for(const d of ['2026-12-31','2027-01-04','2027-02-03','2027-02-11','2027-03-02','2027-04-07','2027-06-10'])assert(!dayOff(noon(d)),d);
 assert(dayOff(Date.parse('2027-01-01T00:05:00+08:00'))&&!dayOff(Date.parse('2026-12-31T23:55:00+08:00')));}

// District borders. Public places only.
{const {bordersAt}=await at('borders.mjs'),inside=async(name,xy)=>{const all=await bordersAt(xy),b=all.filter(o=>o.names.some(n=>n===name));assert(b.length,name);return b.some(o=>o.has(xy));};
 assert(await inside('信義區',[25.0339,121.5645]));                 // Taipei 101
 assert(!await inside('大安區',[25.0339,121.5645]));
 assert(await inside('西屯區',[24.1783,120.6466]));                 // Fengjia Night Market
 assert(await inside('新店區',[24.9578,121.5377]));                 // Xindian station
 assert(await inside('Noe Valley',[37.7502,-122.4337]));
 assert(await inside('Santa Monica',[34.0140,-118.4965]));
 assert(!await inside('Santa Monica',[34.0483,-118.2590]));
 for(const c of ['tp','tc','sf','lv','la'])for(const [names,rank,rings] of file(`poi-borders-${c}.bin`).areas){assert(names[0]&&rank>=1&&rank<=4&&rings.length&&rings.every(r=>r.length>=6),c+' '+names[0]);if(c[0]==='t')assert(/[區鄉鎮市]$/.test(names[0]),names[0]);}}

// A timetable is only loaded where it has stops.
{const {serves}=await at('tt-where.mjs');assert(serves('lbt',[33.7701,-118.1937])&&!serves('lbt',[34.0483,-118.2590]));assert(serves('sbmtd',[34.4208,-119.6982]));assert(serves('unknown',[0,0]));
 for(const f of readdirSync(root).filter(f=>/^tt-.*\.bin$/.test(f)))for(const s of Object.values(file(f).stops))assert(serves(f.slice(3,-4),[s[1],s[2]]),f+' '+s[0]);}
// The offline list has to match this release, or phones keep nothing (AGENTS.md, "Without a signal").
execFileSync(process.execPath,[new URL('offline.mjs',import.meta.url).pathname,'--check'],{stdio:['ignore','ignore','inherit']});
console.log('Timetable, holiday, border and loading checks passed.');
