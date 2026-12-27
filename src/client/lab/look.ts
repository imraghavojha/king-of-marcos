import { wrap } from '../characters/players/maths.ts';

/** Where a played recording looks between two steps, the short way round: past the south the yaw jumps from +pi to -pi, and a plain blend turned the film's lens right round for a picture. */
export function between(from: readonly [number, number], to: readonly [number, number], alpha: number): [yaw: number, pitch: number] {
  return [from[0] + wrap(to[0] - from[0]) * alpha, from[1] + (to[1] - from[1]) * alpha];
}
