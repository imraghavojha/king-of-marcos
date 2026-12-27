import type { Block, CourseDef, Key, Piece } from '../../../src/shared/course.ts';
import { toLocal, toWorld } from '../../../src/shared/course.ts';
import { newMotion } from '../../../src/shared/movement.ts';
import { start as onLine } from '../../../src/shared/stunts.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import type { Big, BigStep, MissionContext, Spot } from '../../../src/sim/mission.ts';
import { inside } from '../../../src/sim/region.ts';
import { exit } from '../../../src/sim/vehicles.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { HOLDS, jumpers, type Jump } from './jumpers.ts';

// The big moment: the car park at the student centre, four storeys. The thieves know the way in, and they do not know that it only leads up.
// You are on the bed of your own truck. What they drive over falls in behind them, storey by storey, and from the top there is one way down.
// After the convoy in Uncharted 4 (somebody else drives, your hands are free) and the car parks of every film with a car in it.
//
// The ramps lie one above the other. On each storey the ramp goes up the middle, and beside it one comes back to the foot of the next. So
// all of it is measured from the foot of the ramps: `u` metres up along them, `v` metres to the right of them, `y` metres of the world.
type C = MissionContext;
export const STOREYS = [14.05, 17.67, 21.29, 24.91];
const FOOT = [-614.23, -25.24] as const, UP = [-0.7037, -0.7105] as const, YAW = 0.7806, LONG = 38, HOUSE = 51;
/** The way somebody looks who looks up the ramps. */
export const HOUSE_YAW = YAW;
export const uv = (u: number, v: number, y: number): Vec3 => [FOOT[0] + UP[0] * u - UP[1] * v, y, FOOT[1] + UP[1] * u + UP[0] * v];

