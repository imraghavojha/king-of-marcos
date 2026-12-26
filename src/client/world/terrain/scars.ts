import * as T from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import type { HeightField } from '../../../shared/height.ts';
import type { SimEvent, Snapshot, Vec3 } from '../../../shared/types.ts';

export type ScarKind='crater'|'mud'|'rut'|'blood'|'scorch';
export interface GroundScar {kind:ScarKind; position:Vec3; radius:number; yaw:number; seed:number}
export type DecalSink=(scar:GroundScar)=>void;
const tones={crater:0x32251d,mud:0x503422,rut:0x251e15,blood:0x5d0908,scorch:0x211d1a};
const n=6,per=(n+1)**2;
const colour=new T.Color();

/** Bounded, surface-conforming decals for independent terrain previews.
 * The renderer can replace the sink, preserving the same event placement. */
export class Scars {
  private h:HeightField;
  private cap:number;
  private head=0;
  private pos:T.BufferAttribute;
  private rgba:T.BufferAttribute;
  private geometry=new T.BufferGeometry();
  private last:Snapshot|null=null;
  private wheels=new Map<number,Vec3>();
  private sink?:DecalSink;

  constructor(ctx:ClientContext,h:HeightField){
    this.h=h;
    this.cap=ctx.tier==='low'?512:1536;
    // add() dirties just the new patch. The rest of the pool stays on the GPU.
    this.pos=new T.BufferAttribute(new Float32Array(this.cap*per*3),3);
    this.rgba=new T.BufferAttribute(new Float32Array(this.cap*per*4),4);
    this.geometry.setAttribute('position',this.pos);
    this.geometry.setAttribute('color',this.rgba);
    const indices=[];
    for(let i=0;i<this.cap;i++)for(let z=0;z<n;z++)for(let x=0;x<n;x++){
      const a=i*per+z*(n+1)+x;
      indices.push(a,a+n+1,a+1,a+1,a+n+1,a+n+2);
    }
    this.geometry.setIndex(indices);
    this.geometry.setDrawRange(0,0);
    const mat=new T.MeshStandardMaterial({transparent:true,vertexColors:true,roughness:.72,
      depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
    const mesh=new T.Mesh(this.geometry,mat);
    mesh.name='Ground scars';mesh.frustumCulled=false;mesh.receiveShadow=true;
    ctx.scene.add(mesh);
  }
  use(sink:DecalSink){this.sink=sink;}
  add(scar:GroundScar){
    const {position:[x,y,z],radius:r,yaw,kind,seed}=scar;
    const level=this.h.heightAt(x,z,y);
    if(Math.abs(y-level)>Math.max(2.4,r)||this.h.waterLevel(x,z)>level+.08)return;
    if(this.sink){this.sink({...scar,position:[x,level,z]});if(kind!=='crater')return;}
    const start=(this.head++%this.cap)*per;
    const s=Math.sin(yaw),c=Math.cos(yaw);
    colour.setHex(tones[kind]);
    for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
      const a=2*i/n-1,b=2*j/n-1, k=start+j*(n+1)+i;
      const dx=a*r*(kind==='rut'?.24:1),dz=b*r;
      const u=x+dx*c+dz*s,v=z+dz*c-dx*s;
      const d=Math.hypot(a,b);
      const noise=(Math.imul(1274126177,seed+i+13*j)>>>0)/4294967296;
      const rim=kind==='crater'?r*.07*Math.max(0,1-5*Math.abs(.68-d)):0;
      this.pos.setXYZ(k,u,this.h.heightAt(u,v,level)+.009+rim,v);
      const edge=Math.min(1,Math.max(0,(1-d)*3));
      const f=.5+noise;
      this.rgba.setXYZW(k,colour.r*f,colour.g*f,colour.b*f,edge*(kind==='blood'?.88:.64)*(.6+noise*.4));
    }
    this.pos.addUpdateRange(start*3,per*3);this.rgba.addUpdateRange(start*4,per*4);
    this.pos.needsUpdate=this.rgba.needsUpdate=true;
    this.geometry.setDrawRange(0,Math.min(this.cap,this.head)*n*n*6);
  }
  events(events:SimEvent[]){
    for(const e of events){
      if(e.type==='explosion'){
        this.add({kind:'scorch',position:e.position,radius:e.radius*.54,yaw:e.seed,seed:e.seed});
        this.add({kind:'crater',position:e.position,radius:e.radius*.38,yaw:e.seed,seed:e.seed});
      // In the game combat/wounds.ts knows the kind of hit and draws what falls. This stamped a round stain almost a metre wide under every hit.
      }else if(!this.sink&&e.type==='soldierHit'&&e.armor!=='deflect'){
        this.add({kind:'blood',position:e.position,radius:e.armor==='pierce'?.48:.24,yaw:e.soldier,seed:e.soldier});
      }
    }
  }
  update(ctx:ClientContext){
    const snap=ctx.snapshot;
    if(!snap || this.last===snap)return;
    this.last=snap;
    if(ctx.environment.wetness<.28)return;
    const {x,z}=ctx.camera.position;
    const softGround=(u:number,v:number)=>this.h.materialAt(u,v)<7;
    const army=snap.soldiers;
    if(snap.tick%6===0)for(let i=(snap.tick/6)%13;i<army.count;i+=13){
      const u=army.x[i],v=army.z[i];
      if(Math.abs(x-u)+Math.abs(z-v)>44||!softGround(u,v))continue;
      this.add({kind:'mud',position:[u,army.y[i],v],radius:.43,yaw:army.yaw[i],seed:army.id[i]+snap.tick});
    }
    for(const vehicle of snap.vehicles){
      if(vehicle.kind==='glassBoat'||vehicle.kind==='horse')continue;
      const [u,y,v]=vehicle.position,old=this.wheels.get(vehicle.id);
      if(old&&Math.hypot(old[0]-u,old[2]-v)<.46)continue;
      this.wheels.set(vehicle.id,[u,y,v]);
      if(!softGround(u,v))continue;
      const [qx,qy,qz,qw]=vehicle.rotation;
      const yaw=Math.atan2(2*(qw*qy+qx*qz),1-2*(qy*qy+qz*qz));
      for(const side of [-.74,.74])this.add({kind:'rut',yaw:yaw,seed:snap.tick,radius:.73,
        position:[u+side*Math.cos(yaw),y,v-side*Math.sin(yaw)]});
    }
  }
}
