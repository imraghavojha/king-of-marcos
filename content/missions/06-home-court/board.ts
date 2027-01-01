import { toWorld, type Block, type CourseDef, type Key, type Piece } from '../../../src/shared/course.ts';
import type { CompiledBuilding } from '../../../src/shared/city.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { solid } from './solid.ts';
import { ways as climbs } from './ladder.ts';
import { BENCH, building, court, HALL, LINE, PART, row, WALK, WIDE } from './places.ts';

// Four tons of scoreboard on a hoist, the bridge beside it, and the stand it goes into. Hall metres, see places.ts.
// The hoist hangs from a truss that runs from west to east, straight over the tunnel their army comes through.

/** Seconds on its clock when the hall goes dark. */
export const CLOCK = 80;
/** Middle of the board as it hangs, and half its size. */
const REST = 10.47, HALF: Vec3 = [2.5, 1.95, 2.5], HOIST = 13.6;
/**
 * Seconds on the clock of the board, from the moment the brake goes. It comes down in jerks and sticks (level). Then two cables have to go: the one beside the bridge (snaps) and the
 * one behind it (tears). Whoever shoots one puts the clock forward to that second (cuts in fall.ts). If nobody does, the clock gets there by itself.
 * On the last two it hangs like a door, then they let go (drops), catch it (swings), and it runs along the truss into the stand.
 */
export const T = { level: 4.6, snaps: 14, tears: 23, drops: 25.4, swings: 26.3, runs: 27, hits: 28.9, lies: 30.1 };
/** The two cables one can shoot: in hall metres, where each is worn through, over the height of his head so that he does not hide it, how far beside it still hits it, and between which seconds it can be hit. */
export const CABLES: { id: string; at: Vec3; radius: number; from: number; goes: number }[] = [
  { id: 'cable/near', at: [-2.3, 13, 2.3], radius: 0.8, from: T.level + 1.9, goes: T.snaps }, { id: 'cable/far', at: [-2.3, 12.6, -2.3], radius: 1, from: T.snaps + 1.7, goes: T.tears },
];
/** Seconds each of the two holds on beyond that while somebody stands up there who could shoot it. It tore before the blind player had found it, and was nobody's deed. Then it gives way by itself: nobody is stuck up there. */
export const HOLDS = 15;
/** Where it ends up: across the mouth of the tunnel, leaning against the first rows. */
export const boardAt: Vec3 = court(-11.4, 0, 0.5);
const END: Vec3 = [-11.4, 2.72, 1.4];
/** How it lies there: its nose up on the rows, askew, its tail on the floor. */
const LIES = { roll: -0.3, pitch: 0.13 };

/**
 * Before it drops it comes down in jerks, never like a lift: the brake slips and catches, and each time another corner is left behind. When it begins, how
 * long it falls, how far, and by how much it leans more than before. Together 1.5 m by T.level: the bridge beside it counts on that.
 */