// ---- The way of the truck ----
type Stop = [u: number, v: number, y: number, fast: number, name?: string];
/** Metres a second round the pillars. */
export const PACE = 9.5;
const [Y0, Y1, Y2, Y3] = STOREYS;
/** Between the pillars, which stand in two rows 4.3 m from the middle. Worked out against the building: more than a metre free on every side. */
const back = (y: number, n: number): Stop[] => [[41.2, -0.6, y, PACE], [41.4, -2.8, y, PACE], [39.6, -5.2, y, PACE], [35, -7.2, y, PACE, 'lane' + n], [20.9, -7.2, y, PACE + 1], [9.5, -7.2, y, PACE], [1, -7.6, y, PACE, 'end' + n], [-5, -8, y, PACE], [-7.8, -6, y, PACE], [-7.9, -3, y, PACE], [-6, -0.6, y, PACE], [-3, 0, y, PACE]];
/** Where it goes over, along and to the right. Straight ahead there are trees and a house: he sees them, pulls over to the left, and comes down on the open ground beside them. From there nothing stands before the house he has come from. */
const LIP = 67, EDGE = -4.5, AIM = [0.825, -0.565] as const;
const STOPS: Stop[] = [
  [18, 37.5, 13.35, 13, 'in'], [8, 36, 13.4, 13], [0, 33.5, 13.6, 12], [-5, 29, 13.55, 11], [-6.4, 24, 13.6, 11], [-6.4, 20, 13.75, 10], [-6.5, 17, 14.03, 10], [-7.6, 9, Y0, 8], [-7.7, 4, Y0, 8], [-5.8, 0.8, Y0, 8], [-3, 0, Y0, PACE],
  [0, 0, Y0, PACE, 'foot0'], [LONG, 0, Y1, PACE, 'crest0'], ...back(Y1, 0),
  [0, 0, Y1, PACE, 'foot1'], [LONG, 0, Y2, PACE, 'crest1'], ...back(Y2, 1),
  [0, 0, Y2, PACE, 'foot2'], [LONG, 0, Y3, 10.5, 'crest2'], [45, 1.5, Y3, 13], [52, 2.6, Y3, 16], [58, 0.8, Y3, 17], [LIP, EDGE, Y3, 18, 'lip'],
];
interface Point { at: Vec3; fast: number; name?: string }
/** A point about every two metres. Corners cut twice: a truck has no hinges. */
function points(stops: Stop[]): Point[] {
  let line = stops.map(([u, v, y, fast, name]): Point => ({ at: uv(u, v, y), fast, ...(name && { name }) }));
  const mix = (a: Point, b: Point, k: number): Point => ({ at: a.at.map((n, i) => n + (b.at[i] - n) * k) as Vec3, fast: a.fast + (b.fast - a.fast) * k });
  for (let n = 0; n < 2; n++) line = [line[0], ...line.flatMap((p, i) => { const q = line[i + 1]; return q ? [{ ...mix(p, q, 0.25), ...(p.name && { name: p.name }) }, mix(p, q, 0.75)] : [p]; })];
  const out = [line[0]];
  let left = 2, name: string | undefined;
  for (let i = 1; i < line.length; i++) {
    let from = line[i - 1];
    name ??= line[i].name;
    for (;;) {
      const d = Math.hypot(...line[i].at.map((v, j) => v - from.at[j]));
      if (d < left) { left -= d; break; }
      from = { ...mix(from, line[i], left / d), ...(name && { name }) };
      name = undefined;
      out.push(from);
      left = 2;
    }
  }
  return out;
}
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Second of the ride at which it is at a named place. */
export const at: Record<string, number> = {};
const FAST = 18, KICK = 3, G = 9.81, GROUND = 9.97;
/** The ground it slides over, every two metres from where it comes down. After eight there is a kerb. */
const LAWN = [9.97, 10.03, 10.1, 10.2, 10.46, 10.5, 10.53, 10.55, 10.66];
const lawn = (d: number) => { const i = Math.min(LAWN.length - 2, Math.floor(d / 2)); return LAWN[i] + (LAWN[i + 1] - LAWN[i]) * Math.min(1, d / 2 - i); };
/** How far its tail comes round in the end. */
const ROUNDS = -1.3;
/** Up to the edge as a driver drives. Then nobody does. */
function drive(): { from: Vec3; keys: Key[] } {
  const way = points(STOPS), from = way[0].at, keys: Key[] = [], flat = (a: Vec3, b: Vec3) => Math.hypot(b[0] - a[0], b[2] - a[2]);
  const turns = way.map((_, i) => { const a = way[Math.max(0, i - 1)].at, b = way[Math.min(way.length - 1, i + 1)].at; return Math.atan2(a[0] - b[0], a[2] - b[2]); });
  // Slower in a corner, and slowing down before it.
  const fast = way.map((p, i) => p.fast * (1 - Math.min(0.42, Math.abs(wrap(turns[i] - turns[Math.max(0, i - 1)])) * 1.3)));
  for (let i = way.length - 2; i >= 0; i--) fast[i] = Math.min(fast[i], Math.sqrt(fast[i + 1] ** 2 + 2 * 5 * 2));
  for (let i = 1; i < way.length; i++) fast[i] = Math.min(fast[i], Math.sqrt(fast[i - 1] ** 2 + 2 * 5.5 * 2));
  // They have stopped in front of it for a moment.
  fast[0] = 2.5;
  for (let i = 1; i < way.length; i++) fast[i] = Math.min(fast[i], Math.sqrt(fast[i - 1] ** 2 + 2 * 5 * 2));
  let yaw = turns[0], t = 0;
  way.forEach((p, i) => {
    const a = way[Math.max(0, i - 1)].at, b = way[Math.min(way.length - 1, i + 1)].at, turn = wrap(turns[i] - yaw);
    yaw += i ? turn : 0;
    if (i) t += Math.hypot(...p.at.map((v, j) => v - way[i - 1].at[j])) / ((fast[i] + fast[i - 1]) / 2);
    if (p.name) at[p.name] = t;
    keys.push({ t: +t.toFixed(3), move: p.at.map((v, j) => v - from[j]) as Vec3, turn: [yaw, Math.atan2(b[1] - a[1], flat(a, b) || 1), -Math.max(-0.05, Math.min(0.05, turn * 0.25))], ease: 'linear' });
  });
  const go = (time: number, u: number, v: number, y: number, tip: number, roll = 0, swing = 0) => { const q = uv(u, v, y); keys.push({ t: +(t + time).toFixed(3), move: q.map((n, j) => n - from[j]) as Vec3, turn: [yaw + swing, tip, roll], ease: 'linear' }); };
  // Fifteen metres down. The nose comes up on what is left of the wall, and then it is heavier than the rest.
  const FALLS = (KICK + Math.sqrt(KICK * KICK + 2 * G * (Y3 - GROUND))) / G, on = (d: number): [number, number] => [LIP + AIM[0] * d, EDGE + AIM[1] * d];
  for (let s = 0.1; s < FALLS; s += 0.1) go(s, ...on(FAST * s), Y3 + KICK * s - (G / 2) * s * s, 0.17 * Math.sin(Math.min(1, s / 0.5) * 1.57) - 0.42 * Math.max(0, s - 0.45) / (FALLS - 0.45), 0.09 * Math.sin((s / FALLS) * 3.14));
  go(FALLS, ...on(FAST * FALLS), GROUND, -0.2);
  at.lands = t + FALLS;
  // It bounces, and goes on sliding with its tail coming round, until it stands across. Whoever is on the bed has the car park before him then,
  // over the side and not over the roof of the cab.
  const STOPS_IN = 2.7, far = 13;
  for (let s = 0.1; s <= STOPS_IN + 0.01; s += 0.1) {
    const k = s / STOPS_IN, hop = s < 0.6 ? 0.42 * Math.sin((s / 0.6) * 3.14) : s < 0.9 ? 0.1 * Math.sin(((s - 0.6) / 0.3) * 3.14) : 0;
    go(FALLS + s, ...on(FAST * FALLS + far * k * (2 - k)), lawn(far * k * (2 - k)) + hop, s < 0.6 ? -0.2 + 0.34 * (s / 0.6) : 0.14 * Math.cos((s - 0.6) * 7) * Math.exp(-(s - 0.6) * 2.4), 0.05 * Math.sin(k * 3.14), ROUNDS * k * k * (3 - 2 * k));
  }
  at.stands = t + FALLS + STOPS_IN;
  return { from, keys };
}
export const RIDE = drive();

