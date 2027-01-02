import type { Piece } from '../../../src/shared/course.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import type { Action } from '../../../src/sim/mission.ts';
import type { ANIMS, UNITS } from '../../../src/shared/constants.ts';
import { LAKE, RIVER } from './basin.ts';
import { ANGLER } from './places.ts';
import { lines } from './lines.ts';
import { EDGE, men } from './shallows.ts';
import { HANDS } from './hands.ts';

// Who sits where once the park is a lake, and what they float on. No logic here: the host and the stage both read it.
type P = readonly [x: number, z: number];

/** Seconds in which the water comes up to the steps of the river centre, and in which it goes again. */
export const UP = 32, DOWN = 46;
/** What is left of the lake `t` seconds after the jam has gone: hardly less at first, and then all at once. */
export const ebb = (t: number) => { const k = Math.max(0, Math.min(1, (t - 1.5) / DOWN)); return 1 - k * k * (3 - 2 * k); };
/** The deck of the boat above her middle, and how deep the bus lies in the water. */
export const DECK_Y = 0.45, FLOATS = 1.55;

// ---- The door. Both wings of it, from the front of the river centre, with the sign that says when they open
const ground = -42.03;
/** Chair feet on the upper face of the door, clear of the three seats for swimmers. */
export const CHAIR: Vec3 = [0.5, 0.07, -1.35];
/** It lies on the far bank, beside the man with the chair, until there is water under it. */
const way: { t: number; at: P }[] = [
  { t: 0, at: ANGLER.pool }, { t: UP * 0.45, at: ANGLER.pool }, { t: UP * 0.7, at: [440.5, 212.5] }, { t: UP + 1, at: [447, 207] },
  // Here it waits, turning. Then up the lawn, the way they came down this evening.
  { t: UP + 2, at: [447.2, 206.6] }, { t: UP + 10, at: [454.4, 196.6] }, { t: UP + 20, at: [466.6, 189] }, { t: UP + 30, at: [475, 179] }, { t: UP + 40, at: [473.6, 165.6] },
];
export const DOOR = { ends: UP + 40 };
const high = (t: number) => Math.max(ground, RIVER + (LAKE - RIVER) * Math.min(1, t / UP)) + 0.06;
export function door(t: number): Vec3 {
  const i = Math.max(1, way.findIndex((k) => k.t >= t)), k = t >= way[way.length - 1].t ? way.length - 1 : i, a = way[k - 1], b = way[k], f = Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t)));
  return [a.at[0] + (b.at[0] - a.at[0]) * f, high(t), a.at[1] + (b.at[1] - a.at[1]) * f];
}
/** The door grounds on the grass before the concrete lip, as the water runs off. East of the tree that has caught there (`TREE` in hands.ts): that one is solid. */
const out: { t: number; at: P }[] = [{ t: 0, at: way[way.length - 1].at }, { t: 6, at: [472, 169] }, { t: 18, at: [466.5, 181] }, { t: 32, at: [461, 193.5] }, { t: 36, at: [459.6, 195.3] }, { t: DOWN + 2, at: [459.6, 195.3] }];
export function goes(t: number): Vec3 {
  const k = t >= DOWN + 2 ? out.length - 1 : Math.max(1, out.findIndex((o) => o.t >= t)), a = out[k - 1], b = out[k], f = Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t)));
  return [a.at[0] + (b.at[0] - a.at[0]) * f, Math.max(ground, RIVER + (LAKE - RIVER) * ebb(t)) + 0.06, a.at[1] + (b.at[1] - a.at[1]) * f];
}
const at0 = door(0), times = [...new Set([...way.map((k) => k.t), (UP * (ground - RIVER)) / (LAKE - RIVER), UP])].filter((t) => t > 0).sort((a, b) => a - b);
export const raft: Piece = {
  id: 'door', at: at0, yaw: 0.4, late: true,
  blocks: [{ at: [0, 0, 0], half: [1.9, 0.07, 2.3], surface: 'wood', look: 'none' }],
  keys: times.map((t) => { const p = door(t); return { t, move: [p[0] - at0[0], p[1] - at0[1], p[2] - at0[2]] as Vec3, turn: [t > UP + 1 ? 0.35 * Math.sin(t * 0.09) : 0, 0, 0] as Vec3, ease: 'linear' as const }; }),
  then: { keys: [...new Set([...out.map((o) => o.t), ...Array.from({ length: 13 }, (_, k) => 4 * k)])].filter((t) => t > 0).sort((a, b) => a - b).map((t) => { const p = goes(t); return { t, move: [p[0] - at0[0], p[1] - at0[1], p[2] - at0[2]] as Vec3, turn: [0.35 * Math.sin((DOOR.ends + t) * 0.09), 0, 0] as Vec3, ease: 'linear' as const }; }) },
};

