// Real outlines of the districts, neighborhoods and towns in the five cities, so "in Nantun" means inside Nantun and not
// near its middle. From Overture Maps (tools/borders). Everywhere else only a center and a rough size are known.
const BOX={tp:[24.74,25.32,121.2,121.95],tc:[23.99,24.48,120.4,121.1],sf:[37.2,38.1,-122.6,-121.7],lv:[35.9,36.35,-115.4,-114.9],la:[33.4,34.5,-119.9,-117.4]};
const files=new Map(),M=111195;
const boxed=(xy,b)=>xy[0]>b[0]&&xy[0]<b[1]&&xy[1]>b[2]&&xy[1]<b[3];
function outline([names,rank,rings]){
 const lines=rings.map(r=>{let a=0,b=0;const o=[];for(let i=0;i<r.length;i+=2)o.push([(a+=r[i])/1e5,(b+=r[i+1])/1e5]);return o;}),box=[90,-90,180,-180];
 for(const l of lines)for(const [y,x] of l){box[0]=Math.min(box[0],y);box[1]=Math.max(box[1],y);box[2]=Math.min(box[2],x);box[3]=Math.max(box[3],x);}
 const k=Math.cos((box[0]+box[1])/2*Math.PI/180);let area=0,cy=0,cx=0;
 lines.forEach((l,n)=>{let s=0,y=0,x=0;for(let i=0,j=l.length-1;i<l.length;j=i++){const c=l[j][1]*l[i][0]-l[i][1]*l[j][0];s+=c;y+=(l[j][0]+l[i][0])*c;x+=(l[j][1]+l[i][1])*c;}if(!n&&s){cy=y/(3*s);cx=x/(3*s);}area+=Math.abs(s)/2*M*M*k;});
 const has=xy=>{if(!boxed(xy,box))return false;let odd=false;for(const l of lines)for(let i=0,j=l.length-1;i<l.length;j=i++){const a=l[i],b=l[j];if((a[0]>xy[0])!==(b[0]>xy[0])&&xy[1]<(b[1]-a[1])*(xy[0]-a[0])/(b[0]-a[0])+a[1])odd=!odd;}return odd;};
 // Meters to the closest edge from outside. 0 inside.
 const off=xy=>{if(has(xy))return 0;let least=Infinity;for(const l of lines)for(let i=0,j=l.length-1;i<l.length;j=i++){
  const ax=(l[j][1]-xy[1])*k,ay=l[j][0]-xy[0],dx=(l[i][1]-l[j][1])*k,dy=l[i][0]-l[j][0],q=dx*dx+dy*dy,t=q?Math.max(0,Math.min(1,-(ax*dx+ay*dy)/q)):0,d=Math.hypot(ax+t*dx,ay+t*dy);if(d<least)least=d;}return least*M;};
 names=names.map(n=>n.replace(/ Neighborhood(?: Council)?(?: District)?$/,''));const latin=names.find(n=>/^\p{Script=Latin}/u.test(n)),name=/^\p{Script=Latin}/u.test(names[0])||!latin?names[0]:names[0]+'|'+latin;
 return {name,names,rank,area,box,mid:[cy,cx],has,off,reach:xy=>Math.max(...lines[0].map(p=>Math.hypot((p[0]-xy[0])*M,(p[1]-xy[1])*M*k)))};
}
export const cityOf=xy=>Object.keys(BOX).find(c=>boxed(xy,BOX[c]))||null;
export async function bordersAt(xy){
 const c=cityOf(xy);if(!c)return [];
 if(!files.has(c))files.set(c,fetch(`/poi-borders-${c}.bin?v=1`).then(r=>{if(!r.ok||!r.body)throw Error('Borders '+r.status);return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();}).then(d=>d.areas.map(outline)).catch(e=>{files.delete(c);throw e;}));
 return files.get(c);
}