const SLIPS: [at: number, lasts: number, metres: number, roll: number, pitch: number][] = [
  [0.05, 0.28, 0.5, 0.045, 0], [1.6, 0.25, 0.4, -0.02, -0.05], [T.level - 0.32, 0.32, 0.6, 0.05, 0.03],
  // The first cable goes, and the corner over the way in hangs a metre lower than the others.
  [T.snaps, 0.3, 0.45, 0.13, 0.12],
];
/** How far it tips when the second goes, metres its middle comes down with that, and how long it takes. */
const TIPS = { roll: 0.5, down: 0.95, east: 0.7, lasts: 0.62 };
/** 0 to 1, a little beyond it, and back: something heavy that is caught. */
const caught = (s: number, lasts: number, soft = 1.5, quick = 5) => (s <= 0 ? 0 : s < lasts ? (s / lasts) ** 2 : 1 + 0.16 * Math.exp(-(s - lasts) * soft) * Math.sin((s - lasts) * quick));
/** Begins and ends without a jolt. */
const soft = (u: number) => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); };
/** Middle of the board, and how far it leans, as somebody would see it on a rope. */
function hangs(t: number): { at: Vec3; roll: number; pitch: number } {
  if (t <= T.drops) {
    const p = { at: [0, REST, 0] as Vec3, roll: 0, pitch: 0 };
    for (const [at, lasts, metres, roll, pitch] of SLIPS) {
      if (t <= at) break;
      // It falls freely, stops dead, and shudders for two seconds on what still holds it.
      const u = Math.min(1, (t - at) / lasts), since = t - at - lasts, rings = since > 0 ? Math.exp(-since * 1.5) : 0, swing = since > 0 ? Math.exp(-since * 0.7) * Math.sin(since * 4.6) : 0;
      p.at[1] += -metres * u * u + 0.09 * metres * rings * Math.sin(since * 17);
      p.roll += roll * u * u + roll * 0.55 * swing;
      p.pitch += pitch * u * u + pitch * 0.55 * swing;
      p.at[0] -= roll * 1.6 * swing;
      p.at[2] += pitch * 1.6 * swing;
    }
    // Both cables on this side are gone. It turns round the two that hold, and hangs from them like a door.
    const k = caught(t - T.tears, TIPS.lasts);
    p.roll += TIPS.roll * k; p.pitch *= 1 - 0.8 * Math.min(1, k); p.at[0] += TIPS.east * k; p.at[1] -= TIPS.down * k;
    return p;
  }
  const last = hangs(T.drops), y0 = last.at[1];
  if (t < T.swings) { const u = (t - T.drops) / (T.swings - T.drops); return { at: [last.at[0] - 0.5 * u * u, y0 - FALLS * u * u, last.at[2] * (1 - u)], roll: last.roll + 0.05 * Math.sin(u * 3), pitch: last.pitch * (1 - u) }; }
  // Caught. The jerk throws it nearly level, it swings out towards the seats, and does not stop.
  const after = t - T.swings, x0 = last.at[0] - 0.5, long = HOIST - (y0 - FALLS) - HALF[1], angle = -0.33 * soft(after / 1.4) * Math.sin(Math.min(1.571, 0.98 * after + 0.35)), run = Math.max(0, Math.min(1, (t - T.runs) / (T.hits - T.runs)));
  const level = 1 - Math.min(1, after / 0.42) ** 0.6, wobble = Math.exp(-after * 0.85) * Math.sin(after * 6);
  if (t <= T.hits) {
    const x = long * Math.sin(angle) + x0 * Math.exp(-after * 0.8), y = HOIST - long * Math.cos(angle) - HALF[1] - 0.22 * Math.exp(-after * 2.2) * Math.sin(after * 12), k = run * run;
    return {
      at: [x + (END[0] + 0.9 - x) * k, y + (END[1] + 0.55 - y) * k * run, END[2] * k],
      roll: (last.roll * level + 0.03 - 0.17 * wobble + angle * 0.2) * (1 - run) + 0.24 * k, pitch: (0.07 * Math.exp(-after * 0.4) * Math.sin(after * 2.6) - 0.03) * (1 - run),
    };
  }
  // Its nose goes under, is thrown up by the rows, and the tail comes down on the floor.
  const u = Math.min(1, (t - T.hits) / (T.lies - T.hits)), up = Math.min(1, u / 0.42), down = Math.max(0, (u - 0.42) / 0.58);
  return { at: [END[0] + 0.9 * (1 - up) ** 2, END[1] + 0.55 * (1 - up) + 0.62 * Math.sin(up * Math.PI / 2) * (1 - down * down), END[2]], roll: 0.24 + (LIES.roll - 0.1 - 0.24) * Math.sin(up * Math.PI / 2) + 0.1 * down * down, pitch: LIES.pitch * u * u };
}
/**
 * A cable stretches before it holds, and rows fold before they stop four tons. So no speed changes from one moment to the next: around the catch and the blow the way is
 * the mean of what lies this many seconds before and after. 
 */