// ---- The boat with the glass floor. She has come down the river from her lake, and the shed has stopped her
export const MOORED: P = [470.4, 160.5];
/** Where the grass goes under the water, below the terrace, and where whoever gets out sits down. */
export const SLIP: P = [460.6, 210.5];
export const SHORE: P[] = [[477.2, 206.4], [478.6, 208], [477.4, 209.8], [479.8, 205.6], [480.2, 209.2], [476.4, 211.6], [478.8, 211.4], [481.4, 207.2], [481.6, 211.8], [482.4, 209.4], [483.2, 206.6]];

/** Where she stands afterwards, on the first dry grass. */
export const STALL: P = [475.5, 203.5];

/**
 * Eight trees that are not there in this mission, neither drawn nor solid (`felled` in index.ts). With the lake up their boughs hang where the boat's roof
 * goes, on the straight way from one of the places to the next or beside the drifting bus, and the juniper stood right where she lands. Measured with every
 * branch as it is drawn, tests/missions/water-boughs.test.ts. The two elms men hold on to stay.
 */
export const CLEARED: readonly P[] = [[460.7, 209.7], [467.8, 149.5], [461.4, 143.6], [494.3, 113.2], [453.2, 51.3], [452.1, 69], [417.8, 141.9], [460.5, 180.1]];

