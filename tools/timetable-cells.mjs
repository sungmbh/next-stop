// Which squares of 0.02 degrees each tt-*.bin timetable has stops in, so a phone only loads the ones that serve
// where it is. Run it after building a timetable:  node tools/timetable-cells.mjs
import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
const root=new URL('../',import.meta.url),out={};
for(const f of readdirSync(root).filter(f=>/^tt-.*\.bin$/.test(f)).sort()){
 const rows=new Map();for(const s of Object.values(JSON.parse(gunzipSync(readFileSync(new URL(f,root)))).stops)){const y=Math.floor(s[1]/.02),x=Math.floor(s[2]/.02);if(!rows.has(y))rows.set(y,new Set());rows.get(y).add(x);}
 out[f.slice(3,-4)]=[...rows].sort((a,b)=>a[0]-b[0]).map(([y,xs])=>y+':'+[...xs].sort((a,b)=>a-b).join()).join(' ');
}
writeFileSync(new URL('tt-where.mjs',root),`// Made by tools/timetable-cells.mjs from the tt-*.bin timetables. Row:columns, in squares of 0.02 degrees.
const rows=${JSON.stringify(out,null,1)};
const cells=Object.fromEntries(Object.entries(rows).map(([id,t])=>[id,new Set(t.split(' ').flatMap(r=>{const [y,xs]=r.split(':');return xs.split(',').map(x=>y+':'+x);}))]));
// True when the timetable has a stop about a mile from here or closer. One that isn't listed always counts.
export const serves=(id,[lat,lon])=>!cells[id]||[-.015,0,.015].some(a=>[-.018,0,.018].some(b=>cells[id].has(Math.floor((lat+a)/.02)+':'+Math.floor((lon+b)/.02))));
`);
