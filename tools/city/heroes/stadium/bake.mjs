// Diffuse one-bounce bake for fixed indoor lights. Sample equal solid angles on the
// sphere and project the hit radiance onto the four coefficients the renderer uses.
import {readFileSync,writeFileSync} from 'node:fs';
import {BufferGeometry,BufferAttribute,Ray,Vector3,DoubleSide,Color,DataUtils} from 'three';
import {MeshBVH} from 'three-mesh-bvh';
import {readMeshes} from '../../../../src/client/world/buildings/mesh-file.ts';
const n=36,dirs=Array.from({length:n},(_,i)=>{
  const y=1-2*(i+.5)/n,r=Math.sqrt(1-y*y),a=i*2.39996323;
  return new Vector3(r*Math.cos(a),y,r*Math.sin(a));
});
for(const slug of process.argv.slice(2)){
  const root=new URL('../'+slug+'/',import.meta.url),file=new URL('venue.json',root);
  const venue=JSON.parse(readFileSync(file)),info=JSON.parse(readFileSync(new URL('hero.json',root)));
  const {near,inside}=readMeshes(new Uint8Array(readFileSync('assets/built/city/buildings/heroes/'+slug+'.mesh')).buffer);
  const geometry=new BufferGeometry(),positions=[],reflectance=[],idx=[];
  for(const g of [near,inside]){
    const start=positions.length/3;
    for(let j=0;j<g.position.length;j++){
      positions.push(g.position[j]+info.origin[j%3]);reflectance.push((g.tint[Math.floor(j/3)*4+j%3]/255)**2);
    }
    const count=venue.firstSet===undefined?g.index.length:g.ranges[venue.firstSet*2]??g.index.length;
    for(let j=0;j<count;j++)idx.push(start+g.index[j]);
  }
  geometry.setAttribute('position',new BufferAttribute(new Float32Array(positions),3));geometry.setIndex(idx);
  const bvh=new MeshBVH(geometry),ray=new Ray(),shadow=new Ray(),toLight=new Vector3();
  const lights=venue.lamps.filter(l=>l.group!=='fire').map(l=>({...l,rgb:new Color(l.color).toArray(),p:new Vector3(...l.position)}));
  for(const volume of venue.volumes){
    const {low,high,spacing,name}=volume;
    const counts=high.map((v,i)=>Math.ceil((v-low[i])/spacing)+1);
    const step=high.map((v,i)=>(v-low[i])/(counts[i]-1));
    const bytes=new ArrayBuffer(44+counts.reduce((a,b)=>a*b,24));
    new Uint32Array(bytes,0,5).set([0x42504d4b,1,...counts]);
    new Float32Array(bytes,20,6).set([...low,...step]);
    const values=new Uint16Array(bytes,44),irr=new Float64Array(12),rgb=new Float64Array(3);
    let pos=0;
    const nearby=lights.filter(l=>low.every((v,i)=>l.position[i]>v-l.radius&&l.position[i]<high[i]+l.radius));
    for(let z=0;z<counts[2];z++)for(let y=0;y<counts[1];y++)for(let x=0;x<counts[0];x++){
      ray.origin.set(low[0]+x*step[0],low[1]+y*step[1],low[2]+z*step[2]);irr.fill(0);
      for(const dir of dirs){
        ray.direction.copy(dir);
        const hit=bvh.raycastFirst(ray,DoubleSide,.046,30);if(!hit)continue;
        const normal=hit.face.normal;if(normal.dot(dir)>0)normal.negate();
        rgb.fill(0);
        for(const l of nearby){
          toLight.subVectors(l.p,hit.point);
          const d=toLight.length();if(d>=l.radius||d<.02)continue;
          toLight.multiplyScalar(1/d);
          const cosine=normal.dot(toLight);if(cosine<.001)continue;
          shadow.origin.copy(hit.point).addScaledVector(normal,.045);shadow.direction.copy(toLight);
          if(bvh.raycastFirst(shadow,DoubleSide,.02,d-.08))continue;
          const energy=l.candela*cosine*(1-(d/l.radius)**4)**2/Math.max(1,d*d);
          for(let c=0;c<3;c++)rgb[c]+=energy*l.rgb[c];
        }
        for(let c=0;c<3;c++){
          const v=rgb[c]*reflectance[hit.face.a*3+c]/n;
          irr[4*c]+=2*v*dir.x;irr[4*c+1]+=2*v*dir.y;irr[4*c+2]+=2*v*dir.z;irr[4*c+3]+=v;
        }
      }
      for(const v of irr)values[pos++]=DataUtils.toHalfFloat(v);
    }
    volume.file=name+'.bin';writeFileSync(new URL(volume.file,root),new Uint8Array(bytes));console.log(slug,name,counts);
  }
  writeFileSync(file,JSON.stringify(venue,null,1)+'\n');
}