// ---- What one stands on, and what falls ----
/** Panels of the building between these metres. */
const box = (u0: number, u1: number, v0: number, v1: number, y0: number, y1: number) => ({ at: uv((u0 + u1) / 2, (v0 + v1) / 2, (y0 + y1) / 2), half: [Math.abs(v1 - v0) / 2, (y1 - y0) / 2, (u1 - u0) / 2] as Vec3, yaw: YAW });
/** A ramp hinges where it begins: its far end hangs by the bars for a moment, and then all of it lies one storey lower. */
const ramp = (n: number): Piece => ({
  id: 'ramp' + n, at: uv(2, 0, STOREYS[n] + 0.08), yaw: YAW, from: { building: HOUSE, boxes: [box(18, 20, -1, 1, STOREYS[n] + 1.2, STOREYS[n] + 2.2)] },
  blocks: [{ at: [0, 1.63, -17], half: [3.81, 0.1, 17.1], pitch: 0.105, look: 'none' }],
  keys: [{ t: 0.5, turn: [0, -0.012, 0.01], ease: 'fall' }, { t: 1.7, turn: [0, -0.02, 0.03] }, { t: 2.1, turn: [0, -0.035, -0.02], ease: 'fall' }, { t: 2.9, turn: [0, -0.04, -0.05] }, { t: 3.9, turn: [0, -0.108, 0], ease: 'slam' }],
  cues: [{ t: 0, what: 'crack', at: [0, 3.6, -33], energy: 0.7, dust: 0.25 }, { t: 0.9, what: 'creak', at: [0, 3, -28], energy: 0.7 }, { t: 2, what: 'crack', at: [2, 3, -30], energy: 0.8, dust: 0.3 }, { t: 3.6, what: 'hit', at: [0, 0.5, -26], energy: 1, dust: 0.3 }],
});
/**
 * The lane beside the ramp, in slabs. Each goes when the truck is just off it: whoever looks back over the tail sees the floor run after him.
 * It is the same way he was looking on the ramp, so nobody has to turn round for it. The second time it is the whole width of the house, and the deck
 * above comes down with it: daylight falls into the dust.
 */
const SLABS = [[37.6, 45.2], [30.2, 37.6], [22.8, 30.2], [15.4, 22.8]] as const;
const lane = (n: number): Piece[] => SLABS.map(([u0, u1], k) => ({
  id: `floor${n}${k}`, at: uv((u0 + u1) / 2, -8, STOREYS[n + 1] - 0.1), yaw: YAW, from: { building: HOUSE, boxes: [box(u0, u1, n ? -17 : -12.6, -3.8, STOREYS[n + 1] - 0.4, STOREYS[n + 1] + 0.1), ...(n ? [box(u0, u1, 3.8, 12.6, STOREYS[n + 1] - 0.4, STOREYS[n + 1] + 0.1)] : []), ...(n && k ? [box(u0, u1, -17, -3.8, Y3 - 0.4, Y3 + 0.1)] : [])] },
  blocks: [{ at: [0, 0, 0], half: [4.1, 0.1, 3.7], look: 'none' }, ...(n && k ? [{ at: [0, Y3 - Y2, 0] as Vec3, half: [4.1, 0.1, 3.7] as Vec3, look: 'none' as const }] : [])],
  keys: [{ t: 0.15, move: [0, -0.1, 0], turn: [0, 0.03, k % 2 ? 0.03 : -0.03], ease: 'fall' }, { t: 0.35, move: [0, -0.2, 0], turn: [0, 0.06, k % 2 ? 0.05 : -0.05] }, { t: 1.12, move: [0, -3.4, 0], turn: [0, 0.16, k % 2 ? 0.1 : -0.08], ease: 'fall' }, { t: 1.4, move: [0, -3.45, 0], turn: [0, 0.1, k % 2 ? 0.06 : -0.05], ease: 'stop' }],
  cues: [{ t: 0, what: 'crack', at: [0, 0, 3], energy: 0.7, dust: 0.35 }, { t: 1.1, what: 'hit', at: [0, 0.6, 0], energy: n ? 1 : 0.85, dust: n ? 0.6 : 0.5 }],
}));
/** What was between them and the air: half of it to each side of the truck. It flies as far as anything flies that a truck has thrown, and lies where it falls. */
const parapet = (id: string, v: number, side: -1 | 1): Piece => {
  const T = 1.95, keys: Key[] = [];
  for (let t = 0.13; t < T + 0.01; t += 0.13) { const along = (side < 0 ? 13.5 : 11.5) * t, out = side * 3.4 * t; keys.push({ t: +t.toFixed(2), move: [AIM[1] * along + AIM[0] * out, 2.6 * t - (G / 2) * t * t, -(AIM[0] * along - AIM[1] * out)], turn: [side * -0.5 * t, -(side < 0 ? 2.45 : 3.25) * t, side * 0.5 * t], ease: 'linear' }); }
  const end = keys[keys.length - 1];
  keys.push({ t: end.t + 0.35, move: [end.move![0] + side * 0.4, 10.2 - Y3, end.move![2] - 2.2], turn: [end.turn![0], side < 0 ? -4.71 : -7.85, 0], ease: 'stop' });
  return { id, at: uv(66.3, v, Y3 + 0.34), yaw: YAW, from: { building: HOUSE, boxes: [box(65.9, 66.7, v - 0.3, v + 0.3, Y3 + 0.1, Y3 + 0.7)] }, blocks: [], keys, cues: [{ t: 0, what: 'break', at: [side * -1.6, 0, 0], energy: 0.9, dust: 0.4 }, { t: end.t, what: 'hit', energy: 0.7, dust: 0.35 }] };
};
/** Second of the ride at which the truck is off slab k by a good length. */
const passed = (n: number, k: number) => { const a = at['lane' + n], b = at['end' + n]; return a + ((35 - SLABS[k][0]) / 34) * (b - a) + (n ? 0.45 : 0.3); };
// ---- The corner they went over
/**
 * It has stood without its ramps for as long as it could. Not one lump: each deck is two halves that break in the middle, over its own pillars, with its
 * own wall in front, and each goes when the one above has struck it. So one sees what happens: a crack, a sag, the roof folds, and then storey after
 * storey from the top. All of them start in the same tick, and every number is a second after that.
 */
