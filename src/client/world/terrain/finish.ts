import * as T from 'three/webgpu';
import { tsl, type Node } from '../../render/tsl.ts';
import type { ClientContext } from '../../core/context.ts';
import { loadArray, releasePixels } from '../texture-array.ts';
import type { DecalSink } from './scars.ts';

const {texture,mix,vec2,vec3,float,int,normalView,cameraViewMatrix,uniform}=tsl;
const count=12;
export type Scans={colour:T.Texture;relief:T.Texture;macro:T.DataTexture};
export async function loadScans(ctx:ClientContext):Promise<Scans>{
  const bc=ctx.renderer.hasFeature('texture-compression-bc')&&!ctx.params.has('rawGround');
  const read=(path:string)=>ctx.assets.buffer('city/ground/'+path);
  const array=async (name:string)=>{
    const map=await loadArray(ctx.assets,'city/ground/'+name+'.bc7','city/ground/preview/'+name+'.bc7',1024,count,bc);
    map.wrapS=map.wrapT=T.RepeatWrapping;
    if(name==='colour') map.colorSpace=T.SRGBColorSpace;
    map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
    map.anisotropy=ctx.tier==='high'?4:2;map.needsUpdate=true;
    return map;
  };
  const [colour,relief,data]=await Promise.all([array('colour'),array('relief'),read('macro.bin')]);
  const macro=new T.DataTexture(new Uint8Array(data),512,512);
  releasePixels(macro);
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
  // Immutable street chunks have already released their uploaded vertices on removal.
  if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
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
export function finish(m:T.MeshStandardNodeMaterial,height:Node,porosity:number,puddles:number,seep?:number|Node,basin?:Node){
  if(shared)return api.surface(m,{height,porosity,puddles,snow:1,seep,basin});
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
const patch=(p:Node)=>p.mul(.295).add(.5).floor();
const offset=(set:Scans,cell:Node)=>texture(set.macro,cell.mul(.0731)).level(0).rg.mul(4.18);
/** How far `sampleGround` moves the scan at this place. */
export const moved=(set:Scans,p:Node)=>offset(set,patch(p));
/** `flat` is the place before relief moved it. The size of a pixel and the patches are taken from there, because the moved one has edges. */
/** `edge` is where the second reading shows the ground `under` this one instead of the same again. `share` is how much of that comes through, half where two soils meet. */
export function sampleGround(set:Scans,p:Node,layer:Node,regular:Node,edge:Node,flat:Node=p,under:Node=float(0),share:Node=float(0)){
  const grid=flat.mul(.295),center=patch(flat);
  const weight=grid.sub(center).abs();
  const cross=weight.x.max(weight.y).smoothstep(.16,.48);
  const uv=p.mul(.5);
  const dx=flat.mul(.5).dFdx(),dy=flat.mul(.5).dFdy();
  const a=scan(set,uv.add(offset(set,center).mul(float(1).sub(regular))),layer,dx,dy);
  const b=scan(set,uv.add(offset(set,grid.floor()).mul(float(1).sub(regular))),edge.select(under,layer),dx,dy);
  // Use a height-biased fade to keep stones and leaves defined.
  const t=cross.add(b.c.a.sub(a.c.a).mul(cross.mul(float(1).sub(cross)).mul(2))).clamp();
  // The higher grain wins, by the same rule from both sides, so the line where first and second change places does not show.
  const between=share.add(b.c.a.sub(a.c.a).mul(share.mul(share.oneMinus())).mul(3)).clamp();
  const fade=edge.select(between,t);
  return {c:mix(a.c,b.c,fade),n:mix(a.n,b.n,fade),ground:b};
}
export function perturb(xy:Node,strength:Node){
  const v=vec3(xy.x,0,xy.y.negate()).mul(strength);
  return normalView.add(cameraViewMatrix.mul(tsl.vec4(v,0)).xyz).normalize();
}
export function asClass(layer:Node,id:number){
  return float(1).sub(layer.sub(id).abs().smoothstep(.01,.49));
}
