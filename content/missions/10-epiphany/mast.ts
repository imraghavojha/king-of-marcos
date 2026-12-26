import { Course, toLocal, toWorld, type Block, type Edge, type Key, type Line, type Piece } from '../../../src/shared/course.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { HUNG } from './ring.ts';

// Sixty metres of old lattice mast in six lengths. Every length is a piece of its own, and where each of them is comes out of
// one line of seven joints: so it bends, whips and sags like steel, and nobody finds a gap in it, until it tears.
//
// Each length is built lying down, along +z, with the side one walks on at the top. Standing up it is turned by a quarter.

/** Foot of the mast. It falls exactly to the south. */
export const FOOT: Vec3 = [-180.3, -16.9, 662];
export const PART = 10, PARTS = 6, LONG = PART * PARTS;
/** From its middle to the side one walks on, once it lies. */
export const SIDE = 0.45;
/** Seconds after its start: struck, goes over, strikes the gable, gives three times. */
export const JOLT = 0.12, GOES = 2.3, SLAM = 5.7, SINKS = [9.1, 12.1, 15.1] as const;
/** Whoever is not there by then is taken along. */
export const LATE = 23.5;
export const name = (k: number) => (k ? 'mast' + k : 'mast');

/** Height of the seven joints, how far each stands to the side, and how far each length leans, in radians. First as it comes to rest, then after each jolt. */
interface Shape { y: number[]; x: number[]; lean: number[] }
const SHAPES: Shape[] = [
  { y: [-16.8, -15.77, -14.7, -13.3, -11.65, -10.0, -8.85], x: [0, 0.05, 0.12, 0.12, 0.05, 0, 0.1], lean: [0, 0.01, 0.02, 0.02, 0.01, 0] },
  // The edge of the roof gives, and it hangs to the left.
  { y: [-18.9, -17.3, -15.8, -14.15, -12.25, -10.25, -8.9], x: [0.1, 0.35, 0.5, 0.45, 0.25, 0.05, 0.1], lean: [0.05, 0.07, 0.08, 0.07, 0.05, 0.02] },
  // It tears off behind him and rolls over to the other side.
  { y: [-20.3, -19.1, -17.2, -15.1, -12.95, -10.55, -8.95], x: [0.1, -0.1, -0.35, -0.45, -0.3, -0.05, 0.1], lean: [-0.02, -0.07, -0.11, -0.12, -0.1, -0.05] },
  // The gable goes in under it.
  { y: [-21.6, -20.7, -18.9, -16.7, -14.2, -11.35, -9.0], x: [0.1, 0.1, 0.35, 0.6, 0.55, 0.3, 0.1], lean: [0, 0.05, 0.1, 0.15, 0.16, 0.13] },
];
const mixed = (a: number, b: number, k: number) => a + (b - a) * k;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
/** Angle over the ground of every length once it lies. */
const RISES = SHAPES[0].y.slice(1).map((y, k) => Math.asin((y - SHAPES[0].y[k]) / PART));

