import { walkToDoor } from '../../shared/boards.ts';
import { Button } from '../../shared/types.ts';
import { TICK_DT } from '../../shared/constants.ts';
import { stepWithReaction } from '../../shared/backstep.ts';
import type { MovementWorld } from '../../shared/movement.ts';
import { CAR_BODY, PUSH_AHEAD, standing } from '../../shared/solid.ts';
import { movedWith, outline, withinVehicle, stepVehicle, type DrivingState, type Impact } from '../../shared/vehicle.ts';
import type { InputFrame, PlayerState, Quat, Vec3, VehicleState } from '../../shared/types.ts';

const copy = (s: PlayerState): PlayerState => ({ ...s, position: [...s.position], velocity: [...s.velocity], motion: s.motion && { ...s.motion } });

/** As in sim/players, use comes after the step. Only guess the walk for a car the room has offered.
 * The room still decides who gets a seat. Replay the press, too, until the room acknowledges it. */
function predict(p: PlayerState, frame: InputFrame, world: MovementWorld) {
  const next = stepWithReaction(p, frame, world);
  if (frame.buttons & Button.use && !((p.motion?.buttons ?? 0) & Button.use) && !p.boards && p.vehicle === null && p.use === 'drive' && p.on?.[0] === 'car') {
    const car = world.boats?.[p.on[1]];
    if (car && car.id === p.on[1]) next.boards = walkToDoor(world, next, car);
  }
  // While a packet is missing, do not carry him on past the edge of the bumper.
  // A crowd uses the same velocity, so only release it as he actually crosses a moving car’s flank.
  if (p.swept && !p.floored && p.vehicle === null && clearsBumper(p, next, world)) delete next.swept;
  return next;
}

function clearsBumper(p: PlayerState, next: PlayerState, world: MovementWorld) {
  const from = world.crew?.find(q => q.id === p.id)?.position;
  if (!from || !p.swept) return false;
  for (const v of world.boats ?? []) {
    // Both places at the time the server saw the contact. The car has not advanced with the predicted steps.
    if (standing(v) || Math.abs(from[1] - v.position[1]) > 1.2 || !withinVehicle(v, from[0], from[2], CAR_BODY + PUSH_AHEAD)) continue;
    const s = 2 * v.rotation[1] * v.rotation[3], c = 1 - 2 * v.rotation[1] ** 2;
    const side = ([x, , z]: Vec3) => (x - v.position[0]) * c - (z - v.position[2]) * s;
    const edge = outline[v.kind].wide + CAR_BODY, to = side(next.position);
    if (Math.abs(side(p.position)) < edge && Math.abs(to) >= edge && to * (p.swept[0] * c - p.swept[1] * s) > 0) return true;
  }
  return false;
}

/** Moves the local player at once and folds in the simulation's answer when it comes back. */
export class Predictor {
  current: PlayerState | null = null;
  readonly shown: Vec3 = [0, 0, 0];
  /** How far the last answer disagreed, for tests and tuning. */
  lastError = 0;
  private from: Vec3 = [0, 0, 0];
  private offset: Vec3 = [0, 0, 0];
  private shoved = false;
  /** The boat he stands on, where it was in the last answer. His own steps are taken on it as if it lay still. */
  berth: Pick<VehicleState, 'id' | 'position' | 'rotation'> | null = null;
  private pending: InputFrame[] = [];
  private world: MovementWorld;
  /** Is told before each step who takes it and how many ticks after the last answer, so that whatever walks beside him has gone on as well. */
  private before?: (ticks: number, who: PlayerState) => void;
  constructor(world: MovementWorld, before?: (ticks: number, who: PlayerState) => void) { this.world = world; this.before = before; }

  step(frame: InputFrame) {
    // Kept even before the first answer, which has to be brought up to date with them.
    this.pending.push(frame);
    if (this.pending.length > 60) this.pending.shift();
    if (!this.current) return;
    this.from = [...this.current.position];
    if (this.current.health > 0 || this.current.stance === 'downed') { this.before?.(this.pending.length - 1, this.current); this.current = predict(this.current, frame, this.world); }
  }

  /** Everything begins anew: a checkpoint, the next mission. What he pressed before belongs to a time that never was. */
  forget() { this.pending.length = 0; this.current = null; this.offset = [0, 0, 0]; this.shoved = false; this.berth = null; }

