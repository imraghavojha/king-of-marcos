import type * as T from 'three/webgpu';
import type RAPIER from '@dimforge/rapier3d-compat';
import type { ClientContext } from '../core/context.ts';
import type { SurfaceId, Vec3 } from '../../shared/types.ts';
import { restitution } from './debris.ts';

class Slot {
  body: RAPIER.RigidBody;
  collider: RAPIER.Collider;
  floor: RAPIER.Collider;
  object: T.Object3D | null = null;
  time = 0;
  constructor(api:typeof RAPIER,world:RAPIER.World,index:number) {
    const group=1<<(index%15);
    this.body=world.createRigidBody(api.RigidBodyDesc.dynamic().setEnabled(false).setCanSleep(true));
    this.collider=world.createCollider(api.ColliderDesc.cuboid(.1,.1,.1)
      .setCollisionGroups((group<<16)|0xffff).setFriction(.79),this.body);
    // Each floor is isolated to that slot so a roof sample cannot block a prop in a room below.
    this.floor=world.createCollider(api.ColliderDesc.cuboid(30,.25,30)
      .setEnabled(false).setCollisionGroups((0x8000<<16)|group));
  }
}

/** Lazy shared pool for nearby loose set pieces. Objects must be direct children of the world scene. */
export class LooseProps {
  private readonly slots:Slot[];
  private readonly world:RAPIER.World;
  private cursor=0;
  private elapsed=0;
  private readonly origin:Vec3=[0,0,0];
  private readonly down:Vec3=[0,-1,0];
  private readonly v={x:0,y:0,z:0};
  private readonly ctx:ClientContext;
  private constructor(api:typeof RAPIER,ctx:ClientContext) {
    this.ctx=ctx;
    this.world=new api.World({x:0,y:-9.81,z:0});
    this.world.timestep=1/60;
    this.slots=Array.from({length:ctx.tier==='low'?6:ctx.tier==='medium'?10:15},(_,i)=>new Slot(api,this.world,i));
  }
  static async create(ctx:ClientContext) {
    const api=(await import('@dimforge/rapier3d-compat')).default;
    await api.init();
    return new LooseProps(api,ctx);
  }

  release(object:T.Object3D, half:Vec3, velocity:Vec3, spin:Vec3, floorSurface:SurfaceId='concrete', seconds=6) {
    if (object.position.distanceToSquared(this.ctx.camera.position)>42*42) return false;
    let slot=this.slots[this.cursor];
    for (const candidate of this.slots) {
      if (candidate.object===object) { slot=candidate; break; }
      if (!candidate.object) slot=candidate;
    }
    this.cursor=(this.cursor+1)%this.slots.length;
    const {body,collider,floor}=slot,v=this.v;
    slot.object=object;object.visible=true;
    slot.time=seconds;
    v.x=half[0]; v.y=half[1]; v.z=half[2];
    collider.setHalfExtents(v);
    collider.setRestitution(restitution(floorSurface));
    body.setEnabled(true);
    body.setTranslation(object.position,true);
    body.setRotation(object.quaternion,true);
    v.x=velocity[0]; v.y=velocity[1]; v.z=velocity[2];
    body.setLinvel(v,true);
    v.x=spin[0]; v.y=spin[1]; v.z=spin[2];
    body.setAngvel(v,true);
    v.x=object.position.x; v.z=object.position.z;
    object.position.toArray(this.origin);
    const contact=this.ctx.world.raycast(this.origin,this.down,64);
    v.y=(contact?.point[1]??(this.ctx.level?-90:0))-.25;
    if(contact)collider.setRestitution(restitution(contact.surface));
    floor.setTranslation(v);
    floor.setEnabled(true);
    return true;
  }

  update(dt:number) {
    let active=false;
    for (const slot of this.slots) if (slot.object) { active=true; break; }
    if (!active) return;
    this.elapsed=Math.min(.067,this.elapsed+dt);
    while (this.elapsed>=1/60) {
      this.world.step();
      this.elapsed-=1/60;
    }
    for (const slot of this.slots) {
      const {object,body}=slot;
      if (!object) continue;
      object.position.copy(body.translation());
      object.quaternion.copy(body.rotation());
      if ((slot.time-=dt)<=0 || body.isSleeping()) {
        slot.object=null;
        slot.floor.setEnabled(false);
        body.setEnabled(false);
      }
    }
  }

  reset(){
    this.elapsed=this.cursor=0;
    for(const s of this.slots) {
      if(s.object)s.object.visible=false;
      s.object=null;s.time=0;
      s.floor.setEnabled(false);s.body.setEnabled(false);
    }
  }

  dispose() { this.world.free(); }
}
