import * as THREE from 'three/webgpu';
import { readChassis, type Chassis } from '../../shared/car-grid.ts';
import { balance, wheels as wheelsOf } from '../../shared/car.ts';
import { CARS } from '../../shared/car-specs.ts';
import type { Quat, Vec3, VehicleId, VehicleState } from '../../shared/types.ts';
import { HEALTH, LOCK, RIDE } from './handling.ts';
import type { Model } from './library.ts';
import { GONE, LIVE, WOUND } from './material.ts';
import { HERO_PAINT, linear, random, type Finish } from './paint.ts';
import type { Pool } from './pool.ts';
import { Spring } from './spring.ts';
import { SPECS, type SpecId, type VehicleSpec, type Wheel } from './specs.ts';

const v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion(), r = new THREE.Quaternion(), m = new THREE.Matrix4(), n = new THREE.Matrix4();
const tip = new THREE.Euler(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1);
const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));
const ease = (x: number, to: number, rate: number, dt: number): number => x + (to - x) * (1 - Math.exp(-rate * dt));

const was = {} as Chassis, is = {} as Chassis, TREADS = ['treadFL', 'treadFR', 'treadRL', 'treadRR'] as const, SPRINGS = ['springFL', 'springFR', 'springRL', 'springRR'] as const;
/** The model counts its wheels FL FR RL RR, the picture has its own list. */
const wheelOf = (hub: Wheel): number => (hub.center[2] < 0 ? 0 : 2) + (hub.center[0] < 0 ? 0 : 1);

/** Share of its travel a wheel may use each way in the picture. With half of it the body leaned two degrees in the hardest bend. */
const PLAY = 0.68;
/** Radians a bike leans on its stand. */
const STAND = 0.2;
/** And broken, when it lies on its side: on the end of its handlebar and on its peg, metres to the side and up from where it stood. Lying it is about its middle, as the engine has it. */
const LIES = 1.24, REST = [[-0.4, 1], [-0.28, 0.33]] as const, ASIDE = 0.52;
/** The driver has the wheel to hold on to. */
const HOLDS = 0.75;

export interface Surroundings { height(x: number, z: number, from: number): number; night: number; rain: number; time: number; cold: boolean }

/** One vehicle as you see it: where the body leans, where each wheel sits, what is open, dented, dirty or gone. */
export class Car {
  readonly kind: SpecId; readonly model: Model; readonly spec: VehicleSpec; readonly row: number; readonly id: number;
  /** World matrix of the chassis, with suspension. */
  readonly body = new THREE.Matrix4(); readonly spin = new THREE.Quaternion();
  readonly position = new THREE.Vector3(); readonly velocity = new THREE.Vector3(); readonly forward = new THREE.Vector3(0, 0, -1);
  speed = 0; health = 1; throttle = 0; braking = false; steer = 0; occupied = false; wrecked = false; engine = false; grounded = true;
  /** 0 to 1: how hard it was hit since trail.ts last looked, and where: -1 in front, 1 behind, 0 from the side. */ crash = 0; struck = 0;
  /** A car with tyres (shared/car.ts): it says itself how it leans and what each wheel does. `rub`: how fast each tyre is dragged over the road, m/s. */ tyres = false; /** Radians it lies on its side, never below 0. */ leaning = 0; readonly rub = [0, 0, 0, 0]; private readonly loose = [0, 0, 0]; private pull = 0; private clock = 0; lockNow = 0; private readonly tread = [0, 0, 0, 0];
  /** 1 when the boat's canopy is cut away for its driver. */ cutaway = 0;
  mud = 0; dust: number; blood = 0; burnt = 0;
  readonly state: Float32Array; readonly swing: Float32Array; private readonly wanted: Float32Array;
  private readonly wheels: Wheel[]; private readonly wheelPart: number[]; private readonly drop: number[]; private readonly turned: number[]; private readonly flat: number[];
  private readonly heave = new Spring(); private readonly pitch = new Spring(); private readonly roll = new Spring(); private readonly lateral = new Spring(); private readonly dive = new Spring();
  /** How far whoever sits in it is thrown to the side and forward, radians against the car. */ private readonly swayed = new Spring(); private readonly nods = new Spring();
  /** 1 after a blow, 0 a second later: only a blow throws a wheel off the road. */ private jarred = 0; /** 1 in the air, eased. */ private aloft = 0;
  /** Height of the middle of the road under it in the last picture. */ private stood = 0; /** What the road is likely to rise until the next one. */ private climbs = 0;
  /** Seconds each window stays down, and how far down it is. */
  private readonly winding: number[]; private readonly wound: number[];
  private riders: readonly number[] | null = null; private readonly held: number[];
  /** How hard a kerb or a hole has just thrown it, 0 to 1, for what lies loose on it. */ bumped = 0; /** What the bend pulls it to its own right, m/s². */ across = 0; /** Height of the ground under each wheel in the last picture. */ private readonly under: number[] = []; private rough = 0;
  private readonly lastVelocity = new THREE.Vector3(); private yaw = 0; private yawRate = 0; /** What pushes it, m/s², smoothed. */ readonly push = new THREE.Vector3(); private fresh = true; /** Metres a second up or down, for a landing. */ private falls = 0; private wiper = 0; private blink = 0; private gas = 0; private nextDent = 0;
  private readonly pool: Pool; private readonly finish: Finish; private readonly plate: number; private readonly parts: THREE.Matrix4[]; private readonly wheelSpin: number[]; private readonly locked: number[];
  /** Its rear wheels stand still while it moves. */ handbrake = false;