/** A jolt: 0.32 s of nothing under it, a hard stop, and two smaller ones. */
function drop(t: number) {
  if (t <= 0) return 0;
  const fall = 0.32;
  if (t < fall) return (t / fall) ** 2;
  const s = t - fall;
  return 1 - 0.13 * Math.exp(-4.2 * s) * Math.abs(Math.sin(9.5 * s));
}
/** The seven joints in second `t`, in the world, and how far every length leans. */
export function bends(t: number): { at: Vec3[]; lean: number[] } {
  const at: Vec3[] = [[...FOOT]], lean: number[] = [];
  if (t < SLAM) {
    // How far over: 0 upright, 1 down.
    const over = t < JOLT ? 0.014 * (1 - (1 - t / JOLT) ** 2) : t < 0.5 ? mixed(0.014, 0.003, (t - JOLT) / (0.5 - JOLT)) : t < GOES ? mixed(0.003, 0.06, (t - 0.5) / (GOES - 0.5)) : mixed(0.06, 1, ((t - GOES) / (SLAM - GOES)) ** 2);
    const u = clamp((t - GOES) / (SLAM - GOES)), shiver = t < GOES ? 0.02 * Math.exp(-t * 1.6) * Math.sin(t * 15) : 0;
    at[0][1] = mixed(FOOT[1], SHAPES[0].y[0], u);
    for (let k = 0; k < PARTS; k++) {
      // The tip comes last. What is over the gable is still up there when the rest has struck.
      const lag = (k === PARTS - 1 ? 0.42 * u ** 1.5 : 0.95 * (k / 5) ** 1.5 * u ** 1.4 * (1 - u) ** 0.8) - shiver * k * 0.4;
      const a = Math.PI / 2 - over * (Math.PI / 2 - RISES[k]) + lag, sway = (SHAPES[0].x[k + 1] - SHAPES[0].x[k]) * u;
      const flat = Math.sqrt(Math.max(0, (Math.cos(a) * PART) ** 2 - sway ** 2)) * Math.sign(Math.cos(a) || 1), [x, y, z] = at[k];
      at.push([x + sway, y + Math.sin(a) * PART, z + flat]);
      lean.push(SHAPES[0].lean[k] * u);
    }
    return { at, lean };
  }
  const s = t - SLAM, y = [...SHAPES[0].y], x = [...SHAPES[0].x], tilt = [...SHAPES[0].lean];
  SINKS.forEach((when, n) => {
    const from = SHAPES[n], to = SHAPES[n + 1], d = drop(t - when), before = n ? SINKS[n - 1] + 0.6 : SLAM + 1.2;
    // It never lies still: a tenth of the next jolt is there before it comes.
    const creeps = 0.1 * clamp((t - before) / (when - before)), part = t < when ? creeps : 0.1 + 0.9 * d;
    for (let k = 0; k <= PARTS; k++) { y[k] += (to.y[k] - from.y[k]) * part; x[k] += (to.x[k] - from.x[k]) * part; }
    for (let k = 0; k < PARTS; k++) tilt[k] += (to.lean[k] - from.lean[k]) * part;
  });
  // Swinging between the two houses, first hard, and again after each jolt.
  const ring = (since: number, size: number) => (since > 0 ? size * Math.exp(-1.5 * since) * Math.sin(since * 9.2) : 0);
  const swing = -ring(s, 0.55) - SINKS.reduce((sum, w) => sum + ring(t - w - 0.32, 0.16), 0);
  for (let k = 1; k < 5; k++) y[k] += swing * Math.sin((k / 5) * Math.PI);
  // The tip goes on over the gable, strikes, springs up once and lies.
  const whip = 0.19, up = PART * (Math.sin(RISES[5] + 0.42) - Math.sin(RISES[5]));
  y[6] += s < whip ? up * (1 - (s / whip) ** 2) : 0.5 * Math.exp(-3.4 * (s - whip)) * Math.abs(Math.sin(7 * (s - whip)));
  at[0] = [FOOT[0] + x[0], y[0], FOOT[2]];
  for (let k = 0; k < PARTS; k++) {
    const X = FOOT[0] + x[k + 1], dx = X - at[k][0], dy = y[k + 1] - at[k][1];
    at.push([X, y[k + 1], at[k][2] + Math.sqrt(Math.max(1, PART ** 2 - dx * dx - dy * dy))]);
    lean.push(tilt[k]);
  }
  return { at, lean };
}
/** Where every length stands before anything happens. The pieces are measured from here. */
const HOME = Array.from({ length: PARTS }, (_, k): Vec3 => [FOOT[0], FOOT[1] + k * PART, FOOT[2]]);
/** A length from joint to joint, as a key. */
function key(t: number, k: number, a: Vec3, b: Vec3, lean: number, ease: Key['ease'] = 'linear'): Key {
  const d = b.map((v, n) => v - a[n]), long = Math.hypot(...d);
  return { t, move: a.map((v, n) => v - HOME[k][n]) as Vec3, turn: [Math.hypot(d[0], d[2]) < 0.05 ? 0 : Math.atan2(d[0], d[2]), -Math.asin(Math.max(-1, Math.min(1, d[1] / long))), lean], ease };
}
/** Often while it moves fast, seldom while it creeps. */
const TIMES = (() => {
  const all: number[] = [0, 0.04, 0.08, JOLT];
  const every = (from: number, to: number, step: number) => { for (let t = from; t < to - 1e-6; t += step) all.push(t); };
  every(0.2, 1, 1 / 30);
  every(1, GOES, 0.1);
  every(GOES, SLAM, 1 / 15);
  let from = SLAM;
  for (const next of [...SINKS, SINKS[2] + 3]) { every(from, from + 0.7, 1 / 30); every(from + 0.7, Math.min(next, from + 2.4), 1 / 12); every(from + 2.4, next, 0.2); from = next; }
  all.push(SINKS[2] + 3);
  return all.sort((a, b) => a - b).filter((t, i) => !i || t - all[i - 1] > 0.01);
})();
const SHOWN = TIMES.map((t) => ({ t, ...bends(t) }));
/** Lying after the last jolt. */
const END = bends(SINKS[2] + 3).at;

