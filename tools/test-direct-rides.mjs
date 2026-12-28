// A one-seat ride must never be crowded out of the list of routes by changes. Run: node tools/test-direct-rides.mjs
import assert from 'node:assert';
import {shortList} from '../rank.mjs';
import {withDirect} from '../trips.mjs';
const leg=label=>({provider:'SF',label}),ride=(seconds,...lines)=>({seconds,legs:lines.map(leg)});
// Fifteen changes off the same train all arrive before the streetcar that goes the whole way.
const changes=Array.from({length:15},(_,i)=>ride(1200+i*10,'L',String(i))),f=ride(1800,'F');
const list=shortList([...changes,f].sort((a,b)=>a.seconds-b.seconds),changes[0]);
assert(list.includes(f),'the direct F was dropped');
assert.equal(list.length,12);
const many=[...changes.slice(0,12).map((c,i)=>({...c,legs:[leg('L'+i),leg('x')]})),ride(3600,'F')];
assert(!shortList(many,many[0]).includes(many.at(-1)),'a far slower ride is not forced in');
const trip=(arrive,n)=>({arrive:arrive*60000,legs:Array(n).fill({})});
const sorted=[...Array.from({length:10},(_,i)=>trip(20+i,2)),trip(35,1)];
assert(withDirect(sorted,8).includes(sorted.at(-1)),'the screen cut the direct ride');
console.log('direct rides kept');
