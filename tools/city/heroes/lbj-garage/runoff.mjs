// Wind-driven rain in the two exposed approaches and concentrated runoff
// alongside the parapets. One draw per approach, no work in dry weather.
import * as T from 'three/webgpu';
import { tsl } from '../../../../src/client/render/tsl.ts';
import { environment, moving, particleLight, skyOpen } from '../../../../src/client/render/api.ts';
const { attribute, vec3, positionLocal, positionWorld }=tsl;
export function runoff(ctx,info){
  const loop=info.slug==='lbj-garage';
  const n=ctx.tier==='low'?2300:4100;
  const pos=new Float32Array(12*n),factors=new Float32Array(12*n),indices=new Uint16Array(n*6);
  let state=1292;
  function random(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;}
  for(let i=0;i<n;i++){
    const edge=i<n*.14;
    const x=loop?(edge?18.04+random()*.4:17.9+random()*33):31+random()*43;
    const y=loop?-51+random()*72:(edge?-22.15+random()*.36:-36+random()*18);
    const floor=loop?11:6,range=edge?14:20;
    const phase=random(),speed=(8.5+random()*2.4)/range;
    const h=.13+random()*(edge?.39:.19),width=edge?.018:.012;
    for(let k=0;k<4;k++){
      const top=k>1,side=(k===0||k===3)?-1:1;
      pos.set([x+side*width-(top?h*.16:0),floor+(top?h:0),-y+side*width],12*i+k*3);
      factors.set([phase,speed,range],12*i+k*3);
    }
    const u=i*4;indices.set([u,u+1,u+2,u,u+2,u+3],6*i);
  }
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.BufferAttribute(pos,3));
  geom.setAttribute('fall',new T.BufferAttribute(factors,3));
  geom.setIndex(new T.BufferAttribute(indices,1));
  geom.computeBoundingSphere();geom.boundingSphere.radius+=20;
  const mat=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,side:T.DoubleSide});
  mat.forceSinglePass=true;
  const fall=attribute('fall','vec3');
  const drift=t=>{
    const a=fall.x.add(t.mul(fall.y)).fract();
    return positionLocal.add(vec3(a.mul(2.5),a.oneMinus().mul(fall.z),a.mul(.57)));
  };
  mat.positionNode=moving(drift(environment.time),drift(environment.timePrevious));
  mat.colorNode=particleLight(vec3(.74,.84,1),{thickness:.24}).add(.13);
  mat.opacityNode=skyOpen(positionWorld).mul(environment.rain).mul(.36);
  const mesh=new T.Mesh(geom,mat);
  mesh.rotation.y=info.yaw;mesh.position.set(info.origin[0],0,info.origin[2]);
  mesh.renderOrder=40;ctx.scene.add(mesh);
  return {update(){mesh.visible=environment.rain.value>.01;},dispose(){ctx.scene.remove(mesh);geom.dispose();mat.dispose();}};
}
