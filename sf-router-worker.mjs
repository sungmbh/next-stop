import {optionsForSF} from './rank.mjs?v=127';
import {timetableFeed} from './sf-schedule.mjs?v=146';
import {sfRouteMode} from './entry.mjs?v=139';
let indexes=[];
let cache={at:0,data:[]};
globalThis.onmessage=({data:m})=>{
 if(m.type==='init'){indexes=m.indexes;return;}
 if(m.type!=='plan'||!Number.isInteger(m.id))return;
 try{const {when,origin,destination,modes,rt}=m;const stamp=when+'/'+(rt?.at||0);if(cache.at!==stamp){cache={at:stamp,data:indexes.map(({provider,index})=>({provider,index,feed:timetableFeed(index,when,rt?.trips[provider])}))};}
  postMessage({id:m.id,trips:optionsForSF(cache.data,origin,destination,when,x=>modes.includes(sfRouteMode(x)))});
 }catch{postMessage({id:m.id,error:true});}
};
