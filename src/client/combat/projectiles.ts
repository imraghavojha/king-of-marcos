import * as T from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { ClientContext } from '../core/context.ts';
import type { Vec3, WeaponId } from '../../shared/types.ts';
import { toLocal, toWorld, type Course } from '../../shared/course.ts';
import { drawnAt } from '../world/buildings/carry.ts';
import type { EventOf } from './effects.ts';
import type { Armory } from './models.ts';
import type { Particles } from './particles.ts';
import { render } from '../render/api.ts';
import { arms, parts } from '../stage/small.ts';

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

// Off the street: a green bottle, a brick, three sticks with a telephone taped on. Simple shapes, a few pixels wide in flight.
function painted(parts:[T.BufferGeometry,number][]) {
  return mergeGeometries(parts.map(([geometry,color])=>{
    const g=geometry.index?geometry.toNonIndexed():geometry,c=new T.Color(color);
    const a=new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3);
    for(let i=0;i<a.count;i++)a.setXYZ(i,c.r,c.g,c.b);
    g.setAttribute('color',a);
    return g;
  }));
}
const junk={
  bottle:()=>painted([[new T.LatheGeometry([[0,-.13],[.037,-.125],[.037,.03],[.014,.085],[.014,.14],[0,.14]].map(([x,y])=>new T.Vector2(x,y)),10),0x3f6b34]]),
  brick:()=>painted([[new T.BoxGeometry(.21,.07,.1),0x9a4a33]]),
  phone:()=>painted([...[-.034,0,.034].map((x):[T.BufferGeometry,number]=>[new T.CylinderGeometry(.018,.018,.21,8).translate(x,0,0),0xa8322b]),
    [new T.BoxGeometry(.11,.025,.044),0x2b2b2b],[new T.BoxGeometry(.068,.14,.012).translate(0,0,.026),0x17191d],[new T.BoxGeometry(.058,.118,.003).translate(0,0,.034),0xbfe4ff]]),
};

/** The model from tools/models/things for each kind, and how it is turned to fly: arrows point along y, the rest turns about its middle. */
const MODELS:Partial<Record<Kind,[name:string,turn?:(g:T.BufferGeometry)=>T.BufferGeometry]>>={
  arrow:['arrow'],bolt:['bolt'],firePot:['firePot'],boulder:['boulder'],brick:['brick'],
  bottle:['junkBottle',g=>g.scale(.82,.82,.82).translate(0,-.13,0)],phone:['junkPhone',g=>g.rotateX(Math.PI/2).scale(.8,.8,.8).translate(0,0,-.019)],
};
/** Further than this from the lens an arrow has the coarse shape: hundreds may stick in one square. */
const FAR=9;

class Flight {
  pos=new T.Vector3();
  vel=new T.Vector3();
  kind: Kind='arrow';
  age=-1;
  stuck=false;
  id=0;
  trail=0;
  angle=0; spin=0; yaw=0; contact=0;
  /** What moves and has it: the piece of the course, and place and direction in that piece's own metres. */
  piece=-1;
  readonly at:Vec3=[0,0,0]; readonly way:Vec3=[0,0,0];
}

/** An arrow that has struck goes with the piece it sticks in: a slab that tips used to leave them all standing in the air. */
export function fasten(f:Pick<Flight,'pos'|'vel'|'piece'|'at'|'way'>,course:Course|undefined,clock:number) {
  f.piece=-1;
  if(!course?.def.pieces?.length)return;
  const l=f.vel.length()||1,x=f.vel.x/l,y=f.vel.y/l,z=f.vel.z/l;
  const i=course.ray(f.pos.x-x*.3,f.pos.y-y*.3,f.pos.z-z*.3,x,y,z,.45);
  if(i<0)return;
  const pose=course.poseAt(i,clock),a=toLocal(pose,[f.pos.x,f.pos.y,f.pos.z]),b=toLocal(pose,[f.pos.x+x,f.pos.y+y,f.pos.z+z]);
  f.piece=i;
  for(let k=0;k<3;k++){f.at[k]=a[k];f.way[k]=b[k]-a[k];}
}
/** Where it is in this picture. False: the piece has gone, and it with it. */
export function follow(f:Pick<Flight,'pos'|'vel'|'piece'|'at'|'way'>,course:Course,clock:number,gone:readonly number[]) {
  if(gone.includes(f.piece))return false;
  const pose=course.poseAt(f.piece,clock),a=toWorld(pose,f.at),b=toWorld(pose,[f.at[0]+f.way[0],f.at[1]+f.way[1],f.at[2]+f.way[2]]);
  f.pos.fromArray(a);f.vel.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
  return true;
}

