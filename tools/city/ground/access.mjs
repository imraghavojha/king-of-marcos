// Verify the shared material sampler across the full queue corridor,
// including inside the canopy footprint. No render-only drape counts.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {loadHeight} from '../../../src/shared/height.ts';
const h=loadHeight(readFileSync(process.argv[2]??'assets/built/city/ground/height.bin').buffer);
const plans=JSON.parse(readFileSync(new URL('./forecourts.json',import.meta.url)));
const ok=new Set(['asphalt','concrete','brick','tile','wood','metal']);
let total=0,failed=0,raised=0;
for(const [name,site] of Object.entries(plans)){
  let gaps=0,samples=0,lips=0;
  for(const path of site.roads)for(let j=1;j<path.length;j++){
    const [x,z]=path[j-1],[u,v]=path[j],dx=u-x,dz=v-z;
    const len=Math.hypot(dx,dz),steps=Math.ceil(len*4);
    for(let i=0;i<=steps;i++)for(let q=-8;q<=8;q++){
      const a=x+i*dx/steps-q*.2*dz/len,b=z+i*dz/steps+q*.2*dx/len;
      const surface=h.surfaceAt(a,b,'ground');
      if(!ok.has(surface))gaps++;
      if(h.heightAt(a,b,'ground')-h.terrainHeight(a,b)>.05)lips++;
      samples++;
    }
  }
  console.log(name,{samples,gaps,lips});
  raised+=lips;
  total+=samples;failed+=gaps;
}
console.log({total,failed,raised});
assert.equal(raised,0);
assert.equal(failed,0);