  constructor(pool: Pool, model: Model, kind: VehicleId, id: number, nth: number) {
    this.pool = pool; this.model = model; this.kind = kind as SpecId; this.id = id; this.spec = SPECS[this.kind]; this.row = pool.take(model.name);
    const count = model.parts.length, rnd = random(id * 31 + nth), paints = HERO_PAINT[kind] ?? HERO_PAINT.sedan;
    this.finish = paints[nth % paints.length]; this.plate = Math.floor(rnd() * 16); this.dust = 0.25 + rnd() * 0.25;
    this.state = new Float32Array(count * 4); this.swing = new Float32Array(count); this.wanted = new Float32Array(count); this.held = Array(count).fill(0); this.winding = Array(count).fill(0); this.wound = Array(count).fill(0);
    this.wheels = this.spec.wheels; this.wheelPart = this.wheels.map((k) => model.part.get(k.name) ?? -1);
    this.drop = this.wheels.map(() => 0); this.turned = this.wheels.map(() => 0); this.flat = this.wheels.map(() => 0); this.wheelSpin = this.wheels.map(() => 0); this.locked = this.wheels.map(() => 0);
    this.parts = model.parts.map(() => new THREE.Matrix4());
  }
  dispose(): void { this.pool.release(this.row); }

  /** Visual rest is separate from held. A driver can always claim an empty truck. */
  private quiet = 0;
  private sleeping = false;
  private still?: { health: number; held?: number; wheel: number; steer: number; locked?: boolean; rotation: Quat };
  wake(): void {
    this.quiet = 0;
    if (this.sleeping) { this.sleeping = false; this.pool.setRest(this.row, false); }
  }

  /** Called before interpolation. Keep the same row, including the final pair of
   * matching poses. Never retain a snapshot reference (prediction can mutate it). */
  rest(dt: number, to: VehicleState & { route?: readonly Vec3[] }, rain: number, onPiece = false): boolean {
    const { position: p, rotation: q, velocity: u } = to, a = this.position, was = this.still;
    if (this.fresh || this.model.class !== 'hero' || this.kind === 'glassBoat' || this.kind === 'dirtBike' ||
        to.occupants.length || to.chassis || onPiece || to.held || to.runaway || to.hand || to.slide ||
        to.route?.length || to.driveSpeed || u[0] || u[1] || u[2] || this.engine || this.crash || this.laden ||
        this.cabAge < 1 || (this.wrecked && this.burnt < 1) || (rain && this.dust > 0.12) ||
        p[0] !== a.x || p[1] !== a.y || p[2] !== a.z) {
      this.wake(); return false;
    }
    // Compare two source rotations. Interpolation normalizes quantized quaternions,
    // so equality with the rendered quaternion would keep some empty cars awake.
    if (!was || was.health !== to.health || was.held !== to.held || was.wheel !== to.wheelSpin ||
        was.steer !== to.steer || was.locked !== to.throttleLocked ||
        q[0] !== was.rotation[0] || q[1] !== was.rotation[1] || q[2] !== was.rotation[2] || q[3] !== was.rotation[3]) {
      this.wake();
      this.still = { health: to.health, held: to.held, wheel: to.wheelSpin, steer: to.steer, locked: to.throttleLocked, rotation: [...q] };
      return false;
    }
    if (this.sleeping) return true;
    this.quiet += dt;
    if (this.quiet < 0.5 || this.winding.some(t => t > 0) || this.wound.some(t => t > 0) || this.held.some(t => t > 0)) return false;
    const { data, width } = this.pool;
    for (let i = 0; i < this.parts.length; i++) {
      const o = (this.row * width + LIVE.parts + i * LIVE.stride) * 4;
      for (let k = o; k < o + 12; k++) if (data[k] !== data[k + 12]) return false;
    }
    this.pool.setRest(this.row, true); this.sleeping = true;
    return true;
  }

