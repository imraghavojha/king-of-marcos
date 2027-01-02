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
const lag = new Vector3(), bend = new Vector3(), sides = ['L', 'R'] as const, ONE = new Vector3(1, 1, 1), old = new Quaternion();

/** His gun goes where he is drawn, by `shift`. The wrist it is set into last (combat/grip.ts) as well: that one stayed where he would stand in the end, and the rifle hung there in the air, a metre outside the bus. */
function carry(mount: Object3D) {
  mount.position.applyMatrix4(shift); mount.quaternion.premultiply(spin.setFromRotationMatrix(shift));
  const wrist = mount.userData.socket?.weapon ? mount.userData.socket.wrist as Float64Array : undefined; if (wrist) point.fromArray(wrist).applyMatrix4(shift).toArray(wrist);
}

/** Metres a second at which he runs round to a door or up to a saddle. */
const RUNS = 5.4;
/** Metres from the door that are no way round anything. */
const NEAR_DOOR = 1.3;
/** Seconds from the seat into the fall. */
const JUMPS = 0.3;
/** Seconds he takes to get going, and to stop at the saddle. */
const STARTS = 0.16, STOPS = 0.14, HIP = 0.92;
/** The floor of a bus and the step up to it, metres above the street. */
const AISLE = 0.66, STEP = 0.34;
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
  /** Up the steps of a bus: the way of his hips from the kerb to the aisle, and how far along it each corner is. */
  steps: Vector3[] = []; private readonly marks: number[] = [];
  /** Metres a second on the way to the seat. */
  pace = RUNS;
  /** A bus has its doors on the right and its wheel on the left: in at the door, up two steps and along the aisle. `door`: metres behind the middle of the bus. */
  aboard(at: Vector3, seat: Seat, door: number, width: number, leaves: boolean) {
    this.boat = false; this.side = 1; this.pace = leaves ? 4.2 : 2.3;
    if (at.x < width/2 || at.x > width/2 + 1.9 || Math.abs(at.z - door) > 1.6 || Math.abs(at.y - 0.92) > 0.6) return false;
    this.outside.copy(at); this.inside.fromArray(seat.hip); if (seat.pose === 'stand') this.inside.y += 0.92;
    const up = AISLE + 0.9, near = clamp(this.inside.z, door - 0.06, door + 0.06);
    this.steps = [at.clone(), new Vector3(width/2 + 0.3, clamp(at.y,0.84,1.02), door), new Vector3(width/2 - 0.2, STEP + 0.88, door), new Vector3(0.36, up, near)];
    // Past the seat to the wheel; whoever stands goes on along the aisle to his place.
    if (seat.pose === 'sit') this.steps.push(new Vector3(-0.1, up, this.inside.z - 0.34));
    else this.steps.push(new Vector3(0.06, up, door + Math.sign(this.inside.z - door) * Math.min(0.5, Math.abs(this.inside.z - door) * 0.5)), new Vector3(0, up, this.inside.z - Math.sign(this.inside.z - door) * 0.15));
    this.marks.length = 0; let far = 0;
    this.steps.forEach((p, i) => { if (i) far += p.distanceTo(this.steps[i - 1]); this.marks.push(far); });
    this.corner.copy(this.steps[1]); this.door.copy(this.steps.at(-1)!); this.around = this.marks[1]; this.approach = far;
    this.length = far + this.door.distanceTo(this.inside);
    return true;
  }
  /** Height of what is under his foot there: the street, the step or the floor of the bus. */
  tread(x: number) { const edge = this.steps[1].x - 0.3; return x > edge + 0.04 ? this.steps[1].y - 0.92 : x > edge - 0.36 ? STEP : AISLE; }
  private stair(d: number, out: Vector3) {
    const { steps, marks } = this; let i = 1; while (i < steps.length - 1 && d > marks[i]) i++;
    return out.lerpVectors(steps[i - 1], steps[i], clamp((d - marks[i - 1]) / Math.max(0.01, marks[i] - marks[i - 1])));
  }
  /** `side`: the door he uses, when it is not the one beside his own seat. */
  plan(at: Vector3, seat: Seat, width: number, length: number, boat: boolean, side = Math.sign(seat.hip[0]) || -1) {
    this.boat = boat;
    this.side = side;
    this.steps = []; this.pace = RUNS;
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
      // Crouched or out of a jump he comes up, or down, to his own height on the way.
      const tall = clamp(at.y,0.84,1.02);
      this.door.set(this.side * edge, tall, seat.hip[2] + 0.11);
      this.corner.copy(at); this.corner.y = tall;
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
  get walk() { return this.approach / this.pace; }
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
    if (this.steps.length && d < this.approach) {
      // Round the corners, not on the spot at them.
      const r = Math.min(0.24, d, this.approach - d);
      this.stair(d - r, out); this.stair(d + r, bend);
      return out.add(bend).multiplyScalar(0.5);
    }
    if (d < this.approach) {
      if (d < this.around) out.lerpVectors(this.outside,this.corner,d/this.around);
      else out.lerpVectors(this.corner,this.door,(d-this.around)/(this.approach-this.around));
      if (!this.boat) out.y = mix(this.outside.y,this.door.y,smooth(0,Math.min(1.1,this.approach),d));
      return out;
    }
    const u = clamp((d-this.approach)/Math.max(0.01,this.length-this.approach));
    out.lerpVectors(this.door,this.inside,smooth(0,1,u));
    // Clear the roof before moving sideways past the sill.
    out.y = mix(this.door.y,this.inside.y,smooth(0,this.steps.length ? 1 : 0.65,u)) - (this.steps.length ? 0 : this.boat ? 0.03 : 0.1)*Math.sin(Math.PI*u);
    return out;
  }
}