const axis=new T.Vector3(0,1,0), forward=new T.Vector3(0,0,-1);
/** How a brick meets what it strikes. True: it lies there now, flat, on something that carries it. */
export function strikes(f:{pos:T.Vector3;vel:T.Vector3;spin:number;angle:number},normal:T.Vector3,{radius,rebound}:{radius:number;rebound:number}) {
  if(normal.dot(f.vel)>0)normal.negate();
  const approach=f.vel.dot(normal);
  f.pos.addScaledVector(normal,radius);
  f.vel.addScaledVector(normal,-approach).multiplyScalar(.58).addScaledVector(normal,-approach*rebound);
  f.spin*=-.45;
  if(normal.y<.7||f.vel.lengthSq()>.5)return false;
  f.vel.set(0,0,0);f.angle=f.spin=0;
  return true;
}
const BRICK={radius:.035,rebound:.22};
const thrown=['grenade','dynamite','propane','rocket'] as const;
type Thrown=typeof thrown[number];
const massMotion:Record<Thrown,{radius:number;spin:number;rebound:number}>={
  grenade:{radius:.034,spin:10.4,rebound:.39},
  dynamite:{radius:.046,spin:6.6,rebound:.21},
  propane:{radius:.26,spin:2.35,rebound:.12},
  rocket:{radius:.033,spin:4.8,rebound:0},
};

// The weapon loader can install the final LODs after the first frame. The
// instance batch borrows the hand model's geometry and already-uploaded maps.
function bodyOf(models:Armory,kind:Thrown):T.Mesh {
  const part=models[kind==='rocket'?'firework':kind].getObjectByName('body')!;
  if(part instanceof T.Mesh)return part;
  const lod=part.children.find(o=>o instanceof T.LOD) as T.LOD;
  return lod.levels[0].object as T.Mesh;
}

export class Flights {
  private readonly slots: Flight[];
  private cursor=0;
  private readonly meshes: Record<Kind,T.InstancedMesh>;
  /** Arrows and bolts that are far away, once there are models. */
  private readonly far:Partial<Record<Kind,T.InstancedMesh>>={};
  readonly ready:Promise<void>;
  private readonly d=new T.Object3D();
  private readonly unit=new T.Vector3();
  private readonly pos: Vec3=[0,0,0];
  private readonly dir: Vec3=[0,0,0];
  private readonly ctx: ClientContext;
  private readonly models:Armory;
  private readonly normal=new T.Vector3();
  private readonly tankSpin=new Float32Array(64);
  private readonly lastTank=Array.from({length:64},()=>new T.Vector3());

