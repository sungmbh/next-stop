// Walking paths along mapped streets. Works on a small area around the walk, so it stays fast.
import {loadMap} from './map.mjs?v=12';
import {tidy} from './places.mjs?v=12';
const E=100000,rad=Math.PI/180;
const carsOnly=/expressway|freeway|highway|skyway|viaduct|tunnel|\bramp\b|\bI-?\d|elevated/i;
export async function walkPath(city,a,b){
 const cos=Math.cos((a[0]+b[0])/2*rad),direct=Math.hypot(a[0]-b[0],(a[1]-b[1])*cos)*111195;if(direct<25||direct>4000)return null;
 let map;try{map=await loadMap(city);}catch{return null;}
 const m=(p,q)=>Math.hypot((p[0]-q[0])*cos,p[1]-q[1])*1.11195,A=[a[1]*E,a[0]*E],B=[b[1]*E,b[0]*E],pad=Math.max(300,direct*.45)/1.11;
 const w=Math.min(A[0],B[0])-pad/cos,e=Math.max(A[0],B[0])+pad/cos,s=Math.min(A[1],B[1])-pad,n=Math.max(A[1],B[1])+pad;
 const ids=new Map(),pts=[],links=[],segs=[],ends=[],grid=new Map(),cell=20;
 const node=(x,y)=>{const k=x+','+y;let i=ids.get(k);if(i===undefined){i=pts.length;ids.set(k,i);pts.push([x,y]);links.push([]);const g=Math.floor(x/cell)+','+Math.floor(y/cell);if(!grid.has(g))grid.set(g,[]);grid.get(g).push(i);}return i;};
 const join=(i,j,name,extra=0)=>{const d=m(pts[i],pts[j])+extra;links[i].push([j,d,name]);links[j].push([i,d,name]);};
 for(const [k,ways] of map.layers){if(k>3)continue;for(const p of ways){if(p.c<w||p.a>e||p.d<s||p.b>n||p.label&&carsOnly.test(p.label))continue;const q=p.coords;let last=-1;for(let i=0;i<q.length;i+=2){const id=node(q[i],q[i+1]);if(last>=0&&last!==id){join(last,id,p.label||'');segs.push([last,id,p.label||'']);}if(i===0||i===q.length-2)ends.push(id);last=id;}}}
 // Street pieces that stop just short of each other are treated as joined.
 for(const i of ends){const [x,y]=pts[i],gx=Math.floor(x/cell),gy=Math.floor(y/cell);for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)for(const j of grid.get((gx+u)+','+(gy+v))||[])if(j!==i&&m(pts[i],pts[j])<=14)join(i,j,'',4);}
 const attach=P=>{let best=null;for(const [i,j,name] of segs){const p=pts[i],q=pts[j],dx=(q[0]-p[0])*cos,dy=q[1]-p[1],t=Math.max(0,Math.min(1,((P[0]-p[0])*cos*dx+(P[1]-p[1])*dy)/(dx*dx+dy*dy||1))),x=[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t],d=m(P,x);if(!best||d<best.d)best={d,x,i,j,name};}if(!best||best.d>120)return -1;const id=pts.length;pts.push(best.x);links.push([]);join(id,best.i,best.name);join(id,best.j,best.name);return id;};
 const from=attach(A),to=attach(B);if(from<0||to<0)return null;
 // A* with a small binary heap.
 const cost=new Float64Array(pts.length).fill(Infinity),prev=new Int32Array(pts.length).fill(-1),via=[],heap=[];
 const push=(f,i)=>{let c=heap.push([f,i])-1;while(c){const p=c-1>>1;if(heap[p][0]<=heap[c][0])break;[heap[p],heap[c]]=[heap[c],heap[p]];c=p;}};
 const pop=()=>{const top=heap[0],x=heap.pop();if(heap.length){heap[0]=x;let c=0;for(;;){let k=2*c+1;if(k>=heap.length)break;if(k+1<heap.length&&heap[k+1][0]<heap[k][0])k++;if(heap[c][0]<=heap[k][0])break;[heap[c],heap[k]]=[heap[k],heap[c]];c=k;}}return top;};
 cost[from]=0;push(m(pts[from],pts[to]),from);
 while(heap.length){const [f,i]=pop();if(i===to)break;if(f>cost[i]+m(pts[i],pts[to])+1e-6)continue;for(const [j,d,name] of links[i]){const c=cost[i]+d;if(c<cost[j]){cost[j]=c;prev[j]=i;via[j]=name;push(c+m(pts[j],pts[to]),j);}}}
 if(!Number.isFinite(cost[to]))return null;
 const path=[],names=[];let named=0;for(let i=to;i>=0;i=prev[i]){path.push([pts[i][1]/E,pts[i][0]/E]);if(prev[i]>=0){const d=m(pts[i],pts[prev[i]]),name=via[i];if(name)named+=d;const l=names.at(-1);if(l&&l[0]===name)l[1]+=d;else names.push([name,d]);}}
 const length=cost[to]+m(A,pts[from])+m(B,pts[to]);
 // A long way round usually means a gap in the street data, so fall back to a straight line.
 if(length>Math.max(direct*1.8,direct+260))return null;
 const streets=[];if(named>length*.75)for(const [name,d] of names.reverse())if(name&&d>=25&&!streets.includes(tidy(name)))streets.push(tidy(name));
 return {points:[a,...path.reverse(),b],meters:Math.round(length),streets};
}