  part(name: string): number { return this.model.part.get(name) ?? -1; }
  /** Metres by which something heavy presses the back down at the moment: a man who has jumped on. The springs do the rest. */
  private _laden = 0;
  get laden(): number { return this._laden; }
  set laden(value: number) { if (value !== this._laden) { this.wake(); this._laden = value; } }
  /** One impact, even when the same snapshot is drawn twice. The suspension
   * takes the impulse. The load that remains is still set by the stage. */
  cabAge = Infinity;
  landOnCab(age: number) {
    if (age >= 0 && age < 0.1 && this.cabAge > 0.4) { this.wake(); this.heave.speed -= 0.61; }
    this.cabAge = age >= 0 ? age : Infinity;
  }
  /** So badly hurt it looks at least, whatever its health says: steps of hurt.ts. For a car a story has been hard on. */
  private _worn = 0;
  get worn(): number { return this._worn; }
  set worn(value: number) { if (value !== this._worn) { this.wake(); this._worn = value; } }
  /** Its lamps burn although it is day: a cellar, a car park. */
  private _lamps = false;
  get lamps(): boolean { return this._lamps; }
  set lamps(value: boolean) { if (value !== this._lamps) { this.wake(); this._lamps = value; } }
  /** Parts that hang by one corner: where that is, and how far they have turned about it to the side. */
  private readonly bent = new Map<number, { at: THREE.Vector3; roll: number }>();
  /** A tailgate on one hinge: open by `angle`, and down on one side by `roll` about the point `at`, in the car's own metres. */
  dangle(name: string, angle: number, roll: number, at: readonly number[]): void { this.wake(); const p = this.part(name); if (p < 0) return; this.wanted[p] = angle; const b = this.bent.get(p); if (b) b.roll = roll; else this.bent.set(p, { at: new THREE.Vector3(at[0], at[1], at[2]), roll }); }
  open(name: string, wide: boolean): void { this.hang(name, wide ? 1.12 : 0); }
  /** Leaves a part standing at an angle: a bonnet on its catch, a bumper on its last bracket. */
  hang(name: string, angle: number): void { const p = this.part(name); if (p >= 0 && this.wanted[p] !== angle) { this.wake(); this.wanted[p] = angle; } }
  has(name: string): boolean { const p = this.part(name); return p >= 0 && this.state[p * 4] < GONE; }
  /** As it left the yard. */
  mend(): void { this.wake(); this.state.fill(0); this.wanted.fill(0); this.bent.clear(); this.flat.fill(0); this.nextDent = 0; const o = (this.row * this.pool.width + 8) * 4; this.pool.data.fill(0, o, o + LIVE.dents * 4); }
  carries(player: number): boolean { return this.riders?.includes(player) ?? false; }
  /** Someone in this seat shoots or aims, so their window goes down for a while. */
  lower(player: number): void { this.wake();
    const seat = this.riders ? this.riders.indexOf(player) : -1, door = seat > 0 ? this.spec.seats[seat]?.door : null; if (!door) return;
    const p = this.model.parent.findIndex((leader, i) => leader === this.part(door) && this.model.parts[i].kind === 'glass'); if (p >= 0) this.winding[p] = 5;
  }
  /** Doors swing for whoever gets in or out, then shut behind them. */
  private board(now: readonly number[], dt: number): void {
    const { riders, spec } = this;
    if (riders && (riders.length !== now.length || riders.some((id, i) => id !== now[i]))) spec.seats.forEach((seat, i) => { if (seat.door && riders[i] !== now[i]) for (const name of seat.door === 'doorF' ? ['doorFA', 'doorFB'] : seat.door === 'doorR' ? ['doorRA', 'doorRB'] : [seat.door]) { const p = this.part(name); if (p >= 0 && !(this.spared > 0 && this.spare === p)) this.held[p] = /* He got out while it rolls backwards: it falls shut by itself, hung in front as it is, before it is where he stands. */ this.speed < -0.5 && now[i] === undefined ? 0.45 : 1.15; } });
    if (this.spared > 0) this.spared -= dt;
    this.riders = now.slice(); for (let i = 0; i < this.held.length; i++) if (this.held[i] > 0) this.held[i] -= dt;
  }
  /** The door of his own seat, that stays shut because he goes through the other one. */
  private spare = -1; private spared = 0;
  /** Somebody goes in or out by the door of a seat that is not his. */
  passes(name: string, own?: string): void { this.opens(name); const p = own ? this.part(own) : -1; if (p >= 0) { this.held[p] = 0; this.spare = p; this.spared = 0.4; } }
  opens(name: string, seconds = 1.15): void { this.wake(); const p = this.part(name); if (p >= 0) this.held[p] = Math.max(this.held[p], seconds); }
  crack(p: number, amount: number, at: THREE.Vector3): void { this.wake();
    if (p < 0 || this.state[p * 4] >= GONE) return;
    const total = this.state[p * 4] + amount;
    if (this.state[p * 4] <= 0) this.state.set([at.x, at.y, at.z], p * 4 + 1);
    // Windscreens are laminated and stay in the frame. The rest is tempered and falls out in crumbs.
    this.state[p * 4] = total >= 1 && this.model.parts[p].name !== 'glassWS' ? GONE : Math.min(total, 0.98);
  }
  lose(p: number): void { this.wake(); if (p < 0) return; this.state[p * 4] = GONE; this.model.parent.forEach((leader, i) => { if (leader === p) this.state[i * 4] = GONE; }); }
  /** Pushes a panel in around a point given in the vehicle's own frame. */
  dent(at: THREE.Vector3, radius: number): void { this.wake();
    const d = this.pool.data, o = (this.row * this.pool.width + 8) * 4;
    for (let i = 0; i < LIVE.dents; i++) {
      const k = o + i * 4;
      if (d[k + 3] > 0 && Math.hypot(d[k] - at.x, d[k + 1] - at.y, d[k + 2] - at.z) < 0.3) { d[k + 3] = Math.min(0.85, Math.hypot(d[k + 3], radius * 0.7)); return; }
    }
    const k = o + (this.nextDent++ % LIVE.dents) * 4; d[k] = at.x; d[k + 1] = at.y; d[k + 2] = at.z; d[k + 3] = Math.min(radius, 0.8);
  }
  /** A blow: how fast it changed its way, m/s, in the car's own frame. The body goes on for a moment, swings back on its springs, and is quiet. */
  jolt(across: number, along: number): void { this.wake();
    if (this.tyres || this.kind === 'glassBoat') return;
    this.jarred = Math.max(this.jarred, Math.min(1, Math.hypot(across, along) / 6));
    const [, , lean, dip] = RIDE[this.kind]!; this.lateral.speed += clamp(across, -9, 9) * lean * (this.kind === 'bus' ? 5.7 : 8.2); this.dive.speed += clamp(along, -9, 9) * dip * 14.5;
  }
  puncture(i: number): void { this.wake(); if (!this.tyres) this.flat[i] = 1; }
  toLocal(point: THREE.Vector3): THREE.Vector3 { return point.applyMatrix4(m.copy(this.body).invert()); }
  partMatrix(p: number): THREE.Matrix4 { return this.parts[p]; }

