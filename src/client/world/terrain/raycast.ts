import { Box3, Ray, Triangle, Vector3 } from 'three/webgpu';
import { materials, type HeightField } from '../../../shared/height.ts';
import type { Hit, SurfaceId, Vec3 } from '../../../shared/types.ts';

// Step across the actual terrain triangles. Test every extrusion once per
// visited 16 m cell so a shot can strike a 5 cm handrail or a bridge soffit.
export function groundRay(h:HeightField) {
  const ray=new Ray(), point=new Vector3(), normal=new Vector3(), bounds=new Box3();
  const q=Array.from({length:8},()=>new Vector3());
  const a=h.solids;
  const seen=new Set<number>();
  let best=Infinity;
  let surface:SurfaceId|undefined;
  const triangle=(i:number,j:number,k:number,mat?:SurfaceId)=>{
    if(!ray.intersectTriangle(q[i],q[j],q[k],false,point))return;
    const d=point.distanceTo(ray.origin);
    if(d>best)return;
    best=d;
    surface=mat??h.surfaceAt(point.x,point.z,'terrain');
    Triangle.getNormal(q[i],q[j],q[k],normal);
    if(normal.dot(ray.direction)>0)normal.negate();
  };
  const quad=(i:number,j:number,k:number,l:number,mat?:SurfaceId)=>{
    triangle(i,j,k,mat);triangle(k,l,i,mat);
  };
  const solid=(p:number)=>{
    bounds.makeEmpty();
    for(let i=0;i<4;i++){
      q[i].fromArray(a,p+3*i);
      bounds.expandByPoint(q[i]);
    }
    bounds.min.y-=a[p+12];
    if(!ray.intersectsBox(bounds))return;
    for(let i=0;i<4;i++)q[i+4].copy(q[i]).y-=a[p+12];
    const mat=materials[a[p+14]];
    quad(0,1,2,3,mat);quad(4,5,6,7,mat);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      quad(i,j,j+4,i+4,mat);
    }
  };
  return (o:Vec3,d:Vec3,limit:number):Hit|null=>{
    if(limit<0||!Number.isFinite(limit))return null;
    ray.origin.fromArray(o);ray.direction.fromArray(d).normalize();
    const {x:dx,z:dz}=ray.direction;
    const sx=dx<0?-2:2,sz=dz<0?-2:2;
    let x=2*Math.floor(o[0]/2),z=2*Math.floor(o[2]/2);
    let tx=dx?(x+(dx>0?2:0)-o[0])/dx:Infinity;
    let tz=dz?(z+(dz>0?2:0)-o[2])/dz:Infinity;
    let bucket:readonly number[]|undefined;
    seen.clear();best=limit;surface=undefined;
    for(let t=0;t<=best;){
      const list=h.nearby(x+1,z+1);
      if(list!==bucket){
        for(const p of list)if(!seen.has(p)){seen.add(p);solid(p);}
        bucket=list;
      }
      q[0].set(x,h.terrainHeight(x,z),z);
      q[1].set(x+2,h.terrainHeight(x+2,z),z);
      q[2].set(x,h.terrainHeight(x,z+2),z+2);
      q[3].set(x+2,h.terrainHeight(x+2,z+2),z+2);
      quad(1,0,2,3);
      const water=h.waterLevel(x+1,z+1);
      if(Number.isFinite(water)&&ray.direction.y<0){
        const f=(water-o[1])/ray.direction.y;
        if(f>=t&&f<=Math.min(tx,tz,best)){
          best=f;surface='water';normal.set(0,1,0);
        }
      }
      if(tx<tz){t=tx;tx+=sx/dx;x+=sx;}
      else{t=tz;tz+=sz/dz;z+=sz;}
    }
    if(!surface)return null;
    return {point:ray.at(best,point).toArray(),normal:normal.toArray(),distance:best,surface,building:-1,panel:-1};
  };
}
