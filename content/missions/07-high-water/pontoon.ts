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
  const [ax, az] = hull(s - 6), [bx, bz] = hull(s + 6), [x, z] = hull(s), long = Math.hypot(bx - ax, bz - az) || 1, dx = (bx - ax) / long, dz = (bz - az) / long;
  return { x: x - side * dz, z: z + side * dx, yaw: Math.atan2(-dx, -dz) };
}
/** Half of its deck, across and along, and how far that is above the water. */
export const RAFT = { half: [1.7, 2.7] as const, up: 0.42 };
/** Where it lies until the bus comes free, in metres of the way, and how far beside it. */
const WAITS = -21, OUT = -6.5;
/** Seconds after the bus has begun to move: it casts off, it has got there, the hooks fly. A rope is tight a moment after its hook. */
export const COMES = 1, THERE = 12, HOOKS = [8.5, 10], FLIES = 0.7;
/** Then it goes in front of the bus and pulls, to the east of it. Whoever comes up the lake is not in its way, and has to want it to run into it. */
const AHEAD = 10, BESIDE = -5.4;
/** The long bus cuts each corner in a twelve metre arc. The tangent at either end is the straight reach
 * on that side. The short pontoon keeps its own line and the times at which the ropes reach the bus. */
function hull(s: number): P {
  let bend = 0;
  for (let i = 1; i < LANE.length - 1; i++) {
    bend += parts[i];
    if (s < bend - 6) break;
    if (s > bend + 6) continue;
    const a = on(bend - 6), b = LANE[i], c = on(bend + 6), t = (s - bend + 6) / 12, u = 1 - t;
    return [u * u * a[0] + 2 * t * u * b[0] + t * t * c[0], u * u * a[1] + 2 * t * u * b[1] + t * t * c[1]];
  }
  return on(s);
}

/** The current carries the bow east of the first trees and past the end of the submerged bridge. In the narrow water
 * it keeps the long body nearly end-on, even if both ropes have gone. Out in the open it swings free. */
export function busWay(s: number, swing = 0) {
  const at = berth(s), east = ease((s - 94) / 20) * ease((145 - s) / 18);
  const narrow = ease((s - 74) / 36) * ease((216 - s) / 40), turn = 0.5 + 0.35 * Math.sin(s * 0.07) + swing;
  const yaw = at.yaw + turn * (1 - narrow) + narrow * 0.11 * Math.tanh(turn / 0.11);
  // The tall elm leans over the water, towards the lane.
  const elm = 0.6 * ease((s - 152) / 18) * ease((196 - s) / 18);
  return { x: at.x + 1.75 * east + elm, z: at.z, yaw };
}

/** Metres a second once it has nothing on its ropes any more. */
const GOES = 2.3;
const ease = (k: number) => { const t = Math.max(0, Math.min(1, k)); return t * t * (3 - 2 * t); };
// The picture gets the position of the bus, not its distance down the river. Project onto the same
// bends it follows, between samples, so the drawn deck moves with the feet of the men aboard.
const path = Array.from({ length: Math.ceil(LONG) + 1 }, (_, i) => busWay(Math.min(i, LONG)));
export function farAlong(x: number, z: number) {
  let best = 0, least = Infinity;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], dx = path[i].x - a.x, dz = path[i].z - a.z;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    const d = (x - a.x - t * dx) ** 2 + (z - a.z - t * dz) ** 2;
    if (d < least) { least = d; best = i - 1 + t * Math.min(1, LONG - i + 1); }
  }
  return best;
}

// East of the elm but clear of the shed. Ease back alongside the bus before the tree past the shed.
// Use the same channel when the last rope goes slack.
function channel(s: number, side: number) {
  const east = 1.28 * ease((s - 96) / 20);
  const deck = berth(s, side - east * ease((143 - s) / 15));
  // Only 4 m between the elm and the shed. Pass straight through, so
  // the aft corner does not swing into the wall as the bow comes round.
  const straight = ease((s - 112) / 9) * ease((136 - s) / 9);
  deck.x += (470 - deck.x) * straight;
  deck.yaw += Math.atan2(Math.sin(Math.PI - deck.yaw), Math.cos(Math.PI - deck.yaw)) * straight;
  return deck;
}
/** Where it is: `bus` metres the bus has come, `t` seconds after that began, `free` seconds since the last rope came off, `from` where that was. */
export function pontoon(bus: number, t: number, free = -1, from = 0) {
  if (free >= 0) return channel(Math.min(LONG, from + AHEAD + GOES * Math.max(0, free)), BESIDE);
  const k = ease((t - COMES) / (THERE - COMES));
  return channel(WAITS + (bus + AHEAD - WAITS) * k, OUT + (BESIDE - OUT) * k);
}
/** Who is on it: the two with the ropes, and two who shoot. The last two only against three and four: one takes over a rope, one more shoots. Places in metres of it, the bow is minus. */
export const CREW: { at: P; unit: (typeof UNITS)[number]; least: number }[] = [
  { at: [-1.05, 2], unit: 'hookman', least: 1 }, { at: [1.05, 2], unit: 'hookman', least: 1 }, { at: [0.1, 0.5], unit: 'crossbowman', least: 1 },
  { at: [-1, -1.6], unit: 'crossbowman', least: 1 }, { at: [1.1, -0.9], unit: 'spearman', least: 3 }, { at: [0.3, -2.2], unit: 'crossbowman', least: 3 },
];
/** Where the ropes hold the bus: at its nose and at its tail, in metres from its middle towards the tail, and above the water. */
export const RINGS = [-5.3, 5.3] as const, RING_UP = 0.55;