  update(dt: number, from: VehicleState, to: VehicleState, alpha: number, around: Surroundings): void {
    const { position, velocity, spec } = this;
    position.set(from.position[0] + (to.position[0] - from.position[0]) * alpha, from.position[1] + (to.position[1] - from.position[1]) * alpha, from.position[2] + (to.position[2] - from.position[2]) * alpha);
    this.spin.fromArray(from.rotation as Quat).slerp(q.fromArray(to.rotation as Quat), alpha);
    const jumped = this.fresh || v.fromArray(from.position as Vec3).distanceTo(w.fromArray(to.position as Vec3)) > 6;
    velocity.set(to.velocity[0], to.velocity[1], to.velocity[2]);
    this.forward.set(0, 0, -1).applyQuaternion(this.spin); const side = w.set(1, 0, 0).applyQuaternion(this.spin).clone();
    const yaw = Math.atan2(-this.forward.x, -this.forward.z);
    if (jumped) { this.lastVelocity.copy(velocity); this.yaw = yaw; }
    this.speed = velocity.dot(this.forward); this.handbrake = !!to.hand && to.held === undefined; this.health = clamp(to.health / HEALTH[this.kind], 0, 1); this.occupied = to.occupants.length > 0; this.wrecked = to.health <= 0;
    // Snapshots arrive 30 times a second, so acceleration is smoothed before it leans the body.
    const blow = { ahead: 0, side: 0, now: 0, before: this.lastVelocity.length() };
    if (dt > 0) {
      v.copy(velocity).sub(this.lastVelocity); blow.ahead = v.dot(this.forward); blow.side = v.dot(side); blow.now = velocity.dot(side); v.divideScalar(Math.max(dt, 1 / 120)); this.lastVelocity.copy(velocity);
      if (v.length() > 60) v.setLength(60);
      this.push.lerp(v, 1 - Math.exp(-dt * 14));
      let turn = yaw - this.yaw; turn -= Math.round(turn / (2 * Math.PI)) * 2 * Math.PI; this.yaw = yaw; this.yawRate = ease(this.yawRate, clamp(turn / dt, -3, 3), 10, dt);
    }
    const along = this.push.dot(this.forward), across = this.across = -this.yawRate * this.speed; this.bumped = jumped ? 0 : Math.max(0, this.bumped - dt * 5);
    this.throttle = ease(this.throttle, clamp(along / 6, 0, 1), 5, dt); this.braking = along * Math.sign(this.speed) < -4 && Math.abs(this.speed) > 0.6 || (this.occupied && Math.abs(this.speed) < 0.4);
    // A trunk is heavier than its neck of a waist: it comes a moment after the car, swings a little past, and the belt holds it.
    if (jumped || to.held !== undefined) this.swayed.at = this.swayed.speed = this.nods.at = this.nods.speed = 0;
    else { this.swayed.step(clamp(across * 0.0105, -0.13, 0.13), 1.15, 0.5, dt); this.nods.step(clamp(along * 0.006, -0.06, 0.04), 1.3, 0.5, dt); }
    if (!jumped && dt > 0 && to.held === undefined && this.kind !== 'glassBoat') this.thrown(blow, along);
    this.tyres = to.chassis !== undefined && to.held === undefined && CARS[this.kind] !== undefined;
    this.steer = ease(this.steer, from.steer + (to.steer - from.steer) * alpha, 16, dt); this.engine = (this.occupied || (to.held !== undefined && Math.abs(this.speed) > 1.5)) && !this.wrecked;

    // The simulation's deck is 9 cm higher above the water than the model's.
    this.board(to.occupants, dt);
    const [hz, damping, lean, dip] = RIDE[this.kind]!, hub: Wheel[] = this.wheels, base = position.y + (this.kind === 'glassBoat' ? 0.09 : 0);
    if (this.tyres) { this.stand(from, to, alpha, base, side, around); this.fresh = false; this.move(dt, to, base, around, jumped); return; }
    if (to.held !== undefined) {
      // It hangs, falls or drives as part of something larger, which knows its whole attitude. The springs only answer to that: it squats,
      // leans out of a corner, and where it comes down hard it goes down to the stops.
      let air = 0; this.pitch.at = this.pitch.speed = this.roll.at = this.roll.speed = 0;
      for (let i = 0; i < hub.length; i++) {
        const c = hub[i].center; v.set(c[0], 0, c[2]).applyQuaternion(this.spin).add(position);
        const under = around.height(v.x, v.z, v.y + 0.4) - base; this.drop[i] = under; if (under < v.y - base - 0.3) air++;
      }
      const flies = air > hub.length - 2, sinks = this.falls; this.grounded = !flies; this.falls = velocity.y;
      if (jumped) for (const s of [this.heave, this.dive, this.lateral]) s.at = s.speed = 0;
      if (!flies && sinks < -5 && velocity.y > sinks * 0.5) { this.heave.speed = Math.max(-3.4, sinks * 0.24); this.dive.speed -= 0.7; }
      this.heave.step(flies ? 0.07 : -this.laden, hz, this.cabAge < 0.5 ? 0.45 : damping, dt); this.heave.at = clamp(this.heave.at, -0.2, 0.12);
      // Men stand on it here, and their feet are where the simulation says: it leans less than when somebody drives it.
      this.dive.step(flies ? 0 : clamp(along, -14, 12) * dip * 0.6, hz, damping, dt); this.lateral.step(flies ? 0 : clamp(across, -12, 12) * lean * 0.7, hz, damping, dt);
    } else if (this.kind === 'glassBoat') {
      const t = around.time, loose = 0.4 + Math.min(1, Math.abs(this.speed) / 5) * 0.6;
      this.heave.at = Math.sin(t * 1.05 + this.id) * 0.018 * loose; this.dive.step(clamp(along, -4, 4) * -dip * 3 - Math.abs(this.speed) * 0.0022, hz, damping, dt); this.lateral.step(clamp(across, -4, 4) * lean, hz, damping, dt);
      this.pitch.at = this.dive.at + Math.sin(t * 0.81 + 1.3) * 0.0045; this.roll.at = this.lateral.at + Math.sin(t * 0.67 + this.id * 2) * 0.008;
    } else {
      // Where the ground is under each wheel, seen from the spot the simulation stands on.
      let high = 0, nose = 0, tilt = 0, air = 0;
      for (let i = 0; i < hub.length; i++) {
        const c = hub[i].center, x = position.x + side.x * c[0] - this.forward.x * c[2], z = position.z + side.z * c[0] - this.forward.z * c[2];
        const under = around.height(x, z, base + 0.7) - base, held = clamp(under, -0.75, 0.6);
        this.drop[i] = under; high += held / hub.length; nose += held * -Math.sign(c[2]) / hub.length; tilt += held * Math.sign(c[0]) / hub.length;
        if (under < -0.25) air++;
      }
      this.grounded = air < hub.length;
      // The simulation puts it on a kerb in one step. Wheels do that; the body stays where it is and comes after them on its springs.
      this.climbs = Math.max(0, (this.speed * dt * 2 * nose) / spec.wheelbase);
      if (!jumped) { this.heave.at -= this.step(base); this.kerbs(hub, base, dt); }
      for (let i = 0; i < hub.length; i++) this.under[i] = base + this.drop[i];
      const span = spec.wheelbase, track = Math.max(0.3, Math.abs(hub[0].center[0]) * 2), flying = !this.grounded;
      const sunk = this.flat.reduce((a, b) => a + b, 0) / Math.max(1, hub.length) * 0.095;
      if (jumped) { this.heave.at = high; this.heave.speed = 0; this.pitch.at = Math.atan((2 * nose) / span); this.roll.at = hub.length > 2 ? Math.atan((2 * tilt) / track) : 0; this.pitch.speed = this.roll.speed = 0; }
      this.heave.step(flying ? 0 : high - sunk - this.laden - (this.occupied ? 0.012 : 0), hz, damping, dt); this.pitch.step(flying ? -0.05 : Math.atan((2 * nose) / span + this.laden * 0.7), hz * 1.5, damping * 1.4, dt); this.roll.step(flying || hub.length < 3 ? 0 : Math.atan((2 * tilt) / track), hz * 1.5, damping * 1.4, dt);
      this.dive.step(clamp(along, -14, 12) * dip, hz, damping, dt); // Without a rider a bike comes down onto its stand, in half a second and not in one picture.
      if (hub.length < 3 && !this.occupied) { const lean = this.wrecked || to.fell ? LIES : STAND; this.lateral.step(lean, 1.1, 0.9, dt); if (jumped) { this.lateral.at = lean; this.lateral.speed = 0; } }
      else this.lateral.step(hub.length < 3 ? clamp(Math.atan(across / -9.81), -0.75, 0.75) : clamp(across, -12, 12) * lean, hub.length < 3 ? 1.6 : hz, hub.length < 3 ? 0.9 : damping, dt);
    }
    this.stood = base;
    // Nose up is a positive turn about x, right side up a positive turn about z.
    this.jarred = Math.max(0, this.jarred - dt); this.aloft = jumped ? 0 : ease(this.aloft, this.grounded ? 0 : 1, 10, dt);
    const gives = to.held === undefined && this.kind !== 'glassBoat' && hub.length > 2 ? this.reach(hub) : 1;
    const pitch = clamp(this.pitch.at + this.dive.at * gives, -0.8, 0.8), down = hub.length === 2 && (this.wrecked || !!to.fell) && to.held === undefined, roll = clamp(this.roll.at + this.lateral.at * gives, -0.9, down ? 1.4 : 0.9);
    q.setFromAxisAngle(X, pitch); r.setFromAxisAngle(v.set(0, 0, 1), roll); q.multiply(r).premultiply(this.spin);
    const aside = down ? ASIDE * clamp((roll - STAND) / (LIES - STAND), 0, 1) : 0, up = down ? Math.max(0, ...REST.map(([x, y]) => -x * Math.sin(roll) - y * Math.cos(roll))) : 0;
    this.body.compose(w.set(position.x + side.x * aside, base + up + clamp(this.heave.at, -0.8, 0.8), position.z + side.z * aside), q, ONE);
    if (hub.length && this.grounded && to.held === undefined) this.bottom(hub, base, jumped ? 1 : 1 - Math.exp(-dt * 24));
    this.fresh = false;
    this.move(dt, to, base, around, jumped);
  }

