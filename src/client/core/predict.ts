import { TICK_DT } from '../../shared/constants.ts';
import { stepMovement, type MovementWorld } from '../../shared/movement.ts';
import { hasTyres } from '../../shared/car.ts';
import { driven, handling, integrateVehicle, pushed, stepVehicle, type DrivingState, type Impact, type VehicleWorld } from '../../shared/vehicle.ts';
import type { InputFrame, PlayerState, Quat, Vec3, VehicleState } from '../../shared/types.ts';

const copy = (s: PlayerState): PlayerState => ({ ...s, position: [...s.position], velocity: [...s.velocity], motion: s.motion && { ...s.motion } });

/** Moves the local player at once and folds in the simulation's answer when it comes back. */
export class Predictor {
  current: PlayerState | null = null;
  readonly shown: Vec3 = [0, 0, 0];
  /** How far the last answer disagreed, for tests and tuning. */
  lastError = 0;
  private from: Vec3 = [0, 0, 0];
  private offset: Vec3 = [0, 0, 0];
  private pending: InputFrame[] = [];
  private world: MovementWorld;
  constructor(world: MovementWorld) { this.world = world; }

  step(frame: InputFrame) {
    // Kept even before the first answer, which has to be brought up to date with them.
    this.pending.push(frame);
    if (this.pending.length > 60) this.pending.shift();
    if (!this.current) return;
    this.from = [...this.current.position];
    if (this.current.health > 0 || this.current.stance === 'downed') this.current = stepMovement(this.current, frame, this.world);
  }

  /** Everything begins anew: a checkpoint, the next mission. What he pressed before belongs to a time that never was. */
  forget() { this.pending.length = 0; this.current = null; this.offset = [0, 0, 0]; }

  /** For somebody whom another one moves. He only looks where he likes. */
  look(frame: InputFrame) {
    this.pending.push(frame);
    if (this.pending.length > 60) this.pending.shift();
    if (this.current) this.current = { ...this.current, yaw: frame.yaw, pitch: frame.pitch };
  }

  /** `led`: nothing is guessed, he is where the simulation has him. */
  answer(state: PlayerState, led = false) {
    const old = this.current;
    while (this.pending.length && this.pending[0].seq <= state.ackSeq) this.pending.shift();
    let next = copy(state);
    const last = this.pending.at(-1);
    if (led) { if (last) { next.yaw = last.yaw; next.pitch = last.pitch; } } else for (const frame of this.pending) next = stepMovement(next, frame, this.world);
    this.current = next;
    if (!old) { this.from = [...next.position]; return; }
    const gap = next.position.map((v, i) => old.position[i] - v) as Vec3;
    this.lastError = Math.hypot(...gap);
    if (this.lastError < 1e-4) return;
    // Slide small corrections in; a respawn or a vehicle seat jumps.
    // Knocked off his feet he flies, and his own machine hears of it late. The way there is part of the blow, so he is not simply put there.
    // An old place that is not a number is no place to slide from, and would never leave the picture again.
    const jump = !(this.lastError <= (next.floored ? 4.5 : 2.5)) || next.vehicle !== old.vehicle;
    for (let i = 0; i < 3; i++) {
      this.from[i] -= gap[i];
      this.offset[i] = jump ? 0 : this.offset[i] + gap[i];
    }
    if (jump) this.from = [...next.position];
  }

  /** `alpha` is 0..1 between the last two steps. */
  show(dt: number, alpha: number) {
    if (!this.current) return this.shown;
    const keep = Math.exp(-dt * 12);
    for (let i = 0; i < 3; i++) {
      this.offset[i] *= keep;
      this.shown[i] = this.from[i] + (this.current.position[i] - this.from[i]) * alpha + this.offset[i];
    }
    return this.shown;
  }
}

const still: InputFrame = { seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 };
/** What the hands in another car do, as far as this machine can tell: they go on as fast as they went. With nobody in it, it rolls out. */
function coasts(v: DrivingState): InputFrame | null {
  if (!v.occupants.length) return null;
  still.moveX = v.steer; still.moveY = Math.max(-1, Math.min(1, (v.speed * 0.12) / handling[v.kind].accel));
  return still;
}

/** The same idea for the car this player drives online, so the wheel answers at once. */
export class DrivePredictor {
  shown: VehicleState | null = null;
  /** How far the last answer disagreed. */
  lastError = 0;
  private current: VehicleState | null = null;
  private from: VehicleState | null = null;
  private offset: Vec3 = [0, 0, 0];
  private pending: InputFrame[] = [];
  private world: MovementWorld;
  private impact?: Impact<DrivingState>;
  /** Copies of the cars near him, which move on with his own: whoever he has run into gives way, instead of standing there to be hit again. */
  private others = new Map<number, DrivingState>();
  /** `impact`: what gives way when he drives into it. */
  constructor(world: MovementWorld, impact?: Impact<DrivingState>) { this.world = world; this.impact = impact; }

  forget() { this.pending.length = 0; this.current = this.from = this.shown = null; this.others.clear(); }