/** Getting on where there is no door: up beside the horse and into the saddle, over the side of a pickup, onto a bike. The way of the hips in
 * the frame of the vehicle, 0 on his feet, 1 in the seat. */
export class Climb {
  readonly from = new Vector3(); readonly to = new Vector3();
  /** Where he goes up, and the corner he comes round to get there. */
  readonly begin = new Vector3(); private readonly corner = new Vector3();
  /** Metres he runs on the ground first. */
  walk = 0; private around = 0;
  side = -1; horse = false; length = 0;
  plan(at: Vector3, seat: Seat, horse: boolean, size?: readonly number[]) {
    this.from.copy(at); this.to.fromArray(seat.hip); this.horse = horse;
    if (seat.pose === 'stand') this.to.y += 0.92;
    this.side = Math.sign(at.x) || -1;
    this.begin.copy(at); this.walk = 0;
    if (size && at.y > 0.5 && at.y < 1.35) {
      // From a few metres away nobody flies into the seat: he runs up to it, and climbs from there.
      const edge = horse ? 0.85 : size[0]/2+0.4, end = size[2]/2;
      this.corner.copy(at);
      if (at.x*this.side < edge) this.corner.x = this.side*edge;
      this.begin.set(this.side*edge,HIP,clamp(seat.hip[2],-end,end)); this.corner.y = HIP;
      this.around = Math.hypot(this.corner.x-at.x,this.corner.z-at.z);
      const walk = this.around+this.begin.distanceTo(this.corner);
      if (walk > 0.7 && walk < 5.6 && (Math.abs(at.x) > edge-0.32 || Math.abs(at.z) > end)) this.walk = walk; else this.begin.copy(at);
    }
    this.length = this.begin.distanceTo(this.to);
    return this.from.distanceTo(this.to) < 5;
  }
  /** Seconds he runs, and how far he has come after so many of them. */
  get runs() { return this.walk ? this.walk/RUNS+(STARTS+STOPS)/2 : 0; }
  gone(t: number) {
    const all = this.runs, k = this.walk/(all-(STARTS+STOPS)/2), left = all-t;
    if (t <= 0) return 0;
    if (left <= 0) return this.walk;
    // A short way he does not come to his full pace.
    const a = Math.min(t,STARTS), b = Math.min(left,STOPS);
    return clamp(t < STARTS ? k*a*a/(2*STARTS) : left < STOPS ? this.walk-k*b*b/(2*STOPS) : k*(t-STARTS/2),0,this.walk);
  }
  /** Along the ground, `d` metres from where he was. */
  way(d: number, out: Vector3) {
    // Round the corner, not on the spot at it.
    const r = Math.min(0.42,Math.max(0,d),Math.max(0,this.walk-d));
    this.leg(d-r,out); this.leg(d+r,bend);
    return out.add(bend).multiplyScalar(0.5);
  }
  private leg(d: number, out: Vector3) {
    return d < this.around ? out.lerpVectors(this.from,this.corner,d/this.around) :
      out.lerpVectors(this.corner,this.begin,clamp((d-this.around)/Math.max(0.01,this.walk-this.around)));
  }
  /** On a horse the first third brings him to the stirrup, the second up over the saddle, the last down into it. */
  at(t: number, out: Vector3) {
    if (!this.horse) {
      out.lerpVectors(this.begin,this.to,smooth(0,1,t));
      out.y += Math.min(0.32,0.13*this.length)*Math.sin(Math.PI*t);
      return out;
    }
    const near = smooth(0,0.42,t), up = smooth(0.26,0.72,t), over = smooth(0.46,0.94,t), beside = this.side*0.52;
    out.x = mix(mix(this.begin.x,beside,near),this.to.x,over);
    out.z = mix(mix(this.begin.z,this.to.z+0.04,near),this.to.z,over);
    // He sinks a little before he goes up, and comes down into the saddle from above it.
    out.y = mix(this.begin.y,this.to.y+0.325,up)-0.325*smooth(0.7,1,t)-0.07*Math.sin(Math.PI*smooth(0.12,0.42,t));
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

  /** Seconds since he pushed the door open at speed (sim/vehicles.ts, getsOut), and whether he is in the jump that follows. */
  private opening = -1; private jumps = false;
  /** Thrown out of a saddle, or jumped from it at speed. His hips where they were last seen, and then how far he is drawn from where the game has him: that runs out as he flies. */
  private flung = false; private parting = false; private readonly parts = new Vector3();
  /** His hips at the last moment in the seat, in the car's own frame. */
  private readonly perch = new Vector3();

  reset() { this.previous = undefined; this.elapsed = this.opening = -1; this.jumps = false; }
  /** How far he sits in the saddle, 0 to 1, for whoever puts his feet into the stirrups and his hands to the reins (army/mounts.ts). */
  get sat(): number {
    if (this.elapsed < 0) return 1;
    if (!this.climbs || !this.climb.horse) return 0;
    const run = this.climb.runs, u = (this.elapsed-run)/(this.duration-run);
    return this.entering ? smooth(0.72,1,u) : smooth(0.3,0,u);
  }
  /** How far he has come from the pose in the seat to the one outside. */
  private out = 0;
  /** His hands are not yet where his gun is: on his way out of a car, unless he rides, whose gun is seen in the saddle too. It stood in the air beside the door until he came. */
  get handless() { return this.elapsed >= 0 && !this.entering && !(this.climbs && this.climb.horse) && (this.jumps || this.out < 0.9); }
  /** The vehicle he is on his way out of. */
  get leaves(): number | null { return this.elapsed >= 0 && !this.entering ? this.car : null; }
  /** Before the animator changes coordinate systems, keep the pose that was actually visible. */
  before(ctx: ClientContext, s: Shown, group: Group, pose: Pose) {
    const p = s.state, id = p.vehicle, last = this.previous;
    this.previous = id;
    const oldSlot = this.slot, running = this.elapsed >= 0;
    if (id !== null) this.slot = ctx.snapshot?.vehicles.find(v=>v.id===id)?.occupants.indexOf(p.id) ?? -1;
    if (running) this.locate(ctx,this.car,this.frame);
    if (this.haste(ctx,s,group,pose,last)) return;
    if (ctx.film?.active || p.floored || p.stance === 'dead' || p.stance === 'downed' || p.stunt || p.swimming) {
      this.elapsed = -1; return;
    }
    // He wants his hands: the rest of it goes quicker, but no picture is left out.
    this.hurry = this.entering && this.route.steps.length ? 1 : p.stance === 'mantle' || p.stance === 'slide' || p.stance === 'air' ? 2.2 : p.aiming ? 1.7 : 1;
    if (last === undefined || last === id) return;
    this.elapsed = -1; this.out = 0;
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
      const { climb } = this;
      if (!climb.plan(point.applyMatrix4(local),seat,now.kind === 'horse',this.entering ? now.kind === 'horse' ? [1.1,1.9,2.4] : SPECS[now.kind].size : undefined)) return;
      // Not through a wall or the car beside it.
      const w = ctx.level?.world;
      if (w) for (let d=0.3; d<climb.walk; d+=0.14) {
        climb.way(d,point).applyMatrix4(this.frame);
        if (w.blocked(point.x,point.y-0.32,point.z,0.26,1.02,true) || w.lot?.overlap(point.x,point.y-0.32,point.z,0.26,1.02)) { climb.walk = 0; climb.begin.copy(climb.from); climb.length = climb.begin.distanceTo(climb.to); }
      }
      this.duration = now.kind === 'horse' ? (this.entering ? 0.82 : 0.66) : clamp(0.3+0.14*this.climb.length,0.36,0.7);
      this.duration += this.climb.runs;
    } else if (this.route.steps.length) this.duration = (this.entering ? 0.45 : 0.3) + this.route.walk;
    else this.duration = (this.route.boat ? 0.36 : 0.42) + this.route.walk + (this.route.side !== Math.sign(seat.hip[0]) && !this.route.boat ? 0.24 : 0);
    this.elapsed = 0;
  }

