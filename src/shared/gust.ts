import { TICK_RATE } from './constants.ts';
import { toWorld, type Course } from './course.ts';
import type { Vec3 } from './types.ts';

// A wall of dust that starts where a piece strikes and runs out along the ground. Where it is follows from the piece's clock, so
// nothing is sent, and the simulation, which shoves people, and the picture, which hides things, speak of the same front.

export interface Front {
  /** Seconds after the piece begins to move. */
  t: number;
  /** Where it starts, in metres from the piece's pivot, as the piece lies in that second. It has to be on the ground: if the pivot has gone down 3.4 m by then, that is [0, 3.4, 0]. */
  at: Vec3;
  /** How many metres it runs. */
  far: number;
  /** Metres per second at first. It gets slower, to a third at its end. Default 10. */
  speed?: number;
  /** Metres. Default 4. */
  high?: number;
  /** How many metres it shoves whoever it reaches close to where it starts. Less further out. Default 1.5, 0 for none. */
  push?: number;
  /** It runs out to this side and along both others, and not the other way, where something solid lies that no wall stands for: a stand, a slope. [x, z] in the piece's metres. Only for the eye. */
  side?: readonly [x: number, z: number];
  /** It runs out uneven: low tongues ahead, high heads behind them, brown at its foot, and it hangs twice as long. For a house, seen from far away. Only for the eye. */
  tongues?: true;
}
/** Metres above the ground where a wall has to stand to stop it. Over cars and counters it goes. */
export const OVER = 2.2;
const SLOWS = 0.65;
/** Metres from its start after `s` seconds, or -1 before it. It ends at `far`. */
export const reached = ({ far, speed = 10 }: Front, s: number) => (s < 0 ? -1 : Math.min(far, (far / SLOWS) * (1 - Math.exp((-SLOWS * speed * s) / far))));
/** Seconds until its edge is so many metres out. */
export const arrives = ({ far, speed = 10 }: Front, r: number) => (-Math.log(1 - (SLOWS * Math.min(r, far)) / far) * far) / (SLOWS * speed);
/** Seconds until it has run all the way. */
export const lasts = (f: Front) => arrives(f, f.far);
/** Metres per second of its edge at so many metres. */
export const runs = ({ far, speed = 10 }: Front, r: number) => speed * (1 - (SLOWS * r) / far);
/** Metres it shoves somebody at so many metres from its start. */
export const shoves = ({ far, push = 1.5 }: Front, r: number) => push * Math.max(0, 1 - (0.7 * r) / far);
/** Where it starts, in the world: the place on the piece in the tick in which it strikes. */
export const starts = (c: Course, i: number, f: Front): Vec3 => toWorld(c.poseAt(i, c.state.starts[i] + Math.round(f.t * TICK_RATE)), f.at);
