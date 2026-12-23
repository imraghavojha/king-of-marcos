import * as T from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { ClientContext } from '../core/context.ts';
import type { Vec3, WeaponId } from '../../shared/types.ts';
import type { EventOf } from './effects.ts';
import type { Armory } from './models.ts';
import type { Particles } from './particles.ts';

type Kind=EventOf<'projectile'>['kind']|'propane'|'dynamite';

function arrow() {
  const shaft=new T.CylinderGeometry(.007,.007,.79,6,1).translate(0,-.395,0);
  const tip=new T.ConeGeometry(.018,.071,4).translate(0,.023,0);
  const vane=new T.BoxGeometry(.047,.116,.003).translate(0,-.696,0);
  const other=vane.clone().rotateY(Math.PI/2);
  const parts=[shaft,tip,vane,other];
  for (const g of parts) {
    const c=new T.Color(g===shaft?0x88532d:g===tip?0x414040:0xc6af83);
    const a=new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3);
    for (let i=0;i<a.count;i++) a.setXYZ(i,c.r,c.g,c.b);
    g.setAttribute('color',a);
  }
  return mergeGeometries(parts);
}

class Flight {
  pos=new T.Vector3();
  vel=new T.Vector3();
  kind: Kind='arrow';
  age=-1;
  stuck=false;
  id=0;
  trail=0;
}

const axis=new T.Vector3(0,1,0);

export class Flights {
  private readonly slots: Flight[];
  private cursor=0;
  private readonly meshes: Record<Kind,T.InstancedMesh>;
  private readonly d=new T.Object3D();
  private readonly unit=new T.Vector3();
  private readonly pos: Vec3=[0,0,0];
  private readonly dir: Vec3=[0,0,0];
  private readonly ctx: ClientContext;