// ---- What becomes of each length when it tears off. Seconds count from then.
const falls = (h: number) => Math.sqrt((2 * Math.max(0.5, h)) / 9.8);
/** Its hind end lets go first, and then the whole of it falls: joint to joint, on the street and on the lawn. */
const LIE: { a: Vec3; b: Vec3; lean: number }[] = [
  // Down through the saloon and out at its broken front.
  { a: [-180.0, -23.75, 664.4], b: [-180.6, -23.95, 673.9], lean: 0.5 },
  { a: [-179.0, -24.15, 673.2], b: [-181.6, -24.05, 682.8], lean: 0.9 },
  { a: [-181.6, -24.2, 682.3], b: [-179.2, -24.22, 692], lean: -0.7 },
  { a: [-178.9, -24.22, 691.4], b: [-180.6, -23.75, 701.2], lean: 1.1 },
  // On the steps, and leaning against the columns.
  { a: [-179.9, -24.36, 699.2], b: [-180.6, -18.1, 707.0], lean: -0.4 },
];
/** The tip: through the shell of the drum, and its hind end kicks up. */
const DIVES = { a: [-180.25, -8.9, 714.75] as Vec3, b: [-179.6, -11.5, 724.4] as Vec3 };
/** Seconds from letting go until it strikes the gallery. */
export const DIVE = 0.62;
function torn(k: number): NonNullable<Piece['then']> {
  const { at, lean } = bends(SINKS[Math.min(2, Math.max(1, k))] + 2.5), a = at[k], b = at[k + 1];
  if (k === PARTS - 1) {
    const { a: A, b: B } = DIVES, half = (p: Vec3, q: Vec3, u: number, up = 0): Vec3 => [mixed(p[0], q[0], u), mixed(p[1], q[1], u) + up, mixed(p[2], q[2], u)];
    return {
      keys: [
        // It hangs for a moment on what is left of the roof of the stairs.
        key(0.12, k, half(a, A, 0.05), half(b, B, 0.06), 0.05, 'stop'),
        key(0.34, k, half(a, A, 0.4, 0.3), half(b, B, 0.42, 0.15), -0.02, 'linear'),
        key(DIVE, k, half(A, A, 0, 0.35), B, -0.09, 'linear'),
        key(DIVE + 0.16, k, A, half(B, B, 0, 0.16), -0.06, 'stop'), key(DIVE + 0.34, k, half(A, A, 0, -0.25), B, -0.07, 'fall'),
        key(DIVE + 1.6, k, half(A, A, 0, -0.45), half(B, B, 0, -0.04), -0.08),
      ],
      cues: [{ t: 0.02, what: 'crack', at: [0, 0, 1], energy: 1, dust: 0.4 }, { t: 0.3, what: 'crack', at: [0, 0, PART], energy: 1, dust: 0.7 }, { t: DIVE, what: 'hit', at: [0, 0, PART], energy: 1, dust: 0.5 }],
    };
  }
  const { a: A, b: B, lean: turned } = LIE[k], h = falls(Math.min(a[1] - A[1], b[1] - B[1]) + 1), hinge = 0.34;
  const low = (p: Vec3, q: Vec3, u: number): Vec3 => [mixed(p[0], q[0], u), mixed(p[1], q[1], u * u), mixed(p[2], q[2], u)];
  const steps = 6;
  return {
    keys: [
      key(hinge, k, [a[0], a[1] - 1.5, a[2]], b, lean[k] + 0.05, 'fall'),
      ...Array.from({ length: steps }, (_, i) => { const u = (i + 1) / steps; return key(hinge + h * u, k, low([a[0], a[1] - 1.5, a[2]], A, u), low(b, B, u), mixed(lean[k], turned, u)); }),
      key(hinge + h + 0.16, k, [A[0], A[1] + 0.1, A[2]], [B[0], B[1] + 0.45, B[2]], turned + 0.12, 'stop'),
      key(hinge + h + 0.36, k, A, B, turned, 'fall'),
    ],
    cues: [{ t: 0.02, what: 'crack', at: [0, 0, PART], energy: 0.9, dust: 0.15 }, { t: hinge + h, what: 'hit', at: [0, 0, PART / 2], energy: 1 }],
  };
}
/** Seconds after the last of them has let go until everything lies. */
export const RESTS = Math.max(...Array.from({ length: PARTS }, (_, k) => torn(k).keys.at(-1)!.t));