const GIVES: [at: number, seconds: number][] = [[T.swings, 0.18], [T.hits, 0.14]];
/** How far around them there is a key for every tick. */
const NEAR = 0.55;
function goes(t: number): { at: Vec3; roll: number; pitch: number } {
  const [at, most] = GIVES.find(([at]) => Math.abs(t - at) < NEAR) ?? [0, 0], w = most * soft((NEAR - Math.abs(t - at)) / (NEAR - most));
  if (w < 0.01) return hangs(t);
  const sum = { at: [0, 0, 0] as Vec3, roll: 0, pitch: 0 }, n = 24;
  for (let i = 0; i < n; i++) { const h = hangs(t + w * ((2 * i + 1) / n - 1)); h.at.forEach((v, k) => { sum.at[k] += v / n; }); sum.roll += h.roll / n; sum.pitch += h.pitch / n; }
  return sum;
}
/** Metres it falls free. At the end of it the lowest corner is over the heads of those who have not run. */
const FALLS = 3.75;
/** From hall metres to the world, as a way from where it hangs. */
const from = (p: Vec3): Vec3 => { const a = court(...p), b = court(0, REST, 0); return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; };
const times = [...Array.from({ length: Math.round((T.lies - 0.1) / 0.1) }, (_, i) => (i + 1) / 10), ...SLIPS.flatMap(([at, lasts]) => [at, at + lasts / 2, at + lasts, at + lasts + 0.05]).map((t) => Math.round(t * 30) / 30), T.tears, T.drops, ...GIVES.flatMap(([at]) => Array.from({ length: 2 * Math.round(NEAR * 30) + 1 }, (_, i) => at - NEAR + i / 30)), T.hits + 0.42 * (T.lies - T.hits)].filter((t, i, all) => all.indexOf(t) === i).sort((a, b) => a - b);
/** The rail of the walkway on its lid. Nobody goes there any more. */
const RAILS = [0.5, 1.05];
/** Drawn up to the hip. The lens hangs outside a walkway this narrow, and whatever is higher runs across his chest and face: that is there for hands and feet alone. */
const rung = (h: number) => ({ surface: 'metal' as const, look: h < 1.2 ? 'pipe' as const : 'none' as const });
const board: Piece = {
  // The walkway and what lies on it are there from the beginning, and not only from the moment it slips.
  // Gentle: whom it runs into is thrown and hurt by fall.ts.
  id: 'board', at: court(0, REST, 0), yaw: HALL, stands: true, gentle: true,
  from: { building, boxes: [{ at: court(0, REST, 0), half: [2.7, 2.2, 2.7], yaw: HALL }] },
  blocks: [
    { at: [0, 0, 0], half: HALF, surface: 'metal', look: 'none' },
    // Its own lid is black sheet, and the men who change the lamps have laid a walkway over it.
    { at: [0, 1.965, 0], half: [2.5, 0.015, 2.5], surface: 'metal', look: 'plate' },
    // The rail for the men who change the lamps. On the side towards the bridge there is a step to stand on, and a kerb.
    { at: [0, 1.93, 2.75], half: [2.5, 0.05, 0.27], surface: 'metal', look: 'plate' }, { at: [0, 2.2, 3], half: [2.5, 0.25, 0.03], surface: 'metal', look: 'guard' },
    ...[-1, 1].flatMap((x) => RAILS.map((y): Block => ({ at: [x * 2.45, 1.95 + y, 2.75], half: [0.03, 0.03, 0.27], ...rung(y) }))),
    ...RAILS.flatMap((y): Block[] => [...[-1, 1].map((x): Block => ({ at: [x * 2.45, 1.95 + y, 0], half: [0.03, 0.03, 2.45], ...rung(y) })), { at: [0, 1.95 + y, -2.45], half: [2.45, 0.03, 0.03], ...rung(y) }]),
    ...[[1, -1], [1, 1], [0, -1], [-1, -1], [-1, 1]].map(([x, z]): Block => ({ at: [x * 2.45, 2.49, z * 2.45], half: [0.035, 0.54, 0.035], ...rung(0) })),
  ],
  keys: [...times, T.lies].map((t): Key => { const h = goes(t); return { t, move: from(h.at), turn: [0, h.pitch, h.roll], ease: 'linear' }; }),
  // What they had left up there: when the board tips it goes over the rim, one thing after another, onto those below.
  loose: [
    { model: 'ball', at: [1.4, 1.98, -1.2], half: [0.07, 0.07, 0.07], grip: 0.05 }, { model: 'ball', at: [1.7, 1.98, -0.8], half: [0.07, 0.07, 0.07], grip: 0.06 }, { model: 'folder', at: [-1.5, 1.98, -1.6], half: [0.12, 0.02, 0.16], grip: 0.1 }, { model: 'mug', at: [-1.2, 1.98, -1.9], half: [0.05, 0.05, 0.05], grip: 0.12 },
    { model: 'crate', at: [1.9, 1.98, -2.14], half: [0.3, 0.25, 0.3], yaw: 0.15, grip: 0.7 }, { model: 'spool', at: [0.5, 1.98, -2.14], half: [0.25, 0.25, 0.25], grip: 0.68 },
  ],
  cues: [
    { t: 0, what: 'crack', at: [0, 2, 0], energy: 0.6 }, { t: 0.33, what: 'crack', at: [-2.4, 2, 0], energy: 0.6 }, { t: 1.85, what: 'crack', at: [0, 2, -2.4], energy: 0.7 }, { t: 2.8, what: 'creak', at: [0, 2, 0], energy: 0.8 }, { t: T.level, what: 'hit', at: [0, 2, 0], energy: 0.5 }, { t: 5.2, what: 'creak', at: [2, 2, 2], energy: 1 },
    { t: T.snaps, what: 'crack', at: [-2.4, 2, 2.4], energy: 1 }, { t: T.snaps + 0.3, what: 'hit', at: [-2.4, 2, 2.4], energy: 0.45 }, { t: T.snaps + 1.2, what: 'creak', at: [-2, 2, 0], energy: 0.9 },
    { t: T.tears, what: 'crack', at: [-2.4, 2, -2.4], energy: 1 }, { t: T.tears + TIPS.lasts, what: 'hit', at: [2.4, 2, 0], energy: 0.7, dust: 0.1 }, { t: T.tears + 1.4, what: 'creak', at: [2.4, 2, 0], energy: 1 },
    { t: T.drops, what: 'crack', at: [0, 2, 0], energy: 1 }, { t: T.swings, what: 'hit', at: [0, 2, 0], energy: 1, dust: 0.2 }, { t: T.runs - 0.1, what: 'creak', at: [0, 2, 0], energy: 1 },
    { t: T.runs, what: 'crack', at: [0, 2, 0], energy: 1 }, { t: T.hits, what: 'hit', at: [-2.4, -1, 0], energy: 1, dust: 0 },
    // For most of a second one sees what it does to the rows: seats, steel, sparks, and only small puffs where they tear. The dust comes after that, from below.
    ...[-2, 0, 2].map((z) => ({ t: T.hits + 0.03 + 0.03 * Math.abs(z), what: 'crack' as const, at: [-2.6, 1.7, z] as Vec3, energy: 1, dust: 0.12 })), { t: T.hits + 0.85, what: 'crack', at: [-1.8, -1.7, 0], energy: 0.3, dust: 0.4 }, { t: T.lies, what: 'hit', at: [2.4, -1.9, 0], energy: 1, dust: 0.3 },
  ],
  // Then it runs out over the court, and stays under the eyes of whoever stands in the rows (5.4 m): any higher and nothing but grey is seen of the crash.
  fronts: [{ t: T.hits + 0.9, at: [-1.6, -1.9, 0], far: 22, speed: 12, high: 2.4, push: 0 }],
};
// ---- The bridge under the roof
const plank = (x0: number, x1: number, y: number, more: Partial<Block> = {}): Block => ({ at: [(x0 + x1) / 2, y - 0.05, 0], half: [(x1 - x0) / 2, 0.05, WIDE], surface: 'metal', look: 'plate', ...more });
/** Bars up to above one's head: nobody who works up there climbs over them, and nobody who fights up there either. */
const BARS = [0.55, 1.1, 1.65, 2.2];
/** One side of it, and the hangers up to the roof. */
const rail = (x0: number, x1: number, y: number): Block[] => [
  ...BARS.map((h): Block => ({ at: [(x0 + x1) / 2, y + h, WIDE], half: [(x1 - x0) / 2, 0.025, 0.025], ...rung(h) })),
  { at: [x0 + 0.1, y + 1.5, WIDE], half: [0.03, 1.5, 0.03], surface: 'metal', look: 'pipe' },
];
/** The way there from either stand, and back. */
const ways = ([['wayWest', -1], ['wayEast', 1]] as const).map(([id, side]): Piece => {
  const x = (m: number) => side * m - side * 21.9, plate = (m0: number, m1: number): [number, number] => (side < 0 ? [x(m1), x(m0)] : [x(m0), x(m1)]);
  return {
    id, at: court(side * 21.9, WALK, LINE), yaw: HALL, keys: [],
    blocks: [plank(...plate(8.05, 21.9), 0), ...[plate(8.05, 21.9)].flatMap(([a, b]) => [...rail(a, b, 0), ...rail(a, b, 0).map((r): Block => ({ ...r, at: [r.at[0], r.at[1], -r.at[2]] }))])],
  };
});
// ---- What was built into the stands and never moves
type Fixed = { at: Vec3; half: Vec3; yaw: number };
const fixed = (x: number, y: number, z: number, half: Vec3): Fixed => ({ at: court(x, y, z), half, yaw: HALL });
/** Along the ends of the stands and beside the tunnels, on both sides: from this far out up to the wall. */
export const FENCES = [{ from: 12, z: -15.35 }, { from: 12, z: 15.45 }, { from: 18.6, z: -0.95 }, { from: 18.6, z: 1.75 }];
/** A low wall that climbs with the rows. */
const fence = (side: number, from: number, z: number): Fixed[] => {
  const n = Math.round((26.3 - from) / 1.6), d = (26.3 - from) / n;
  return Array.from({ length: n }, (_, i) => fixed(side * (from + d * (i + 0.5)), row(from + d * (i + 0.5)) - 0.1, z, [d / 2, 0.75, 0.04]));
};
/** Rails where the model has none: behind the top row it goes down eight metres. The stage puts a railing in the same places. */
const guards: Fixed[] = [-1, 1].flatMap((side) => [
  ...[[-13, 6.4], [4.4, 7], [13.4, 2]].map(([z, half]) => fixed(side * 26.32, 7.6, z, [0.05, z === 4.4 ? 2.6 : 1.1, half])),
  ...FENCES.flatMap(({ from, z }) => fence(side, from, z)),
]);
/** Beside both aisles the model has a slit of five centimetres between two parts of the stand, all the way up. Whoever steps on it falls through. */
const SLITS = [-9.62, -7.385, 7.375, 9.615], SLOPE = Math.atan(0.523), LAPS = 18.3;
const strip = (side: number, z: number, from: number): Fixed & { pitch: number } => { const to = 26.35, x = (from + to) / 2; return { ...fixed(side * x, row(x) + 0.06, z, [0.05, 0.03, (to - from) / 2 / Math.cos(SLOPE)]), yaw: HALL + Math.PI / 2, pitch: -side * SLOPE }; };
const strips = [-1, 1].flatMap((side) => SLITS.map((z) => strip(side, z, side < 0 && z === 7.375 ? LAPS : 11.9)));
export const galleries: CompiledBuilding = (() => { const all = solid(30016, 'galleries', 'metal', [...guards, ...strips]); return { ...all, panels: all.panels.map((p, i) => ({ ...p, pitch: strips[i - guards.length]?.pitch ?? 0 })) }; })();
/** The slit beside the rows that push in. It is taken away when they do. */
const joint: Piece = { id: 'joint', at: court(-(11.9 + LAPS) / 2, row((11.9 + LAPS) / 2) + 0.09, 7.375), yaw: HALL, keys: [], blocks: [{ at: [0, 0, 0], half: [0.05, 0.03, (LAPS - 11.9) / 2 / Math.cos(SLOPE)], yaw: Math.PI / 2, pitch: SLOPE, surface: 'wood', look: 'wood' }] };
/** Eleven steps along the top row, from the head of the aisle to the bridge. The lowest fills the joint between two blocks of the stand: out of that the next one is too high for a foot. Small pieces of their own: whoever is not on them costs nothing. */
const stairs = ([['stairsWest', -1], ['stairsEast', 1]] as const).map(([id, side]): Piece => {
  const y = 7, z = 6.4, steel = { surface: 'metal' as const, look: 'plate' as const }, at = (h: number) => h - y;
  return {
    id, at: court(side * 25.68, y, z), yaw: HALL, keys: [],
    blocks: [
      // Solid below, so that nobody walks in under them.
      ...Array.from({ length: 11 }, (_, i): Block => { const half = (0.55 + i * 0.35) / 2; return { at: [0, half, 9.57 - i * 0.42 - z], half: [0.58, half, 0.22], ...steel }; }),
      { at: [-side * 1.58, at(WALK - 0.05), LINE - z], half: [2.2, 0.05, WIDE], ...steel }, { at: [0, at(WALK - 0.05), 4.9 - z], half: [0.58, 0.05, 0.3], ...steel },
      // The rail of the stairs and of the landing.
      ...[0, 1, 2, 3].map((i): Block => ({ at: [-side * 0.62, at(9.15 + i * 0.85), 8.6 - i * 1.05 - z], half: [0.03, 0.55, 0.5], surface: 'metal', look: 'guard' })),
      ...[1.1, 2].flatMap((h): Block[] => [{ at: [-side * 1.58, at(WALK + h), LINE - WIDE - z], half: [2.2, 0.03, 0.03], ...rung(h) }, { at: [-side * 2.18, at(WALK + h), LINE + WIDE - z], half: [1.55, 0.03, 0.03], ...rung(h) }]),
    ],
  };
});
/** What the bridge does when a cable goes: it hangs from the same truss. Seconds, and how far it leans towards the board. Whoever stands on it feels the floor go, and keeps his feet. */
const JOLTS: [at: number, lean: number, stays: number][] = [[0.05, 0.04, 0], [T.level, 0.05, 0.01], [T.snaps, 0.11, 0.03], [T.tears, 0.15, 0.05], [T.drops, -0.1, 0.03], [T.swings, 0.09, 0.045], [T.hits, -0.05, 0.045]];
/** Its middle part. It has the clock of the board. */
const span: Piece = {
  id: 'span', at: court(0, WALK, LINE), yaw: HALL, gentle: true,
  // On the side of the board the bars leave the height of his eyes free: from there he shoots.
  blocks: [plank(-8, 8, 0), ...BARS.map((h): Block => ({ at: [0, h, WIDE], half: [8, 0.025, 0.025], ...rung(h) })), ...[0.55, 1.1, 2.4].map((h): Block => ({ at: [0, h, -WIDE], half: [8, 0.025, 0.025], ...rung(h) }))],
  keys: JOLTS.flatMap(([at, lean, stays], i): Key[] => {
    const was = i ? JOLTS[i - 1][2] : 0, by = lean - was, next = JOLTS[i + 1]?.[0] ?? 99;
    return [{ t: at, turn: [0, -was, 0], ease: 'linear' }, { t: at + 0.13, turn: [0, -lean, 0.012 * Math.sign(by)], ease: 'slam' }, { t: at + 0.4, turn: [0, -(stays - 0.45 * (lean - stays)), 0], ease: 'smooth' }, { t: at + 0.68, turn: [0, -(stays + 0.2 * (lean - stays)), 0], ease: 'smooth' }, { t: Math.min(next - 0.05, at + 1), turn: [0, -stays, 0], ease: 'smooth' }].filter((k, n) => !n || k.t < next) as Key[];
  }),
  cues: [T.snaps, T.tears, T.swings].flatMap((t) => [{ t: t + 0.1, what: 'crack' as const, at: [-6, 2, 0] as Vec3, energy: 0.8 }, { t: t + 0.7, what: 'creak' as const, at: [3, 0, 0] as Vec3, energy: 0.8 }]),
};