  /** Out of a car at speed. The door starts with the key, and he is drawn from the seat through it into his fall, never upright beside a door that is shut. True while he is in that jump. */
  private haste(ctx: ClientContext, s: Shown, group: Group, pose: Pose, last: number | null | undefined): boolean {
    const p = s.state, id = p.vehicle, falls = !!p.floored && p.stance !== 'dead' && !p.stunt && !p.swimming && !ctx.film?.active;
    if (p.leaves && id !== null) {
      const car = vehicles.car(id), seat = car?.spec.seats[this.slot];
      if (this.opening < 0 && car && seat?.door && car.has(seat.door)) { this.opening = 0; this.car = id; this.door = car.part(seat.door); this.route.side = Math.sign(seat.hip[0]) || -1; car.opens(seat.door); }
      return false;
    }
    const from = last === undefined || last === null || id !== null || !falls ? undefined : ctx.snapshot?.vehicles.find(v=>v.id===last)?.kind;
    // Out of a saddle there is no door: from the pose in which he sat into his fall, wherever the game has him by now.
    if (from === 'horse' || from === 'dirtBike') {
      group.updateMatrix(); this.rotation.copy(group.quaternion); this.turned = 0;
      this.start.local.set((this.elapsed >= 0 ? this.draw : pose).local); this.parts.fromArray((this.elapsed >= 0 ? this.draw : pose).p).applyMatrix4(group.matrix);
      this.jumps = this.flung = this.parting = true; this.opening = -1; this.entering = this.climbs = false; this.car = last!; this.elapsed = 0; this.duration = JUMPS;
      return true;
    }
    const was = this.opening >= 0; this.opening = -1;
    if (was && last === this.car && id === null && falls && vehicles.car(this.car)) {
      group.updateMatrix(); this.rotation.copy(group.quaternion); this.turned = 0;
      this.start.local.set(this.draw.local); this.jumps = true; this.flung = false; this.entering = false; this.climbs = false; this.elapsed = 0; this.duration = JUMPS;
      return true;
    }
    if (this.jumps && !(this.elapsed >= 0 && falls && id === null)) { this.jumps = false; this.elapsed = -1; }
    return this.jumps;
  }

