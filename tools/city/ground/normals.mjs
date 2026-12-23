import { readFileSync } from 'node:fs';
import { loadHeight, GROUND_PATH, solidKinds, STRIDE } from '../../../src/shared/height.ts';
import { lid } from '../../../src/client/world/terrain/prism.ts';
const field=loadHeight(readFileSync('assets/built/'+GROUND_PATH).buffer),a=field.solids;
let checked=0,down=0,kind=0;
const counts={};
const batch={joint:[],face(p,q,r,s){
  for(const [b,c] of [[q,r],[r,s]]){
    const ny=(b[2]-p[2])*(c[0]-p[0])-(b[0]-p[0])*(c[2]-p[2]);
    if(!ny)continue;
    if(ny<0)down++;
    checked++;
    const key=solidKinds[kind];
    counts[key]=(counts[key]??0)+1;
  }
  this.joint.push(1,1,1,1,1,1,1,1);
}};
for(let p=0;p<a.length;p+=STRIDE){
  const pt=i=>[a[p+i],a[p+i+1],a[p+i+2]];
  batch.joint.length=0;kind=a[p+13];
  lid(batch,pt(0),pt(3),pt(6),pt(9),a[p+15],kind===2||kind===3);
}
console.log({checked,down,counts});
if(down)process.exitCode=1;