  /** Share of its dip and lean that the springs have room for. A body that is heavy presses its wheels to the road and stops against its springs, softly:
   * without this the tail rose so far under the brake that both rear tyres hung a hand above the road, and the inner ones in a bend. */
  private reach(hub: Wheel[]): number {
    const room = hub[0].travel * (hub.length > 2 ? PLAY : 0.5), long = Math.abs(hub[0].center[2]), wide = Math.abs(hub[0].center[0]);
    const uses = (Math.abs(this.dive.at) * long + Math.abs(this.lateral.at) * wide) / room, fits = 1 / Math.cbrt(1 + uses * uses * uses);
    return fits + (1 - fits) * Math.max(this.jarred, this.aloft);
  }

  /** Each wheel that runs up or down a step pushes its own corner of the body: a kerb taken aslant throws it to one side and then to the other. A slope does
   * the same thing slowly, and that is no blow. Fast on any road it never lies quite still either. */
  private kerbs(hub: Wheel[], base: number, dt: number): void {
    if (!this.grounded || dt <= 0) return;
    const fast = Math.abs(this.speed), slope = 0.028 + 0.2 * fast * dt, hard = Math.min(1.7, 0.5 + fast * 0.09);
    for (let i = 0; i < hub.length; i++) {
      const up = base + this.drop[i] - this.under[i], c = hub[i].center;
      if (!(Math.abs(up) > slope && Math.abs(up) < 0.45)) continue;
      const push = clamp(up, -0.2, 0.2) * hard;
      this.heave.speed += push * 1.5; this.pitch.speed -= push * Math.sign(c[2]) * 2.2; if (hub.length > 2) this.roll.speed += push * Math.sign(c[0]) * 3.6;
      this.bumped = Math.min(1, this.bumped + Math.abs(push) * 4);
    }
    this.rough += fast * dt; const shakes = Math.min(1, fast / 16) * dt * (hub.length > 2 ? 1 : 0);
    this.heave.speed += (Math.sin(this.rough * 1.9) + Math.sin(this.rough * 3.1 + 1)) * 0.22 * shakes; this.roll.speed += (Math.sin(this.rough * 1.3 + 2) + Math.sin(this.rough * 2.3)) * 0.3 * shakes;
  }