  /** He leans out after the door he pushes, and keeps the other hand where it is. */
  private showOpening(dt: number, s: Shown, rig: Rig, pose: Pose, group: Group): Pose {
    const { draw } = this, car = vehicles.car(this.car)!, side = this.route.side, k = smooth(0,0.24,this.opening += dt);
    draw.copy(pose);
    for (const b of [B.spine1,B.spine2,B.chest]) { qeuler(q,0,side*0.1,-0.1,side*0.14); qblend(draw.local,b*4,draw.local,b*4,q,0,k); }
    rig.solve(draw); group.updateMatrix(); local.copy(group.matrix).invert();
    const S = side < 0 ? 'L' : 'R', T = side < 0 ? 'R' : 'L', other = B[`hand${T}`];
    point.fromArray(pose.p,other*3); rig.reach(draw,other-2,other-1,other,'arm',T,point.x,point.y,point.z,-side,-0.65,0.48);
    if (!s.simple) this.pushes(rig,draw,car,S,side,smooth(0,0.1,this.opening));
    rig.solve(draw);
    this.perch.fromArray(draw.p).applyMatrix4(group.matrix).applyMatrix4(shift.copy(car.body).invert());
    return draw;
  }

  /** A hand on the inside of his door. Needs the inverse of the group in `local`. */
  private pushes(rig: Rig, draw: Pose, car: NonNullable<ReturnType<typeof vehicles.car>>, S: 'L' | 'R', side: number, weight: number) {
    const part = car.model.parts[this.door], hand = B[`hand${S}`];
    if (!part || !car.has(part.name)) return;
    target.set(0,0.23,0.68).applyAxisAngle(axis.fromArray(part.axis),car.swing[this.door])
      .add(point.fromArray(part.pivot)).applyMatrix4(car.body).applyMatrix4(local);
    const reach = smooth(0.78,0.51,point.fromArray(draw.p,(hand-2)*3).distanceTo(target))*weight;
    if (reach <= 0.001) return;
    target.lerp(point.fromArray(draw.p,hand*3),1-reach);
    rig.reach(draw,hand-2,hand-1,hand,'arm',S,target.x,target.y,target.z,side,-0.65,0.48);
    press(rig,draw,S,0,reach);
  }

