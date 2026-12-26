import { Group, Matrix4, Object3D, Quaternion, Vector3 } from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import { vehicles } from '../../vehicles/api.ts';
import type { Seat } from '../../vehicles/specs.ts';
import type { Shown } from './animator.ts';
import { B, BONES } from './data.ts';
import { clamp, mix, qblend, qeuler, smooth } from './maths.ts';
import { Pose, type Rig } from './skeleton.ts';
import { press } from './hands.ts';

const local = new Matrix4(), shift = new Matrix4(), spin = new Quaternion(), q = new Float32Array(4);
const hip = new Vector3(), point = new Vector3(), axis = new Vector3(), target = new Vector3();
const sides = ['L', 'R'] as const;

/** Route from the standing hip to the seat in vehicle coordinates. Reverse it on exit.
 * A person behind a sedan has to get round the boot before approaching the open door. */
export class Doorway {
  readonly corner = new Vector3();
  readonly door = new Vector3();
  readonly outside = new Vector3();
  readonly inside = new Vector3();
  side = 0;
  boat = false;
  approach = 0;
  around = 0;
  length = 0;
  plan(at: Vector3, seat: Seat, width: number, length: number, boat: boolean) {
    this.boat = boat;
    this.side = Math.sign(seat.hip[0]) || -1;
    this.inside.fromArray(seat.hip);
    this.outside.copy(at);
    if (at.distanceTo(this.inside) > 5 || Math.abs(at.y-this.inside.y) > 1.15) return false;
    if (boat) {
      // A seated switch on deck, never a path across the hull from the water.
      if (Math.abs(at.x) > width/2 || Math.abs(at.z) > length/2 || at.y < 0.93) return false;
      // Standing up at the wheel needs no detour out to the gunwale.
      if (Math.hypot(at.x - this.inside.x, at.z - this.inside.z) < 0.6)
        this.door.set(at.x, 1.2, at.z);
      else this.door.set(seat.exit[0], 1.2, seat.exit[2]);
      this.corner.copy(at);
    } else {
      const edge = width/2 + 0.31;
      this.door.set(this.side * edge, at.y, seat.hip[2] + 0.11);
      this.corner.copy(at);
      if (at.x*this.side < edge) {
        if (Math.abs(at.z) < length/2 + 0.15 && at.x*this.side < width/2 + 0.08) return false;
        this.corner.x = this.door.x;
      }
    }
    this.around = this.corner.distanceTo(at);
    this.approach = this.around + this.door.distanceTo(this.corner);
    this.length = this.approach + this.door.distanceTo(this.inside);
    return this.length < 5.6;
  }
  at(t: number, out: Vector3) {
    const d = t * this.length;
    if (d < this.around) return out.lerpVectors(this.outside,this.corner,d/this.around);
    if (d < this.approach) return out.lerpVectors(this.corner,this.door,(d-this.around)/(this.approach-this.around));
    const u = clamp((d-this.approach)/Math.max(0.01,this.length-this.approach));
    out.lerpVectors(this.door,this.inside,smooth(0,1,u));
    // Clear the roof before moving sideways past the sill.
    out.y = mix(this.door.y,this.inside.y,smooth(0,0.65,u)) - (this.boat ? 0.03 : 0.1)*Math.sin(Math.PI*u);
    return out;
  }
}

/** An overlap in the picture only. No delay to driving, steering, shooting or control on exit. */
export class Boarding {
  private previous: number | null | undefined;
  private slot = 0;
  private elapsed = -1;
  private duration = 0;
  private car = -1;
  private entering = false;
  private door = -1;
  private readonly route = new Doorway();
  private readonly start = new Pose();
  private readonly draw = new Pose();
  private readonly rotation = new Quaternion();
  private readonly source = new Vector3();
  private readonly destination = new Vector3();
  private readonly saved = new Matrix4();

  reset() { this.previous = undefined; this.elapsed = -1; }
  /** Before the animator changes coordinate systems, keep the pose that was actually visible. */
  before(ctx: ClientContext, s: Shown, group: Group, pose: Pose) {
    const p = s.state, id = p.vehicle, last = this.previous;
    this.previous = id;
    const oldSlot = this.slot;
    if (id !== null) this.slot = ctx.snapshot?.vehicles.find(v=>v.id===id)?.occupants.indexOf(p.id) ?? -1;
    if (ctx.film?.active || p.floored || p.stance === 'dead' || p.stance === 'downed' || p.aiming || p.stunt || p.swimming) {
      this.elapsed = -1; return;
    }
    if (last === undefined || last === id) return;
    this.elapsed = -1;
    if (last !== null && id !== null) return;
    this.entering = id !== null;
    this.car = id ?? last!;
    const car = vehicles.car(this.car), seat = car?.spec.seats[this.entering ? this.slot : oldSlot];
    if (!car || !seat || seat.pose !== 'sit' || car.wrecked || Math.abs(car.speed) > 5) return;
    const boat = car.kind === 'glassBoat';
    if (!boat && (!seat.door || !car.has(seat.door) || car.kind === 'bus')) return;
    this.door = seat.door ? car.part(seat.door) : -1;
    group.updateMatrix();
    this.rotation.copy(group.quaternion);
    this.source.fromArray(pose.p).applyMatrix4(group.matrix);
    local.copy(car.body).invert();
    if (this.entering) point.copy(this.source);
    else { point.fromArray(p.position); point.y += 0.92; }
    const route = this.route;
    if (!route.plan(point.applyMatrix4(local), seat, car.spec.size[0], car.spec.size[2], boat)) return;
    // Reject a path through an adjacent wall or parked car. The occupied car itself has its own aperture above.
    const w = ctx.level?.world;
    if (w) for (let d=0; d<route.length; d+=0.14) {
      route.at(d/route.length,point).applyMatrix4(car.body);
      if (w.blocked(point.x,point.y-0.32,point.z,0.26,1.02,true) ||
          w.lot?.overlap(point.x,point.y-0.32,point.z,0.26,1.02) ||
          (w.course?.overlap(point.x,point.y-0.32,point.z,0.26,1.02,false) ?? 0) > 0.03) return;
    }
    this.start.copy(pose);
    this.elapsed = 0;
    this.duration = (boat ? 0.36 : 0.42) + route.approach/5.4;
  }