// ---- The places
export interface Spot {
  id: string;
  /** What the key does for him. */
  says: string;
  /** Where their feet are. */
  at: Vec3; men: number; person?: string; work: number;
  stand?: P[]; yaw?: number; anim?: (typeof ANIMS)[number];
  /** Drifts about in the middle of it. */
  floats?: true;
  first?: Action; after?: Action;
}
export const spots: Spot[] = [
  // Once round the lake. From each of them there is open water to the next.
  // All of his iron on a picnic table, and he in it.
  { id: 'table', says: 'Pull him in', at: [433, LAKE + 0.12, 86], men: 1, work: 4, anim: 'kneel', first: lines.iron, after: lines.table },
  // She is up on a lamp post with a tub of grass, and the tub goes first.
  { id: 'rice', says: 'Pull her in', at: [416, LAKE + 1.05, 176.5], men: 0, person: 'gardener', work: 2.5, first: lines.tub, after: lines.rice },
  // One post, two men. The lower one holds the upper one's boots.
  { id: 'post', says: 'Pull them in', at: [498, LAKE + 0.35, 111], men: 2, work: 3, stand: [[0.34, 0.1], [-0.36, -0.1]], anim: 'climb', after: lines.post },
  // On the ridge of the shed, with one bolt.
  { id: 'roof', says: 'Pull him in', at: [473.6, -35.6, 154], men: 1, work: 2.5, anim: 'spot', after: lines.roof },
  // In the big drum. It turns.
  { id: 'drum', says: 'Pull him in', at: [420, LAKE, 118], men: 1, work: 3, floats: true, anim: 'shout', after: lines.tubman },
  // Between the ways, 7 m from the nearest: the straight one from the mooring to the table went right through her.
  { id: 'horse', says: 'Take her reins', at: [466, LAKE - 1, 127], men: 0, work: 2.5, first: lines.easy, after: lines.swims },
  // The same bus. The one who drove it here is still in charge of it.
  { id: 'bus', says: 'Take them aboard', at: [466, LAKE, 30], men: 4, work: 3.5, stand: [[-0.4, -1.6], [0.5, -0.4], [-0.45, 0.9], [0.4, 2]], anim: 'cower', first: lines.driver, after: lines.signed },
  // He has been sitting on it the whole evening, and now it is going somewhere he does not want to go.
  { id: 'chair', says: 'Pull him in', at: door(DOOR.ends), men: 0, person: 'angler', work: 3, floats: true, after: lines.chair },
];
/** What they stand on up there. The lamps, the table and the forks of the trees are only drawn, and nobody holds a place with nothing under him. `at`: under his feet. */
const under = (id: string, [x, y, z]: Vec3, half: P, own: Partial<Piece> = {}, post?: P): Piece => ({ id, at: [x, y - 0.05, z], keys: [], ...own, blocks: [{ at: [0, 0, 0], half: [half[0], 0.05, half[1]], surface: 'wood', look: 'none' }, ...(post ? [{ at: [post[0], -1.1, post[1]] as Vec3, half: [0.09, 1.05, 0.09] as Vec3, surface: 'metal' as const, look: 'none' as const }] : [])] });
const foot = (id: string, k: number): Vec3 => { const s = spots.find((o) => o.id === id)!, [u, w] = s.stand?.[k] ?? [0, 0]; return [s.at[0] + u, s.at[1], s.at[2] + w]; };
/** Those are there as long as the water is. With only a picture of a lamp post the boat went through it, and through the woman on it. */
export const PERCHES: Piece[] = [under('perch/table', foot('table', 0), [0.8, 0.45], { late: true }), under('perch/rice', foot('rice', 0), [0.6, 0.25], { yaw: 0.3, late: true }, [0, 0]), ...[0, 1].map((k) => under('perch/post' + k, foot('post', k), [0.2, 0.2], { late: true }, k ? undefined : [-0.34, -0.1]))];
/** In the two elms at the lower footbridge, on the side that has no rail under it. `ground`: where they come down to when the lake has gone, hand under hand. */
const elm = [445.7, 188.9] as const, tall = [456.1, 188.9] as const, DOWNWARD = 1.65;
export const TREES: { at: Vec3; yaw: number; ground: number }[] = [
  { at: [elm[0] + 0.52, -39.2, elm[1] + 0.33], yaw: Math.PI / 2 - 0.56, ground: -41.98 },
  { at: [elm[0] - 0.12, -38.4, elm[1] + 0.62], yaw: -0.19, ground: -41.99 },
  { at: [tall[0] - 0.51, -39.1, tall[1] + 0.06], yaw: -Math.PI / 2, ground: -42.13 },
];
export const HOLDS_IN: Piece[] = TREES.map(({ at, ground }, k) => { const low = at[1] - ground + 0.12; return under('hold' + k, at, [0.2, 0.2], { keys: [{ t: +(low / DOWNWARD).toFixed(2), move: [0, -low, 0], ease: 'linear' }] }); });
/** Down the river, over the lawn past both footbridges, and out of sight towards the jam. */
export const LANE: P[] = [[467, 26], [466, 52], [467.5, 80], [469, 104], [467, 126], [463, 150], [464.4, 178], [459.6, 190.25], [438, 203], [418, 207], [392, 206], [352, 208], [326, 210]];
/** What a hull cannot go over: the covered stage, the shed, the footbridge, the timber bridge, and the garden wall in the east, whose top looks out of the water. A line, and how far from it one has to stay. */
const BARS: { a: P; b: P; r: number }[] = [{ a: [451.5, 169], b: [459.6, 169], r: 6 }, { a: [475, 153.5], b: [481, 153.5], r: 9.5 }, { a: [445, 125.5], b: [455, 141], r: 5.5 }, { a: [423, 186.5], b: [443, 188], r: 6 }, { a: [407, 148.5], b: [413, 148.5], r: 5 }, { a: [497, 178], b: [481, 192], r: 5 }, { a: [481, 192], b: [476, 206], r: 5 }, { a: [505.8, 125.4], b: [511, 118.5], r: 4 }];
/** Open water beside them. */
const PASSES: P[] = [[466, 163], [466, 175], [445, 163], [445, 175], [463.5, 146], [463, 162], [476, 142], [489, 143], [490.5, 160], [478, 165], [438, 122], [448, 118], [462, 139], [452, 148], [417, 180], [420, 150], [401, 148], [430, 179], [449, 179], [452, 190], [500, 119], [450, 201], [424, 200]];
const off = ([x, z]: P, { a, b }: { a: P; b: P }) => { const dx = b[0] - a[0], dz = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * k, z - a[1] - dz * k); };
/** Whoever is beside one of them already may go away from it, and to somebody who sits on it. */
const open = (from: P, to: P) => {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
  for (const bar of BARS) {
    const first = off(from, bar), last = off(to, bar);
    for (let s = 1; s < long; s++) if (off([from[0] + ((to[0] - from[0]) * s) / long, from[1] + ((to[1] - from[1]) * s) / long], bar) < Math.min(bar.r, first + 0.3 * s - 0.4, last + 0.3 * (long - s) - 0.4)) return false;
  }
  return true;
};
/** The next place on the shortest way over open water. */
export function sail(from: P, to: P): P {
  if (open(from, to)) return to;
  const far = PASSES.map((p) => (open(p, to) ? Math.hypot(p[0] - to[0], p[1] - to[1]) : Infinity));
  for (let n = 0; n < 3; n++) PASSES.forEach((p, i) => PASSES.forEach((q, k) => { const d = far[k] + Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < far[i] && open(p, q)) far[i] = d; }));
  let best = to, least = Infinity;
  // One she is at already is no next one. But if she lies in a corner and it is the only one she can reach, it is, and not the wall between her and them.
  for (const beside of [6, 2.5]) if (least === Infinity) PASSES.forEach((p, i) => { const d = Math.hypot(p[0] - from[0], p[1] - from[1]); if (d > beside && d + far[i] < least && open(from, p)) { least = d + far[i]; best = p; } });
  return best;
}
/** What lies about in the park, floats while it can, and lies about again. With the ground under each of them. A test compares it. */
export const FLOTSAM: readonly [x: number, z: number, ground: number][] = [
  [426, 96, -40.7], [441, 105, -41.2], [508, 122, -39.92], [486, 132, -41.2], [492, 150, -41.02], [487, 170, -40.2], [410, 165, -40.15], [414, 100, -40.07],
  [500, 142, -40.61], [469, 178, -41.13], [472, 192, -40.63], [466, 199, -41.72], [459, 110, -41.7], [404, 150, -39.75],
];
/** Where the drum turns, `t` seconds after the water began to rise. */
export const turns = (t: number): P => [420 + 3 * Math.sin(Math.max(0, t) * 0.05), 118 + 3.5 * Math.cos(Math.max(0, t) * 0.065)];
export const SWIMMERS: { from: P; to: P; starts: number }[] = [
  { from: [462, 176], to: [483.5, 190], starts: 20 }, { from: [458.4, 180.6], to: [482.6, 193], starts: 26 }, { from: [466, 196], to: [482.8, 201.6], starts: 18 }, { from: [470, 150], to: [500, 137], starts: 34 },
  { from: [452, 158], to: [480, 188], starts: 38 }, { from: [448, 128], to: [408, 128], starts: 40 }, { from: [474, 122], to: [507, 120], starts: 30 }, { from: [456, 84], to: [404, 88.8], starts: 44 },
];
/** The timber bridge is just awash. On it stand those who would rather have the boat than a place in it. */
export const DECK = { from: [427, 186.9] as P, to: [439.6, 186.9] as P, y: -39.5 };
export const HOLDS: (typeof UNITS)[number][] = ['levy', 'crossbowman', 'levy', 'spearman', 'levy', 'levy', 'spearman', 'levy', 'levy', 'spearman', 'levy', 'levy', 'crossbowman', 'levy', 'hookman'];
/** How many hold it. */
export const holding = (players: number) => Math.min(HOLDS.length, 11 + players);
/** Every soldier of the lake, in the order in which they come. */
export const crew: { spot: string; unit: (typeof UNITS)[number]; at: Vec3 }[] = [
  ...spots.flatMap((s) => Array.from({ length: s.men }, (_, k) => ({ spot: s.id, unit: (({ roof: ['crossbowman'], post: ['levy', 'spearman'], table: ['knight'], drum: ['sergeant'], bus: ['levy', 'levy', 'engineer', 'spearman'] }) as Record<string, (typeof UNITS)[number][]>)[s.id][k], at: [s.at[0] + (s.stand?.[k][0] ?? 0), s.id === 'roof' ? s.at[1] : -41, s.at[2] + (s.stand?.[k][1] ?? 0)] as Vec3 }))),
  // Those who take hold of the door, tide.ts.
  ...HANDS.map((h) => ({ spot: '', unit: h.unit, at: [h.from[0], -41, h.from[1]] as Vec3 })),
  ...SWIMMERS.map((s) => ({ spot: '', unit: 'levy' as const, at: [s.from[0], -41, s.from[1]] as Vec3 })),
  // edge.ts
  ...Array.from({ length: EDGE }, (_, k) => ({ spot: '', unit: (['hookman', 'levy', 'spearman', 'levy', 'levy', 'spearman', 'levy', 'sergeant', 'levy', 'levy', 'levy'] as const)[k], at: [men(k)[0], -41, men(k)[1]] as Vec3 })),
];