  /** First sideways through the door, then down and back: the car goes on without him. */
  private showJump(rig: Rig, pose: Pose, group: Group, mount: Object3D): Pose {
    const { draw } = this, car = vehicles.car(this.car)!, u = this.elapsed/this.duration;
    group.updateMatrix(); this.saved.copy(group.matrix);
    this.destination.fromArray(pose.p).applyMatrix4(group.matrix).applyMatrix4(local.copy(car.body).invert());
    hip.set(mix(this.perch.x,this.destination.x,smooth(0,0.75,u)),mix(this.perch.y,this.destination.y,smooth(0.15,1,u)),mix(this.perch.z,this.destination.z,smooth(0.25,1,u))).applyMatrix4(car.body);
    for (let i=0;i<BONES*4;i+=4) qblend(draw.local,i,this.start.local,i,pose.local,i,smooth(0,0.9,u));
    rig.solve(draw);
    this.face(group,smooth(0,1,u));
    group.position.copy(hip).sub(point.fromArray(draw.p).applyQuaternion(group.quaternion));
    group.updateMatrix(); shift.copy(group.matrix).multiply(local.copy(this.saved).invert());
    carry(mount);
    return draw;
  }

  /** Over its neck or its bars, or off to the side. */
  private showFlight(dt: number, s: Shown, rig: Rig, pose: Pose, group: Group, mount: Object3D): Pose {
    const { draw, parts } = this, u = this.elapsed/this.duration;
    group.updateMatrix(); this.saved.copy(group.matrix);
    this.destination.fromArray(pose.p).applyMatrix4(group.matrix);
    if (this.parting) { this.parting = false; parts.addScaledVector(point.fromArray(s.state.velocity),dt).sub(this.destination); }
    hip.copy(this.destination).addScaledVector(parts,1-smooth(0,1,u));
    for (let i=0;i<BONES*4;i+=4) qblend(draw.local,i,this.start.local,i,pose.local,i,smooth(0,1,u));
    rig.solve(draw);
    this.face(group,smooth(0,1,u));
    group.position.copy(hip).sub(point.fromArray(draw.p).applyQuaternion(group.quaternion));
    group.updateMatrix(); shift.copy(group.matrix).multiply(local.copy(this.saved).invert());
    carry(mount);
    return draw;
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
    this.route.steps = [];
    if (!car || car.wrecked || Math.abs(car.speed) > 6) return false;
    const boat = car.kind === 'glassBoat', bus = car.kind === 'bus';
    if (!bus && (seat.pose !== 'sit' || !boat && (!seat.door || !car.has(seat.door)))) return false;
    local.copy(car.body).invert();
    if (this.entering) point.copy(this.source);
    else { point.set(position[0],position[1]+0.92,position[2]); }
    const route = this.route, at = point.applyMatrix4(local), { size } = car.spec;
    if (bus) {
      // In by the door he stands at, whichever his place is nearer to.
      const [front, rear] = [-4.82, 0.86], z = Math.abs(at.z - front) < Math.abs(at.z - rear) ? front : rear;
      if (!route.aboard(at, seat, z, size[0], !this.entering)) { route.steps = []; return false; }
      for (const leaf of z === front ? ['doorFA','doorFB'] : ['doorRA','doorRB']) car.opens(leaf, 0.5 + route.walk);
      this.door = -1; return true;
    }
    let door = seat.door;
    if (!route.plan(at,seat,size[0],size[2],boat)) {
      // He stands at the other side: in at that door and across the empty seat.
      const other = seats.findIndex(o=>o.door && o.hip[0]*seat.hip[0] < 0 && Math.abs(o.hip[2]-seat.hip[2]) < 0.3);
      if (boat || other < 0 || occupants[other] !== undefined || !car.has(seats[other].door!) ||
          !route.plan(at,seat,size[0],size[2],false,-Math.sign(seat.hip[0]))) return false;
      door = seats[other].door;
      car.passes(door!, seat.door ?? undefined);
    }
    if (!this.entering && !boat) route.fromSeat(target.copy(this.source).applyMatrix4(local));
    this.door = door ? car.part(door) : -1;
    // Reject a path through an adjacent wall or parked car. The occupied car itself has its own aperture above.
    // Not for the one step between the door and his place at it, where the rules have put him: a lamp post beside it sent him up through the roof.
    const w = ctx.level?.world;
    if (w && route.approach > NEAR_DOOR) for (let d=0; d<route.length; d+=0.14) {
      route.at(d/route.length,point).applyMatrix4(car.body);
      if (w.blocked(point.x,point.y-0.32,point.z,0.26,1.02,true) ||
          w.lot?.overlap(point.x,point.y-0.32,point.z,0.26,1.02) ||
          (w.course?.overlap(point.x,point.y-0.32,point.z,0.26,1.02,false) ?? 0) > 0.03) return false;
    }
    return true;
  }

