// Bake three diffuse bounces in the renderer's KMPB layout. Window openings
// admit the sky, and the temporary scenery never leaves an imprint.
import {readFileSync,writeFileSync} from 'node:fs';
import {Color} from 'three';
import {bakeProbes,conditions} from '../../../../src/client/render/bake.ts';
import {readMeshes} from '../../../../src/client/world/buildings/mesh-file.ts';

for(const slug of process.argv.slice(2)){
  const root=new URL('../'+slug+'/',import.meta.url);
  const venue=JSON.parse(readFileSync(new URL('venue.json',root)));
  const {near,inside}=readMeshes(new Uint8Array(readFileSync('assets/built/city/buildings/heroes/'+slug+'.mesh')).buffer);
  for(const volume of venue.volumes){
    const {low,high,spacing,name}=volume;
    if(process.env.VOLUMES&&!process.env.VOLUMES.split(',').includes(name))continue;
    const coords=[],tints=[],glow=[];
    for(const g of [near,inside]){
      const count=venue.firstSet==null?g.index.length:g.ranges[venue.firstSet*2]??g.index.length;
      for(let i=0;i<count;i+=3){
        const vertices=g.index.subarray(i,i+3),v=vertices[0],idx=v*4;
        if(low.some((lo,k)=>vertices.every(j=>g.position[j*3+k]+venue.origin[k]<lo-6)||vertices.every(j=>g.position[j*3+k]+venue.origin[k]>high[k]+6)))continue;
        for(const j of vertices)for(let k=0;k<3;k++)coords.push(g.position[j*3+k]+venue.origin[k]);
        for(let k=0;k<3;k++){
          const t=(g.tint[idx+k]/255)**2;
          tints.push(t);
          glow.push(t*g.info[idx+2]/255*340);
        }
      }
    }
    const lights=venue.lamps.filter(l=>l.group!=='fire'&&low.every((v,i)=>l.position[i]>v-l.radius&&l.position[i]<high[i]+l.radius)).map(l=>({
      ...l,color:new Color(l.color).toArray(),...(l.group==='diffuser'?{direction:[0,-1,0],angle:1.49}:{})
    }));
    const day=slug==='stadium'?conditions(365,23,'clear'):conditions(2,14,'overcast');
    const bytes=await bakeProbes({triangles:new Float32Array(coords),albedo:new Float32Array(tints),glow:new Float32Array(glow),bounds:{min:low,max:high},spacing,
      lights,rays:24,bounces:3,sun:day.sun,sky:day.sky});
    writeFileSync(new URL(volume.file,root),new Uint8Array(bytes));
    console.log(slug,name,coords.length/9,lights.length,bytes.byteLength);
  }
}