const NEAR = 44.6, FRONT = 67.4, SIDE = -20.4, MIDDLE = -7.7, TOWER = 3.8, STOREY = Y1 - Y0;
/** By deck, from the top: how far its middle has come down, and then its outer ends, which the pillars hold a little longer. Seconds and metres. */
type Way = [t: number, metres: number][];
const DECKS: { y: number; middle: Way; ends: Way }[] = [
  { y: Y3, middle: [[0.5, 0.5], [1.05, 0.72], [1.78, 3.3], [1.9, 3.4], [2.5, 6.6], [2.62, 6.72], [3.2, 9.7], [3.5, 9.75]], ends: [[1.5, 0], [2.08, 3.15], [2.24, 3.25], [2.86, 6.35], [3, 6.45], [3.62, 9], [3.9, 9.1]] },
  { y: Y2, middle: [[0.5, 0.12], [1.76, 0.2], [1.9, 0.35], [2.5, 3.3], [2.62, 3.42], [3.2, 6.4], [3.5, 6.45]], ends: [[2.14, 0], [2.24, 0.12], [2.86, 3.1], [3, 3.2], [3.62, 5.85], [3.9, 5.95]] },
  { y: Y1, middle: [[2.48, 0], [2.62, 0.18], [3.2, 3.22], [3.5, 3.25]], ends: [[2.9, 0], [3, 0.1], [3.62, 2.6], [3.9, 2.7]] },
];
/** When a deck strikes the next one, with its middle and with its ends. */
const STRIKES = [{ middle: 1.78, ends: 2.08 }, { middle: 2.5, ends: 2.86 }, { middle: 3.2, ends: 3.62 }];
const down = (way: Way, t: number) => { let [t0, m0] = [0, 0]; for (const [t1, m1] of way) { if (t <= t1) { const k = Math.max(0, (t - t0) / (t1 - t0)); return m0 + (m1 - m0) * (m1 - m0 > 1 ? k * k : k * k * (3 - 2 * k)); } [t0, m0] = [t1, m1]; } return m0; };
/** Metres a deck has come down at one place across the house. */
const sunk = (n: number, v: number, t: number) => { const { middle, ends } = DECKS[n], k = Math.min(1, v < MIDDLE ? (MIDDLE - v) / (MIDDLE - SIDE) : (v - MIDDLE) / (TOWER - MIDDLE)); return down(middle, t) * (1 - k) + down(ends, t) * k; };
const EVERY = 1 / 15, OVER = 3.95;
const frames = (key: (t: number) => Omit<Key, 't' | 'ease'>, from = 0): Key[] => { const out: Key[] = []; for (let t = from + EVERY; t < OVER + 0.01; t += EVERY) out.push({ t: +t.toFixed(3), ease: 'linear', ...key(t) }); return out; };
const slab = (y: number, v0: number, v1: number) => ({ building: HOUSE, boxes: [box(NEAR, FRONT, v0, v1, y - 0.6, y + 1.6)] });
const LONGS = (FRONT - NEAR) / 2, MID = (FRONT + NEAR) / 2;
const halfDeck = (n: number, side: -1 | 1): Piece => {
  const { y, middle, ends } = DECKS[n], edge = side < 0 ? SIDE : TOWER, wide = Math.abs(MIDDLE - edge), late = side < 0 ? 0 : 0.07;
  return {
    id: `deck${3 - n}${side < 0 ? 'a' : 'b'}`, at: uv(MID, edge, y), yaw: YAW, from: slab(y, side < 0 ? SIDE - 0.4 : MIDDLE, side < 0 ? MIDDLE : TOWER - 0.05),
    blocks: [{ at: [(-side * wide) / 2, -0.1, 0], half: [wide / 2, 0.1, LONGS], look: 'none' }],
    keys: frames((s) => {
      const t = Math.max(0, s - late), low = down(ends, t), fold = Math.asin(Math.max(-0.6, Math.min(0.6, (down(middle, t) - low) / wide))), out = Math.max(0, t - 2.2) / 1.75, slides = [2.4, 0.9, 0.2][n] * out * out;
      // Down at the front as well, and the roof slides forward over what lies there already.
      return { move: [side * -0.5 * out * (n === 1 ? 1 : 0.3), -low, -slides], turn: [side * (0.015 + 0.02 * n) * out, -[0.1, 0.05, 0.02][n] * out, side * fold] };
    }),
    // No dust of its own: what is pressed out between two decks comes from `blows`, and first one has to see them break.
    cues: n === 0
      ? side < 0 ? [{ t: 0, what: 'crack', at: [wide, 0, -LONGS], energy: 0.9, dust: 0 }, { t: 0.55, what: 'creak', at: [wide, 0, -4], energy: 1, dust: 0 }, { t: 1.05, what: 'crack', at: [wide, 0, -LONGS], energy: 1, dust: 0 }] : [{ t: STRIKES[0].middle, what: 'crack', at: [-wide, 0, -6], energy: 1, dust: 0 }]
      : side < 0 ? [{ t: STRIKES[n].middle, what: 'crack', at: [wide, 0, -6], energy: 1, dust: 0 }] : [],
    // Where it has struck: first along its broken edge, then, when the pillars are gone, at its outer end.
    blows: [
      { t: STRIKES[n].middle, a: [-side * wide * 0.45, -0.9, -LONGS], b: [-side * wide, -0.5, -LONGS], out: [0, -1], force: 0.8 + 0.15 * n },
      ...(side < 0 ? [{ t: STRIKES[n].ends, a: [-0.4, -0.7, -LONGS + 1] as Vec3, b: [-0.4, -0.7, LONGS * 0.6] as Vec3, out: [-1, -0.2] as [number, number], force: 0.7 + 0.15 * n }] : []),
    ],
  };
};
/** The wall along the front of a deck. It has nothing to hold on to when the deck folds, and is thrown out over the road's side. */
const brow = (n: number): Piece => {
  const { y } = DECKS[n], T = STRIKES[n].middle - 0.02, far = [5.2, 4.2, 3][n], ground = [11.1, 10.9, 11][n] - y, keys: Key[] = frames((t) => ({ move: [0, -sunk(n, MIDDLE, Math.min(t, T)) * 0.55, 0], turn: [0, 0, 0] })).filter((k) => k.t < T);
  const from = keys[keys.length - 1].move![1], falls = (1.4 + Math.sqrt(1.4 * 1.4 + 2 * G * (from - ground))) / G;
  for (let s = EVERY; s < falls; s += EVERY) keys.push({ t: +(T + s).toFixed(3), move: [0.6 * s, from + 1.4 * s - (G / 2) * s * s, -far * s], turn: [0.12 * s, -2.1 * s, (n - 1) * 0.16 * s], ease: 'linear' });
  const last = keys[keys.length - 1];
  keys.push({ t: +(T + falls + 0.35).toFixed(3), move: [last.move![0], ground, last.move![2] - 1.1], turn: [last.turn![0], -Math.PI * Math.max(1, Math.round((2.1 * falls) / Math.PI)) + 0.12, last.turn![2]], ease: 'stop' });
  return { id: 'brow' + (3 - n), at: uv(66.3, -9.5, y + 0.34), yaw: YAW, from: { building: HOUSE, boxes: [box(65.9, 66.7, -15, 1, y - 0.2, y + 1.2)] }, blocks: [], keys, cues: [{ t: +(T + falls).toFixed(2), what: 'crack', energy: 0.8, dust: 0.15 }] };
};
/** Pillars go over as a row, and the lower end stays on the deck they stand on. */
const pillars = (n: number, outer: boolean): Piece => {
  const { y } = DECKS[n], v = outer ? -19.9 : -4.3, T = outer ? STRIKES[n].ends - 0.55 : STRIKES[n].middle - 0.62, LASTS = 0.6;
  return {
    id: `row${3 - n}${outer ? 'a' : 'b'}`, at: uv(56, v, y - STOREY + 0.05), yaw: YAW, from: { building: HOUSE, boxes: [box(NEAR, FRONT, v - 0.6, v + 0.6, y - STOREY + 0.8, y - 0.8)] }, blocks: [],
    keys: frames((t) => { const k = Math.max(0, Math.min(1, (t - T) / LASTS)); return { move: [0, n < 2 ? -sunk(n + 1, v, t) : 0, 0], turn: [0, 0, (outer ? 1.5 : 1.42) * k * k] }; }),
  };
};
const ruin: Piece[] = [
  ...[0, 1, 2].map(brow), ...[0, 1, 2].flatMap((n) => [halfDeck(n, -1), halfDeck(n, 1)]), ...[0, 1, 2].flatMap((n) => [pillars(n, true), pillars(n, false)]),
  {
    // The last of it reaches the ground, and only then the cloud climbs. It runs over the lawn and the road as far as him.
    id: 'cloud', late: true, at: uv(69, -8, 10.4), yaw: YAW, blocks: [], keys: [{ t: 3.2, move: [0, 0, 0] }], cues: [{ t: 3.2, what: 'hit', at: [0, 1, 0], energy: 1, dust: 0 }, { t: 3.62, what: 'hit', at: [-8, 1, 2], energy: 1, dust: 0 }],
    fronts: [{ t: 3.25, at: [0, 0, 0], far: 52, speed: 15, high: 6, push: 0, tongues: true }],
  },
];
const metal = (at: Vec3, half: Vec3): Block => ({ at, half, look: 'none', surface: 'metal' });
const hold = (at: Vec3, half: Vec3): Block => ({ ...metal(at, half), holds: true });
/** Where they stand: right, up and back from the middle of the truck. */
const PLACES: Vec3[] = [[-0.35, 0.73, 2.2], [0.45, 0.73, 2.45], [-0.3, 0.73, 1.75], [0.3, 0.73, 1.75]];
const STAND: Spot[] = PLACES.map((p) => ({ on: 'bed', at: p }));
export const garage: CourseDef = {
  pieces: [
    // Not there before they start: an invisible bed would stand in front of the garage, and they would drive into it.
    { id: 'truck', late: true, vehicle: 'ride', aboard: 'seats', at: RIDE.from, blocks: [], keys: RIDE.keys, cues: [{ t: at.lands, what: 'hit', at: [0, 0, -1], energy: 0.8, dust: 0.3 }, { t: at.lands + 0.6, what: 'hit', at: [0, 0, 1.5], energy: 0.5, dust: 0.25 }] },
    {
      // The bed one stands on. The truck itself is no floor once a piece has it. It has to be started as well, or soldiers are not carried.
      id: 'bed', on: 'truck', late: true, at: [0, 0, 0], keys: [],
      blocks: [
        metal([0, 0.62, 1.75], [0.86, 0.1, 1.12]),
        // Boards, tailgate and the wall of the cab, as high and as wide as one sees them. One shoots over them at whoever rides beside it.
        ...[-0.92, 0.92].map((x) => metal([x, 0.825, 1.57], [0.06, 0.305, 1.41])), metal([0, 0.825, 2.93], [0.98, 0.305, 0.05]), metal([0, 1.1, 0.4], [0.9, 0.6, 0.24]),
        // Nobody climbs on to the roof of the cab: there is no floor there.
        hold([0, 2.4, 0.4], [0.9, 0.7, 0.24]),
      ],
    },
    ramp(0), ...lane(0), ramp(1), ...lane(1),
    parapet('wallL', -6.8, -1), parapet('wallR', -1.3, 1),
    ...ruin,
    {
      // While it drives nobody goes over the side by accident: over boards of half a metre everybody climbs without wanting to. They hold him and are
      // nothing to stand on. As thick as a step in one tick is long, with closed corners: in the first bend somebody went through thin ones.
      id: 'sides', on: 'truck', late: true, at: [0, 0, 0], keys: [],
      blocks: [...[-1.13, 1.13].map((x) => hold([x, 1.9, 1.75], [0.27, 1.2, 1.65])), hold([0, 1.9, 3.14], [1.4, 1.2, 0.27])],
    },
  ],
  lines: [
    { id: 'seats', kind: 'climb', on: 'truck', out: [0, 1], points: [[-0.4, 0.3, 0], [0.4, 0.3, 0], [0.4, 0.9, 1.2], [0, 0.9, 2.2]], speed: 1 },
    // Both hands on the truck. Nobody lets go of it in the air, and nobody gets anywhere on it. Open only up there: an open line catches
    // whoever takes half a step beside it, and with both hands on the truck nobody shoots.
    ...PLACES.map(([x, y, z], i) => ({ id: 'grip' + i, kind: 'climb' as const, on: 'truck', out: [0, 1] as [number, number], points: [[x, y - 0.3, z], [x, y + 0.3, z]] as Vec3[], speed: 0, shut: true as const })),
  ],
};