/** Four pipes, a tray for the cables with rungs across it, and braces. The braces are drawn by one model: nobody stands on a bar. */
const steel = (at: Vec3, half: Vec3, look: Block['look'] = 'steel'): Block => ({ at, half, surface: 'metal', look });
const lengths: Piece[] = Array.from({ length: PARTS }, (_, k): Piece => ({
  id: name(k), at: HOME[k], gentle: true, whole: true,
  blocks: [
    // A hand longer than it is at either end: where it kinks there is no slit in the floor.
    steel([0, SIDE - 0.03, PART / 2], [1, 0.03, PART / 2 + 0.12], 'none'),
    ...[-1, 1].flatMap((x) => [-1, 1].map((y) => steel([x * 0.94, y * (SIDE - 0.06), PART / 2], [0.06, 0.06, PART / 2]))),
    steel([0, SIDE - 0.04, PART / 2], [0.3, 0.035, PART / 2]),
    // A shelf for the transformers on either side of its foot, three bars and what lies across them. Lying down it is the step up from the
    // roof, as long as the roof goes on beside it: whoever finds none runs beside the mast into the little wall.
    ...(k ? [] : [-1, 1].flatMap((x) => [
      steel([x * 1.3, SIDE - 0.36, 2.6], [0.3, 0.03, 2.4], 'none'),
      ...[1.04, 1.3, 1.56].map((at) => steel([x * at, SIDE - 0.37, 2.6], [0.03, 0.03, 2.4])),
      ...[0.3, 1.2, 2.1, 3, 3.9, 4.8].map((z) => steel([x * 1.3, SIDE - 0.345, z], [0.29, 0.012, 0.05])),
    ])),
  ],
  dress: [{ model: 'lattice/' + k, at: [0, 0, 0] }],
  // Upright until it starts, whatever its length is built like.
  keys: SHOWN.map(({ t, at, lean }) => key(t, k, at[k], at[k + 1], lean[k])),
  cues: [
    ...(k === 0 ? [
      { t: 0, what: 'hit' as const, energy: 1, dust: 0.45 }, { t: 1, what: 'creak' as const, at: [0, 0, 8] as Vec3, energy: 0.8 }, { t: GOES, what: 'crack' as const, at: [0, 0, 2] as Vec3, energy: 1, dust: 0.3 },
      { t: SINKS[0], what: 'crack' as const, at: [0, 0, 1] as Vec3, energy: 1 }, { t: SINKS[0] + 0.32, what: 'hit' as const, at: [0, 0, 4] as Vec3, energy: 1, dust: 0.6 },
    ] : []),
    ...(k === 1 ? [{ t: SINKS[1] - 0.9, what: 'creak' as const, at: [0, 0, 5] as Vec3, energy: 1 }, { t: SINKS[1], what: 'crack' as const, at: [0, 0, 1] as Vec3, energy: 1, dust: 0.4 }] : []),
    ...(k === 2 ? [{ t: 3.6, what: 'creak' as const, at: [0, 0, 5] as Vec3, energy: 1 }, { t: SINKS[0] - 0.9, what: 'creak' as const, at: [0, 0, 4] as Vec3, energy: 1 }, { t: SINKS[0] + 0.32, what: 'crack' as const, at: [0, 0, 5] as Vec3, energy: 0.8, dust: 0.15 }] : []),
    ...(k === 3 ? [{ t: SLAM + 2, what: 'creak' as const, at: [0, 0, 5] as Vec3, energy: 0.8 }, { t: SINKS[1] + 0.32, what: 'crack' as const, at: [0, 0, 5] as Vec3, energy: 1, dust: 0.15 }] : []),
    // The gable: here it strikes, and here it goes through.
    ...(k === 4 ? [
      { t: SLAM, what: 'hit' as const, at: [0, -SIDE, 8.6] as Vec3, energy: 1 }, { t: SINKS[2] - 0.9, what: 'creak' as const, at: [0, 0, 8] as Vec3, energy: 1 },
      { t: SINKS[2], what: 'crack' as const, at: [0, -SIDE, 9] as Vec3, energy: 1, dust: 0.5 }, { t: SINKS[2] + 0.32, what: 'hit' as const, at: [0, -SIDE, 9] as Vec3, energy: 1, dust: 0.6 },
    ] : []),
    ...(k === 5 ? [{ t: SLAM + 0.19, what: 'hit' as const, at: [0, -SIDE, 9] as Vec3, energy: 1 }] : []),
  ].sort((a, b) => a.t - b.t),
  then: torn(k),
}));
export const pieces = lengths;
/** Whoever slips off it catches it, and is up again before he has seen much of the wall. */
export const edges: Edge[] = lengths.flatMap((p, k) => [-1, 1].map((x): Edge => ({ id: `${p.id}/${x < 0 ? 'west' : 'east'}`, on: p.id, a: [x * 1.02, SIDE, k ? 0 : 1], b: [x * 1.02, SIDE, PART], out: [x, 0], reach: 1.5, climbs: 0.7 })));