// ---- The stand that closes
/** The lower rows on both sides of the tunnel. They push in under the upper ones, as before every game. */
export const DEEP = 6.2;
/** Seconds after what they stand on has begun to move: it creeps, then goes, and is shut. */
export const F = { goes: 2.6, shut: 6.4, opens: 1.3 };
const KERB = row(18.2) + 0.4;
// Two treads per row and a full landing before the fixed upper stand.
// Use the very same treads to place what is left of the seats on them.
const TREADS = 19, LANDING = 0.64, RUN = (18.2 - 11.75 - LANDING) / (TREADS - 1);
export function riser(i: number) {
  const depth = i === TREADS - 1 ? LANDING : RUN;
  return { depth, x: -11.75 - RUN * i - depth / 2, height: KERB * (i + 1) / TREADS };
}
const rows = (id: string, z0: number, z1: number): Piece[] => {
  const z = (z0 + z1) / 2;
  return [{
    // What they run in on. It is a piece of its own, because the blow shakes the rows loose at once and it goes only when those who lie on them are up. Nobody sees it.
    id: 'slide' + id, at: court(0, 0, z), yaw: HALL,
    blocks: [{ at: [-15, -1, 0], half: [0.05, 0.05, 0.05], surface: 'metal', look: 'none' }],
    keys: [{ t: F.goes, move: from([-0.28, REST, 0]), ease: 'linear' }, { t: F.shut, move: from([-DEEP + 0.12, REST, 0]), ease: 'fall' }],
    cues: [{ t: F.goes, what: 'creak', at: [-15, 1, 0], energy: 1 }, { t: F.shut, what: 'hit', at: [-15, 2, 0], energy: 1, dust: 0.45 }],
    // And out again, at whoever stands in front of it.
    then: { keys: [{ t: F.opens, move: [0, 0, 0], ease: 'fall' }], cues: [{ t: 0.1, what: 'creak', at: [-15, 1, 0], energy: 1 }, { t: F.opens, what: 'hit', at: [-15, 1, 0], energy: 1 }] },
  }, {
    id: 'rows' + id, on: 'slide' + id, at: [0, 0, 0],
    // On the landing side the shells fly off (strikes in 06-fall.ts).
    // Only the wooden treads are left to stand on.
    from: { building, ...(id === 'South' && { replace: true as const }), boxes: [{ at: court(-15.2, 1.8, z), half: [2.2, 1.7, (z1 - z0) / 2], yaw: HALL }] },
    blocks: Array.from({ length: TREADS }, (_, i): Block => {
      const { x, depth, height } = riser(i);
      return { at: [x, height / 2, 0], half: [depth / 2, height / 2, (z1 - z0) / 2], surface: 'wood', look: 'wood' };
    }),
    keys: [{ t: 0.3, move: [-0.12, 0.03, 0], turn: [0, 0, 0.012], ease: 'slam' }],
    cues: [{ t: 0, what: 'crack', at: [-15, 1, 0], energy: 0.8 }],
    // Back where they were, so that every way over them is again the one the house knows.
    then: { keys: [{ t: F.opens, move: [0, 0, 0], turn: [0, 0, 0], ease: 'fall' }] },
  }];
};
/** The sides of both aisles, down to the floor. Nobody sees them until the rows beside them are shut, and without them one walks in under the seats. */
const cheeks = ([['cheekSouth', 7.55], ['cheekNorth', -6.55]] as const).map(([id, z]): Piece => ({
  id, at: court(-18.1, 0, z), yaw: HALL, keys: [],
  blocks: Array.from({ length: 13 }, (_, i): Block => { const x = -12.4 - i * 0.98, half = Math.max(0.05, (row(x + 0.49) - 0.06) / 2); return { at: [x + 18.1, half, 0], half: [0.49, half, 0.04], surface: 'wood', look: 'wood' }; }),
}));
/** And those of the tunnel, under the same rows. The first of the crowd wait there and come out into the tunnel, so it is open until they are gone (flood in army.ts). Later whoever left spread out under the seats, and the rows shut through forty men. */
const sides = ([['sideSouth', 1.38], ['sideNorth', -1.22]] as const).map(([id, z]): Piece => ({
  id, late: true, at: court(-15.3, 0, z), yaw: HALL, keys: [],
  blocks: Array.from({ length: 7 }, (_, i): Block => { const x = -12.3 - i * 0.98, half = Math.max(0.05, (row(x + 0.49) - 0.06) / 2); return { at: [x + 15.3, half, 0], half: [0.49, half, 0.04], surface: 'wood', look: 'wood' }; }),
}));
// The camp has stripped the upper bank above the landing for access to the
// west bridge. Treads match the existing aisle on either end. Leave the room
// below open: a full-height block would seal the passage under the stand.
const upper: Piece = {
  id: 'upperAisle', at: court(-18.5, 3.85, 4.25), yaw: HALL, keys: [],
  from: { building, replace: true, keepFloor: true, boxes: [{ at: court(-22.46, 5.88, 4.25), half: [0.2, 0.2, 0.2], yaw: HALL }] },
  blocks: Array.from({ length: 20 }, (_, i): Block => ({
    at: [-0.39 * (i + 0.5), 0.213 * (i + 1) - 0.15, 0],
    half: [0.195, 0.15, 3.10], surface: 'concrete', look: 'concrete',
  })),
};
/** The seats of the mess table. The house draws them and knows only the table, so one ran through them. One piece for each part of the table, see `seats` in life.ts. */
const places = [-1, 0, 1].map((j): Piece => ({
  id: 'bench' + j, late: true, at: court(j * PART, 0, 0), yaw: HALL, keys: [],
  blocks: [-1, 1].map((s): Block => ({ at: [0, 0.435, s * BENCH], half: [1.25, 0.055, 0.18], surface: 'wood', look: 'none' })),
}));
/** The hatch over the ladder: one strip of the roof and one of the ceiling under it, each in three parts, so that there is a hole to climb through. */
const HOLE = { x0: -26.35, x1: -24.85, z0: 3.28, z1: 4.65 }, ROOF = { x: -24.07, y: 14.71, z: -1, x1: -21.75, z0: -40, z1: 38, tilt: 0.072 }, CEILING = { y: 14.28, x: 28.2, z0: 3.28, z1: 9.93 };
const hatch: Piece = {
  id: 'hatch', at: court(ROOF.x, ROOF.y, ROOF.z), yaw: HALL, keys: [],
  from: { building, replace: true, boxes: [{ at: court(ROOF.x, ROOF.y, ROOF.z), half: [0.2, 0.2, 0.2], yaw: HALL }, { at: court(0, CEILING.y, 6.6), half: [0.2, 0.2, 0.2], yaw: HALL }] },
  blocks: [
    ...([[HOLE.x0, ROOF.z0, HOLE.z0], [HOLE.x1, HOLE.z0, HOLE.z1], [HOLE.x0, HOLE.z1, ROOF.z1]] as const).map(([x0, z0, z1]): Block => {
      const x = (x0 + ROOF.x1) / 2 - ROOF.x;
      return { at: [x, x * ROOF.tilt, (z0 + z1) / 2 - ROOF.z], half: [(z1 - z0) / 2, 0.21, (ROOF.x1 - x0) / 2], yaw: Math.PI / 2, pitch: -ROOF.tilt, surface: 'metal', look: 'steel' };
    }),
    ...([[-CEILING.x, HOLE.x0, CEILING.z0], [HOLE.x0, HOLE.x1, HOLE.z1], [HOLE.x1, CEILING.x, CEILING.z0]] as const).map(([x0, x1, z0]): Block => ({
      at: [(x0 + x1) / 2 - ROOF.x, CEILING.y - ROOF.y, (z0 + CEILING.z1) / 2 - ROOF.z], half: [(x1 - x0) / 2, 0.12, (CEILING.z1 - z0) / 2], surface: 'concrete', look: 'concrete',
    })),
  ],
};
/** The ramp up to their stand on the court, boarded up below. Whoever stepped off its side slid in under it and stayed there. */
const ramp: Piece = {
  id: 'ramp', at: court(-2.2, 0, 13), yaw: HALL, keys: [],
  blocks: Array.from({ length: 8 }, (_, i): Block => { const x = -3.65 + i * 0.36, half = (0.1 + (-0.2 - x - 0.18) * 0.61 - 0.3) / 2; return { at: [x + 2.2, half, 0], half: [0.18, half, 0.98], surface: 'wood', look: 'wood' }; }),
};
/** Both houses stand on a slope. Without a wall down to the ground one walks in under the floors from the east, and never out again. */
const foundation: Piece = {
  id: 'foundation', at: court(41, -2.95, 16), yaw: HALL, keys: [],
  blocks: [[-2.6, -14.6, 0.25, 36.2], [0, 21.4, 2.8, 0.25], [2.4, 37.6, 0.25, 16.6], [-9.4, 54, 12.2, 0.25]].map(([x, z, w, d]): Block => ({ at: [x, 0, z], half: [w, 2.65, d], surface: 'concrete', look: 'concrete' })),
};
/** Inside the outer wall by the pool the map has a crack, a hand wide and half a metre deep. A hurt man slid into it and stayed. */
const sill: Piece = { id: 'sill', at: [593.1, -36.155, 162.62], yaw: HALL, keys: [], blocks: [{ at: [0, 0, 0], half: [2.7, 0.045, 0.22], surface: 'concrete', look: 'none' }] };
export const course: CourseDef = {
  pieces: [foundation, sill, joint, ...cheeks, ...sides, ...stairs, ...ways, span, board, ...rows('South', 1.7, 7.5), ...rows('North', -6.4, -0.9), ...places, upper, hatch, ramp],
  lines: climbs,
};
/** For looking at it: middle of the board in hall metres after so many seconds. */
export const boardPath = (t: number) => goes(t);
export { toWorld };