// ---- Its steps ----
const after = (from: string, to: string, more = 0) => +(at[to] - at[from] + more).toFixed(2);
/** What lies ahead or behind, in the world, as a box along its axes. */
const place = (u: number, v: number, y: number, half: Vec3): Pick<BigStep['matters'], 'at' | 'half'> => ({ at: uv(u, v, y), half });
const start = (piece: string, wait = 0) => ({ piece, do: 'start' as const, ...(wait > 0 && { in: +wait.toFixed(2) }) });
/** Seconds after the crest at which the truck has turned round and one looks back along the way it came. */
const ROUND = 1.5, /** And before the next ramp, when that is ahead. */ NEXT = [0.5, 1.9];
/** The storey behind them: the ramp first, then the lane, slab by slab. */
const storey = (n: number): BigStep => ({
  id: n ? 'second' : 'first', after: +(at['crest' + n] - at['foot' + n] + ROUND + (n ? NEXT[0] : 0.4)).toFixed(2), matters: { ...place(22, -6.5, STOREYS[n + 1] + 1.2, n ? [6, 1.8, 6] : [5, 1.5, 5]), pull: 0.95, wider: 7, back: -1.2, low: -0.15 },
  actions: [start('ramp' + n), ...SLABS.map((_, k) => start(`floor${n}${k}`, passed(n, k) - at['crest' + n] - ROUND))], stand: STAND,
});
/** The step to the next ramp, from the storey that is falling. */
const next = (n: number) => after('crest' + n, 'foot' + (n + 1), -ROUND - NEXT[n]);
/**
 * The corner of the house, where it stands and where it is missing afterwards. Not on the piece: that takes it down behind the wall in front of it.
 * The box is as wide as the corner from outside. A smaller one lies behind the corner's own walls, and for the lab they then stand in front of it.
 */