  /** Separate pose buffer so legs placed here never feed back into a step on the next frame. */
  show(dt: number, s: Shown, rig: Rig, pose: Pose, group: Group, mount: Object3D): Pose {
    if (this.elapsed < 0) return pose;
    const car = vehicles.car(this.car);
    this.elapsed += dt;
    if (!car || car.wrecked || this.elapsed >= this.duration) { this.elapsed = -1; return pose; }
    const route = this.route, u = this.elapsed/this.duration, t = this.entering ? u : 1-u;
    const k = clamp((t*route.length-route.approach)/Math.max(0.01,route.length-route.approach));
    const seat = smooth(0,0.93,k), blend = this.entering ? seat : 1-seat;
    group.updateMatrix(); this.saved.copy(group.matrix);
    this.destination.fromArray(pose.p).applyMatrix4(group.matrix);
    route.at(t,hip).applyMatrix4(car.body);
    if (this.entering) hip.lerp(this.destination,smooth(0.65,1,k));
    else hip.lerp(this.destination,smooth(0.33,1,u));
    const draw = this.draw;
    for (let i=0;i<BONES*4;i+=4) qblend(draw.local,i,this.start.local,i,pose.local,i,blend);
    const duck = Math.sin(Math.PI*smooth(0,1,k));
    for (const b of [B.spine1,B.spine2,B.chest]) {
      qeuler(q,0,route.side*0.14,-0.26,route.side*0.12);
      qblend(draw.local,b*4,draw.local,b*4,q,0,duck);
    }
    rig.solve(draw);
    // Turn to back into the opening before sitting down. Carry the weapon mount with the body.
    spin.copy(group.quaternion);
    group.quaternion.copy(this.rotation).slerp(spin,smooth(0,1,u));
    group.position.copy(hip).sub(point.fromArray(draw.p).applyQuaternion(group.quaternion));
    group.updateMatrix(); shift.copy(group.matrix).multiply(local.copy(this.saved).invert());
    mount.position.applyMatrix4(shift); mount.quaternion.premultiply(spin.setFromRotationMatrix(shift));
    local.copy(group.matrix).invert();
    if (!s.simple && this.door >= 0 && k < 0.89 && car.has(car.model.parts[this.door].name)) {
      const part = car.model.parts[this.door], S = route.side < 0 ? 'L' : 'R', hand = B[`hand${S}`];
      target.set(0,0.23,0.68).applyAxisAngle(axis.fromArray(part.axis),car.swing[this.door])
        .add(point.fromArray(part.pivot)).applyMatrix4(car.body).applyMatrix4(local);
      const distance = point.fromArray(draw.p,(hand-2)*3).distanceTo(target);
      const reach = smooth(0.78,0.51,distance)*smooth(0.89,0.54,k)*smooth(0,0.1,u)*smooth(1,0.85,u);
      if (reach > 0.001) {
        target.lerp(point.fromArray(draw.p,hand*3),1-reach);
        rig.reach(draw,hand-2,hand-1,hand,'arm',S,target.x,target.y,target.z,route.side,-0.65,0.48);
        press(rig,draw,S,0,reach);
      }
    }
    for (const S of sides) {
      const foot = B[`foot${S}`], side = S==='L' ? -1 : 1, outer = side === route.side;
      const inSeat = smooth(outer ? 0.47 : 0,outer ? 1 : 0.64,k);
      if (inSeat >= 1) continue;
      // While rounding the car each foot stays at its own point on the path for half a stride.
      const d = Math.min(t*route.length,route.approach), phase = d/1.22 + (outer ? 0.5 : 0);
      const f = phase-Math.floor(phase), next = smooth(0.47,1,f);
      const path = clamp(d + (next-f+0.22)*1.22,0,route.approach);
      route.at(path/route.length,point); point.x += 0.125*side;
      point.y = route.outside.y - 0.84 + Math.sin(Math.PI*next)*0.135 + 0.16*Math.sin(Math.PI*inSeat);
      point.applyMatrix4(car.body).applyMatrix4(local);
      const take = (1-inSeat)*smooth(0,0.12,u)*smooth(1,0.86,u);
      point.lerp(target.fromArray(draw.p,foot*3),1-take);
      rig.reach(draw,foot-2,foot-1,foot,'leg',S,point.x,point.y,point.z,side*0.22,0,-1);
      qeuler(q,0,0,0,0); qblend(q,0,draw.q,foot*4,q,0,take);
      rig.place(draw,foot,q,0);
    }
    rig.solve(draw);
    return draw;
  }
}
