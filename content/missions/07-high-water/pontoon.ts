import type { UNITS } from '../../../src/shared/constants.ts';
import { LANE } from './lakeside.ts';

// Their pontoon, act `drift`. No logic here: drift.ts and the stage both read it. It goes down the same way as the bus, LANE in lakeside.ts,
// and it wants the bus at the weir, because whatever lies across a weir keeps the water in. `s` is metres along that way.
type P = readonly [x: number, z: number];
const parts = LANE.map((p, i) => (i ? Math.hypot(p[0] - LANE[i - 1][0], p[1] - LANE[i - 1][1]) : 0));
/** How long the way is. */
export const LONG = parts.reduce((n, d) => n + d, 0);
function on(s: number): P {
  // Upstream of its beginning it goes on straight.
  let rest = Math.min(LONG - 0.01, s), i = 1;
  while (i < LANE.length - 1 && rest > parts[i]) rest -= parts[i++];
  const [ax, az] = LANE[i - 1], [bx, bz] = LANE[i], k = rest / parts[i];
  return [ax + (bx - ax) * k, az + (bz - az) * k];
}
/** A place on the way, `side` metres to the west of it, and which way one looks there. No corners in it. */
export function berth(s: number, side = 0): { x: number; z: number; yaw: number } {
  // At the end of the way it lies as it came. Further on there was no direction any more, and it turned round in one step.
  s = Math.min(LONG, s);
  const [ax, az] = on(s - 6), [bx, bz] = on(s + 6), [x, z] = on(s), long = Math.hypot(bx - ax, bz - az) || 1, dx = (bx - ax) / long, dz = (bz - az) / long;
  return { x: x - side * dz, z: z + side * dx, yaw: Math.atan2(-dx, -dz) };
}
/** How far along something is that lies beside it. */
export function farAlong(x: number, z: number) {
  let best = 0, least = Infinity;
  for (let s = 0; s <= LONG; s += 0.5) { const [px, pz] = on(s), d = (px - x) ** 2 + (pz - z) ** 2; if (d < least) { least = d; best = s; } }
  return best;
}

/** Half of its deck, across and along, and how far that is above the water. */
export const RAFT = { half: [1.7, 2.7] as const, up: 0.42 };
/** Where it lies until the bus comes free, in metres of the way, and how far beside it. */
const WAITS = -21, OUT = -6.5;
/** Seconds after the bus has begun to move: it casts off, it has got there, the hooks fly. A rope is tight a moment after its hook. */
export const COMES = 1, THERE = 12, HOOKS = [8.5, 10], FLIES = 0.7;
/** Then it goes in front of the bus and pulls, to the east of it. Whoever comes up the lake is not in its way, and has to want it to run into it. */
const AHEAD = 10, BESIDE = -5.4;
/** Metres a second once it has nothing on its ropes any more. */
const GOES = 2.3;
const ease = (k: number) => { const t = Math.max(0, Math.min(1, k)); return t * t * (3 - 2 * t); };
/** Where it is: `bus` metres the bus has come, `t` seconds after that began, `free` seconds since the last rope came off, `from` where that was. */
export function pontoon(bus: number, t: number, free = -1, from = 0) {
  if (free >= 0) return berth(Math.min(LONG, from + AHEAD + GOES * Math.max(0, free)), BESIDE);
  const k = ease((t - COMES) / (THERE - COMES));
  return berth(WAITS + (bus + AHEAD - WAITS) * k, OUT + (BESIDE - OUT) * k);
}
/** Who is on it: the two with the ropes, and two who shoot. The last two only against three and four: one takes over a rope, one more shoots. Places in metres of it, the bow is minus. */
export const CREW: { at: P; unit: (typeof UNITS)[number]; least: number }[] = [
  { at: [-1.05, 2], unit: 'hookman', least: 1 }, { at: [1.05, 2], unit: 'hookman', least: 1 }, { at: [0.1, 0.5], unit: 'crossbowman', least: 1 },
  { at: [-1, -1.6], unit: 'crossbowman', least: 1 }, { at: [1.1, -0.9], unit: 'spearman', least: 3 }, { at: [0.3, -2.2], unit: 'crossbowman', least: 3 },
];
/** Where the ropes hold the bus: at its nose and at its tail, in metres from its middle towards the tail, and above the water. */
export const RINGS = [-5.3, 5.3] as const, RING_UP = 0.55;