const CORNER = place(56, -8.3, 20.6, [16.5, 5.8, 16.5]);
/** From sixty metres a lens for faces shows it as a toy. */
const SEEN = { pull: 1, wider: -18, back: 0.4, low: 0.2 };
/** Ticks everybody has to have it in the picture before it goes. */
const LOOKS = 26;
/** Where it stood, for one more look from the road. */
export const GAP: Vec3 = uv(52, -6, 19);
const LEAPS = 0.6, DOWN = 1.2;
export const big: Big = {
  place: 'garage',
  late: STAND,
  steps: [
    { id: 'in', matters: { ...place(-3, 9, 17.4, [8, 3.4, 8]), pull: 0.95, wider: 6 }, actions: [start('truck'), start('bed'), start('sides'), { signal: 'garage/in' }], stand: STAND },
    { id: 'up', after: after('in', 'foot0', -0.1), matters: { ...place(34, 0, Y1 + 0.95, [3.6, 1.5, 3.6]), pull: 0.8 }, stand: STAND },
    storey(0),
    { id: 'higher', after: next(0), matters: { ...place(34, 0, Y2 + 0.95, [3.6, 1.5, 3.6]), pull: 0.8 }, stand: STAND },
    storey(1),
    { id: 'light', after: next(1), matters: { ...place(36, 0, Y3 + 1.5, [4, 2, 4]), pull: 0.8 }, stand: STAND },
    // The finish. They are on what matters, and it flies. What it has shaken loose is the look back.
    { id: 'leap', after: after('foot2', 'crest2', NEXT[1] + LEAPS), matters: { on: 'truck', at: [0, 1.3, -0.3], half: [1.1, 1.3, 2.7], pull: 0.9, wider: 9, back: 1.4, low: 0.55 }, actions: [{ signal: 'garage/leap' }, start('wallL', after('crest2', 'lip', -0.2 - LEAPS)), start('wallR', after('crest2', 'lip', -0.2 - LEAPS))], stand: STAND, men: 'busy' },
    // He stands, he turns round, and there it is, whole. It waits until he has had it before him for a moment.
    { id: 'behind', after: after('crest2', 'lands', DOWN - LEAPS), matters: { ...CORNER, ...SEEN }, stand: STAND, men: 'busy' },
    { id: 'falls', after: +(at.stands - at.lands - DOWN + 0.2).toFixed(2), when: (c) => (c.counters['garage/looks'] ?? 0) > LOOKS, atMost: 6, matters: { ...CORNER, ...SEEN }, actions: [{ signal: 'garage/falls' }, ...ruin.map((p) => start(p.id))], stand: STAND, men: 'busy' },
    // The cloud comes over the road, and over him.
    { id: 'look', after: 4.6, matters: { ...CORNER, at: uv(58, -9, 19.6), pull: 0.9, wider: 2, back: 0.6 }, actions: [{ signal: 'garage/over' }], stand: STAND, men: 'busy', lasts: 6.5 },
  ],
};

