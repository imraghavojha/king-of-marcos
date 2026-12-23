import {g} from './levels.mjs';
import {World} from '../../../../src/sim/world.ts';
import {loadCityTile,Structure} from '../../../../src/shared/city-load.ts';
import {readFileSync} from 'node:fs';
for(const slug of process.argv.slice(2)){
 const site=JSON.parse(readFileSync(new URL('../'+slug+'/site.json',import.meta.url)));
 const bytes=readFileSync('assets/built/city/buildings/heroes/'+slug+'.panels');
 const [building]=loadCityTile(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)).buildings;
 const w=new World([building],g);
 for (const [route,pts] of site.routes.entries()){
  const fails=new Set();let foot=pts[0][1],count=0;
  for(let i=1;i<pts.length;i++){
   const p=pts[i-1],q=pts[i],n=Math.ceil(Math.hypot(...p.map((v,k)=>v-q[k]))/.09);
   for(let j=0;j<=n;j++){
    const [x,y,z]=p.map((v,k)=>v+(q[k]-v)*j/n);
    foot=w.groundHeight(x,z,foot+.38);
    if (w.blocked(x,foot,z,.33,1.74)||Math.abs(foot-y)>.55){
      if(fails.size<2)fails.add([x,foot,z].map(n=>n.toFixed(2)).join(' '));
      count++;
    }
   }
  }
  console.log(slug,route,count?'BLOCKED '+count+' at '+[...fails].join(', '):'clear');
  if(count)process.exitCode=1;
 }
 const s=new Structure(building);
 for(const [name,list] of Object.entries(site.groups))if(name.startsWith('Stage'))console.log(name,s.remove(list).length,'lost');
}
