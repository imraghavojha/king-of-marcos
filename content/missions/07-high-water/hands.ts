import type { UNITS } from '../../../src/shared/constants.ts';
import type { Vec3 } from '../../../src/shared/types.ts';

// The ride on the door, act `tide`. No logic here: tide.ts and the stage both read it. Seconds are the age of the door, lakeside.ts:
// it leaves at 34 and is there at 72. Places on it are metres from its middle: across, up, along.
type P = readonly [x: number, z: number];

/** Half of the door, and where a man is who has his arms on its edge. */
export const HALF = [1.9, 2.3] as const, GRIP = 2.12, LOW = 1.02;
/** Who comes and takes hold: on which side and how far along, from where, when he has to be there, and with how many players he comes at all. */
export const HANDS: { side: 1 | -1; along: number; from: P; to: P; at: number; least: number; unit: (typeof UNITS)[number] }[] = [
  { side: 1, along: 0.7, from: [459, 190], to: [483, 195], at: 33, least: 1, unit: 'manAtArms' },
  // From the other side, while the first one is still there or has just been seen to.
  { side: -1, along: -0.5, from: [462, 180], to: [482, 197], at: 44, least: 1, unit: 'spearman' },
  { side: -1, along: 1.1, from: [466, 182], to: [484, 192], at: 48, least: 1, unit: 'manAtArms' },
  { side: 1, along: -0.6, from: [478.5, 179], to: [486, 190], at: 57, least: 1, unit: 'manAtArms' },
  { side: 1, along: 1.7, from: [452.6, 190.4], to: [481, 199], at: 37, least: 3, unit: 'spearman' },
  { side: -1, along: 1.8, from: [474, 191], to: [485, 191], at: 51, least: 3, unit: 'manAtArms' },
  { side: 1, along: 0.5, from: [481, 184], to: [487, 189], at: 60, least: 4, unit: 'spearman' },
];
/** Seconds until he cannot hold on any longer. */
export const HOLDS_ON = 10;
/** Where he sits whom somebody has pulled up. Three of them, and then it is full. */
export const SEATS: P[] = [[-1.25, 1.55], [1.3, 1.5], [1.35, -0.7]];
/** Where the planks lie. The second one is for three and four. */
export const PLANKS: Vec3[] = [[-0.3, 0.1, 2], [-1.35, 0.1, -1.9]];

/** How far it leans for each man in iron at one side, and the most it does. Radians, and + is down at +x. */
const LEANS = 0.055, MOST = 0.125;
const ease = (k: number) => { const t = Math.max(0, Math.min(1, k)); return t * t * (3 - 2 * t); };
/** `on` and `off`: seconds since each of them has taken hold and let go, or -1. */
export function tilt(on: (k: number) => number, off: (k: number) => number) {
  let sum = 0;
  HANDS.forEach((h, k) => { const a = on(k), b = off(k); if (a >= 0) sum += h.side * LEANS * (ease(a / 0.9) - (b >= 0 ? ease(b / 1.1) : 0)); });
  return Math.max(-MOST, Math.min(MOST, sum));
}

// ---- The one on the roof
/** Their shields on the flat roof of the river centre, two planks wide, and which way they face: the lawn. The second one is for three and four. */
export const SCREENS: Vec3[] = [[485, -34.6, 204.7], [487.6, -34.6, 203]], SCREEN_YAW = 1;
/** Where somebody winds behind it, and where he stands to shoot: metres to its right and behind it. */
export const WINDS = [0.05, 0.5] as const, STEPS_OUT = [1.05, 0.3] as const;
export const behind = ([x, y, z]: Vec3, [u, w]: readonly [number, number]): Vec3 => [x + u * Math.cos(SCREEN_YAW) + w * Math.sin(SCREEN_YAW), y, z - u * Math.sin(SCREEN_YAW) + w * Math.cos(SCREEN_YAW)];

// ---- What the river carries
/**
 * A tree has caught in the bed with its roots, and the door goes by under one of its branches. One sees it from the shore. `from` where it leaves
 * the trunk, `to` its end: the far half of the door goes free. How high it is above the deck: over whoever crouches.
 */
export const TREE = { at: 39.5, over: 46.5, from: [454.1, 192.1] as P, to: [456.5, 195.9] as P, lies: 2.13, height: 1.38 };
/** How far a point is from the branch, along the ground. */
export function branch(x: number, z: number) {
  const [ax, az] = TREE.from, bx = TREE.to[0] - ax, bz = TREE.to[1] - az, k = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz)));
  return Math.hypot(x - ax - bx * k, z - az - bz * k);
}
/** A car with its lights on. It has been turning on one spot below the terrace, and then the river takes it: `t` seconds after that. */
export const CAR = { at: 53, comes: 3 };
const rest: P = [479.2, 184.6], bump: P = [472.8, 181.7];
export function car(t: number): { at: P; yaw: number } {
  if (t <= 0) return { at: rest, yaw: 0.5 };
  const k = Math.min(1, t / CAR.comes), e = k * (0.35 + 0.65 * k), away = Math.min(4, Math.max(0, t - CAR.comes));
  return { at: [rest[0] + (bump[0] - rest[0]) * e + 2.3 * away - 0.2 * away * away, rest[1] + (bump[1] - rest[1]) * e - 0.5 * away], yaw: 0.5 + 0.35 * k + 0.4 * away };
}