  /** What no brake can do in one step is a blow: the car stands and the weight goes on. The nose goes down and the tail comes up, or it is tipped over
   * to one side, everybody in the seats is thrown into the belt, and dust flies (`crash`, for trail.ts). `blow`: metres a second. */
  private thrown(blow: { ahead: number; side: number; now: number; before: number }, along: number): void {
    // At the end of a handbrake slide the tyres take hold again: a third of the sideways speed goes in one step, and that is no blow.
    const old = blow.now - blow.side, grips = blow.now * old > 0 && Math.abs(blow.now) > 0.6 * Math.abs(old);
    const ahead = Math.abs(blow.ahead) > Math.max(2, blow.before * 0.2) && along * blow.ahead >= 0 ? blow.ahead : 0, side = !grips && Math.abs(blow.side) > Math.max(4, blow.before * 0.25) ? blow.side : 0;
    if (!ahead && !side) return;
    /* One blow may take two steps. */ this.crash = Math.min(1, this.crash + Math.hypot(ahead, side) / 20); this.struck = Math.sign(ahead) || 0;
    if (!this.tyres) { this.dive.speed += clamp(ahead * 0.085, -1.9, 1.9); this.lateral.speed += clamp(side * 0.07, -1.3, 1.3); }
    this.jarred = 1; this.nods.speed += clamp(ahead * 0.16, -3.2, 2); this.swayed.speed += clamp(side * 0.16, -2.4, 2.4);
  }
  /** As the model says: nothing is added, or what one sees would not be what one drives. */
  private stand(from: VehicleState, to: VehicleState, alpha: number, base: number, side: THREE.Vector3, around: Surroundings): void {
    readChassis(to.chassis!, is); readChassis(from.chassis ?? to.chassis!, was);
    const mix = (a: number, b: number): number => a + (b - a) * alpha, { h, ahead } = balance(to), hub = this.wheels;
    let turn = is.roll - was.roll; turn -= Math.round(turn / (2 * Math.PI)) * 2 * Math.PI;
    const pitch = mix(was.pitch, is.pitch), roll = this.roll.at = was.roll + turn * alpha; this.roll.speed = 0;
    q.setFromAxisAngle(X, pitch); r.setFromAxisAngle(v.set(0, 0, 1), roll); q.multiply(r).premultiply(this.spin);
    // Around its weight, which stands h above the road.
    const middle = w.set(0, h, -ahead).applyQuaternion(this.spin).add(v.set(this.position.x, base, this.position.z));
    this.body.compose(middle.sub(v.set(0, h, -ahead).applyQuaternion(q)), q, ONE);
    this.loose[0] = mix(was.looseL, is.looseL) / 63; this.loose[1] = mix(was.looseR, is.looseR) / 63; this.loose[2] = mix(was.looseBack, is.looseBack) / 63; this.clock = around.time;
    this.pull = clamp(mix(was.yawRate, is.yawRate) * this.speed / 9.81, -1, 1);
    this.lockNow = wheelsOf(to, is, this.rub);
    this.throttle = is.gas; this.braking = this.occupied && (is.brake > 0.15 || Math.abs(this.speed) < 0.4);
    let up = 0;
    for (let i = 0; i < hub.length; i++) {
      const c = hub[i].center, k = wheelOf(hub[i]);
      this.drop[i] = around.height(this.position.x + side.x * c[0] - this.forward.x * c[2], this.position.z + side.z * c[0] - this.forward.z * c[2], base + 0.7) - base;
      this.tread[i] = mix(was[TREADS[k]], is[TREADS[k]]);
      if (is[SPRINGS[k]] < -0.3) up++;
      this.flat[i] = Math.max(this.flat[i], Math.floor(is.flat / (1 << k)) % 2);
    }
    this.grounded = up < hub.length; this.leaning = Math.abs(roll);
  }
  /** How far a kerb has thrown up the place it stands on since the last picture, if one has. */
  step(base: number): number { const up = base - this.stood - this.climbs; return this.grounded && !this.tyres && this.kind !== 'glassBoat' && up > 0.015 && up < 0.5 ? up : 0; }

