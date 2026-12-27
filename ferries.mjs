// Ferry routes and terminals for the map, built from Transitous by tools/build-ferries.mjs.
let job=null;
export const ferries=()=>job||=fetch('/ferries.json?v=1').then(r=>{if(!r.ok)throw Error();return r.json();}).catch(()=>{job=null;return {lines:[],stops:[]};});
// A city's map data with the boats added: dashed routes, and terminals you can tap like stations.
export async function withFerries(data){
 const [d,f]=await Promise.all([data,ferries()]);
 return {...d,lines:[...d.lines,...f.lines.map(l=>({points:l.points,color:l.color,shift:0,ferry:true}))],stops:[...d.stops,...f.stops.map(s=>({name:s.name,xy:s.xy,colors:s.colors,rail:true,ferry:true}))]};
}
