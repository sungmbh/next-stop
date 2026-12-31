// Feet and miles for English in the United States, meters and kilometers everywhere else.
import {lang} from './i18n.mjs?v=147';
let where=()=>null;
export const setWhere=f=>{where=f;};
const US=[[24.4,49.4,-125,-66.8],[18.8,22.4,-160.5,-154.6],[51,71.5,-170,-129.9]];
export function imperial(){const at=where();return lang==='en'&&!!at&&US.some(([a,b,c,d])=>at[0]>=a&&at[0]<=b&&at[1]>=c&&at[1]<=d);}
// A distance as written on screen.
export function far(m){
 if(imperial()){if(m<160)return Math.max(10,Math.round(m*3.28084/10)*10)+' ft';const mi=m/1609.344;return mi<10?mi.toFixed(1)+' mi':Math.round(mi).toLocaleString('en')+' mi';}
 return m<950?Math.max(5,Math.round(m/(m<100?5:10))*(m<100?5:10))+' m':m<20000?(m/1000).toFixed(1)+' km':Math.round(m/1000).toLocaleString('en')+' km';
}