  /** A kerb taken at speed is faster than any spring. Where a wheel runs out of travel, it lifts the body with it. */
  private bottom(hub: Wheel[], base: number, share: number): void {
    let up = 0, nose = 0, tilt = 0;
    for (let i = 0; i < hub.length; i++) {
      const [x, y, z] = hub[i].center, p = v.set(x, y, z).applyMatrix4(this.body), short = base + this.drop[i] + hub[i].radius - this.flat[i] * 0.085 - p.y - hub[i].travel * (hub.length > 2 ? PLAY : 0.5);
      if (short <= 0.005 || short > 0.5) continue;
      up += short / hub.length * 1.5; nose -= short * Math.sign(z) / this.spec.wheelbase * 0.6; if (hub.length > 2) tilt += short * Math.sign(x) / (Math.abs(x) * 4) * 0.6;
    }
    if (!up) return;
    // Over a few pictures and not in one: a tyre gives too.
    up *= share; nose *= share; tilt *= share;
    this.heave.at += up; this.heave.speed = Math.max(this.heave.speed, up * 4); this.pitch.at += nose; this.roll.at += tilt;
    this.body.multiply(m.makeRotationFromEuler(tip.set(nose, 0, tilt))); this.body.elements[13] += up;
  }

  /** Works out every part and writes the row. */
  private move(dt: number, to: VehicleState, base: number, around: Surroundings, jumped: boolean): void {
    const { model, body, pool, parts } = this, lock = this.tyres ? this.lockNow : (LOCK[this.kind] ?? 0.55) * this.steer;
    const old = pool.data, start = this.row * pool.width * 4;
    this.wiper = around.rain > 0.05 && this.engine ? this.wiper + dt * (around.rain > 0.6 ? 5.4 : 3.3) : this.wiper % Math.PI > 0.15 ? this.wiper + dt * 3.3 : 0;
    this.gas = this.engine ? this.gas + dt * (30 + this.throttle * 60) : this.gas;
    const shudder = this.engine && this.kind !== 'glassBoat' ? Math.sin(this.gas) * 0.0011 * (1 - Math.min(1, Math.abs(this.speed) / 8) * 0.6) : 0;
    for (let i = 0; i < model.parts.length; i++) {
      const p = model.parts[i], out = parts[i];
      this.swing[i] = ease(this.swing[i], this.held[i] > 0 ? 1.05 : this.wanted[i], this.held[i] > 0 ? 9 : 6, dt);
      const wheel = this.wheelPart.indexOf(i);
      if (wheel >= 0) { this.place(out, i, wheel, base, lock, to, dt); continue; }
      let angle = this.swing[i], axis = v.fromArray(p.axis);
      if (p.name === 'steering') angle = -this.steer * (this.spec.steering.turns ?? 3) * 1.25;
      else if (p.name.startsWith('wiper')) angle = (1 - Math.cos(this.wiper)) * 0.5 * 1.45 * (this.kind === 'bus' && p.name === 'wiperR' ? -1 : 1);
      else if (p.name === 'propeller') angle = to.wheelSpin * 3 + this.gas * 0.4 * (this.engine ? 1 : 0);
      else if (p.name === 'fork') { angle = -lock; axis = v.set(0, 0.9, 0.44).normalize(); }
      const leader = model.parent[i];
      out.copy(leader >= 0 ? parts[leader] : body);
      if (Math.abs(angle) > 1e-5) {
        m.makeRotationAxis(axis, angle); n.makeTranslation(-p.pivot[0], -p.pivot[1], -p.pivot[2]); m.multiply(n).premultiply(n.makeTranslation(p.pivot[0], p.pivot[1], p.pivot[2])); out.multiply(m);
      }
      const bent = this.bent.get(i);
      if (bent) out.multiply(n.makeTranslation(bent.at.x, bent.at.y, bent.at.z)).multiply(m.makeRotationZ(bent.roll)).multiply(n.makeTranslation(-bent.at.x, -bent.at.y, -bent.at.z));
      if (i === 0 && shudder) out.multiply(m.makeRotationZ(shudder));
    }
    for (let i = 0; i < parts.length; i++) {
      const e = parts[i].elements, o = start + (LIVE.parts + i * LIVE.stride) * 4;
      if (jumped) for (let k = 0; k < 3; k++) for (let j = 0; j < 4; j++) old[o + 12 + k * 4 + j] = e[k + j * 4];
      else old.copyWithin(o + 12, o, o + 12);
      for (let k = 0; k < 3; k++) for (let j = 0; j < 4; j++) old[o + k * 4 + j] = e[k + j * 4];
      for (let j = 0; j < 4; j++) old[o + 24 + j] = this.state[i * 4 + j];
      const pane = model.panes.get(i);
      if (pane && this.state[i * 4] < GONE && (this.winding[i] > 0 || this.wound[i] > 0)) {
        this.winding[i] -= dt; this.wound[i] = clamp(this.wound[i] + (this.winding[i] > 0 ? dt / 0.55 : -dt / 1.1), 0, 1);
        if (this.wound[i] > 0) old[o + 24] += Math.max(1, Math.round((pane[1] - (pane[1] - pane[0] - 0.03) * this.wound[i]) / WOUND));
      }
    }
    const lit = this.engine && (around.night > 0.4 || this.lamps) ? 1 : 0, [paint, second, metallic, fade, rust] = this.finish;
    this.blink = Math.abs(this.steer) > 0.7 && this.engine && Math.abs(this.speed) < 9 ? this.blink + dt : 0;
    const flash = this.blink > 0.35 && this.blink * 1.5 % 1 < 0.55 ? 1 : 0;
    this.burnt = this.wrecked ? Math.min(1, this.burnt + dt * 0.22) : 0;
    old.set([...linear(paint), fade, ...linear(second), rust, this.mud, this.dust, this.blood, this.burnt, lit, lit * 0.45 + (this.braking && this.engine ? 2.2 : 0), this.steer < 0 ? flash : 0, this.steer > 0 ? flash : 0,
      this.plate, this.occupied && Math.abs(this.speed) < 0.2 && lit ? 0.4 : 0, metallic, this.kind === 'suburban' ? 0.6 : this.kind === 'pickup' || this.kind === 'golfCart' ? 0.08 : this.kind === 'bus' ? 0.15 : 0.25, this.cutaway, this.speed < -0.4 && this.engine ? 1 : 0, clamp(1 - Math.abs(this.speed) * 0.05, 0.25, 1), this.model.part.has('glassHeadFR') ? (lit && Math.abs(this.speed) > 9 ? 2 : 1) : 0], start);
    const s = pool.spheres, c = this.row * 4; s[c] = this.position.x; s[c + 1] = this.position.y; s[c + 2] = this.position.z; s[c + 3] = model.radius + 0.6;
  }

