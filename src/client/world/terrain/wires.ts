import * as T from 'three/webgpu';
import { tsl } from '../../render/tsl.ts';
import type { HeightField } from '../../../shared/height.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { fixed } from './finish.ts';

// One ribbon batch for the network. Extrusion is in screen pixels and the
// opacity carries fractional coverage as a conductor becomes subpixel.
export function cables(data:Float32Array,h:HeightField){
  const positions:number[]=[],side:number[]=[],tangents:number[]=[],indices:number[]=[];
  const spans:{x:number,z:number,offset:number}[]=[];
  for(let p=0;p<data.length;p+=8){
    if(data[p+5]!==1||data[p+6]<0)continue;
    const q=data[p+6]*8;
    // A side street utility run can end at the freeway. Do not span a
    // deck at face height just because two candidate poles are aligned.
    let clear=true;
    const segments=Math.ceil(Math.hypot(data[p]-data[q],data[p+2]-data[q+2])/2);
    for(let j=0;j<=segments;j++){
      const t=j/segments;
      const x=data[p]+t*(data[q]-data[p]),z=data[p+2]+t*(data[q+2]-data[p+2]);
      const y=data[p+1]+t*(data[q+1]-data[p+1])+8.42-3.6*t*(1-t);
      if(y<h.heightAt(x,z)+4.8){clear=false;break;}
    }
    if(!clear)continue;
    spans.push({x:(data[p]+data[q])*.5,z:(data[p+2]+data[q+2])*.5,offset:indices.length});
    for(const offset of [-.88,0,.88]){
      const top=(i:number):Vec3=>[data[i]-offset*data[i+4],data[i+1]+8.42,data[i+2]+offset*data[i+3]];
      const a=top(p),b=top(q);
      for(let i=0;i<=12;i++){
        const t=i/12,k=side.length;
        const point:Vec3=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-3.6*t*(1-t),a[2]+(b[2]-a[2])*t];
        const v:Vec3=[b[0]-a[0],b[1]-a[1]-3.6*(1-2*t),b[2]-a[2]];
        positions.push(...point,...point);side.push(-1,1);tangents.push(...v,...v);
        if(i<12)indices.push(k,k+1,k+2,k+1,k+3,k+2);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('across',new T.Float32BufferAttribute(side,1));
  geo.setAttribute('axis',new T.Float32BufferAttribute(tangents,3));
  const all=Uint32Array.from(indices);
  // The visible list changes only when crossing a cell. Upload its marked
  // range on that version change instead of resending every wire per frame.
  const visible=new T.BufferAttribute(new Uint32Array(all.length),1);
  geo.setIndex(visible);
  const {attribute,cameraPosition,cameraProjectionMatrix,screenSize,positionLocal,positionWorld,float}=tsl;
  const mat=new T.MeshBasicNodeMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,color:0x211e1a});
  const direction=positionLocal.sub(cameraPosition);
  const lateral=attribute('axis','vec3').cross(direction).normalize();
  const perPixel=direction.length().div(cameraProjectionMatrix.element(1).y.mul(screenSize.y)).mul(2);
  mat.positionNode=positionLocal.add(lateral.mul(attribute('across','float')).mul(perPixel.mul(.72).max(.016)));
  const dist=positionWorld.sub(cameraPosition).length();
  mat.opacityNode=float(1).sub(dist.smoothstep(64,180)).mul(float(25).div(dist).clamp(.26,.92));
  mat.forceSinglePass=true;
  const mesh=new T.Mesh(geo,mat);mesh.name='Distribution wires';fixed(mesh);
  let oldX=Infinity,oldZ=Infinity;
  const update=(x:number,z:number)=>{
    if(Math.abs(oldX-x)+Math.abs(oldZ-z)<31)return;
    oldX=x;oldZ=z;
    let count=0;
    for(const span of spans){
      if((span.x-x)**2+(span.z-z)**2>280**2)continue;
      visible.array.set(all.subarray(span.offset,span.offset+216),count);
      count+=216;
    }
    geo.setDrawRange(0,count);
    if(count){visible.addUpdateRange(0,count);visible.needsUpdate=true;}
  };
  return {mesh,update};
}