  /** For somebody whom another one moves. He only looks where he likes. */
  look(frame: InputFrame) {
    this.pending.push(frame);
    if (this.pending.length > 60) this.pending.shift();
    // The ground goes on under him and is drawn at his clock, so that runs on with his steps as it does on his own feet.
    if (this.current) this.current = { ...this.current, yaw: frame.yaw, pitch: frame.pitch, ...(this.current.clock !== undefined && { clock: this.current.clock + 1 }) };
  }

  /** `led`: nothing is guessed, he is where the simulation has him. */
  answer(state: PlayerState, led = false) {
    const old = this.current, boat = state.deck === undefined ? null : this.world.boats?.find((v) => v.id === state.deck) ?? null;
    // It has gone on since then and taken him along. That is no disagreement: smoothed away, it left him standing a metre behind his place.
    if (old && boat && this.berth?.id === boat.id) { old.position = movedWith(this.berth, boat, old.position); this.from = movedWith(this.berth, boat, this.from); }
    this.berth = boat;
    while (this.pending.length && this.pending[0].seq <= state.ackSeq) this.pending.shift();
    let next = copy(state);
    const last = this.pending.at(-1);
    if (led) {
      if (last) { next.yaw = last.yaw; next.pitch = last.pitch; }
      if (next.clock !== undefined) {
        // His steps that are still on their way count, or every big piece would leap back by his line while somebody holds him, and forward as he is let go.
        next.clock += this.pending.length;
        // They come unevenly, one or two at a time. That is no reason to shake the ground.
        if (old?.clock !== undefined && Math.abs(old.clock - next.clock) <= 2) next.clock = old.clock;
      }
    } else this.pending.forEach((frame, n) => { this.before?.(n, next); next = predict(next, frame, this.world); });
    this.current = next;
    if (!old) { this.from = [...next.position]; return; }
    const gap = next.position.map((v, i) => old.position[i] - v) as Vec3;
    this.lastError = Math.hypot(...gap);
    if (this.lastError < 1e-4) return;
    // Slide small corrections in; a respawn or a vehicle seat jumps.
    // Knocked off his feet he flies, and his own machine hears of it late. The way there is part of the blow, so he is not simply put there.
    // An old place that is not a number is no place to slide from, and would never leave the picture again.
    // A car began to push him while its packets were held up, and all of it comes at once, with the steps he has still on their way (0.54 m at 150 ms).
    // Nobody could know it earlier. But the car is drawn where it was, so he must not shoot off ahead of it: he goes there about as fast as it pushes.
    if (next.swept && !next.floored && this.lastError > 0.15) this.shoved = true;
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
    if (this.shoved && Math.hypot(...this.offset) < 0.05) this.shoved = false;
    const keep = Math.exp(-dt * (this.shoved ? 4 : 12));
    for (let i = 0; i < 3; i++) {
      this.offset[i] *= keep;
      this.shown[i] = this.from[i] + (this.current.position[i] - this.from[i]) * alpha + this.offset[i];
    }
    return this.shown;
  }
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
  /** Is told before each step on a horse how many ticks after the last answer that is: the riders it may run into have gone on as well. */
  private before?: (ticks: number) => void;
  /** `impact`: what gives way when he drives into it. */
  constructor(world: MovementWorld, impact?: Impact<DrivingState>, before?: (ticks: number) => void) { this.world = world; this.impact = impact; this.before = before; }

  forget() { this.pending.length = 0; this.current = this.from = this.shown = null; }

  step(frame: InputFrame) {
    this.pending.push(frame);
    if (this.pending.length > 60) this.pending.shift();
    if (this.current) { this.from = this.current; if (this.current.kind === 'horse') this.before?.(this.pending.length - 1); this.current = stepVehicle(this.current, frame, this.world, this.impact); }
  }

  /** `state` is null when the player is not at the wheel. */
  answer(state: VehicleState | null, ackSeq: number) {
    while (this.pending.length && this.pending[0].seq <= ackSeq) this.pending.shift();
    if (!state) { this.current = this.from = this.shown = null; return; }
    const old = this.current;
    let next: VehicleState = state;
    this.pending.forEach((frame, n) => { if (next.kind === 'horse') this.before?.(n); next = stepVehicle(next, frame, this.world, this.impact); });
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