  private place(out: THREE.Matrix4, i: number, k: number, base: number, lock: number, to: VehicleState, dt: number): void {
    const hub = this.wheels[k], p = this.model.parts[i], fork = this.model.parent[i];
    // The simulation turns every wheel as if it had a 0.35 m radius.
    this.wheelSpin[k] = -to.wheelSpin * 0.35 / hub.radius + this.locked[k];
    // Held by the handbrake it does not turn, and it does not make up for it afterwards.
    if (!this.tyres && this.handbrake && hub.center[2] > 0) { this.locked[k] += this.turned[k] - this.wheelSpin[k]; this.wheelSpin[k] = this.turned[k]; }
    let change = this.wheelSpin[k] - this.turned[k];
    if (this.tyres) change = -this.tread[k] * dt / hub.radius / Math.max(1e-6, Math.min(1, dt * 30));
    else if (Math.abs(change) > 8) { this.turned[k] = this.wheelSpin[k]; change = 0; }
    this.turned[k] += change * Math.min(1, dt * 30);
    // Keep the tyre on the ground as far as the suspension lets it.
    v.fromArray(p.pivot).applyMatrix4(this.body);
    const free = to.held === undefined && this.wheels.length > 2, lift = this.tyres && this.leaning > 0.6 ? -hub.travel * 0.4 : (this.wrecked || to.fell) && this.wheels.length === 2 && to.held === undefined ? 0 : clamp(base + this.drop[k] + hub.radius - this.flat[k] * 0.085 * hub.radius / 0.35 - v.y, -hub.travel * (free ? PLAY + 0.05 : 0.55), this.tyres ? Math.max(0.12, hub.travel * 0.5) : hub.travel * (free ? PLAY : 0.5));
    if (fork >= 0) { out.copy(this.parts[fork]).multiply(m.makeTranslation(p.pivot[0], p.pivot[1] + lift * 0.4, p.pivot[2])); }
    else { out.copy(this.body).multiply(m.makeTranslation(p.pivot[0], p.pivot[1] + lift, p.pivot[2])); if (hub.steers) out.multiply(m.makeRotationAxis(Y, -lock)); }
    out.multiply(m.makeRotationX(this.turned[k])).multiply(m.makeTranslation(-p.pivot[0], -p.pivot[1], -p.pivot[2]));
  }

  /** World matrix of a named seat's hip, looking forward. Whoever stands loose on the bed (sim/bed.ts) sways where the bend pulls him. */
  seat(i: number, target: THREE.Matrix4): boolean {
    const s = this.spec.seats[i]; if (!s) return false;
    const loose = this.kind === 'pickup' && i > 1 ? this.loose[i - 2] : 0;
    target.copy(this.body).multiply(m.makeTranslation(s.hip[0] + loose * (this.pull * 0.2 + Math.sin(this.clock * 6.5 + i * 2) * 0.07), s.hip[1] - loose * 0.05, s.hip[2] + loose * Math.sin(this.clock * 4.7 + i) * 0.05));
    // The hip stays where it is and the driver's hands stay on the wheel (grips), what is above and below turns about it. Whoever stands holds himself.
    if (s.pose === 'sit' && this.kind !== 'glassBoat') { const holds = i ? 1 : HOLDS; target.multiply(m.makeRotationFromEuler(tip.set(this.nods.at * holds, 0, this.swayed.at * holds))); }
    return true;
  }
  point(name: string, target: THREE.Vector3): boolean {
    const p = this.spec.points[name]; if (!p) return false;
    target.fromArray(p).applyMatrix4(this.body); return true;
  }
  grips(left: THREE.Vector3, right: THREE.Vector3): void {
    const { hands } = this.spec.seats[0], part = this.part(this.kind === 'dirtBike' ? 'fork' : 'steering');
    // Hands shuffle on the rim, so they follow only the first part of each turn.
    const { center, tilt, kind } = this.spec.steering, angle = kind === 'bars' ? 0 : clamp(-this.steer * 1.1, -1.1, 1.1);
    [left, right].forEach((hand, i) => {
      hand.fromArray(hands[i]);
      if (kind === 'bars') { hand.applyMatrix4(part >= 0 ? this.parts[part] : this.body); return; }
      hand.sub(v.fromArray(center)).applyAxisAngle(w.set(0, Math.sin(tilt), Math.cos(tilt)), angle).add(v.fromArray(center)).applyMatrix4(this.body);
    });
  }
}
