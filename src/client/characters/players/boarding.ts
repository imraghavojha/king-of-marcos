import { Group, Matrix4, Object3D, Quaternion, Vector3 } from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import { vehicles } from '../../vehicles/api.ts';
import type { Seat } from '../../vehicles/specs.ts';
import type { Shown } from './animator.ts';
import { B, BONES } from './data.ts';
import { clamp, mix, qblend, qeuler, qturn, smooth } from './maths.ts';
import { Pose, type Rig } from './skeleton.ts';
import type { Car } from '../../vehicles/car.ts';
import { passengerCrosses } from '../../../shared/seats.ts';
import { press } from './hands.ts';

const local = new Matrix4(), shift = new Matrix4(), spin = new Quaternion(), q = new Float32Array(4);
const hip = new Vector3(), point = new Vector3(), axis = new Vector3(), target = new Vector3();
const sides = ['L', 'R'] as const;

const EXIT = 0.72;
const normal = new Vector3(), along = new Vector3(), elbow = new Vector3(), carToBody = new Matrix4();
const up = new Vector3(0,1,0);
const angleAt = (t: number, pass: boolean, rear: boolean) => {
  // On a handover the spring leaves the last quarter radian to the
  // passenger, whose hips are still crossing the cab.
  const open = (rear ? 1.57 : 1.49)*smooth(0,0.32,t);
  return pass ? (open-0.25)*smooth(0.77,0.48,t)+0.25*smooth(0.94,0.75,t) : open*smooth(0.87,0.5,t);
};

