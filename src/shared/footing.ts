import { TICK_DT as dt } from './constants.ts';
import { toLocal, toWorld, type Course } from './course.ts';
import type { Vec3 } from './types.ts';

// What a moving floor tells whoever stands on it. One call, `footing()`, for the simulation and for everybody who draws a body.
// All of it follows from the definition of the piece and the tick, so it is the same on every machine, for any tick, and nothing is sent.

export interface Footing {
  /** The piece under his feet, by position in the course. */
  piece: number;
  /** Speed of the floor right under him, m/s, and how that changes, m/s². In a body that rides along, -a pushes at its weight. */
  v: Vec3;
  a: Vec3;
  /** Away from the floor, length 1. [0, 1, 0] is level. */
  up: Vec3;
  /** How much of his footing is gone, 0 to 1. The same number that makes people slide: soldiers go down between 0.3 and 0.5, players from 0.6 on. */
  slip: number;
  /** By how much the speed of the floor has changed within the last 0.13 s, m/s. A floor that stops dead under a man throws him on by this much. Above 0.5 people notice, above 1.5 they need a step or a hand. */
  jolt: Vec3;
  /** The nearest lip he could hang from: the place on it, the way out over it, and metres to it. */
  edge: { at: Vec3; out: [x: number, z: number]; d: number } | null;
  /** The nearest thing of the course that a hand could hold, at the height of his chest: a pillar, a wall, a rail. `n` points from it to him. It moves with `piece`. */
  hold: { at: Vec3; n: Vec3; d: number; piece: number } | null;
}
export const newFooting = (): Footing => ({ piece: -1, v: [0, 0, 0], a: [0, 0, 0], up: [0, 1, 0], slip: 0, jolt: [0, 0, 0], edge: null, hold: null });

/** Ticks over which a jolt is measured. */
const SUDDEN = 4;
/** Does it move now, or has it just moved, or will it in a moment? */
const lively = (c: Course, i: number, k: number) => c.moving(i, k - SUDDEN - 1) || c.moving(i, k) || c.moving(i, k + 2);
/** His weight is so far above his feet: a floor that only turns throws him as well. */
const WEIGHT = 1;
/** Change of the floor's speed within the last ticks, for a man who stands at a place that belongs to the piece, given in its own metres. */
function sudden(c: Course, i: number, own: Vec3, k: number, out: Vec3, span = SUDDEN): number {
  const at: Vec3 = [own[0], own[1] + WEIGHT, own[2]], a = toWorld(c.pose(i, k), at), b = toWorld(c.pose(i, k - 1), at), d = toWorld(c.pose(i, k - span), at), e = toWorld(c.pose(i, k - span - 1), at);
  for (let n = 0; n < 3; n++) out[n] = (a[n] - b[n] - d[n] + e[n]) / dt;
  return Math.hypot(out[0], out[2]);
}

/**
 * Asks about the floor under `at`, his feet, at a tick, which may lie between two for drawing: `player.clock - 1 + alpha`.
 * False: he stands on nothing that belongs to the course, and `out` is as it was. `reach`: metres for `edge` and `hold`, 0 leaves both out.
 */
export function footing(c: Course, at: Vec3, tick: number, out: Footing, reach = 0): boolean {
  const k = Math.floor(tick), f = tick - k, y = c.top(at[0], at[2], at[1] + 0.35, k);
  if (y < at[1] - 0.35) return false;
  const i = (out.piece = c.found), [nx, ny, nz] = c.normal;
  out.up[0] = nx;
  out.up[1] = ny;
  out.up[2] = nz;
  out.slip = Math.max(0, Math.min(1, (Math.hypot(nx, nz) * ny - 0.2) / 0.22));
  if (lively(c, i, k)) {
    const own = toLocal(c.poseAt(i, tick), at), [o, p, q, r] = [-1, 0, 1, 2].map((n) => toWorld(c.pose(i, k + n), own));
    for (let n = 0; n < 3; n++) {
      out.v[n] = ((q[n] - o[n]) * (1 - f) + (r[n] - p[n]) * f) / (2 * dt);
      out.a[n] = ((q[n] - 2 * p[n] + o[n]) * (1 - f) + (r[n] - 2 * q[n] + p[n]) * f) / (dt * dt);
    }
    sudden(c, i, own, k, out.jolt);
  } else for (let n = 0; n < 3; n++) out.v[n] = out.a[n] = out.jolt[n] = 0;
  out.edge = reach ? lip(c, at, k, reach) : null;
  out.hold = reach ? c.handhold(at, k, reach) : null;
  return true;
}
function lip(c: Course, at: Vec3, k: number, reach: number): Footing['edge'] {
  let best: Footing['edge'] = null;
  c.def.edges?.forEach((def, i) => {
    if (!c.open(def)) return;
    const e = c.edge(i, k), u = Math.max(0, Math.min(e.length, (at[0] - e.a[0]) * e.tx + (at[1] - e.a[1]) * e.ty + (at[2] - e.a[2]) * e.tz));
    const on: Vec3 = [e.a[0] + e.tx * u, e.a[1] + e.ty * u, e.a[2] + e.tz * u], d = Math.hypot(at[0] - on[0], at[2] - on[2]);
    if (d < (best?.d ?? reach) && Math.abs(at[1] - on[1]) < 0.6) best = { at: on, out: [e.ox, e.oz], d };
  });
  return best;
}

/**
 * For events: the horizontal jolt at `at`, which stands on piece `i`, told once, in the tick in which it is first felt and with the strength
 * it is going to have. Null in every other tick, and when it is weaker than `least`. Needs no memory, so it is right after a checkpoint too.
 */
export function joltNow(c: Course, i: number, at: Vec3, tick: number, least = 0.5): Vec3 | null {
  if (!lively(c, i, tick)) return null;
  const own = toLocal(c.pose(i, tick), at), out: Vec3 = [0, 0, 0], next: Vec3 = [0, 0, 0];
  if (sudden(c, i, own, tick - 1, next, 2) >= least) return null;
  let most = sudden(c, i, own, tick, out, 2);
  if (most < least) return null;
  // Where a piece will be is known. A stop that takes three ticks is one jolt, not three.
  for (let n = 1; n < 4; n++) {
    const speed = sudden(c, i, own, tick + n, next, 2);
    if (speed > most) {
      most = speed;
      for (let m = 0; m < 3; m++) out[m] = next[m];
    }
  }
  return out;
}
