import { TICK_RATE } from '../../shared/constants.ts';
import { wrap } from '../characters/players/maths.ts';

/** Where a played recording looks between two steps, the short way round: past the south the yaw jumps from +pi to -pi, and a plain blend turned the film's lens right round for a picture. */
export function between(from: readonly [number, number], to: readonly [number, number], alpha: number): [yaw: number, pitch: number] {
  return [from[0] + wrap(to[0] - from[0]) * alpha, from[1] + (to[1] - from[1]) * alpha];
}

/** The worker advances whole steps. Even a rounding error just below a step
 * makes the tape's DataView start reading the previous byte on the client. */
export function replayStart(ticks: number, seconds?: number): number {
  const tick = seconds === undefined ? ticks - 10 * TICK_RATE : Math.round(seconds * TICK_RATE);
  return Math.max(0, Math.min(ticks - 1, tick));
}