// Measurements in the same frame as the model hinges, in metres.
// Rear skins taper towards the windows. The latch, the edge under the
// palm and the inside pull are at different depths.
const trim = {
  pickup:   { latch: 0.50, taper: 0,     ledge: 0.88, pull: 0.25,  round: 0.05, curl: 0.034 },
  sedan:    { latch: 0.28, taper: 0.032, ledge: 0.73, pull: 0.16,  round: 0.01, curl: 0.013 },
  suburban: { latch: 0.10, taper: 0.032, ledge: 1.00, pull: 0.222, round: 0.01, curl: 0 },
};
function fittings(car: Car) {
  return car.kind === 'pickup' ? trim.pickup : car.kind === 'sedan' ? trim.sedan : trim.suburban;
}
function seam(car: Car, door: number) {
  return car.model.parts[door].name.startsWith('doorR') ? 1.2 : fittings(car).latch;
}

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
  /** The inner trim runs along the top of the door. Follow the nearest reachable
   * point as it swings instead of reaching into the middle of the sheet metal. */
  grip(pivot: ArrayLike<number>, hinge: ArrayLike<number>, swing: number, shoulder: Vector3, out: Vector3) {
    axis.set(0,0,1).applyAxisAngle(point.fromArray(hinge),swing);
    out.fromArray(pivot);
    out.y = this.inside.y + 0.31;
    const along = point.copy(shoulder).sub(out).dot(axis);
    out.addScaledVector(axis,clamp(along,0.42,1.04));
  }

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
      this.door.set(this.side * edge, at.y, seat.hip[2] - 0.10);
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
  private thrown = 0;
  private sliding = false;
  private handover = false;
  private readonly sill = new Vector3();
  private readonly clear = new Vector3();
  private door = -1;
  private readonly route = new Doorway();
  private readonly start = new Pose();
  private readonly draw = new Pose();
  private readonly turn = new Quaternion();
  private readonly rotation = new Quaternion();
  private readonly source = new Vector3();
  private readonly destination = new Vector3();
  private readonly saved = new Matrix4();

  reset() { this.previous = undefined; this.elapsed = -1; this.sliding = false; }
  /** Before the animator changes coordinate systems, keep the pose that was actually visible. */
  before(ctx: ClientContext, s: Shown, group: Group, pose: Pose) {
    const p = s.state, id = p.vehicle, last = this.previous;
    this.previous = id;
    const oldSlot = this.slot;
    if (id !== null) this.slot = ctx.snapshot?.vehicles.find(v=>v.id===id)?.occupants.indexOf(p.id) ?? -1;
    if (ctx.film?.active || p.stance === 'dead' || p.stance === 'downed' || p.aiming || p.stunt || p.swimming) {
      this.elapsed = -1; return;
    }
    if (last === id && id !== null && this.slot === 1 && !this.sliding) {
      const now = ctx.snapshot?.vehicles.find(v=>v.id===id);
      const car = vehicles.car(id), door = car?.spec.seats[0].door;
      if (now && passengerCrosses(now) && car && door && car.has(door)) {
        this.sliding = true;
        this.car = id;
        this.door = car.part(door);
        this.duration = EXIT;
        this.elapsed = 0;
      }
    }
    if (last === undefined || last === id) {
      if (p.floored && !this.thrown) this.elapsed = -1;
      return;
    }
    this.elapsed = -1;
    if (last !== null && id !== null) return;
    this.sliding = false;
    this.entering = id !== null;
    this.handover = !this.entering && oldSlot === 0 && !!ctx.snapshot?.vehicles.some(v=>v.id===last && passengerCrosses(v));
    this.car = id ?? last!;
    const car = vehicles.car(this.car), seat = car?.spec.seats[this.entering ? this.slot : oldSlot];
    if (!car || !seat || seat.pose !== 'sit' || car.wrecked) return;
    this.thrown = 0;
    if (p.floored) {
      if (this.entering || !seat.door || car.kind === 'bus') return;
      // The exit has already released the wheel. Start from the last visible hip,
      // even if the physical fall is already under way outside the door.
      group.updateMatrix();
      this.source.fromArray(pose.p).applyMatrix4(group.matrix);
      point.fromArray(p.position).applyMatrix4(local.copy(car.body).invert());
      if (Math.abs(point.x) > 3 || Math.abs(point.z) > car.spec.size[2] / 2 + 1) return;
      this.thrown = Math.sign(point.x) || Math.sign(seat.hip[0]) || -1;
      this.rotation.copy(group.quaternion);
      this.start.copy(pose);
      this.elapsed = 0;
      this.duration = 0.12;
      return;
    }
    if (Math.abs(car.speed) > 5) return;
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
    if (this.door >= 0) {
      const [, , hinge] = car.model.parts[this.door].pivot, latch = seam(car,this.door);
      const side = route.side;
      this.sill.set(side*(car.spec.size[0]/2+0.05),seat.hip[1],mix(hinge,latch,seat.door?.startsWith('doorR') ? 0.7 : 0.59));
      this.clear.set(side*(car.spec.size[0]/2+0.70),route.outside.y,latch+0.32);
    }
    // Reject a path through an adjacent wall or parked car. The occupied car itself has its own aperture above.
    const w = ctx.level?.world;
    if (w) for (let d=0; d<route.length; d+=0.14) {
      if (this.door >= 0) this.cabAt(1-d/route.length,point);
      else route.at(d/route.length,point);
      point.applyMatrix4(car.body);
      if (w.blocked(point.x,point.y-0.32,point.z,0.26,1.02,true) ||
          w.lot?.overlap(point.x,point.y-0.32,point.z,0.26,1.02) ||
          (w.course?.overlap(point.x,point.y-0.32,point.z,0.26,1.02,false) ?? 0) > 0.03) return;
    }
    this.start.copy(pose);
    this.elapsed = 0;
    this.duration = boat ? 0.36 + route.approach/5.4 : EXIT + (this.entering ? route.approach/4 : Math.max(0,route.approach-0.5)/5.4);
  }

  private place(group: Group, mount: Object3D, draw: Pose) {
    group.position.copy(hip).sub(point.fromArray(draw.p).applyQuaternion(group.quaternion));
    group.updateMatrix(); shift.copy(group.matrix).multiply(local.copy(this.saved).invert());
    mount.position.applyMatrix4(shift); mount.quaternion.premultiply(spin.setFromRotationMatrix(shift));
  }

  /** The seat, the opening between the pillars, then a step aft of the
   * trailing edge. The turn back to the street waits for the door. */
  private cabAt(t: number, out: Vector3) {
    const {inside,outside} = this.route;
    const through = smooth(0.14,0.66,t), rise = smooth(0.4,0.72,t);
    out.lerpVectors(inside,this.clear,through);
    out.z = mix(inside.z,this.sill.z,smooth(0.08,0.37,t));
    out.z = mix(out.z,this.clear.z,smooth(0.4,0.72,t));
    out.y = mix(inside.y,outside.y,rise)-0.06*Math.sin(Math.PI*through);
    const approach = smooth(0.78,1,t);
    if (this.route.around && approach > 0) {
      // Keep the detour behind the boot for an approach from the far side.
      const corner = this.route.corner, along = this.clear.distanceTo(corner);
      const d = (along+this.route.around)*approach;
      if (d>along) out.lerpVectors(corner,outside,(d-along)/this.route.around);
      else out.lerpVectors(this.clear,corner,d/along);
    } else out.lerp(outside,approach);
    return out;
  }

  /** A bent elbow stays on the same face as the wrist. Rotate the hand
   * independently of the forearm so the fingers follow the window ledge. */
  private handle(rig: Rig, draw: Pose, car: Car, t: number, angle: number, inside: boolean, amount: number) {
    if (amount <= 0) return;
    const part = car.model.parts[this.door], side = Math.sign(part.pivot[0]);
    const S = (inside ? side : -side) < 0 ? 'L' : 'R', hand = B[`hand${S}`];
    const sin = Math.sin(angle), cos = Math.cos(angle);
    along.set(side*sin,0,cos);
    normal.set(side*cos,0,-sin);
    const span = seam(car,this.door)-part.pivot[2], fit = fittings(car);
    target.fromArray(part.pivot);
    if (inside) {
      // From the new driver's seat the inside pull is above the armrest.
      target.y = fit.ledge + (this.sliding ? (car.kind==='sedan' ? 0.08 : 0.16) : 0);
      target.addScaledVector(along,span*0.58);
      target.addScaledVector(normal,this.sliding ? -fit.pull : -0.23);
    } else {
      const rear = part.name.startsWith('doorR'), right = side>0;
      const low = car.kind==='sedan' && right && !rear;
      target.y = fit.ledge + (low ? 0.125 : 0.18);
      // Let the moving corner pass the fingertips, then wrap the hand over
      // it. The longer pickup door describes a wider arc. The left hand
      // reaches across the body to push the passenger door.
      const close = smooth(0.56,0.66,t)*smooth(0.83,0.77,t);
      const round = fit.round*smooth(0.70,0.64,t);
      const wrap = right && !rear ? fit.curl*smooth(0.64,0.71,t)*smooth(0.85,0.78,t) : 0;
      const wrist = right ? 0.122-(low ? 0.070 : 0.052)*close : 0.105-0.038*close;
      target.addScaledVector(along,span-(rear ? fit.taper : 0)+round+wrist-wrap);
      target.addScaledVector(normal,-0.034-(right && !rear ? close*0.012 : 0));
    }
    target.applyMatrix4(carToBody);
    const shoulder = point.fromArray(draw.p,(hand-2)*3);
    const grip = amount*smooth(0.95,0.69,shoulder.distanceTo(target));
    if (grip<=0) return;
    target.lerp(point.fromArray(draw.p,hand*3),1-grip);
    elbow.copy(inside ? normal : along).multiplyScalar(inside?-1:1).setY(-0.85).transformDirection(carToBody);
    rig.reach(draw,hand-2,hand-1,hand,'arm',S,target.x,target.y,target.z,elbow.x,elbow.y,elbow.z);
    if (inside) {
      // Curl the fingers into the recessed pull without driving the
      // sleeve into the raised armrest.
      if (this.sliding && car.kind==='suburban') along.addScaledVector(normal,0.23);
      along.transformDirection(carToBody);
      normal.copy(up).multiplyScalar(side).transformDirection(carToBody);
    } else {
      along.multiplyScalar(-0.40).add(up).transformDirection(carToBody);
      normal.multiplyScalar(side).transformDirection(carToBody);
    }
    qturn(q,0,rig.forward[S],rig.fist[S],along.x,along.y,along.z,normal.x,normal.y,normal.z);
    qblend(q,0,draw.q,hand*4,q,0,smooth(0,0.25,grip));
    rig.place(draw,hand,q,0);
    press(rig,draw,S,0,grip);
  }

  private cab(car: Car, rig: Rig, pose: Pose, group: Group, mount: Object3D, u: number) {
    const {draw,route} = this, t = this.entering ? 1-u : u, angle = angleAt(t,this.handover,car.model.parts[this.door].name.startsWith('doorR'));
    const out = smooth(0.16,0.71,t), blend = this.entering ? 1-out : out;
    car.guideDoor(this.door,angle);
    for (let i=0;i<BONES*4;i+=4) qblend(draw.local,i,this.start.local,i,pose.local,i,blend);
    const duck = Math.sin(Math.PI*out);
    for (const b of [B.spine1,B.spine2,B.chest]) {
      qeuler(q,0,0,-0.16,0);
      qblend(draw.local,b*4,draw.local,b*4,q,0,duck);
    }
    rig.solve(draw);
    const side = route.side;
    this.cabAt(t,hip).applyMatrix4(car.body);
    if (!this.entering || !route.around) hip.lerp(this.entering ? this.source : this.destination,smooth(0.88,1,t));
    hip.lerp(this.entering ? this.destination : this.source,smooth(0.27,0,t));
    spin.setFromRotationMatrix(car.body);
    spin.multiply(this.turn.setFromAxisAngle(up,-side*1.42*smooth(0.11,0.48,t)));
    spin.slerp(this.entering ? this.rotation : group.quaternion,smooth(0.75,1,t));
    group.quaternion.copy(spin);
    this.place(group,mount,draw);
    local.copy(group.matrix).invert(); carToBody.multiplyMatrices(local,car.body);
    const tucked = smooth(0,0.17,t)*smooth(0.99,0.83,t);
    for(const S of sides) {
      const arm = B[`upperarm${S}`], sign = S==='L'?-1:1;
      target.fromArray(draw.p,arm*3);
      target.x -= sign*0.08; target.y -= 0.26; target.z -= 0.34;
      target.lerp(point.fromArray(draw.p,(arm+2)*3),1-tucked);
      rig.reach(draw,arm,arm+1,arm+2,'arm',S,target.x,target.y,target.z,sign*0.18,-1,0.45);
      const foot = B[`foot${S}`], near = sign===side;
      // Fold both feet back under the knees before pivoting. The outer
      // boot clears the sill first, then carries the body as the other follows.
      const lift = near ? smooth(0.16,0.45,t) : smooth(0.31,0.63,t);
      const step = near ? smooth(0.53,0.76,t) : smooth(0.53,0.79,t);
      const gather = smooth(0,0.22,t);
      target.copy(route.inside);
      target.x += sign*0.11;
      target.z -= mix(0.68,0.31,gather);
      target.y -= mix(0.31,0.46,gather);
      target.x = mix(target.x,this.sill.x+side*(near?0.43:0.27),lift);
      target.z = mix(target.z,this.sill.z+(near?0.13:0.10),lift);
      target.y = mix(target.y,route.outside.y-0.83,lift)+0.22*Math.sin(Math.PI*lift);
      target.lerp(point.copy(this.clear).setY(route.outside.y-0.83),step);
      target.z += (near?0.12:-0.18)*step;
      target.y += 0.11*Math.sin(Math.PI*step);
      target.applyMatrix4(carToBody);
      const take = smooth(0,0.09,t)*smooth(1,0.85,t);
      target.lerp(point.fromArray(draw.p,foot*3),1-take);
      rig.reach(draw,foot-2,foot-1,foot,'leg',S,target.x,target.y,target.z,sign*0.14,0.3,-1);
      qeuler(q,0,0,0,0);
      qblend(q,0,draw.q,foot*4,q,0,take); rig.place(draw,foot,q,0);
    }
    this.handle(rig,draw,car,t,angle,true,smooth(0.035,0.14,t)*smooth(0.41,0.23,t));
    if(!this.handover) this.handle(rig,draw,car,t,angle,false,smooth(0.49,0.65,t)*smooth(0.89,0.78,t));
    rig.solve(draw);
    return draw;
  }

  /** Separate pose buffer so legs placed here never feed back into a step on the next frame. */
  show(dt: number, s: Shown, rig: Rig, pose: Pose, group: Group, mount: Object3D): Pose {
    if (this.elapsed < 0) return pose;
    const car = vehicles.car(this.car);
    this.elapsed += dt;
    if (!car || car.wrecked || this.elapsed >= this.duration) { this.elapsed = -1; return pose; }
    if (this.sliding) {
      const t = this.elapsed/this.duration;
      if (t<0.45) return pose;
      const angle = Math.min(car.swing[this.door],angleAt(t,true,false));
      car.guideDoor(this.door,angle);
      group.updateMatrix(); carToBody.copy(group.matrix).invert().multiply(car.body);
      const draw = this.draw; draw.copy(pose); rig.solve(draw);
      this.handle(rig,draw,car,t,angle,true,smooth(0.45,0.7,t)*smooth(0.99,0.89,t));
      rig.solve(draw);
      return draw;
    }
    const route = this.route, u = this.elapsed/this.duration, t = this.entering ? u : 1-u;
    const k = clamp((t*route.length-route.approach)/Math.max(0.01,route.length-route.approach));
    const seat = smooth(0,0.93,k), blend = this.thrown ? smooth(0,1,u) : this.entering ? seat : 1-seat;
    group.updateMatrix(); this.saved.copy(group.matrix);
    this.destination.fromArray(pose.p).applyMatrix4(group.matrix);
    if (this.thrown) {
      // Keep moving with the cab while the shoulders lead the hips over the sill.
      // Join the live falling pose and its velocity before the first landing.
      const draw = this.draw, turn = Math.sin(Math.PI*u);
      for (let i=0;i<BONES*4;i+=4) qblend(draw.local,i,this.start.local,i,pose.local,i,blend);
      for (const b of [B.spine1,B.spine2,B.chest]) {
        qeuler(q,0,-this.thrown*0.16,-0.12,-this.thrown*0.16);
        qblend(draw.local,b*4,draw.local,b*4,q,0,turn);
      }
      rig.solve(draw);
      hip.copy(this.source).addScaledVector(axis.set(0,0,-1).transformDirection(car.body),car.speed*this.elapsed);
      hip.lerp(this.destination,1-(1-u)**1.35);
      hip.y += 0.12*turn;
      spin.copy(group.quaternion);
      group.quaternion.copy(this.rotation).slerp(spin,blend); group.rotateY(-this.thrown*0.56*turn);
      this.place(group, mount, draw);
      return draw;
    }
    if (this.door >= 0) return this.cab(car,rig,pose,group,mount,u);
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
    this.place(group, mount, draw);
    local.copy(group.matrix).invert();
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
