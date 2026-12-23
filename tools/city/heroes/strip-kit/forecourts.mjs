// World X,Z traced over the 2024 ortho and the mapped service-road centrelines.
// First point lies on the street. The last is alongside the window or a pump.
import {g} from './levels.mjs';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {gameName} from '../../../../content/names.ts';
export const sources={
  burger:'IN-N-OUT BURGER',chicken:'CHICK-FIL-A',drive:'SONIC',coffee:'SHIPLEY DO-NUTS',
  exxen:'EXXON',stripes:'STRIPES',tapo:'TACO BELL',quality:'QUALITY INN',quinta:'LA QUINTA INN'
};
export const layout={
  tapo:{
    roads:[[[2630,-364],[2641,-357],[2653,-351],[2665,-341],[2673,-334]],
           [[2642,-311],[2656,-298],[2673,-303],[2681,-313],[2681,-324],[2673,-334]]],
    apron:[[2629,-366],[2657,-354],[2670,-344],[2687,-326],[2690,-312],[2674,-296],[2656,-294],[2630,-319],[2627,-335],[2641,-347],[2627,-358]],
    curbs:[[[2635,-354],[2642,-350],[2643,-347]],[[2664,-350],[2682,-332],[2687,-322]]],
  },
  exxen:{
    roads:[[[2134,-395],[2135,-378],[2135,-367],[2140,-361],[2145,-362],[2146,-368]],
           [[2162,-393],[2161,-380],[2155,-373],[2154,-364]]],
    apron:[[2122,-375],[2135,-378],[2158,-379],[2165,-374],[2161,-351],[2148,-345],[2138,-332],[2109,-351],[2111,-361]],
    concrete:[[2138,-377],[2160,-375],[2159,-350],[2141,-351]],
    curbs:[[[2129,-381],[2129,-377],[2126,-375],[2115,-366]],[[2140,-382],[2140,-378],[2144,-377],[2154,-378]]]
  },
  stripes:{
    roads:[[[2709,-401],[2702,-388],[2694,-379],[2698,-371],[2707,-366]],
           [[2749,-370],[2732,-377],[2719,-381],[2710,-381]]],
    apron:[[2686,-381],[2694,-390],[2725,-384],[2748,-375],[2755,-365],[2721,-336],[2706,-352]],
    concrete:[[2691,-381],[2714,-388],[2727,-375],[2702,-357]],
    curbs:[[[2693,-373],[2704,-359],[2710,-353]],[[2713,-389],[2737,-381]]]
  },
  coffee:{
    roads:[[[2064,-389],[2061,-371],[2057,-361],[2046,-360],[2040,-355],[2042,-350],[2045,-347]],
           [[1998,-346],[2005,-351],[2021,-358],[2034,-360],[2041,-352],[2045,-347]]],
    apron:[[2000,-349],[2011,-356],[2031,-363],[2058,-363],[2057,-349],[2030,-320],[2008,-321],[1997,-333]],
    curbs:[[[2010,-351],[2018,-355],[2023,-356]],[[2048,-357],[2051,-353],[2050,-349]]]
  },
  burger:{
    roads:[[[2357,-401],[2358,-384],[2364,-381],[2378,-382],[2385,-381],[2391,-370],[2394,-364]],
           [[2410,-362],[2400,-356],[2395,-359],[2392,-368]]],
    apron:[[2355,-383],[2389,-387],[2404,-379],[2409,-352],[2389,-329],[2354,-352],[2342,-369]],
    curbs:[[[2362,-391],[2363,-386],[2366,-385],[2376,-386]],[[2399,-380],[2405,-375],[2405,-365]]]
  },
  drive:{
    roads:[[[2310,-403],[2309,-388],[2304,-380],[2309,-368],[2316,-355]],
           [[2277,-399],[2279,-381],[2288,-361],[2299,-338],[2314,-339],[2319,-346],[2316,-355]]],
    apron:[[2277,-380],[2309,-389],[2333,-348],[2297,-327],[2280,-359]],
    curbs:[[[2285,-383],[2290,-383],[2300,-386]],[[2315,-386],[2320,-377]]]
  },
  chicken:{
    roads:[[[2399,-310],[2378,-327],[2367,-335],[2353,-331],[2341,-326],[2338,-319],[2344,-308]],
           [[2354,-275],[2356,-291],[2352,-297],[2344,-308]]],
    apron:[[2312,-311],[2325,-327],[2345,-331],[2363,-301],[2333,-272],[2319,-287]],
    curbs:[[[2346,-327],[2351,-320],[2354,-312]],[[2318,-299],[2323,-286]]]
  }
};
const paved=new Set(['asphalt','concrete','brick','tile','wood','metal']);
function inside(x,z,points){
  let yes=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const [a,b]=points[i],[c,d]=points[j];
    if((b>z)!==(d>z)&&x<a+(z-b)*(c-a)/(d-b))yes=!yes;
  }
  return yes;
}
function segments(line){
  return line.slice(1).map(([u,v],i)=>{
    const [x,z]=line[i],dx=u-x,dz=v-z,l2=dx*dx+dz*dz;
    return (a,b)=>{const t=Math.max(0,Math.min(1,((a-x)*dx+(b-z)*dz)/l2));return (a-x-dx*t)**2+(b-z-dz*t)**2};
  });
}
export function bake(name){
  const plan=layout[name], {roads,apron,concrete,curbs}=plan;
  const edges=roads.flatMap(segments);
  const all=[...apron,...roads.flat()];
  const min=k=>Math.floor(Math.min(...all.map(p=>p[k])))-5,max=k=>Math.ceil(Math.max(...all.map(p=>p[k])))+5;
  const h=(x,z)=>+g.heightAt(x,z,'ground').toFixed(3);
  const cells=[],coverage=new Set();
  // Align to the terrain triangles. Sample the four quarters so we keep a
  // little overlap at asphalt seams, but leave surveyed streets uncovered.
  for(let x=min(0);x<=max(0);x++)for(let z=min(1);z<=max(1);z++){
    const u=x+.5,v=z+.5;
    if(!inside(u,v,apron)&&!edges.some(f=>f(u,v)<15.21))continue;
    if([.17,.5,.83].every(i=>[.17,.5,.83].every(j=>paved.has(g.surfaceAt(x+i,z+j,'ground')))))continue;
    coverage.add(x+','+z);
    cells.push([x,z,h(x,z),h(x,z+1),h(x+1,z+1),h(x+1,z),concrete&&inside(u,v,concrete)?1:0]);
  }
  let probes=0;
  for(const road of roads)for(let i=1;i<road.length;i++){
    const [x,z]=road[i-1],[u,v]=road[i],dx=u-x,dz=v-z,L=Math.hypot(dx,dz);
    for(let j=0;j<=Math.ceil(4*L);j++)for(let s=-1.6;s<=1.601;s+=.4){
      const t=j/Math.ceil(4*L),a=x+t*dx-s*dz/L,b=z+t*dz+s*dx/L;
      probes++;
      if(!paved.has(g.surfaceAt(a,b,'ground'))&&!coverage.has(Math.floor(a)+','+Math.floor(b))){
        const x=Math.floor(a),z=Math.floor(b);
        coverage.add(x+','+z);cells.push([x,z,h(x,z),h(x,z+1),h(x+1,z+1),h(x+1,z),0]);
      }
    }
  }
  const curve=curbs.map(path=>path.flatMap(([x,z],i)=>{
    if(i===0)return [[x,z,h(x,z)]];
    const [a,b]=path[i-1],n=Math.ceil(Math.hypot(x-a,z-b)/2);
    return Array.from({length:n},(_,k)=>{const u=a+(x-a)*(k+1)/n,v=b+(z-b)*(k+1)/n;return [u,v,h(u,v)]});
  }));
  console.log(name,cells.length,'square metres of infill;',probes,'lane samples');
  return {cells,curve,roads};
}
if(process.argv[1]===new URL(import.meta.url).pathname){
 const base='refs/shots/strip/critic';
 mkdirSync(base,{recursive:true});
 const names={};
 for(const [key,real] of Object.entries(sources)){
   const file='tools/city/heroes/strip-'+key+'/hero.json';
   const model=JSON.parse(readFileSync(file));
   names[key]=gameName(real);model.name=names[key];writeFileSync(file,JSON.stringify(model,null,1)+'\n');
 }
 writeFileSync(base+'/signs.json',JSON.stringify(names));
 for(const name of Object.keys(layout))writeFileSync(base+'/'+name+'.json',JSON.stringify(bake(name)));
}
