// Local fixtures reflected from walls and ceilings. KMPB v1, RGB L1 + L0.
// Bake after hero.ts build. Static bounce only. Direct lights remain switchable.
import { readFileSync, writeFileSync } from 'node:fs';
import { DataUtils } from 'three';
import { World } from '../../../../src/sim/world.ts';
import { loadCityTile } from '../../../../src/shared/city-load.ts';
for(const slug of ['alkek','lbj-center','lbj-garage']){
  const dir='tools/city/heroes/'+slug+'/';
  const {lights}=JSON.parse(readFileSync(dir+'fixtures.json'));
  const scene=loadCityTile(readFileSync('assets/built/city/buildings/heroes/'+slug+'.panels').buffer);
  const world=new World(scene.buildings);
  const [origin,counts,step]={
    alkek:[[-439,-3,-10],[39,19,57],2],
    'lbj-center':[[ -607,5,-61],[63,13,60],2.2],
    'lbj-garage':[[-674,13,-85],[48,9,48],2],
  }[slug];
  const [nx,ny,nz]=counts;
  const bytes=new ArrayBuffer(44+24*nx*ny*nz);
  new Uint32Array(bytes,0,5).set([0x42504d4b,1,...counts]);
  new Float32Array(bytes,20,6).set([...origin,step,step,step]);
  const out=new Uint16Array(bytes,44);
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const x=origin[0]+step*i,y=origin[1]+step*j,z=origin[2]+step*k;
    let r=0,g=0,b=0,e=0;
    for(const [X,Y,Z,power,radius] of lights){
      const dx=X-x,dy=Y-y,dz=Z-z,d2=dx*dx+dy*dy+dz*dz;
      if(d2>radius*radius*3||dy<-.6||dy>7) continue;
      const d=Math.max(.01,Math.sqrt(d2));
      const hit=world.ray(x,y,z,dx/d,dy/d,dz/d,d-.08);
      if(hit>=0)continue;
      const gain=power*.6/(d2+5)*(1-d/(radius*1.8));
      r+=gain*dx/d;g+=gain*dy/d;b+=gain*dz/d;e+=gain;
    }
    let index=((k*ny+j)*nx+i)*12;
    for(const tint of [1,.87,.71])for(const value of [r*.4,g*.4,b*.4,e])out[index++]=DataUtils.toHalfFloat(tint*value);
  }
  writeFileSync(dir+'indirect.bin',new Uint8Array(bytes));
  console.log(slug,bytes.byteLength);
}