  constructor(ctx: ClientContext, models:Armory) {
    this.ctx=ctx;
    const n=ctx.tier==='low'?384:1152;
    this.slots=Array.from({length:n},()=>new Flight());
    const make=(geometry:T.BufferGeometry,color:number,vertexColors=false)=>{
      const mesh=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({color,vertexColors,flatShading:true}),n);
      mesh.frustumCulled=false; mesh.count=0;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      ctx.scene.add(mesh);
      return mesh;
    };
    const carried=(id:'propane'|'dynamite')=>{
      const body=models[id].getObjectByName('body') as T.Mesh;
      const mesh=new T.InstancedMesh(body.geometry,body.material,n);
      mesh.frustumCulled=false;mesh.count=0;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      ctx.scene.add(mesh);
      return mesh;
    };
    const dart=make(arrow(),0xffffff,true);
    const stone=new T.DodecahedronGeometry(.61,1);
    const a=stone.attributes.position;
    for (let i=0;i<a.count;i++) {
      const x=a.getX(i),y=a.getY(i),z=a.getZ(i);
      const rough=1+Math.sin(x*13+y*9+z*24)*.11;
      a.setXYZ(i,x*rough,y*rough*.81,z*rough);
    }
    this.meshes={arrow:dart,bolt:dart,propane:carried('propane'),dynamite:carried('dynamite'),boulder:make(stone,0x817669),
      firePot:make(new T.LatheGeometry([new T.Vector2(0,-.14),new T.Vector2(.105,-.11),new T.Vector2(.14,.03),
        new T.Vector2(.055,.111),new T.Vector2(.061,.14)],12),0xa54c25),
      grenade:make(new T.IcosahedronGeometry(.052,1),0x565631),
      rocket:make(new T.CylinderGeometry(.029,.042,.41,9),0xc44b32)};
  }

  reset(){
    this.cursor=0;
    for(const f of this.slots)f.age=-1;
    for(const mesh of Object.values(this.meshes)){mesh.count=0;mesh.visible=false;}
  }

  launch(e: EventOf<'projectile'>, released?:WeaponId) {
    const f=this.slots[this.cursor];
    this.cursor=(this.cursor+1)%this.slots.length;
    f.id=e.id;
    f.pos.fromArray(e.origin); f.vel.fromArray(e.velocity);
    f.stuck=false; f.age=f.trail=0;
    f.kind=e.kind==='grenade' && (released==='propane'||released==='dynamite')?released:e.kind;
  }

  // The wire has no terminal projectile id. Snap only a close, matching trajectory.
  land(pos: Vec3, exploded: boolean) {
    let best: Flight | undefined;
    let distance=exploded?6.25:1.44;
    for (const f of this.slots) {
      if (f.age<0 || f.stuck || exploded===(f.kind==='arrow'||f.kind==='bolt')) continue;
      const d=this.unit.fromArray(pos).distanceToSquared(f.pos);
      if (d<distance) { distance=d; best=f; }
    }
    if (best) {
      best.pos.fromArray(pos);
      best.stuck=true;
      if (exploded) best.age=-1;
    }
  }

  update(dt: number, fx: Particles) {
    for (const k in this.meshes) this.meshes[k as Kind].count=0;
    const d=this.d;
    for (let i=0;i<this.slots.length;i++) {
      const f=this.slots[i];
      if (f.age<0) continue;
      const dart=f.kind==='arrow'||f.kind==='bolt';
      if (!f.stuck) {
        f.age+=dt;
        if (f.age>9) { f.age=-1; continue; }
        f.vel.y-=(f.kind==='rocket'?1:9.81)*dt;
        this.unit.copy(f.vel).normalize().toArray(this.dir);
        f.pos.toArray(this.pos);
        const hit=this.ctx.world.raycast(this.pos,this.dir,f.vel.length()*dt);
        if (hit) { f.pos.fromArray(hit.point); f.stuck=true; }
        else f.pos.addScaledVector(f.vel,dt);
        const ground=0;
        if (!this.ctx.level && f.pos.y<=ground) { f.stuck=true; f.pos.y=ground; }
        if (f.stuck && !dart) { f.age=-1; continue; }
        if (f.kind==='dynamite' && (f.trail-=dt)<=0) {
          f.trail+=.039;
          fx.random.seed=f.id+Math.floor(f.age*1000);
          const spark=fx.emit(8,this.pos,0xffac32,.099,.153,1,4);
          spark.vel.set(fx.random.signed(),.41,fx.random.signed());
        }
        if ((f.kind==='firePot'||f.kind==='rocket') && (f.trail-=dt)<=0) {
          f.trail+=.022;
          fx.random.seed=f.id+Math.floor(f.age*1000);
          fx.emit(4,this.pos,0xffce6e,.59,.21,.97,4);
          const puff=fx.emit(f.id%4,this.pos,0x928779,.19,.79,.56);
          puff.growth=.43;
        }
      }
      d.position.copy(f.pos);
      d.quaternion.setFromUnitVectors(axis,this.unit.copy(f.vel).normalize());
      if (!dart && f.kind!=='rocket') d.rotateX(f.age*(f.kind==='propane'?2.3:f.kind==='dynamite'?7:4));
      if (f.kind==='propane') d.translateY(.26);
      d.scale.set(1,f.kind==='bolt'?.56:1,1);
      d.updateMatrix();
      const mesh=this.meshes[f.kind];
      mesh.setMatrixAt(mesh.count++,d.matrix);
    }
    const tanks=this.ctx.snapshot?.tanks;
    if(tanks) for(const tank of tanks) {
      const mesh=this.meshes.propane;
      if(mesh.count===mesh.instanceMatrix.count)break;
      d.position.fromArray(tank.position);
      d.position.y+=.26;d.scale.setScalar(1);
      d.rotation.set(0,Math.atan2(tank.velocity[0],tank.velocity[2]),0);d.updateMatrix();
      mesh.setMatrixAt(mesh.count++,d.matrix);
    }
    for (const k in this.meshes) {
      const mesh=this.meshes[k as Kind];
      mesh.visible=mesh.count>0;
      if (mesh.visible) mesh.instanceMatrix.needsUpdate=true;
    }
  }
}
