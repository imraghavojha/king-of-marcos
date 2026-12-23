import * as T from 'three/webgpu';
import { tsl, type Node } from '../../render/tsl.ts';
import type { ClientContext } from '../../core/context.ts';
import { expand512 } from './fallback.ts';
import type { DecalSink } from './scars.ts';

const {texture,mix,vec2,vec3,float,int,normalView,cameraViewMatrix,uniform}=tsl;
const count=12;
export type Scans={colour:T.Texture;relief:T.Texture;macro:T.DataTexture};
export async function loadScans(ctx:ClientContext):Promise<Scans>{
  const bc=ctx.renderer.hasFeature('texture-compression-bc')&&!ctx.params.has('rawGround');
  const read=(path:string)=>ctx.assets.buffer('city/ground/'+path);
  const array=async (name:string)=>{
    const bytes=await read(name+'.bc7');
    let map:T.Texture;
    if(bc){
      const levels=[];
      let offset=0;
      for(let n=1024;n>=1;n>>=1){
        const length=Math.max(n,4)**2*count;
        levels.push({width:n,height:n,depth:count,data:new Uint8Array(bytes,offset,length)});
        offset+=length;
      }
      map=new T.CompressedArrayTexture(levels,1024,1024,count,T.RGBA_BPTC_Format);
    }else{
      map=new T.DataArrayTexture(expand512(bytes,count),512,512,count);
      map.generateMipmaps=true;
    }
    map.wrapS=map.wrapT=T.RepeatWrapping;
    if(name==='colour') map.colorSpace=T.SRGBColorSpace;
    map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
    map.anisotropy=ctx.tier==='high'?4:2;map.needsUpdate=true;
    return map;
  };
  const [colour,relief,data]=await Promise.all([array('colour'),array('relief'),read('macro.bin')]);
  const macro=new T.DataTexture(new Uint8Array(data),512,512);
  macro.wrapS=macro.wrapT=T.RepeatWrapping;
  macro.magFilter=T.LinearFilter;macro.minFilter=T.LinearMipmapLinearFilter;
  macro.generateMipmaps=true;macro.needsUpdate=true;
  return {colour,relief,macro};
}

import * as api from '../../render/api.ts';
export {api};
import type { Vec3 } from '../../../shared/types.ts';
export const previewWet=uniform(0),previewSnow=uniform(0);
export let shared=false;
export function configure(ctx:ClientContext){
  shared=(ctx.params.get('only')?.split(',').includes('render')??true);
}
export function fixed(mesh:T.Object3D){
  if(shared)api.markStatic(mesh);
}
export function changed(mesh:T.Mesh){
  if(!shared||!mesh.castShadow)return;
  mesh.geometry.computeBoundingBox();
  api.render.staticChanged(mesh.geometry.boundingBox!);
}
export const decal:DecalSink=({kind,position,radius,seed,yaw})=>{
  const emit=(p:Vec3,size:number)=>api.render.decals.add({
    kind:kind==='rut'?'mud':kind==='crater'?'scorch':kind,position:p,normal:[0,1,0],size,seed,turn:yaw,amount:.88,
  });
  if(kind==='rut'){
    for(let i=-2;i<=2;i++)emit([position[0]+i*radius*.32*Math.sin(yaw),position[1],position[2]+i*radius*.32*Math.cos(yaw)],radius*.48);
  }else emit(position,radius*2);
};
export function finish(m:T.MeshStandardNodeMaterial,height:Node,porosity:number,puddles:number){
  if(shared)return api.surface(m,{height,porosity,puddles,snow:1});
  // The standalone comparison rig has no sky-open map or decal pass.
  const rain=previewWet.mul(float(.33).add(float(1).sub(height).mul(.52)));
  m.colorNode=mix((m.colorNode as Node).mul(float(1).sub(rain.mul(.51))),vec3(.81,.82,.83),previewSnow);
  m.roughnessNode=(m.roughnessNode as Node).sub(rain.mul(.63)).clamp(.13,1);
  return m;
}

export function scan(set:Scans,uv:Node,layer:Node,dx:Node=uv.dFdx(),dy:Node=uv.dFdy()){
  return {
    c:texture(set.colour,uv).depth(int(layer)).grad(dx,dy),
    n:texture(set.relief,uv).depth(int(layer)).grad(dx,dy)
  };
}
// Two offset overlapping grids. Weight vanishes before crossing a cell
// boundary, so no random jump or derivative discontinuity reaches the screen.
export function sampleGround(set:Scans,p:Node,layer:Node,regular:Node,edge:Node){
  const grid=p.mul(.295),center=grid.add(.5).floor();
  const offset=(cell:Node)=>texture(set.macro,cell.mul(.0731)).level(0).rg.mul(4.18);
  const weight=grid.sub(center).abs();
  const cross=weight.x.max(weight.y).smoothstep(.16,.48);
  const uv=p.mul(.5);
  const dx=uv.dFdx(),dy=uv.dFdy();
  const a=scan(set,uv.add(offset(center).mul(float(1).sub(regular))),layer,dx,dy);
  const b=scan(set,uv.add(offset(grid.floor()).mul(float(1).sub(regular))),edge.select(0,layer),dx,dy);
  // Use a height-biased fade to keep stones and leaves defined.
  const t=cross.add(b.c.a.sub(a.c.a).mul(cross.mul(float(1).sub(cross)).mul(2))).clamp();
  const fade=edge.select(0,t);
  return {c:mix(a.c,b.c,fade),n:mix(a.n,b.n,fade),ground:b};
}
export function perturb(xy:Node,strength:Node){
  const v=vec3(xy.x,0,xy.y.negate()).mul(strength);
  return normalView.add(cameraViewMatrix.mul(tsl.vec4(v,0)).xyz).normalize();
}
export function asClass(layer:Node,id:number){
  return float(1).sub(layer.sub(id).abs().smoothstep(.01,.49));
}
