import { TICK_DT } from '../../shared/constants.ts';
import { stepMovement, type MovementWorld } from '../../shared/movement.ts';
import type { InputFrame, PlayerState, Vec3 } from '../../shared/types.ts';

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

  answer(state: PlayerState) {
    const old = this.current;
    while (this.pending.length && this.pending[0].seq <= state.ackSeq) this.pending.shift();
    let next = copy(state);
    for (const frame of this.pending) next = stepMovement(next, frame, this.world);
    this.current = next;
    if (!old) { this.from = [...next.position]; return; }
    const gap = next.position.map((v, i) => old.position[i] - v) as Vec3;
    this.lastError = Math.hypot(...gap);
    if (this.lastError < 1e-4) return;
    // Slide small corrections in; a respawn or a vehicle seat jumps.
    const jump = this.lastError > 2.5 || next.vehicle !== old.vehicle;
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

/** Counts whole simulation steps out of uneven frame times. */
export class Stepper {
  alpha = 0;
  private rest = 0;
  advance(dt: number): number {
    this.rest = Math.min(this.rest + dt, TICK_DT * 4);
    const steps = Math.floor(this.rest / TICK_DT + 1e-9);
    this.rest -= steps * TICK_DT;
    this.alpha = Math.max(0, this.rest / TICK_DT);
    return steps;
  }
}