// ---- What keeps them on it ----
const line = (id: string) => garage.lines!.findIndex((l) => l.id === id);
const piece = (id: string) => garage.pieces!.findIndex((p) => p.id === id);
const order = (id: string) => big.steps.findIndex((s) => s.id === id);
/**
 * Who jumps, and when: always where one looks anyway, or one would shoot at him and miss what falls. While the floor goes behind them they come
 * over the tail, and when the next ramp is ahead on to the roof of the cab.
 */
export const JUMPS: Jump[] = [
  { t: at.foot0 + 0.6, side: 1, hold: HOLDS.right, lasts: 5.5 }, { t: at.end0 - 1.2, side: -1, hold: HOLDS.tail }, { t: at.end0 - 0.4, side: -1, hold: HOLDS.tail2, crew: 2 }, { t: at.foot1 + 0.3, side: 1, hold: HOLDS.roof, lasts: 5 },
  { t: at.end1 - 1.8, side: -1, hold: HOLDS.tail, lasts: 4 }, { t: at.end1 - 1, side: -1, hold: HOLDS.tail2, lasts: 4, crew: 3 }, { t: at.end1 + 3, side: -1, hold: HOLDS.roof, lasts: 5 }, { t: at.foot2 + 1, side: 1, hold: HOLDS.roof2, crew: 2 },
];
/** Somebody is between the boards. */
const onBed = ([x, y, z]: Vec3) => Math.abs(x) < 1.4 && z > 0.1 && z < 3.5 && y > 0.3 && y < 3.2;
function set(c: C, p: PlayerState, i: number) {
  const g = host(c);
  if (p.vehicle !== null) exit(g, p);
  delete p.stunt;
  p.position = toWorld(g.world.course!.pose(piece('bed'), c.tick), PLACES[i % 4]);
  p.velocity = [0, 0, 0];
  p.motion = newMotion();
  p.stance = 'stand';
  p.clock = c.tick;
  g.events.push({ type: 'brought', player: p.id, yaw: p.yaw });
}
/** Seconds of the ride, or -1. */
export const ridden = (c: C) => { const k = host(c).world.course!.state.starts[piece('truck')]; return k ? Math.max(0, c.tick - k) / 30 : -1; };
export function moment(c: C) {
  if (!c.big || c.big === 'over') return;
  const g = host(c), k = g.world.course!, t = ridden(c), pose = k.pose(piece('bed'), c.tick);
  if (t < 0.1) return;
  jumpers(c, JUMPS, at.lands);
  const air = t > at.lip - 1.1 && t < at.lands + 0.35;
  // Nobody climbs back into the seat, and the grips hold in the air only.
  if (!k.state.shut.includes('seats') && t > 1 && !c.players.some((p) => p.stunt?.on === line('seats'))) c.act({ course: 'seats', open: false });
  if (air === k.state.shut.includes('grip0')) PLACES.forEach((_, i) => c.act({ course: 'grip' + i, open: air }));
  c.players.forEach((p, i) => {
    if (!(p.health > 0) || p.stance === 'downed') return;
    const s = p.stunt, seat = s?.on === line('seats') && s.kind === 'climb', grips = s?.kind === 'climb' && s.on >= line('grip0');
    // The shared arrival waits until both ends are out of sight. Only those at
    // the garage as the truck leaves board here. After that, catch a rider slipping
    // over a board, never somebody on a different road, even during the leap.
    const local = toLocal(pose, p.position), [x, y, z] = local;
    const beside = Math.abs(x) < 2 && y > -0.5 && y < 4 && z > -1 && z < 4;
    if (!seat && !grips && !beside && !(t < 0.2 && inside(g.mission.areas.garage, ...p.position))) return;
    if (air) {
      if (grips) return;
      if (p.vehicle !== null) exit(g, p);
      p.motion = newMotion();
      p.velocity = [0, 0, 0];
      const on = line('grip' + (i % 4));
      onLine(p, k, 'climb', on, 0.3, k.line(on).out);
      p.stance = 'mantle';
      return;
    }
    if (grips) {
      delete p.stunt;
      p.velocity = [0, 0, 0];
      p.stance = 'stand';
      return;
    }
    // Out of the back window, whether he wants to or not: the man at the wheel has a boot.
    if (seat) {
      if (s!.t > 20) p.stunt = { ...s!, u: s!.u + 0.03 };
      return;
    }
    // Once it stands everybody goes where he likes. The boards hold nobody any more, see below.
    if (t < at.stands && !onBed(local)) set(c, p, i);
  });
  if (t >= at.stands && mark(c, 'garage/open')) c.act({ piece: 'sides', do: 'remove' });
  // Who sees it, standing on something that stands still.
  if (c.big === 'behind') {
    const all = c.players.filter((p) => p.health > 0 && p.stance !== 'downed'), sees = (p: PlayerState) => { const x = GAP[0] - p.position[0], z = GAP[2] - p.position[2]; return (-Math.sin(p.yaw) * x - Math.cos(p.yaw) * z) / Math.hypot(x, z) > 0.9; };
    c.counters['garage/looks'] = t > at.stands && all.length && all.every(sees) ? (c.counters['garage/looks'] ?? 0) + 1 : 0;
  }
  // Round the first corner whatever stood on top goes over the side.
  if (t > at.crest0 + 0.8 && mark(c, 'garage/spills')) c.act({ signal: 'truck/spills' });
  // Round a pillar on two wheels, twice, and not quite round it.
  [at.end0 + 1.6, at.end1 + 1.6].forEach((s, n) => { if (t > s && t < s + 1 && mark(c, 'garage/pillar' + n)) c.act({ signal: 'truck/scrapes' }); });
  if (t > at.lip - 0.15 && mark(c, 'garage/lip')) c.act({ signal: 'garage/lip' });
  if (since(c, 'garage/lip') > at.lands - at.lip && mark(c, 'garage/lands')) c.act({ signal: 'garage/lands' });
}