  step(frame: InputFrame) {
    this.pending.push(frame);
    if (this.pending.length > 60) this.pending.shift();
    if (this.current) { this.from = this.current; this.current = this.move(this.current, frame); }
  }

  /** Whom he can reach until the next answer, as the server had them in this one. What a mission holds in its place stays there. */
  private meet(mine: VehicleState) {
    this.others.clear();
    if (hasTyres(mine.kind) || mine.kind === 'glassBoat' || mine.kind === 'horse') return;
    for (const v of (this.world as VehicleWorld).boats ?? [])
      if (v.id !== mine.id && v.held === undefined && v.kind !== 'glassBoat' && v.kind !== 'horse' && Math.hypot(v.position[0] - mine.position[0], v.position[2] - mine.position[2]) < 40) this.others.set(v.id, driven(v));
  }
  /** One step of his car, and of the others as drive() of the simulation does it: one after the other, and each blow counts at once. */
  private move(car: VehicleState, frame: InputFrame): VehicleState {
    if (!this.others.size) return stepVehicle(car, frame, this.world, this.impact);
    const world = this.world as VehicleWorld, boats = world.boats!, mine = driven(car);
    // Turned by a blow after his own step: his wheels do not know of it yet.
    mine.yaw = (car as DrivingState).yaw ?? mine.yaw;
    const all = boats.map((v) => (v.id === mine.id ? mine : this.others.get(v.id) ?? v)), shove = (o: VehicleState, x: number, z: number, turn: number, blow: number) => pushed(o as DrivingState, x, z, turn, blow);
    world.boats = all;
    try {
      for (const v of all) {
        if (v === mine) integrateVehicle(mine, frame, world, this.impact, undefined, shove);
        else if (this.others.has(v.id)) integrateVehicle(v as DrivingState, coasts(v as DrivingState), world, undefined, undefined, shove);
      }
    } finally { world.boats = boats; }
    return mine;
  }

  /** `state` is null when the player is not at the wheel. */
  answer(state: VehicleState | null, ackSeq: number) {
    while (this.pending.length && this.pending[0].seq <= ackSeq) this.pending.shift();
    if (!state) { this.current = this.from = this.shown = null; return; }
    const old = this.current;
    let next: VehicleState = state;
    this.meet(state);
    for (const frame of this.pending) next = this.move(next, frame);
    this.current = next;
    if (!old || old.id !== next.id || !this.from) { this.from = next; this.offset = [0, 0, 0]; return; }
    const gap = next.position.map((v, i) => old.position[i] - v) as Vec3, jump = !((this.lastError = Math.hypot(...gap)) <= 6);
    this.from = !Number.isFinite(this.lastError) ? next : { ...this.from, position: this.from.position.map((v, i) => v - gap[i]) as Vec3 };
    for (let i = 0; i < 3; i++) this.offset[i] = jump ? 0 : this.offset[i] + gap[i];
  }

  show(dt: number, alpha: number): VehicleState | null {
    const { current, from } = this;
    if (!current || !from) return (this.shown = null);
    const keep = Math.exp(-dt * 8);
    const position = current.position.map((v, i) => { this.offset[i] *= keep; return from.position[i] + (v - from.position[i]) * alpha + this.offset[i]; }) as Vec3;
    // Both rotations are one step apart, so a normalized blend is as good as a slerp.
    const flip = current.rotation.reduce((n, v, i) => n + v * from.rotation[i], 0) < 0 ? -1 : 1;
    const rotation = current.rotation.map((v, i) => from.rotation[i] + (v * flip - from.rotation[i]) * alpha) as Quat, length = Math.hypot(...rotation);
    return (this.shown = { ...current, position, rotation: rotation.map((v) => v / length) as Quat });
  }
}

/** Counts whole simulation steps out of uneven frame times. */
export class Stepper {
  alpha = 0;
  private rest = 0;
  private skipped = false;

  /** A solo tick stays in flight until its worker reply arrives. Bound both
   * the queue and the main-thread work, keeping unspent time for the next frame.
   * Under pressure shed a draw first, but never starve the view. */
  catchUp(dt: number, inFlight: number, step: () => void, clock = () => performance.now()): boolean {
    const start = clock();
    let left = this.advance(dt);
    while (left && inFlight < 8) {
      step();
      left--;
      inFlight++;
      if (clock() - start >= 12) break;
    }
    if (left) {
      this.rest += left * TICK_DT;
      this.alpha = 1;
    }
    this.skipped = !this.skipped && (left > 0 || clock() - start >= 12);
    return this.skipped;
  }
  advance(dt: number): number {
    // Down to about four frames a second the fight keeps its pace. Below that it slows instead of jumping.
    this.rest = Math.min(this.rest + dt, TICK_DT * 8);
    const steps = Math.floor(this.rest / TICK_DT + 1e-9);
    this.rest -= steps * TICK_DT;
    this.alpha = Math.max(0, this.rest / TICK_DT);
    return steps;
  }
}
