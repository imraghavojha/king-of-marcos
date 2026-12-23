import * as T from 'three/webgpu';
import type { HeightField } from '../../../shared/height.ts';
import { tsl } from '../../render/tsl.ts';
import { api,shared } from './finish.ts';

/** Centreline of the bend, inside the mapped banks. Distance drives debris
 * speed so the leaves continue around the elbow without running ashore. */
const path=new T.CatmullRomCurve3([[464,50],[469,80],[474,104],[467,120],[450,132],[428,146],[427,158],[438,185]]
  .map(([x,z])=>new T.Vector3(x,0,z)));
const count=56;

export function currentDirection(z:number){
  const bend=Math.max(0,Math.min(1,(z-103)/26,(161-z)/20));
  const angle=.13-1.29*bend;
  return [Math.sin(angle),Math.cos(angle)];
}

export class Drift {
  private mesh:T.InstancedMesh;
  private time=0;
  private stamp=-1;
  private point=new T.Vector3();
  private pose=new T.Object3D();
  constructor(scene:T.Scene){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute([-.042,0,0,0,.006,-.026,.057,.002,0,0,.006,.026],3));
    g.setIndex([0,2,1,0,3,2]);g.computeVertexNormals();
    this.mesh=new T.InstancedMesh(g,new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.65}),count);
    this.mesh.frustumCulled=false;
    this.mesh.name='Sewell drift';
    for(let i=0;i<count;i++)this.mesh.setColorAt(i,new T.Color([0xa57528,0xb36517,0x83512c,0x72732e][i%4]));
    scene.add(this.mesh);
  }
  update(dt:number,eye:T.Vector3,h:HeightField){
    this.time+=dt;
    this.mesh.visible=Math.abs(eye.x-452)<105&&eye.z>0&&eye.z<225;
    if(!this.mesh.visible||Math.floor(this.time*30)===this.stamp)return;
    this.stamp=Math.floor(this.time*30);
    let n=0;
    for(let i=0;i<count;i++){
      const t=(i*.618034+this.time*(.0043+.0012*Math.sin(i*73)))%1;
      const q=path.getPointAt(t,this.point);
      const x=q.x+Math.cos(i*37)*3.67,z=q.z+Math.sin(i*14)*1.8;
      const y=h.waterLevel(x,z);
      if(!Number.isFinite(y)||y<h.terrainHeight(x,z)+.035)continue;
      this.pose.position.set(x,y+.022+.006*Math.sin(this.time*3+i),z);
      this.pose.rotation.set(.05*Math.sin(i+this.time),i+.32*this.time,.085);
      this.pose.scale.setScalar(1.1+.38*Math.sin(i));
      this.pose.updateMatrix();
      this.mesh.setMatrixAt(n++,this.pose.matrix);
    }
    this.mesh.count=n;this.mesh.instanceMatrix.needsUpdate=true;
  }
}

// Single small transparent batch. Wakes are anchored at actual ladder legs.
export function wakes(h:HeightField,macro:T.DataTexture){
  const g=new T.BufferGeometry(),positions:number[]=[],uvs:number[]=[],idx:number[]=[];
  for(let i=0;i<h.solids.length;i+=16){
    const p=h.solids,x=(p[i]+p[i+6])*.5,z=(p[i+2]+p[i+8])*.5;
    if(p[i+13]!==4||Math.abs(p[i+12]-2.65)>.01||x<410||x>490||z<40||z>180)continue;
    const a=positions.length/3;
    for(const [u,v] of [[-1,0],[1,0],[1,1],[-1,1]]){
      const side=x<470?1:-1;
      positions.push(x+side*(.31+.36*v)+u*(.21+.39*v),h.waterLevel(x+side*2,z),z+2.38*v);
      uvs.push(u,v);
    }
    if(!Number.isFinite(positions[positions.length-2])){positions.length=a*3;uvs.length=a*2;continue;}
    idx.push(a,a+1,a+2,a,a+2,a+3);
  }
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.setIndex(idx);
  const mat=new T.MeshBasicNodeMaterial({side:T.DoubleSide,transparent:true,depthWrite:false});
  mat.forceSinglePass=true;
  const {uv,texture,vec2,time,float}=tsl;
  const at=uv(),clock=shared?api.environment.time:time;
  const chop=texture(macro,at.mul(vec2(.059,.23)).sub(vec2(0,clock.mul(.12)))).a;
  const line=at.x.abs().sub(.48).add(chop.sub(.5).mul(.49)).abs();
  mat.opacityNode=float(1).sub(line.smoothstep(.025,.21)).mul(at.y.oneMinus()).mul(chop).mul(.57);
  mat.colorNode=tsl.vec3(.65,.86,.78);
  const mesh=new T.Mesh(g,mat);
  mesh.renderOrder=1;mesh.position.y=.026;
  return mesh;
}
