import { Group, Matrix4, Object3D, Quaternion, Vector3 } from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import { vehicles } from '../../vehicles/api.ts';
import { SPECS, type Seat } from '../../vehicles/specs.ts';
import type { Shown } from './animator.ts';
import { B, BONES } from './data.ts';
import { clamp, mix, qblend, qeuler, smooth } from './maths.ts';
import { Pose, type Rig } from './skeleton.ts';
import { press } from './hands.ts';

const local = new Matrix4(), shift = new Matrix4(), spin = new Quaternion(), q = new Float32Array(4);
const hip = new Vector3(), point = new Vector3(), axis = new Vector3(), target = new Vector3();
const sides = ['L', 'R'] as const, ONE = new Vector3(1, 1, 1), old = new Quaternion();

/** The saddle, in the horse's own frame. */
export const HORSE: Seat[] = [{ name: 'driver', hip: [0, 1.5, 0.06], lean: 0, pose: 'ride', gunner: false, door: null, feet: [[-0.36, 0.78, -0.04], [0.36, 0.78, -0.04]], hands: [[-0.07, 1.62, -0.34], [0.07, 1.64, -0.31]], exit: [-1, 0, 0] }];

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
  /** `side`: the door he uses, when it is not the one beside his own seat. */
  plan(at: Vector3, seat: Seat, width: number, length: number, boat: boolean, side = Math.sign(seat.hip[0]) || -1) {
    this.boat = boat;
    this.side = side;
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
  get walk() { return this.approach / 5.4; }
  // Crossing the sill and ducking under the roof take the same time
  // whether he started beside the door or ran round the boot first.
  progress(elapsed: number, duration: number) {
    if (!this.length || this.boat) return elapsed / duration;
    const at = this.approach / this.length;
    return elapsed < this.walk ? at * elapsed / this.walk :
      at + (1-at) * (elapsed-this.walk) / (duration-this.walk);
  }
  // The driver can sit forward to reach the wheel. Reverse the route
  // from that hip, in the same car frame as the last seated picture.
  fromSeat(hip: Vector3) {
    if (hip.distanceToSquared(this.inside) > .16) return;
    this.inside.copy(hip);
    this.length = this.approach + this.door.distanceTo(this.inside);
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

/** Getting on where there is no door: up beside the horse and into the saddle, over the side of a pickup, onto a bike. The way of the hips in
 * the frame of the vehicle, 0 on his feet, 1 in the seat. */
export class Climb {
  readonly from = new Vector3(); readonly to = new Vector3();
  side = -1; horse = false; length = 0;
  plan(at: Vector3, seat: Seat, horse: boolean) {
    this.from.copy(at); this.to.fromArray(seat.hip); this.horse = horse;
    if (seat.pose === 'stand') this.to.y += 0.92;
    this.side = Math.sign(at.x) || -1;
    this.length = this.from.distanceTo(this.to);
    return this.length < 5;
  }
  /** On a horse the first third brings him to the stirrup, the second up over the saddle, the last down into it. */
  at(t: number, out: Vector3) {
    if (!this.horse) {
      out.lerpVectors(this.from,this.to,smooth(0,1,t));
      out.y += Math.min(0.32,0.13*this.length)*Math.sin(Math.PI*t);
      return out;
    }
    const near = smooth(0,0.42,t), up = smooth(0.26,0.72,t), over = smooth(0.46,0.94,t), beside = this.side*0.52;
    out.x = mix(mix(this.from.x,beside,near),this.to.x,over);
    out.z = mix(mix(this.from.z,this.to.z+0.04,near),this.to.z,over);
    // He sinks a little before he goes up, and comes down into the saddle from above it.
    out.y = mix(this.from.y,this.to.y+0.325,up)-0.325*smooth(0.7,1,t)-0.07*Math.sin(Math.PI*smooth(0.12,0.42,t));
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
  private readonly climb = new Climb(); private climbs = false; private hurry = 1;
  /** Where the vehicle is in this picture, and where it was when he left it. */
  private readonly frame = new Matrix4(); private readonly parted = new Matrix4();
  private readonly planted = [new Vector3(), new Vector3()];
  /** How fast it went when he left it. */
  private readonly speed = new Vector3();
  private readonly start = new Pose();
  private readonly draw = new Pose();
  private readonly rotation = new Quaternion();
  private turned = 0;

  // The destination can turn through the opposite heading while the player
  // dismounts. Follow it from the previous picture, so a change of shortest
  // arc cannot send the whole figure round the other way in one frame.
  private face(group: Group, weight: number) {
    const part = this.turned < 1 ? (weight-this.turned)/(1-this.turned) : 1;
    this.rotation.slerp(group.quaternion,part);
    group.quaternion.copy(this.rotation);
    this.turned = weight;
  }
  private readonly source = new Vector3();
  private readonly destination = new Vector3();
  private readonly saved = new Matrix4();

  reset() { this.previous = undefined; this.elapsed = -1; }
  /** Before the animator changes coordinate systems, keep the pose that was actually visible. */
  before(ctx: ClientContext, s: Shown, group: Group, pose: Pose) {
    const p = s.state, id = p.vehicle, last = this.previous;
    this.previous = id;
    const oldSlot = this.slot, running = this.elapsed >= 0;
    if (id !== null) this.slot = ctx.snapshot?.vehicles.find(v=>v.id===id)?.occupants.indexOf(p.id) ?? -1;
    if (running) this.locate(ctx,this.car,this.frame);
    if (ctx.film?.active || p.floored || p.stance === 'dead' || p.stance === 'downed' || p.stunt || p.swimming) {
      this.elapsed = -1; return;
    }
    // He wants his hands: the rest of it goes quicker, but no picture is left out.
    this.hurry = p.stance === 'mantle' || p.stance === 'slide' || p.stance === 'air' ? 2.2 : p.aiming ? 1.7 : 1;
    if (last === undefined || last === id) return;
    this.elapsed = -1;
    if (last !== null && id !== null) return;
    this.entering = id !== null;
    this.car = id ?? last!;
    const now = ctx.snapshot?.vehicles.find(v=>v.id===this.car);
    if (!now || !this.locate(ctx,this.car,this.frame)) return;
    const car = vehicles.car(this.car), seats: Seat[] = now.kind === 'horse' ? HORSE : SPECS[now.kind].seats;
    const index = Math.max(0,this.entering ? this.slot : oldSlot), seat = seats[Math.min(index,seats.length-1)];
    // Somebody who changes his mind half way in goes on from what was drawn.
    const shown = running ? this.draw : pose;
    group.updateMatrix();
    this.rotation.copy(group.quaternion); this.turned = 0;
    this.source.fromArray(shown.p).applyMatrix4(group.matrix);
    this.parted.copy(this.frame); this.speed.fromArray(now.velocity);
    for (const i of [0,1]) this.planted[i].fromArray(shown.p,(i ? B.footR : B.footL)*3).applyMatrix4(group.matrix);
    if (running) this.start.local.set(shown.local); else this.start.copy(shown);
    this.climbs = !this.doorway(ctx,car,seat,seats,now.occupants,p.position);
    if (this.climbs) {
      local.copy(this.frame).invert();
      if (this.entering) point.copy(this.source); else { point.fromArray(p.position); point.y += 0.92; }
      if (!this.climb.plan(point.applyMatrix4(local),seat,now.kind === 'horse')) return;
      this.duration = now.kind === 'horse' ? (this.entering ? 0.82 : 0.66) : clamp(0.3+0.14*this.climb.length,0.36,0.7);
    } else this.duration = (this.route.boat ? 0.36 : 0.42) + this.route.walk + (this.route.side !== Math.sign(seat.hip[0]) && !this.route.boat ? 0.24 : 0);
    this.elapsed = 0;
  }

  /** Where that vehicle is drawn. */
  private locate(ctx: ClientContext, id: number, out: Matrix4): boolean {
    const car = vehicles.car(id);
    if (car) { out.copy(car.body); return true; }
    const now = ctx.snapshot?.vehicles.find(v=>v.id===id); if (!now) return false;
    const was = ctx.previous?.vehicles.find(v=>v.id===id) ?? now;
    point.fromArray(was.position).lerp(target.fromArray(now.position),ctx.alpha);
    spin.fromArray(was.rotation).slerp(old.fromArray(now.rotation),ctx.alpha);
    out.compose(point,spin,ONE); return true;
  }

  /** The way through a door, if there is one that is open to him. */
  private doorway(ctx: ClientContext, car: ReturnType<typeof vehicles.car>, seat: Seat, seats: Seat[], occupants: readonly number[], position: readonly number[]): boolean {
    if (!car || seat.pose !== 'sit' || car.wrecked || Math.abs(car.speed) > 5) return false;
    const boat = car.kind === 'glassBoat';
    if (!boat && (!seat.door || !car.has(seat.door) || car.kind === 'bus')) return false;
    local.copy(car.body).invert();
    if (this.entering) point.copy(this.source);
    else { point.set(position[0],position[1]+0.92,position[2]); }
    const route = this.route, at = point.applyMatrix4(local), { size } = car.spec;
    let door = seat.door;
    if (!route.plan(at,seat,size[0],size[2],boat)) {
      // He stands at the other side: in at that door and across the empty seat.
      const other = seats.findIndex(o=>o.door && o.hip[0]*seat.hip[0] < 0 && Math.abs(o.hip[2]-seat.hip[2]) < 0.3);
      if (boat || other < 0 || occupants[other] !== undefined || !car.has(seats[other].door!) ||
          !route.plan(at,seat,size[0],size[2],false,-Math.sign(seat.hip[0]))) return false;
      door = seats[other].door;
      car.opens(door!);
    }
    if (!this.entering && !boat) route.fromSeat(target.copy(this.source).applyMatrix4(local));
    this.door = door ? car.part(door) : -1;
    // Reject a path through an adjacent wall or parked car. The occupied car itself has its own aperture above.
    const w = ctx.level?.world;
    if (w) for (let d=0; d<route.length; d+=0.14) {
      route.at(d/route.length,point).applyMatrix4(car.body);
      if (w.blocked(point.x,point.y-0.32,point.z,0.26,1.02,true) ||
          w.lot?.overlap(point.x,point.y-0.32,point.z,0.26,1.02) ||
          (w.course?.overlap(point.x,point.y-0.32,point.z,0.26,1.02,false) ?? 0) > 0.03) return false;
    }
    return true;
  }

  /** Up without a door, or down again. Legs: the shoe on his side goes to the stirrup or the sill first, the other one over it. */
  private showClimb(rig: Rig, pose: Pose, group: Group, mount: Object3D): Pose {
    const { climb, draw } = this, u = this.elapsed/this.duration, t = this.entering ? u : 1-u;
    // Whoever jumps off something that drives stays where he left it.
    const frame = this.entering ? this.frame : this.parted, runs = this.entering ? 0 : (1-Math.exp(-7*this.elapsed))/7;
    group.updateMatrix(); this.saved.copy(group.matrix);
    this.destination.fromArray(pose.p).applyMatrix4(group.matrix);
    if (this.entering) { climb.at(t,hip).applyMatrix4(frame); hip.lerp(this.destination,smooth(0.7,1,u)); }
    else {
      climb.at(t,hip).applyMatrix4(frame);
      // The first pictures begin where he was drawn, the last ones end where he goes.
      hip.lerp(this.source,smooth(0.2,0,u));
      hip.addScaledVector(this.speed,runs);
      hip.lerp(this.destination,smooth(climb.horse ? .42 : .3,1,u));
    }
    const blend = climb.horse ? (this.entering ? smooth(0.4,0.95,u) : smooth(0.05,0.8,u)) : smooth(0,1,u);
    for (let i=0;i<BONES*4;i+=4) qblend(draw.local,i,this.start.local,i,pose.local,i,blend);
    // The trunk goes over the neck of the horse while the leg swings behind.
    const bow = Math.sin(Math.PI*smooth(climb.horse ? 0.1 : 0,1,t));
    for (const b of [B.spine1,B.spine2,B.chest]) {
      qeuler(q,0,0,climb.horse ? -0.2 : -0.13,climb.horse ? climb.side*0.09 : 0);
      qblend(draw.local,b*4,draw.local,b*4,q,0,bow*0.5);
    }
    rig.solve(draw);
    this.face(group,smooth(0,climb.horse && this.entering ? 0.6 : 1,u));
    group.position.copy(hip).sub(point.fromArray(draw.p).applyQuaternion(group.quaternion));
    group.updateMatrix(); shift.copy(group.matrix).multiply(local.copy(this.saved).invert());
    mount.position.applyMatrix4(shift); mount.quaternion.premultiply(spin.setFromRotationMatrix(shift));
    local.copy(group.matrix).invert();
    for (const n of [0,1] as const) {
      const S = sides[n], foot = B[`foot${S}`], side = n ? 1 : -1, first = side === climb.side;
      // Where the shoe is on the ground, where it goes, and when.
      const [a0,b0] = climb.horse ? (first ? [0.1,0.4] : [0.36,0.94]) : first ? [0,0.62] : [0.3,1], k = smooth(a0,b0,t);
      if (this.entering) point.copy(this.planted[n]); else point.fromArray(pose.p,foot*3).applyMatrix4(this.saved);
      if (this.entering) target.fromArray(pose.p,foot*3).applyMatrix4(this.saved); else target.copy(this.planted[n]).addScaledVector(this.speed,runs);
      const low = point.y; point.lerp(target,k);
      const arc = Math.sin(Math.PI*k);
      if (climb.horse && !first) {
        // Behind the saddle and over the croup.
        axis.set(-climb.side*0.1*arc,0,0.62*arc).transformDirection(frame).multiplyScalar(0.62*arc);
        point.add(axis); point.y = Math.max(point.y+0.1*arc,mix(low,frame.elements[13]+1.62,smooth(0,0.5,k)*smooth(1,0.55,k)));
      } else point.y += (climb.horse ? 0.1 : 0.22)*arc;
      point.applyMatrix4(local);
      const take = this.entering ? smooth(1,0.8,u) : smooth(1,0.75,u);
      point.lerp(target.fromArray(draw.p,foot*3),1-take);
      if (climb.horse) {
        // The foot coming over the croup can pass straight through the hip
        // when a dismount runs into a vault. Leave room for the shin.
        const top = (foot-2)*3;
        const dx = point.x-draw.p[top], dz = point.z-draw.p[top+2];
        const below = Math.sqrt(Math.max(.15*.15,.34*.34-dx*dx-dz*dz));
        point.y = Math.min(point.y,draw.p[top+1]-below);
      }
      rig.reach(draw,foot-2,foot-1,foot,'leg',S,point.x,point.y,point.z,side*(climb.horse ? 0.6*t : 0.2),climb.horse ? 0 : 0.2*t,-1);
    }
    rig.solve(draw);
    return draw;
  }

  /** Separate pose buffer so legs placed here never feed back into a step on the next frame. */
  show(dt: number, s: Shown, rig: Rig, pose: Pose, group: Group, mount: Object3D): Pose {
    if (this.elapsed < 0) return pose;
    const car = vehicles.car(this.car);
    // A rider dropping out of the saddle still has the horse's momentum.
    // Accelerating that clock on a jump also doubled his horizontal speed.
    this.elapsed += dt*(this.climbs && this.climb.horse && !this.entering ? 1 : this.hurry);
    if (this.elapsed >= this.duration || !this.climbs && (!car || car.wrecked)) { this.elapsed = -1; return pose; }
    if (this.climbs || !car) return this.showClimb(rig,pose,group,mount);
    const route = this.route, u = this.elapsed/this.duration;
    const t = route.progress(this.entering ? this.elapsed : this.duration-this.elapsed, this.duration);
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
    this.face(group,smooth(0,1,u));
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
      if (inSeat >= 1 && (route.boat || seat >= 1)) continue;
      // While rounding the car each foot stays at its own point on the path for half a stride.
      const d = Math.min(t*route.length,route.approach), phase = d/1.22 + (outer ? 0.5 : 0);
      const f = phase-Math.floor(phase), next = smooth(0.47,1,f);
      const path = clamp(d + (next-f+0.22)*1.22,0,route.approach);
      route.at(path/route.length,point); point.x += 0.125*side;
      point.y = route.outside.y - 0.84 + Math.sin(Math.PI*next)*0.135 + 0.16*Math.sin(Math.PI*inSeat);
      point.applyMatrix4(car.body).applyMatrix4(local);
      const take = (1-inSeat)*smooth(0,0.12,u)*smooth(1,0.86,u);
      // The hips are already dropping onto the seat while the swinging
      // shin is still extending. The blended ankle can be below both ends
      // of its path. Keep it above the sill in the same frame as the leg.
      const floor = point.y;
      point.lerp(target.fromArray(draw.p,foot*3),1-take);
      if (!route.boat) point.y = Math.max(point.y,floor);
      rig.reach(draw,foot-2,foot-1,foot,'leg',S,point.x,point.y,point.z,side*mix(.22,.25,inSeat),inSeat,mix(-1,-.4,inSeat));
      qeuler(q,0,0,0,0); qblend(q,0,draw.q,foot*4,q,0,take);
      rig.place(draw,foot,q,0);
    }
    rig.solve(draw);
    return draw;
  }
}