  /** The metres before it, on his own feet. Whoever drives already sees himself come. */
  private showRun(dt: number, rig: Rig, group: Group, mount: Object3D): Pose {
    const { climb, draw, frame } = this, d = climb.gone(this.elapsed), begins = smooth(0,0.18,this.elapsed), ends = smooth(climb.walk,climb.walk-0.6,d);
    group.updateMatrix(); this.saved.copy(group.matrix);
    draw.local.set(this.start.local);
    for (const b of [B.spine1,B.spine2,B.chest]) { qeuler(q,0,0,-0.07,0); qblend(draw.local,b*4,draw.local,b*4,q,0,begins*ends); }
    rig.solve(draw);
    climb.way(Math.max(0,d-0.1),point).applyMatrix4(frame); climb.way(Math.min(climb.walk,d+0.1),axis).applyMatrix4(frame).sub(point);
    this.rotation.slerp(spin.setFromAxisAngle(point.set(0,1,0),Math.atan2(-axis.x,-axis.z)),1-Math.exp(-11*dt));
    group.quaternion.copy(this.rotation);
    climb.way(d,hip); hip.y = mix(climb.from.y,HIP-0.05*ends,begins); hip.applyMatrix4(frame);
    group.position.copy(hip).sub(point.fromArray(draw.p).applyQuaternion(group.quaternion));
    group.updateMatrix(); shift.copy(group.matrix).multiply(local.copy(this.saved).invert());
    carry(mount);
    local.copy(group.matrix).invert();
    for (const n of [0,1] as const) {
      const S = sides[n], foot = B[`foot${S}`], side = n ? 1 : -1;
      // Each shoe stays where it stands for half a stride, as on the way round to a door.
      const phase = d/1.22+n*0.5, f = phase-Math.floor(phase), next = smooth(0.47,1,f);
      climb.way(clamp(d+(next-f+0.22)*1.22,0,climb.walk),point);
      point.y = HIP-0.84+Math.sin(Math.PI*next)*0.135*ends;
      point.applyMatrix4(frame).add(axis.set(0.1*side,0,0).applyQuaternion(group.quaternion));
      if (begins < 1) point.lerp(this.planted[n],1-begins); else this.planted[n].copy(point);
      point.applyMatrix4(local);
      rig.reach(draw,foot-2,foot-1,foot,'leg',S,point.x,point.y,point.z,side*0.22,0,-1);
      qeuler(q,0,0,0,0); rig.place(draw,foot,q,0);
    }
    rig.solve(draw);
    return draw;
  }

