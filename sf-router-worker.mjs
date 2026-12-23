import {optionsForSF} from './rank.mjs?v=12';
import {timetableFeed} from './sf-schedule.mjs';
import {sfRouteMode} from './entry.mjs?v=12';
let indexes=[];
let cache={at:0,data:[]};
globalThis.onmessage=({data:m})=>{
 if(m.type==='init'){indexes=m.indexes;return;}
 if(m.type!=='plan'||!Number.isInteger(m.id))return;
 try{const {when,origin,destination,modes}=m;if(!cache.at||cache.at!==when){cache={at:when,data:indexes.map(({provider,index})=>({provider,index,feed:timetableFeed(index,when)}))};}
  postMessage({id:m.id,trips:optionsForSF(cache.data,origin,destination,when,x=>modes.includes(sfRouteMode(x)))});
 }catch{postMessage({id:m.id,error:true});}
};
