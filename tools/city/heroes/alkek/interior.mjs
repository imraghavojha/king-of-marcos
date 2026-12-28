import { diffuser } from './diffuser.mjs';
import { dress } from './decor.mjs';
import * as T from 'three/webgpu';
import {markStatic,nits,render,surface} from '../../../../src/client/render/api.ts';

function instances(parent,geom,mat,count){
  const mesh=new T.InstancedMesh(geom,mat,Math.max(1,count));
  mesh.count=0;mesh.receiveShadow=true;parent.add(mesh);
  return mesh;
}
const temp=new T.Object3D(),up=new T.Vector3(0,1,0),dir=new T.Vector3();
function place(mesh,x,y,z,w,h,d,yaw=0,tilt=0,color){
  temp.position.set(x,y,z);temp.rotation.set(tilt,yaw,0,'YXZ');
  temp.scale.set(w,h,d);temp.updateMatrix();
  if(color)mesh.setColorAt(mesh.count,color);
  mesh.setMatrixAt(mesh.count++,temp.matrix);
}
function rod(mesh,a,b,r){
  dir.subVectors(b,a);
  temp.position.lerpVectors(a,b,.5);
  temp.scale.set(r,dir.length(),r);
  temp.quaternion.setFromUnitVectors(up,dir.normalize());temp.updateMatrix();
  mesh.setMatrixAt(mesh.count++,temp.matrix);
}
const matte=(color,roughness=.75)=>surface(new T.MeshStandardNodeMaterial({color,roughness}),{sheltered:true});
function lighting(ctx,info,fixtures){
  const {lights}=fixtures;
  const mat=matte(0xf6f6f0);
  mat.emissiveNode=nits(0xfff8ed,1740);
  const lenses=instances(ctx.scene,new T.PlaneGeometry(),mat,lights.length);
  const cases=instances(ctx.scene,new T.BoxGeometry(),matte(0xb1b1a9),lights.length);
  if(info.slug==='lbj-center'){
    cases.material.color.set(0xffffff);
    cases.material.map=diffuser(cases.geometry);
  }
  const garage=info.slug==='lbj-garage',limit=garage?32:ctx.tier==='low'?100:162;
  for(const [x,y,z,cd] of lights){
    const strip=cd===1810;
    const w=garage?1.55:strip?2.76:1.2,d=garage?.16:strip?.114:.6;
    place(lenses,x,y+.11,z,w,d,1,info.yaw+(strip?.14:0),Math.PI/2);
    place(cases,x,y+.16,z,w+.06,.09,d+.06,info.yaw+(strip?.14:0));
  }
  markStatic(lenses);markStatic(cases);
  const available=Array.from({length:limit},()=>render.lights.add({position:[0,0,0],color:0xfffaf0,
    candela:0,radius:6.2,direction:[0,-1,0],angle:1.35,softness:.58}));
  const prev=new T.Vector3(Infinity,0,0),close=[];
  const radiance=lights.map(([x,y,z,cd,radius])=>({position:[x,y,z],candela:cd,radius,d:0,
    room:new T.Box3(new T.Vector3(x-10,y-(radius===10?8.9:cd>1550?7:5.18),z-10),new T.Vector3(x+10,y+.24,z+10))}));
  let enabled=false;
  function update(){
    const eye=ctx.camera.position;
    if(!enabled||prev.distanceToSquared(eye)<.6)return;
    prev.copy(eye);close.length=0;
    for(const light of radiance){
      const [x,y,z]=light.position,dy=y-eye.y;
      if(dy<-.25||dy>(light.radius===10?8.9:6))continue;
      light.d=(x-eye.x)**2+(z-eye.z)**2+dy*dy;
      if(light.d<26*26)close.push(light);
    }
    close.sort((a,b)=>a.d-b.d);
    for(let i=0;i<limit;i++){
      if(i<close.length)available[i].set(close[i]);else available[i].candela=0;
    }
  }
  return {update,change(on){
    enabled=lenses.visible=on;prev.x=Infinity;
    if(!on)for(const l of available)l.candela=0;
    update();
  },dispose(){
    for(const l of available)l.remove();
    cases.material.map?.dispose();
    for(const m of [lenses,cases]){ctx.scene.remove(m);m.dispose();m.geometry.dispose();m.material.dispose();}
  }};
}
export function interior(ctx,info,fixtures){
  const root=new T.Group();
  root.position.set(info.origin[0],0,info.origin[2]);root.rotation.y=info.yaw;ctx.scene.add(root);
  const electric=lighting(ctx,info,fixtures);
  const panes=instances(root,new T.PlaneGeometry(),surface(new T.MeshStandardNodeMaterial({
    roughness:.16,color:0x425970,transparent:true,opacity:.32,side:T.DoubleSide,depthWrite:false
  }),{porosity:0,snow:0}),fixtures.panes.length);
  panes.renderOrder=10;panes.material.forceSinglePass=true;
  const owners=new Map();
  for(const [id,x,y,b,w,h,a] of fixtures.panes){
    if(!owners.has(id))owners.set(id,[]);owners.get(id).push(panes.count);place(panes,x,b+h/2,-y,w,h,1,a);
  }
  const bars=instances(root,new T.CylinderGeometry(1,1,1,8,1,true),matte(0x454c53,.36),fixtures.rails.length*8);
  for(const [,A,B] of fixtures.rails){
    const a=new T.Vector3(A[0],A[2],-A[1]),b=new T.Vector3(B[0],B[2],-B[1]);
    rod(bars,a,b,.043);a.y-=.26;b.y-=.26;rod(bars,a,b,.025);
    for(const t of [0,.5,1]){
      const p=a.clone().lerp(b,t),q=p.clone();q.y+=.25;
      rod(bars,p,q,.025);const tip=q.clone();tip.x+=.077;rod(bars,q,tip,.024);
    }
  }
  const details=dress(root,ctx,info,fixtures);markStatic(root);
  let whole;
  return {root,change(on){electric.change(on);details.change(on);},update(){electric.update();details.update();},break(id){details.break(id);
    if(owners.has(id)){whole??=panes.instanceMatrix.array.slice();for(const i of owners.get(id))panes.setMatrixAt(i,new T.Matrix4().makeScale(0,0,0));panes.instanceMatrix.needsUpdate=true;}
  },mend(){details.mend();if(whole){panes.instanceMatrix.array.set(whole);panes.instanceMatrix.needsUpdate=true;}
  },dispose(){
    electric.dispose();ctx.scene.remove(root);
    root.traverse(m=>{if(m.isMesh){m.dispose?.();m.geometry.dispose();m.material.map?.dispose();m.material.dispose();}});
  }};
}