  /** Up without a door, or down again. Legs: the shoe on his side goes to the stirrup or the sill first, the other one over it. */
  private showClimb(rig: Rig, pose: Pose, group: Group, mount: Object3D): Pose {
    const { climb, draw } = this, run = climb.runs, u = (this.elapsed-run)/(this.duration-run), t = this.entering ? u : 1-u;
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
    const blend = climb.horse ? (this.entering ? smooth(0.4,0.95,u) : smooth(0.05,0.8,u)) : smooth(0,1,u); this.out = blend;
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
    carry(mount);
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
    if (this.elapsed < 0) return this.opening >= 0 && vehicles.car(this.car) ? this.showOpening(dt,s,rig,pose,group) : pose;
    const car = vehicles.car(this.car);
    if (this.jumps) {
      this.elapsed += dt;
      if (this.elapsed < this.duration && this.flung) return this.showFlight(dt,s,rig,pose,group,mount);
      if (this.elapsed < this.duration && car && !car.wrecked) return this.showJump(rig,pose,group,mount);
      this.elapsed = -1; this.jumps = false; return pose;
    }
    // A rider dropping out of the saddle still has the horse's momentum.
    // Accelerating that clock on a jump also doubled his horizontal speed.
    this.elapsed += dt*(this.climbs && (this.climb.horse && !this.entering || this.elapsed < this.climb.runs) ? 1 : this.hurry);
    if (this.elapsed >= this.duration || !this.climbs && (!car || car.wrecked)) { this.elapsed = -1; return pose; }
    if (this.climbs && this.elapsed < this.climb.runs) return this.showRun(dt,rig,group,mount);
    if (this.climbs || !car) return this.showClimb(rig,pose,group,mount);
    const route = this.route, u = this.elapsed/this.duration;
    const t = route.progress(this.entering ? this.elapsed : this.duration-this.elapsed, this.duration);
    const k = clamp((t*route.length-route.approach)/Math.max(0.01,route.length-route.approach));
    const seat = smooth(0,0.93,k), blend = this.out = this.entering ? seat : 1-seat;
    group.updateMatrix(); this.saved.copy(group.matrix);
    this.destination.fromArray(pose.p).applyMatrix4(group.matrix);
    route.at(t,hip).applyMatrix4(car.body);
    if (this.entering) hip.lerp(this.destination,smooth(0.65,1,k));
    else hip.lerp(this.destination,smooth(0.33,1,u));
    const draw = this.draw;
    for (let i=0;i<BONES*4;i+=4) qblend(draw.local,i,this.start.local,i,pose.local,i,blend);
    const steps = route.steps.length > 0, duck = Math.sin(Math.PI*smooth(0,1,k))*(steps ? 0.4 : 1);
    for (const b of [B.spine1,B.spine2,B.chest]) {
      qeuler(q,0,route.side*0.14,-0.26,route.side*0.12);
      qblend(draw.local,b*4,draw.local,b*4,q,0,duck);
    }
    rig.solve(draw);
    // Turn to back into the opening before sitting down. Carry the weapon mount with the body.
    if (!steps) this.face(group,smooth(0,1,u));
    else if (k > 0 && this.entering) this.face(group,seat);
    else {
      // He looks where he goes: in at the door, round to the seat, and out again. The last metre outside he turns as he likes.
      const ahead = t+(this.entering ? 1 : -1)*0.12/route.length;
      route.at(clamp(ahead),axis).applyMatrix4(car.body); route.at(t,point).applyMatrix4(car.body); axis.sub(point);
      const his = this.entering ? 0 : smooth(0.6,1,u);
      spin.setFromAxisAngle(point.set(0,1,0),Math.atan2(-axis.x,-axis.z)).slerp(group.quaternion,his);
      this.rotation.slerp(spin,Math.max(his,1-Math.exp(-(this.entering ? 9 : 16)*dt)));
      group.quaternion.copy(this.rotation);
    }
    group.position.copy(hip).sub(point.fromArray(draw.p).applyQuaternion(group.quaternion));
    group.updateMatrix(); shift.copy(group.matrix).multiply(local.copy(this.saved).invert());
    carry(mount);
    local.copy(group.matrix).invert();
    if (!s.simple && this.door >= 0 && k < 0.89 && car.has(car.model.parts[this.door].name)) {
      this.pushes(rig,draw,car,route.side < 0 ? 'L' : 'R',route.side,smooth(0.89,0.54,k)*smooth(0,0.1,u)*smooth(1,0.85,u));
    }
    // The way out was laid beside the car. It rolls on, or stands higher than he does, and he is left behind: his shoes are where he is, like his hips, not where the car has gone. His legs were drawn out after it and snapped back in one picture.
    if (!this.entering) lag.copy(this.destination).sub(point.copy(route.outside).applyMatrix4(car.body)).multiplyScalar(smooth(0.33,1,u));
    for (const S of sides) {
      const foot = B[`foot${S}`], side = S==='L' ? -1 : 1, outer = side === route.side;
      const inSeat = smooth(outer ? 0.47 : 0,outer ? 1 : 0.64,k);
      if (inSeat >= 1 && (route.boat || seat >= 1)) continue;
      // While rounding the car each foot stays at its own point on the path for half a stride.
      const d = Math.min(t*route.length,route.approach), phase = d/1.22 + (outer ? 0.5 : 0);
      const f = phase-Math.floor(phase), next = smooth(0.47,1,f);
      const path = clamp(d + (next-f+0.22)*1.22,0,route.approach);
      route.at(path/route.length,point); if (!steps) point.x += 0.125*side;
      point.y = (steps ? 0.08 + route.tread(point.x) : (route.boat ? route.outside.y : route.door.y) - 0.84) + Math.sin(Math.PI*next)*0.135 + 0.16*Math.sin(Math.PI*inSeat);
      point.applyMatrix4(car.body); if (!this.entering) point.addScaledVector(lag,1-inSeat);
      if (steps) point.add(axis.set(0.11*side,0,0).applyQuaternion(group.quaternion));
      point.applyMatrix4(local);
      const take = (1-inSeat)*smooth(0,0.12,u)*smooth(1,0.86,u);
      // The hips are already dropping onto the seat while the swinging
      // shin is still extending. The blended ankle can be below both ends
      // of its path. Keep it above the sill in the same frame as the leg.
      const floor = point.y;
      point.lerp(target.fromArray(draw.p,foot*3),1-take);
      // Only as long as he is at the sill. Outside, the car may stand higher than he does: there his shoes stayed up at its height until the last picture, and then he stood.
      if (!route.boat) point.y = Math.max(point.y,mix(point.y,floor,this.entering ? 1 : smooth(0,0.2,inSeat)));
      rig.reach(draw,foot-2,foot-1,foot,'leg',S,point.x,point.y,point.z,side*mix(.22,.25,inSeat),inSeat,mix(-1,-.4,inSeat));
      qeuler(q,0,0,0,0); qblend(q,0,draw.q,foot*4,q,0,take);
      rig.place(draw,foot,q,0);
    }
    rig.solve(draw);
    return draw;
  }
}