// ---- Being taken along. Nobody is set down anywhere by magic: he slides, on his own way and in the picture.
const over = (p: Vec3, up = SIDE + 0.05): Vec3 => [p[0], p[1] + up, p[2]];
/** In at the hole, over the lip of the gallery and onto the planks. */
const PLANKS: Vec3[] = [[-179.1, -11.95, 724.7], [HUNG[0] - 0.12, HUNG[1] + 0.06, HUNG[2] - 0.8]];
export const lines: Line[] = [
  { id: 'in', kind: 'sweep', speed: 8.5, width: 0.7, points: [...[1, 2, 3, 4, 5].map((k) => over(END[k])), over(DIVES.a, 0.3), over(DIVES.b, 0.4), ...PLANKS] },
  // From the gallery behind it.
  { id: 'back', kind: 'sweep', speed: 5, width: 0.7, points: [[HUNG[0] + 0.48, HUNG[1] + 0.06, HUNG[2] + 3.4], [HUNG[0] + 0.1, HUNG[1] + 0.06, HUNG[2] + 0.7]] },
  // Off a length that is about to go, onto the one before it. The line rides on it.
  ...[0, 1, 2, 3].map((k): Line => ({ id: 'on' + k, on: name(k), kind: 'sweep', speed: 6.5, width: 0.7, points: [[0, SIDE + 0.08, 0.6], [0, SIDE + 0.08, PART], [0, SIDE + 0.25, PART + 3]] })),
];

// ---- Questions about it, for the mission and the stage
/** The place `u` metres along it, `x` to the side and `up` over its middle, at a tick. */
export function onMast(course: Course, tick: number, u: number, x = 0, up = SIDE): Vec3 {
  const k = Math.max(0, Math.min(PARTS - 1, Math.floor(u / PART)));
  return toWorld(course.poseAt(course.piece(name(k)), tick), [x, up, u - k * PART]);
}
/** Has this length torn off? */
export const lost = (course: Course, k: number) => course.state.thens[course.piece(name(k))] > 0;
/** Metres along it, or -1 for a place that is not on it. */
export function along(course: Course, tick: number, at: Vec3) {
  for (let k = PARTS - 1; k >= 0; k--) {
    if (lost(course, k)) continue;
    const [x, y, z] = toLocal(course.poseAt(course.piece(name(k)), tick), at);
    if (Math.abs(x) < 1.8 && y > -0.6 && y < 4 && z > (k ? -0.05 : 0) && z < PART + (k === PARTS - 1 ? 1 : 0.05)) return k * PART + z;
  }
  return -1;
}
/** Where its tip is in second `t` of its fall, a little beyond the last joint: the star sits there. */
export function tip(t: number, beyond: number): { at: Vec3; pitch: number } {
  const { at } = bends(t), a = at[PARTS - 1], b = at[PARTS], d = b.map((v, n) => (v - a[n]) / PART);
  return { at: b.map((v, n) => v + d[n] * beyond) as Vec3, pitch: Math.PI / 2 - Math.asin(Math.max(-1, Math.min(1, d[1]))) };
}
