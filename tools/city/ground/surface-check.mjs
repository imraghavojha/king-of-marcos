// Cross-check the compiled ground against the shared simulation query. The
// raw material run under a bridge or the river is not the uppermost floor.
import { readFileSync } from 'node:fs';
import { loadHeight, materials } from '../../../src/shared/height.ts';
const h=loadHeight(readFileSync(process.argv[2]).buffer);
const sites=JSON.parse(readFileSync(0,'utf8'));
const slab=new Uint8Array(sites.length*384*260);
let n=0;
for(const [cx,cz] of sites)for(let j=-130;j<130;j++)for(let i=-192;i<192;i++){
  const x=cx+i*.25,z=cz+j*.25;
  const id=h.materialAt(x,z);
  const surface=h.surfaceAt(x,z,'top');
  slab[n++]=materials[id]===surface?id:materials.indexOf(surface);
}
process.stdout.write(slab);