  constructor(ctx: ClientContext, models:Armory) {
    this.ctx=ctx;this.models=models;
    const n=ctx.tier==='low'?384:1152;
    this.slots=Array.from({length:n},()=>new Flight());
    const make=(geometry:T.BufferGeometry,color:number,vertexColors=false)=>{
      const mesh=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({color,vertexColors,flatShading:true}),n);
      mesh.frustumCulled=false; mesh.count=0;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      ctx.scene.add(mesh);
      return mesh;
    };
    const carried=(id:Thrown)=>{
      const body=bodyOf(models,id);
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
      bottle:make(junk.bottle(),0xffffff,true),brick:make(junk.brick(),0xffffff,true),phone:make(junk.phone(),0xffffff,true),
      grenade:carried('grenade'),rocket:carried('rocket')};
    this.ready=arms(ctx).then(came=>{if(came&&!render.playing)this.furnish(n);});
  }

  private furnish(n:number) {
    const low=this.ctx.tier==='low',all:T.InstancedMesh[]=[];
    for(const kind of Object.keys(MODELS) as Kind[]) {
      const [name,turn]=MODELS[kind]!,got=parts(name,low);if(!got)continue;
      const batch=(geometry:T.BufferGeometry,count:number)=>{
        const mesh=new T.InstancedMesh(turn?turn(geometry.clone()):geometry,got.look,count);
        mesh.name=name;mesh.frustumCulled=mesh.visible=false;mesh.receiveShadow=true;mesh.count=0;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        this.ctx.scene.add(mesh);all.push(mesh);return mesh;
      };
      this.meshes[kind].removeFromParent();
      this.meshes[kind]=batch(got.levels[0],n);
      if(kind==='arrow'||kind==='bolt')this.far[kind]=batch(got.levels[2],n);
    }
    render.prepare(...all);
  }

  reset(){
    this.cursor=0;this.tankSpin.fill(0);
    for(const f of this.slots)f.age=-1;
    for(const mesh of [...Object.values(this.meshes),...Object.values(this.far)]){mesh.count=0;mesh.visible=false;}
  }

  launch(e: EventOf<'projectile'>, released?:WeaponId) {
    const f=this.slots[this.cursor];
    this.cursor=(this.cursor+1)%this.slots.length;
    f.id=e.id;
    f.pos.fromArray(e.origin); f.vel.fromArray(e.velocity);
    f.stuck=false; f.age=f.trail=0; f.piece=-1;
    f.kind=e.kind==='grenade' && (released==='propane'||released==='dynamite')?released:e.kind;
    f.yaw=Math.atan2(-f.vel.x,-f.vel.z);f.angle=f.contact=0;
    const profile=massMotion[f.kind as Thrown];
    f.spin=(profile?.spin??4)*(.94+((e.id*17)%11)*.012);
  }

  // The wire has no terminal projectile id. Snap only a close, matching trajectory.
  land(pos: Vec3, exploded: boolean, kind?:EventOf<'explosion'>['kind']) {
    let best: Flight | undefined;
    let distance=exploded?6.25:1.44;
    for (const f of this.slots) {
      if (f.age<0 || f.stuck || exploded===(f.kind==='arrow'||f.kind==='bolt')) continue;
      if(kind && f.kind!==(kind==='firework'?'rocket':kind))continue;
      const d=this.unit.fromArray(pos).distanceToSquared(f.pos);
      if (d<distance) { distance=d; best=f; }
    }
    if (best) {
      best.pos.fromArray(pos);
      best.stuck=true;
      if (exploded) best.age=-1;
      else this.fasten(best);
    }
  }

  /** A bottle is in pieces where it arrives. A brick that has met a man drops at his feet, and does not go on through him. */
  shatters(pos:Vec3,kind:'bottle'|'brick',man:boolean) {
    if(kind==='brick'&&!man)return;
    let best:Flight|undefined,distance=6.25;
    for(const f of this.slots) {
      if(f.age<0||f.stuck||f.kind!==kind)continue;
      const d=this.unit.fromArray(pos).distanceToSquared(f.pos);
      if(d<distance){distance=d;best=f;}
    }
    if(!best)return;
    if(kind==='bottle')best.age=-1;
    else{best.pos.fromArray(pos);best.vel.multiplyScalar(-.14);best.spin*=-.45;}
  }

  private fasten(f:Flight) { const course=this.ctx.level?.world.course; if(course)fasten(f,course,drawnAt(this.ctx,course)); }

  update(dt: number, fx: Particles) {
    const course=this.ctx.level?.world.course,clock=course?drawnAt(this.ctx,course):0,gone=(this.ctx.snapshot?.course??course?.state)?.gone??[];
    for (const k in this.meshes) this.meshes[k as Kind].count=0;
    for(const k in this.far)this.far[k as Kind]!.count=0;
    const eye=this.ctx.camera.position;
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
        const far=f.vel.length()*dt,bark=this.ctx.world.bark?.(this.pos,this.dir,far)??far,hit=this.ctx.world.raycast(this.pos,this.dir,bark);
        if (!hit&&bark<far) {f.pos.addScaledVector(this.unit,bark);f.stuck=true;}
        else if (hit) {f.pos.fromArray(hit.point);f.stuck=true;}
        else f.pos.addScaledVector(f.vel,dt);
        if (!this.ctx.level && f.pos.y<=0) { f.stuck=true; f.pos.y=0; }
        const profile=massMotion[f.kind as Thrown];
        if (f.stuck && profile?.rebound) {
          // A visual contact can precede its authoritative explosion by a tick.
          // Never delay the blast or produce an extra gameplay impact.
          const normal=hit?this.normal.fromArray(hit.normal).normalize():bark<far?this.normal.set(-this.dir[0],0,-this.dir[2]).normalize():this.normal.set(0,1,0);
          strikes(f,normal,profile);f.stuck=false;
          if(!f.contact)f.contact=f.age;
        }
        // Nothing takes a brick away: it falls from whatever it struck and stays where it comes to lie.
        if(f.stuck&&f.kind==='brick')f.stuck=strikes(f,hit?this.normal.fromArray(hit.normal).normalize():bark<far?this.normal.set(-this.dir[0],0,-this.dir[2]).normalize():this.normal.set(0,1,0),BRICK);
        if(f.contact && f.age-f.contact>.26){f.age=-1;continue;}
        f.angle+=f.spin*dt;
        if (f.stuck && !dart && f.kind!=='brick') { f.age=-1; continue; }
        if (f.stuck) this.fasten(f);
        if (f.kind==='dynamite' && (f.trail-=dt)<=0) {
          f.trail+=.039;
          fx.random.seed=f.id+Math.floor(f.age*1000);
          const spark=fx.emit(8,this.pos,0xffac32,.099,.153,1,4);
          spark.vel.set(fx.random.signed(),.41,fx.random.signed());
        }
        if ((f.kind==='firePot'||f.kind==='rocket') && (f.trail-=dt)<=0) {
          f.trail+=.022;
          fx.random.seed=f.id+Math.floor(f.age*1000);
          if(f.kind==='firePot') {
            // A rag burns in its neck, no larger than a hand, and leaves a thin dark thread. Larger, it was read as a man on fire.
            fx.emit(4,this.pos,0xffc060,.17,.05,.9,3);
            const thread=fx.emit(32+f.id%4,this.pos,0x3b3733,.07,.55,.5);
            thread.growth=.22;thread.wind=.3;
          } else {
            fx.emit(4,this.pos,0xffce6e,.59,.21,.97,4);
            const puff=fx.emit(f.id%4,this.pos,0x928779,.19,.79,.56);
            puff.growth=.43;
          }
        }
      }
      else if (f.piece>=0 && course && !follow(f,course,clock,gone)) { f.age=-1; continue; }
      d.position.copy(f.pos);
      if (f.kind==='rocket') {
        d.quaternion.setFromUnitVectors(forward,this.unit.copy(f.vel).normalize());
        d.rotateZ(f.angle);
      } else if (dart) d.quaternion.setFromUnitVectors(axis,this.unit.copy(f.vel).normalize());
      else d.rotation.set(-f.angle,f.yaw,.23*Math.sin(f.angle*.7),'YXZ');
      if (f.kind==='propane') {d.translateY(.265);d.translateZ(-.1);}
      if (f.kind==='grenade')d.translateY(-.01);
      d.scale.set(1,f.kind==='bolt'&&!this.far.bolt?.56:1,1);
      d.updateMatrix();
      const far=this.far[f.kind],mesh=far&&d.position.distanceToSquared(eye)>FAR*FAR?far:this.meshes[f.kind];
      mesh.setMatrixAt(mesh.count++,d.matrix);
    }
    const tanks=this.ctx.snapshot?.tanks;
    if(tanks) for(let i=0;i<tanks.length&&i<this.tankSpin.length;i++) {
      const tank=tanks[i];
      const mesh=this.meshes.propane;
      if(mesh.count===mesh.instanceMatrix.count)break;
      d.position.fromArray(tank.position);
      const last=this.lastTank[i],moved=d.position.distanceTo(last);
      const previous=this.ctx.previous?.tanks?.[i];
      if(previous&&moved<1.2)d.position.lerp(this.unit.fromArray(previous.position),1-this.ctx.alpha);
      if(moved>1.2)this.tankSpin[i]=0;
      else this.tankSpin[i]+=Math.hypot(d.position.x-last.x,d.position.z-last.z)*2.05;
      last.copy(d.position);
      d.scale.setScalar(1);
      const speed=Math.hypot(tank.velocity[0],tank.velocity[2]);
      const tilt=tank.velocity[1]!==0?.48*Math.sin(this.tankSpin[i]):.08*Math.min(1,speed)*Math.sin(this.tankSpin[i]);
      d.rotation.set(tilt,this.tankSpin[i]*.4,0,'YXZ');
      d.translateY(.265);d.translateZ(-.1);d.updateMatrix();
      mesh.setMatrixAt(mesh.count++,d.matrix);
    }
    for(const kind of thrown){
      const mesh=this.meshes[kind];
      if(!mesh.count)continue;
      const body=bodyOf(this.models,kind);
      if(mesh.geometry!==body.geometry){mesh.geometry=body.geometry;mesh.material=body.material;}
    }
    for (const mesh of [...Object.values(this.meshes),...Object.values(this.far)]) {
      mesh.visible=mesh.count>0;
      if (mesh.visible) mesh.instanceMatrix.needsUpdate=true;
    }
  }
}
