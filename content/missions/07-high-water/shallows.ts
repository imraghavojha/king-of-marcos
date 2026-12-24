import type { ANIMS } from '../../../src/shared/constants.ts';

// What goes on at the edge of the lake without anybody's help. Three situations of docs/LIFE.md, as pure functions of the seconds
// since each began: the host moves the men by them, and the stage puts things in their hands by the same ones.
type P = readonly [x: number, z: number];
export interface Is { at: P; yaw: number; anim: (typeof ANIMS)[number]; /** Swims: the water carries him, wherever the ground is. */ swims?: boolean; /** Has hold of something. */ holds?: boolean }

const to = (a: P, b: P, k: number): P => { const f = Math.max(0, Math.min(1, k)); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
/** Yaw of somebody who looks from here to there. */
export const facing = (a: P, b: P) => Math.atan2(a[0] - b[0], a[1] - b[1]);
const far = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const beside = (a: P, b: P, d: number): P => { const l = far(a, b) || 1; return [a[0] + ((b[0] - a[0]) / l) * d, a[1] + ((b[1] - a[1]) / l) * d]; };

// ---- One who has learned to swim this evening, on the grass
/** Where he starts from, dripping, and where he puts them down. */
const BANK: P = [508.2, 152], SEATS: P[] = [[509.6, 149.4], [510, 151], [509.2, 154.6]];
/** Three at a plank each, in water that does not reach their chins. */
export const CLING: P[] = [[499.6, 146.6], [498.4, 150.4], [500.2, 155]];
/** Out, take hold, back, get his breath. */
const OUT = 8, HOLD = 2.5, BACK = 11, REST = 7;
export const TRIP = OUT + HOLD + BACK + REST, VESTS = 2 * TRIP + OUT + 16;
/** He and the three. The third looks down after a while. `told`: seconds since somebody stood beside them, on his feet, in the same water. */
export function vests(t: number, told = -1): Is[] {
  if (told >= 0) {
    // Whoever still has hold of a plank looks at those legs, and then at his own.
    return vests(t - told).map((was, k): Is => {
      const goal = k ? SEATS[k - 1] : ([508.4, 156.4] as P), s = told - 2 - 0.7 * k, long = far(was.at, goal);
      if (long < 0.1 || s < 0) return { ...was, anim: long < 0.1 ? 'kneel' : told < 0.6 ? was.anim : 'idle', swims: undefined };
      return s * 1.2 < long ? { at: to(was.at, goal, (s * 1.2) / long), yaw: facing(was.at, goal), anim: 'walk' } : { at: goal, yaw: facing(goal, CLING[1]), anim: 'kneel' };
    });
  }
  const n = Math.min(2, Math.floor(t / TRIP)), u = t - n * TRIP, goal = CLING[n], there = beside(goal, BANK, 0.8), last = n === 2;
  let he: Is, tows: P | undefined;
  if (u < OUT) he = { at: to(BANK, there, u / OUT), yaw: facing(BANK, goal), anim: 'walk', swims: true };
  else if (last) {
    // They look at each other. Then at the water.
    const w = u - OUT - 5, home: P = [508.4, 156.4], walk = to(there, home, w / 9);
    he = w < 0 ? { at: there, yaw: facing(there, goal), anim: 'idle' } : w < 9 ? { at: walk, yaw: facing(there, home), anim: 'walk' } : { at: home, yaw: facing(home, goal), anim: 'kneel' };
  } else if (u < OUT + HOLD) he = { at: there, yaw: facing(there, goal), anim: 'operate', swims: true };
  else if (u < OUT + HOLD + BACK) { tows = to(there, BANK, (u - OUT - HOLD) / BACK); he = { at: tows, yaw: facing(goal, BANK), anim: 'walk', swims: true, holds: true }; }
  else he = { at: BANK, yaw: facing(BANK, CLING[n]), anim: u < TRIP - 2 ? 'cower' : 'idle' };
  const them = CLING.map((at, k): Is => {
    const seat = SEATS[k];
    if (k > n || (k === n && !tows && u < OUT + HOLD)) return { at, yaw: facing(at, BANK) + 0.3 * k, anim: 'cower', swims: true, holds: true };
    if (k === 2) {
      const w = t - 2 * TRIP - OUT;
      // It is not deep. It has not been deep the whole time.
      return w < 5 ? { at, yaw: facing(at, there), anim: 'idle' } : w < 15 ? { at: to(at, seat, (w - 5) / 10), yaw: facing(at, seat), anim: 'walk' } : { at: seat, yaw: facing(seat, at), anim: 'kneel' };
    }
    if (k === n && tows) { const at = beside(tows, CLING[n], 0.8); return { at, yaw: facing(BANK, goal), anim: 'cower', swims: true }; }
    const landed = t - (k * TRIP + OUT + HOLD + BACK), from = beside(BANK, CLING[k], 0.8), walks = far(from, seat) / 1.1;
    return landed < walks ? { at: to(from, seat, landed / walks), yaw: facing(from, seat), anim: 'walk' } : { at: seat, yaw: facing(seat, CLING[k]), anim: 'kneel' };
  });
  return [he, ...them];
}

// ---- The counter. It is still a hire shed
export const COUNTER: P = [479.4, 214.2];
const LINE = (k: number): P => [COUNTER[0] - k, COUNTER[1] + 0.1 * k];
const ROW = (k: number): P => [470.6 + 1.25 * k, 226.4 + 0.12 * k];
export const EACH = 11, QUEUE = 5;
/** Seconds after his turn at which one of them has his tube on. */
const FITS = 4;
export const served = (t: number, k: number) => t >= EACH * k + FITS;
export function queue(t: number): Is[] {
  const turn = Math.floor(t / EACH), u = t - turn * EACH;
  return Array.from({ length: QUEUE }, (_, k): Is => {
    // Nobody pushes in. Each time one goes, all of them take one step.
    if (k > turn) { const at = to(LINE(k - turn + 1), LINE(k - turn), turn ? u - 0.25 * (k - turn) : 1), steps = turn > 0 && u > 0.25 * (k - turn) && u < 1 + 0.25 * (k - turn); return { at, yaw: facing(LINE(1), LINE(0)), anim: steps ? 'walk' : 'idle' }; }
    if (k === turn && u < FITS + 1) return { at: to(LINE(1), LINE(0), turn ? u : 1), yaw: facing(COUNTER, [481.4, 216.6]), anim: turn > 0 && u < 1 ? 'walk' : u > 2 ? 'operate' : 'idle' };
    const since = t - EACH * k - FITS - 1, side: P = [476.4, 216.8], a = far(COUNTER, side) / 1.2, b = far(side, ROW(k)) / 1.2;
    if (since < a) return { at: to(COUNTER, side, since / a), yaw: facing(COUNTER, side), anim: 'walk', holds: true };
    if (since < a + b) return { at: to(side, ROW(k), (since - a) / b), yaw: facing(side, ROW(k)), anim: 'walk', holds: true };
    return { at: ROW(k), yaw: facing(ROW(k), [462, 212]), anim: 'kneel', holds: true };
  });
}

// ---- Two in one kayak
export const KAYAK: P = [431.5, 149];
/** Somebody has given it a push: which way it goes then, and how fast. Straight, for the first time this evening. */
export const LANDS: P = [402.6, 129], GLIDES = 1.9;
/** Each paddles with all he has, and each the way he looks. So it turns. Both change sides at the same time, and it turns the other way. */
export function kayak(t: number, pushed = -1): { at: P; yaw: number; ends: boolean } {
  const turns = (s: number) => 9 * Math.sin(s * 0.16) + 0.8 * Math.sin(s * 0.9), drift = (s: number): P => [KAYAK[0] + 1.1 * Math.sin(s * 0.07), KAYAK[1] + 1.3 * Math.cos(s * 0.05)];
  if (pushed < 0) return { at: drift(t), yaw: turns(t), ends: false };
  const from = drift(t - pushed), long = far(from, LANDS), k = Math.min(1, (pushed * GLIDES) / long), was = turns(t - pushed), want = facing(from, LANDS), turn = Math.atan2(Math.sin(want - was), Math.cos(want - was));
  return { at: to(from, LANDS, k), yaw: was + turn * Math.min(1, pushed / 1.5), ends: k >= 1 };
}
/** Where it is `t` seconds after it began. `gone`: since the water began to go, which leaves them sitting where they are. Less than 0: not yet. */
export const afloat = (t: number, pushed: number, gone: number) => { const dry = Math.max(0, gone - 22); return kayak(Math.max(0, t - dry), pushed < 0 ? -1 : Math.max(0, pushed - dry)); };
/** One in the bow, one in the stern, back to back. */
export const crewOf = (boat: { at: P; yaw: number }): Is[] => [-0.62, 0.62].map((w, k) => ({ at: [boat.at[0] + w * Math.sin(boat.yaw), boat.at[1] + w * Math.cos(boat.yaw)], yaw: boat.yaw + (k ? Math.PI : 0), anim: 'kneel', swims: true }));

/** All of them as they come in the army, after the others of the lake. */
export const EDGE = 4 + QUEUE + 2;
export const men = (k: number): P => [...vests(0), ...queue(0), ...crewOf(kayak(0))][k].at;
/** Height of the ground at the three places, to a hand's breadth. The stage knows no ground. */
export const GROUND = {
  vests: ([x, z]: P) => -40.9 + (x - 494) * 0.075 + (z - 150) * 0.04,
  queue: ([, z]: P) => -38.2 + Math.max(0, z - 219.5) * 0.075,
  kayak: ([x]: P) => (x > 420 ? -43 : x > 412 ? -41.7 + (420 - x) * 0.19 : -40.2 + (412 - x) * 0.055),
};
