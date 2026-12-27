// Student Recreation Center. tools/heavy.sh node --experimental-strip-types tools/city/heroes/landmark-rec/model.mjs
// Heights over the survey datum: yard -3.6, weights and climbing -0.6, lobby, courts and pool deck 0.3, track and gyms 4.2.
import { Site, seq, sides, between, turn, PI, sin, cos, hypot, atan2, ceil, min, max, abs, steel, black } from '../theatre-center/kit.mjs';
import { run, room, deck, flight, guard, clear, doorway, tan, band, stoneBase, cream, trim, tileRoof, flatRoof, oldRoof, concrete, white, wallPaint, khaki, terrazzo, maroon, rubberRed, maple, trackGrey, poolTile, plum, ceiling } from './build-kit.mjs';
import { front } from './front.mjs';
import { dress } from './dress.mjs';
import { weightWall } from './weights.mjs';
import { helpers } from './dress.mjs';
import { cavalry } from './cavalry.mjs';
import { notes } from './notes.mjs';

export const F = 0.3, W = -0.6, U = 4.2, B = -3.6;
const s = new Site('landmark-rec'), ring = s.info.footprints[0], inner = { inside: 1 };
s.panes = []; s.ladders = []; s.gates = {};
/** Lowest and highest y of the surveyed outline at x. */
const span = (x) => { const ys = ring.flatMap(([a, b], i) => { const [c, d] = ring[(i + 1) % ring.length]; return (a <= x) !== (c <= x) ? [b + ((d - b) * (x - a)) / (c - a)] : []; }); return [min(...ys), max(...ys)]; };
/** Slabs in strips across x, clipped to the outline, for the stepped and slanting sides. */
function strips(label, xs, y0, y1, z, m, st, { size = 5, holes = [], ...opt } = {}) {
  const out = [], lines = [...new Set([...xs, ...holes.flatMap((h) => [h[0], h[2]])])].filter((x) => x >= xs[0] && x <= xs.at(-1)).sort((a, b) => a - b);
  for (let i = 0; i + 1 < lines.length; i++) {
    const [a, b] = [lines[i], lines[i + 1]], n = max(1, ceil((b - a) / size - 0.01));
    for (let k = 0; k < n; k++) {
      const u = a + ((b - a) * k) / n, v = a + ((b - a) * (k + 1)) / n, [l0, h0] = span(u + 0.01), [l1, h1] = span(v - 0.01);
      const low = [max(y0, l0), max(y0, l1)], high = [min(y1, h0), min(y1, h1)], over = holes.filter((h) => (u + v) / 2 > h[0] && (u + v) / 2 < h[2]);
      const levels = [low, ...over.flatMap((h) => [[h[1], h[1]], [h[3], h[3]]]).filter((q) => q[0] > max(...low) + 0.05 && q[0] < min(...high) - 0.05).sort((p, q) => p[0] - q[0]), high];
      for (let g = 0; g + 1 < levels.length; g++) {
        const [lo, hi] = [levels[g], levels[g + 1]], middle = (lo[0] + lo[1] + hi[0] + hi[1]) / 4;
        if (over.some((h) => middle > h[1] && middle < h[3])) continue;
        const rows = max(1, ceil(max(hi[0] - lo[0], hi[1] - lo[1]) / size - 0.01)), at = (t, e) => lo[e] + ((hi[e] - lo[e]) * t) / rows;
        for (let j = 0; j < rows; j++) {
          const q = [[u, at(j, 0)], [v, at(j, 1)], [v, at(j + 1, 1)], [u, at(j + 1, 0)]];
          if (max(q[3][1] - q[0][1], q[2][1] - q[1][1]) >= 0.05) out.push(s.poly(label, q, z, m, st, opt));
        }
      }
    }
  }
  return out;
}
const nearest = (list, x, y, n = 3) => [...list].sort((a, b) => hypot(a.p[0] - x, a.p[1] - y) - hypot(b.p[0] - x, b.p[1] - y)).slice(0, n);
const post = (label, x, y, lo, hi, w, m, st, opt = {}) => { const q = s.panel(label, [x, y, (lo + hi) / 2], 0, [w, hi - lo, w], 'column', 'concrete', st, opt); q.box(0, 0, 0, w, w, hi - lo, m, 60); q.foot = q.at(0, 0, (lo - hi) / 2); return q; };
/** A round column with a smooth skin: normals point outwards from the axis instead of facet by facet. */
const round = (label, x, y, lo, hi, r, m, st, opt = {}) => {
  const q = s.panel(label, [x, y, (lo + hi) / 2], 0, [r * 1.8, hi - lo, r * 1.8], 'column', 'concrete', st, opt), h = (hi - lo) / 2, n = 18, g = (q.channels[m] = { p: [], n: [], i: [] });
  for (let i = 0; i < n; i++) { const a = (i * 2 * PI) / n, b = ((i + 1) * 2 * PI) / n, k = g.p.length / 3; for (const [t, z] of [[a, -h], [b, -h], [b, h], [a, h]]) { g.p.push(r * cos(t), z, -r * sin(t)); g.n.push(cos(t), 0, -sin(t)); } g.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  q.foot = q.at(0, 0, -h); return q;
};

// ---------------------------------------------------------------- ground cuts
const cut = (x, y, X, Y, top) => ({ outline: [[x, y], [X, y], [X, Y], [x, Y]], top: +(s.info.origin[1] + top).toFixed(2) });
s.info.cuts = [
  // A deep cut keeps the slope of the 2 m ground grid under the lower floors, close to the walls.
  cut(-53.6, 5, -4.7, 38.3, W - 2.4), cut(-13.7, 33, -4.9, 44.4, W - 2.4), cut(-10, 4, 69.5, 34, 0),
  cut(-50.4, -20, -14, 5, 0), cut(-47.8, -66, -17, -34.6, -3.1), cut(-15, -27.3, 0.8, -21, B - 2), cut(-15, -21, 2.2, -10.6, B - 2), cut(3, -30, 60, 4, 0), cut(60, -8, 88, 36, 0),
];

// ---------------------------------------------------------------- shell
const walls = { old: [], front: [], back: [], pool: [], link: [] };
const shell = front({ s, ring, run, clear, doorway, walls, F, W, U, B, post, span });

// ---------------------------------------------------------------- floors on the ground
const maples = deck(s, 'court floor', [7.6, 0.4, 68.4, 34.7], F, maple, 0, { build: 'woodFloor', ...inner });
deck(s, 'court edge', [2.7, 0.4, 7.6, 34.7], F, 'tileFloor#b9b3a4', 0, inner);
deck(s, 'court edge', [68.4, 0.4, 71.9, 34.7], F, 'tileFloor#b9b3a4', 0, inner);
deck(s, 'lounge carpet', [2.7, -6.2, 61, 0.4], F, 'carpet#8d7f6d', 0, inner);
deck(s, 'arcade paving', [2.73, 34.7, 71.88, 38.4], F - 0.06, 'concrete#bfb7a7', 0, { size: 6.92 });
strips('hall floor', [61, 71.9], -40, 0.4, F, 'carpet#8d7f6d', 0, inner);
strips('end floor', [71.9, 77.68, 80.43, 88.5, 91.05], -40, 40, F, 'tileFloor#c9c1af', 0, inner);
strips('racquet floor', [9.4, 12.75, 25.18, 36.6], -18.5, -6.2, F, maple, 0, { build: 'woodFloor', ...inner });
strips('back corridor', [2.7, 12.75, 25.18, 36.6], -40, -18.5, F, 'concrete#a8a294', 0, inner);
deck(s, 'store floor', [2.7, -18.5, 9.4, -6.2], F, 'concrete#a8a294', 0, inner);
strips('studio floor', [36.6, 38, 51.29, 61], -40, -6.2, F, rubberRed, 0, inner);
const lobbyFloor = [
  ...deck(s, 'lobby floor', [-10.4, -1, 2.7, 20], F, terrazzo, 0, inner), ...deck(s, 'lobby floor', [-4.7, 20, 2.7, 38.6], F, terrazzo, 0, inner),
  s.poly('lobby floor', [[-10.4, 20], [-4.7, 20], [-4.7, 28.4], [-6.8, 27], [-8.6, 25], [-9.9, 22.6]], F, terrazzo, 0, inner),
];
s.floor('threshold', -3.05, 38.55, 1.18, 39.55, F, 'granite#a79c8c', 0, { t: 0.5 });
deck(s, 'link floor', [-13.9, -1, -10.4, 5.4], F, terrazzo, 0, inner);
deck(s, 'link floor', [-13.9, -21.2, 2.7, -1], F, terrazzo, 0, { ...inner, holes: [[-13.7, -26.6, -11.1, -19.2]] });
deck(s, 'link floor', [-13.9, -27.6, 0.96, -21.2], F, 'concrete#a8a294', 0, { ...inner, holes: [[-13.7, -26.6, -11.1, -19.2]] });
deck(s, 'climbing floor', [-14, 14.6, -4.7, 38.4], W, 'carpet#4a4d52', 0, inner);
deck(s, 'climbing floor', [-13.9, 38.4, -5.1, 43.8], W, 'carpet#4a4d52', 0, inner);
const weightFloor = deck(s, 'weight floor', [-53.6, 5.4, -14, 33.8], W, rubberRed, 0, { ...inner, size: 5 });
const cardio = deck(s, 'cardio deck', [-53.6, 33.8, -14, 38.4], F, rubberRed, 0, { ...inner, size: 5, t: 0.9 });
deck(s, 'cross corridor', [-50.6, -1.2, -13.9, 5.4], F, terrazzo, 0, { ...inner, size: 5.4 });
deck(s, 'locker floor', [-53.6, -24, -13.9, -1.2], F, 'granite#d9d3c5', 0, { ...inner, size: 5 });
deck(s, 'wet corridor', [-53.6, -33.8, -13.9, -24], F, poolTile, 0, { ...inner, size: 5 });
deck(s, 'dock apron', [-13.4, -31.4, 0.4, -27.5], B - 0.02, 'concrete#a59d8d', 0, { t: 0.7 });
deck(s, 'plant floor', [-13.8, -27.5, 0.9, -12], B, 'concrete#97928a', 0, inner);

// ---------------------------------------------------------------- the pools
export const lap = [-46, -50.2, -23.2, -36.5], leisure = [-46, -66, -34, -53.4], water = F - 0.12;
strips('pool deck', [-49.3, -46, -34, -32.04, -23.2, -13.85], -69, -33.9, F, poolTile, 0, { size: 4.6, ...inner, t: 0.3, holes: [lap, leisure] });
const basin = 'granite#a9d8dc', shelf = [[-46, -42.2, -1.05], [-42.2, -38.4, -1.35], [-38.4, -34.6, -1.67], [-34.6, -30.8, -1.99], [-30.8, -27, -2.31], [-27, -23.2, -2.45]];
for (const [a, b, lo] of shelf) { deck(s, 'lap basin', [a, lap[1], b, lap[3]], lo, basin, 0, { ...inner, size: 7, t: 0.3 }); for (const [y, k] of [[lap[1], 1], [lap[3], -1]]) run(s, 'basin wall', k > 0 ? [b, y] : [a, y], k > 0 ? [a, y] : [b, y], lo - 0.3, F - 0.3, basin, 0, { t: 0.2, inside: 1, most: 6 }); }
run(s, 'basin wall', [-46, lap[3]], [-46, lap[1]], -1.35, F - 0.3, basin, 0, { t: 0.2, inside: 1, most: 7 });
run(s, 'basin wall', [-23.2, lap[1]], [-23.2, lap[3]], -2.75, F - 0.3, basin, 0, { t: 0.2, inside: 1, most: 7 });
flight(s, 'Lap pool steps', [-42.1, -49.2, -1.05], [-45.9, -49.2, F], 1.7, 0, { m: basin, rails: [1] });
deck(s, 'leisure basin', leisure, -0.8, basin, 0, { ...inner, size: 6.4, t: 0.3 });
for (const [a, b] of [[[-34, -53.4], [-46, -53.4]], [[-46, -53.4], [-46, -66]], [[-46, -66], [-34, -66]], [[-34, -66], [-34, -53.4]]]) run(s, 'basin wall', a, b, -1.1, F - 0.3, basin, 0, { t: 0.2, inside: 1, most: 6.5 });
flight(s, 'Leisure pool steps', [-40, -56.2, -0.8], [-40, -53.5, F], 3.4, 0, { m: basin, rails: sides });
for (const [name, x, y, lo] of [['Lap ladder south', -24, lap[1] + 0.35, -2.45], ['Lap ladder north', -24, lap[3] - 0.35, -2.45], ['Lap ladder middle', -35.5, lap[3] - 0.35, -1.67], ['Leisure ladder', -45.6, -60, -0.8]]) s.ladders.push({ name, foot: s.world([x, y, lo]), height: +(F - lo + 0.15).toFixed(2) });

// ---------------------------------------------------------------- columns and the floor above
const under = U - 0.24, cols = [];
for (const x of [-48, -39.4, -30.8, -22.2]) for (const y of [11.4, 19.6, 27.8]) cols.push(post('gym column', x, y, W, under, 0.72, 'concrete#a9a499', 0, inner));
for (const x of [-48, -39.4, -30.8, -22.2]) cols.push(post('gym column', x, 33.9, W, under, 0.6, 'concrete#a9a499', 0, inner));
const gymFloor = deck(s, 'gym floor', [-53.6, 5.4, -14, 38.4], U, maple, 1, { build: 'slab', ...inner, size: 5, holes: [[-53.6, 9.6, -50.6, 17.2]] });
for (const x of [-44, -22]) for (const y of [-6, -14, -21]) cols.push(post('locker column', x, y, F, under, 0.5, wallPaint, 0, inner));
const backFloor = deck(s, 'court three floor', [-53.6, -33.7, -13.9, -1.2], U, 'woodFloor#c79a5e', 1, { build: 'slab', ...inner, size: 5 });
deck(s, 'upper corridor', [-50.6, -1.2, -13.9, 5.4], U, 'carpet#7d7468', 1, { ...inner, size: 5.4 });
deck(s, 'studio slab', [-10.9, -9.4, 2.7, 5.9], U, maple, 1, { build: 'slab', ...inner });
deck(s, 'upper link', [-13.9, -21.2, 2.7, -9.4], U, 'carpet#7d7468', 1, { ...inner, holes: [[-13.7, -10.6, -11.1, -2.2]] });
deck(s, 'upper link', [-13.9, -9.4, -10.9, 5.4], U, 'carpet#7d7468', 1, { ...inner, holes: [[-13.9, -10.6, -11.1, -2.2]] });
for (const x of [-9.6, -3.4]) for (const y of [-8.6, -1.4, 5]) cols.push(post('lobby column', x, y, F, under, 0.6, khaki, 0, inner));
for (const x of [-10.4, -3.4]) cols.push(post('link column', x, -15.4, F, under, 0.5, wallPaint, 0, inner));

// The running track. Round columns stand on its inner edge and go on to the roof.
export const T = [7.6, 0.4, 68.4, 34.7];
const hall = [];
const nodes = seq(9).map((i) => 7.6 + i * 7.6);
for (const x of nodes) for (const y of [0.55, 34.55]) { cols.push(round('court column', x, y, F, U - 0.24, 0.42, khaki, 0, inner)); hall.push(round('track column', x, y, U, 10.4, 0.42, khaki, 1, inner)); }
for (const y of [9.1, 17.6, 26.1]) for (const x of [7.75, 68.25]) { cols.push(round('court column', x, y, F, U - 0.24, 0.42, khaki, 0, inner)); hall.push(round('track column', x, y, U, 11.6, 0.42, khaki, 1, inner)); }
for (const x of nodes) cols.push(round('lounge column', x, -2.8, F, U - 0.24, 0.32, khaki, 0, inner));
const trackOpt = { size: 7.6, under: ceiling }, track = [
  ...deck(s, 'track north', [2.7, 34.7, 71.9, 38.3], U, trackGrey, 1, { ...trackOpt, size: 7.69 }),
  ...deck(s, 'track south', [2.7, -3, 71.9, 0.4], U, trackGrey, 1, { ...trackOpt, ...inner }),
  ...deck(s, 'track west', [2.7, 0.4, 7.6, 34.7], U, trackGrey, 1, { ...trackOpt, ...inner }),
  ...deck(s, 'track east', [68.4, 0.4, 71.9, 34.7], U, trackGrey, 1, { ...trackOpt, ...inner }),
];
for (const [a, b] of [[[T[0], T[1]], [T[2], T[1]]], [[T[0], T[3]], [T[2], T[3]]], [[T[0], T[1]], [T[0], T[3]]], [[T[2], T[1]], [T[2], T[3]]]]) s.trackRails = [...(s.trackRails ?? []), ...guard(s, 'track rail', a, b, U, 1, { most: 3.8 })];
strips('mezzanine', [36.6, 38, 51.29, 61, 71.9], -18.5, -3, U, rubberRed, 1, { ...inner, size: 5, holes: [[62.6, -13, 65.4, -6]] });
strips('end upper floor', [71.9, 77.68, 80.43, 88.5, 91.05], -40, 40, U, maple, 1, { ...inner, size: 4.4, holes: [[72.2, 24.4, 75.4, 31.4]] });

// ---------------------------------------------------------------- lobby
const L = -14;
// Piers between the lobby and the weights, painted boards over them, then the row of square windows.
const bays = seq(6).map((i) => 5.4 + 2.75 + i * 5.5);
walls.piers = run(s, 'lobby pier', [L, 5.4], [L, 38.4], W - 0.3, U - 0.3, cream, 0, { inside: 1, t: 0.7, build: 'concrete', holes: bays.map((at) => ({ at: at - 5.4, w: 4.1, z: 0.3, h: 3.5, edge: 0.7 })) });
walls.murals = run(s, 'mural wall', [L, 5.4], [L, 38.4], U - 0.3, 10.2, cream, 1, { inside: 1, t: 0.5, most: 5.5, holes: [{ at: 1.6, w: 1.9, z: 0.3, h: 2.5, edge: 0.4, label: 'gym door' }, { at: 30.4, w: 1.5, z: 0.3, h: 2.4, edge: 0.4, label: 'ledge door' }] });
walls.clere = run(s, 'lobby clerestory', [L, 5.4], [L, 38.4], 10.2, 14.9, cream, 2, { inside: 1, t: 0.5, holes: seq(12).map((i) => ({ at: 1.4 + i * 2.75, w: 1.25, z: 2.5, h: 1.25, edge: 0.4, fill: (q) => clear(s, q, { nx: 0, label: 'clerestory' }) })) });
// Between lobby and courts. The wide opening is the level way for horses.
s.gates.lobby = [];
walls.party = run(s, 'party wall', [2.7, 38.4], [2.7, -21.2], F - 0.3, U - 0.3, cream, 0, { inside: 1, t: 0.4, build: 'block', holes: [
  { at: 25.05, w: 4.6, z: 0.3, h: 3.3, label: 'courts opening' }, { at: 9, w: 2.2, z: 0.3, h: 2.5, label: 'courts door', fill: (q, h) => doorway(q, h) },
  { at: 40.4, w: 2.4, z: 0.3, h: 2.5, label: 'lounge door', fill: (q, h) => doorway(q, h) }, { at: 57.6, w: 1.8, z: 0.3, h: 2.4, label: 'corridor door', fill: (q, h) => doorway(q, h, { glassy: false }) }] });
walls.partyUp = run(s, 'party wall', [2.7, 38.4], [2.7, -21.2], U - 0.3, 8.4, cream, 1, { inside: 1, t: 0.4, build: 'block', holes: [
  ...[5, 14, 23].map((at) => ({ at, w: 3.4, z: 1.3, h: 2.2, fill: (q) => clear(s, q, { nx: 2, label: 'lobby window' }) })),
  { at: 40, w: 2.2, z: 0.3, h: 2.5, label: 'track door', fill: (q, h) => doorway(q, h) }] });
// The entrance floor steps down to the climbing floor along a low stone wall.
const curve = [[-10.4, 14.6], [-10.4, 20], [-9.9, 22.6], [-8.6, 25], [-6.8, 27], [-4.7, 28.4], [-4.7, 30.1]];
const curb = (a, b) => { const q = s.wall('stone kerb', a, b, W - 0.3, F + 0.5, 'ledgestone#d3c09c', 0, { inside: 1, t: 0.34, build: 'limestone', kind: 'partition' }); q.foot.box(0, 0, 1.24, hypot(b[0] - a[0], b[1] - a[1]) + 0.1, 0.42, 0.08, trim); guard(s, 'kerb rail', a, b, F + 0.54, 0, { h: 0.58, support: q }); };
for (let i = 0; i + 1 < curve.length; i++) curb(curve[i], curve[i + 1]);
curb([-4.7, 33.1], [-4.7, 38.2]);
guard(s, 'ramp rail', [-10.5, 5.6], [-10.5, 14.5], F, 0);
flight(s, 'Weight floor ramp', [-12.2, 14.7, W], [-12.2, 5.4, F], 3.2, 0, { steps: false, m: terrazzo, rails: [] });
flight(s, 'Climbing steps', [-6.7, 31.6, W], [-4.7, 31.6, F], 2.9, 0, { m: terrazzo });
flight(s, 'Lobby stair', [-12.4, -2.6, F], [-12.4, -10.6, U], 2.4, 0, { m: terrazzo });
flight(s, 'Weights stair', [-52, 8.2, W], [-52, 17.2, U], 2.6, 0, { m: concrete });
flight(s, 'Fields ramp', [-49.4, 22, W], [-53.2, 22, -0.05], 3, 0, { steps: false, m: rubberRed, rails: sides });
s.floor('fields sill', -54.5, 20.7, -53.2, 23.3, -0.05, 'concrete#bfb7a7', 0, { t: 0.6 });
flight(s, 'Corridor steps', [-30, 7.4, W], [-30, 5.4, F], 3.4, 0);
flight(s, 'Cardio steps', [-26.4, 31.8, W], [-26.4, 33.8, F], 2.4, 0);
flight(s, 'Cardio steps west', [-43.6, 31.8, W], [-43.6, 33.8, F], 2.4, 0, { name: 'Cardio steps west' });
flight(s, 'East stair', [73.8, 23.8, F], [73.8, 31.4, U], 2.6, 0);
flight(s, 'Lounge stair', [64, -13.4, F], [64, -6, U], 2.5, 0);
flight(s, 'Plant stair', [-12.4, -26.4, B], [-12.4, -19.2, F], 2.4, 0);
for (const [a, b] of [[[-53.5, 33.75], [-44.9, 33.75]], [[-42.3, 33.75], [-27.7, 33.75]], [[-25.1, 33.75], [-14.4, 33.75]]]) guard(s, 'cardio rail', a, b, F, 0);

// ---------------------------------------------------------------- rooms
const D = (at, w = 1.8, glassy = false) => ({ at, w, z: 0.3, h: 2.4, fill: (q, h) => doorway(q, h, { leaves: w > 1.3 ? 2 : 1, glassy }) });
const P = (label, a, b, m, holes, opt = {}) => room(s, label, a, b, F - 0.3, U - 0.3, m, 0, { t: 0.2, build: 'block', holes, ...opt });
const lockTile = 'tileFloor#cdc6b4', bk = 'block#d9cdb0';
walls.cross = run(s, 'corridor wall', [-14, 5.4], [-50.6, 5.4], W - 0.3, U - 0.3, cream, 0, { inside: 1, t: 0.4, build: 'block', holes: [{ at: 16, w: 3.6, z: 0.9 + 0.3, h: 2.6 }, { at: 30, w: 2, z: 1.2, h: 2.4, label: 'weights window', fill: (q) => clear(s, q, { nx: 1 }) }] });
P('locker wall', [-50.6, -1.2], [-13.9, -1.2], bk, [D(6), { at: 18.4, w: 3, z: 0.3, h: 2.8, label: 'pool corridor' }, D(31)]);
P('corridor side', [-34.2, -33.7], [-34.2, -1.2], bk, [D(4), D(18)]); P('corridor side', [-30.2, -33.7], [-30.2, -1.2], bk, [D(4), D(18)]);
P('locker wall', [-34.2, -24], [-50.6, -24], lockTile, [D(7)]); P('locker wall', [-13.9, -24], [-30.2, -24], lockTile, [D(9)]);
P('link wall', [-13.9, -27.5], [-13.9, -1.2], cream, [D(11.5, 1.8)], { t: 0.3 });
P('pool wall', [-13.9, -33.8], [-49.4, -33.8], bk, [
  ...[4, 9.2].map((at) => ({ at, w: 3.6, z: 1, h: 2.4, fill: (q) => clear(s, q, { nx: 1, ny: 0, label: 'classroom window' }) })), D(17.9, 2.4, true), D(13.3, 1),
  ...[23.4, 29.4].map((at) => ({ at, w: 3.6, z: 1, h: 2.4, fill: (q) => clear(s, q, { nx: 1, label: 'guard window' }) }))], { t: 0.4 });
P('link end wall', [0.9, -21.2], [-11, -21.2], cream, [D(3.4, 1.8)]);
// Racquetball: glass fronts under numbers, block piers between them.
s.courtsAt = seq(4).map((i) => 9.4 + i * 6.8);
for (const [i, x] of s.courtsAt.entries()) {
  const q = s.wall('racquet front', [x + 6.7, -6.2], [x + 0.1, -6.2], F, F + 6.1, null, 0, { inside: 1, t: 0.14, kind: 'partition', build: 'steelColumn', hole: [-2.35, 0, 2.35, 6.05] }), f = q.foot;
  for (const k of sides) f.box(k * 2.85, 0, 3.05, 1, 0.5, 6.1, 'block#d8bf8c', 60);
  for (const [n, u, w, lo, h] of [[0, -1.6, 1.4, 0, 2.6], [1, 1.45, 1.7, 0, 2.6], [2, -1.18, 2.3, 2.6, 3.45], [3, 1.18, 2.3, 2.6, 3.45]]) {
    const g = s.panel('racquet glass', turn([u, 0, lo + h / 2 - 3.05], q.a, q.p), q.a, [w, h, 0.05], 'window', 'glass', 0, { inside: 1, supports: [q] });
    for (const k of sides) for (const v of [0.12, 0.88]) g.box(k * (w / 2 - 0.05), 0, (v - 0.5) * h, 0.09, 0.09, 0.13, black);
    s.panes.push({ panel: g.id, position: s.world(g.p), yaw: +(s.info.yaw + q.a).toFixed(4), w, h, tint: 1 });
  }
  f.text(String(i + 1), 1.4, 0.09, 4, 0.42, 0.95, 'paint#4a4c4a');
}
for (const x of [9.4, 16.2, 23, 29.8, 36.6]) room(s, 'racquet side', [x, -18.4], [x, -6.4], F, 6.4, 'paint#f1eee4', 0, { t: 0.2, build: 'block', most: 6 });
run(s, 'racquet back', [9.4, -18.5], [36.6, -18.5], F, 6.4, 'paint#f1eee4', 0, { inside: 1, kind: 'partition', build: 'block', t: 0.2, most: 6.8, back: bk });
strips('racquet ceiling', [9.4, 12.75, 25.18, 36.6], -18.5, -6.2, 6.62, 'paint#f1eee4', 1, { ...inner, size: 6.8 });
// Studio, stair core, offices along the south side.
const P1 = (label, a, b, holes = [], m = wallPaint) => P(label, a, b, m, holes);
P1('studio wall', [36.6, -6.2], [61.4, -6.2], [D(4, 2.4, true), { at: 9.4, w: 3.4, z: 1, h: 2.2, fill: (q) => clear(s, q, { nx: 1 }) }, D(17.6, 1), D(22.4, 1.8)]);
P1('studio wall', [50.8, -28.8], [50.8, -6.2], [D(18, 1)]); P1('studio wall', [61.4, -30.8], [61.4, -6.2], [D(20, 1.4)]);
P1('office wall', [36.6, -18.5], [61.4, -18.5], [D(3, 1.8), D(20, 1.4)]);
P1('store wall', [2.7, -10.6], [9.4, -10.6], [D(3.4, 1.6)]); P1('store wall', [9.4, -18.5], [9.4, -6.2], []);
// East end: a broad hall straight through to the roll door in the curve.
P('court end wall', [71.9, 37], [71.9, -17], wallPaint, [{ at: 23.65, w: 4.6, z: 0.3, h: 3.3, label: 'courts east opening' }, D(9, 1.8, true), D(39, 2, true)], { t: 0.4 });
P1('hall wall', [72.1, 10.6], [90.6, 10.6], [D(6, 1.8), D(14, 1)]); P1('hall wall', [90, 19.8], [72.1, 19.8], [D(5, 1.8), D(13.1, 2.2)]);
P1('end wall', [81.4, 0], [81.4, 10.6], [D(7, 1)]); P1('end wall', [79.2, 19.8], [79.2, 31], [D(3, 1)]);
const P2 = (label, a, b, holes = [], m = wallPaint, hi = 11.5, opt = {}) => run(s, label, a, b, U - 0.02, hi, m, 1, { inside: 1, kind: 'partition', build: 'block', t: 0.24, holes: holes.map((h) => ({ ...h, z: h.z - 0.28 })), ...opt });
walls.upper = [
  ...P2('upper end wall', [71.9, 37], [71.9, -17], [D(4, 2, true), D(39, 2, true)], 'block#c6bc9c'), ...P2('room C wall', [77.6, 36.8], [77.6, -9.8], [D(8, 1.8), D(33, 1.8)]),
  ...P2('mezzanine wall', [36.6, -3.2], [36.6, -18.5], []), ...P2('mezzanine wall', [36.6, -18.5], [71.6, -18.5], [], wallPaint),
  ...P2('racquet over', [2.9, -6.2], [36.6, -6.2], [], 'block#c6bc9c', 11.5), ...P2('stair core wall', [39, -16], [49.4, -16], []), ...P2('stair core wall', [49.4, -10.6], [39, -10.6], [D(9.65, 1.2)]), ...P2('stair core wall', [49.4, -16], [49.4, -10.6], []), ...P2('stair core wall', [39, -10.6], [39, -16], []),
];
// Way to the roof, inside the block that the lidar shows standing 2 m over it.
s.floor('roof landing', 47, -15.8, 49.3, -10.8, 8.05, concrete, 1, { ...inner, supports: nearest(walls.upper, 49, -13, 3) });
flight(s, 'Roof stair lower', [40.2, -11.9, U], [47, -11.9, 8.05], 2, 1, { supports: nearest(walls.upper, 44, -12, 4) });
flight(s, 'Roof stair upper', [47, -14.7, 8.05], [40.2, -14.7, 11.94], 2, 1, { supports: nearest(walls.upper, 44, -15, 4) });
// Upper rooms round the lobby.
s.leaning = [];
walls.studio = [
  ...run(s, 'studio side', [-10.9, 5.6], [-10.9, -9.4], U - 0.02, 14.6, 'woodFloor#d7b681', 1, { inside: 1, kind: 'partition', build: 'drywall', t: 0.24, holes: [{ ...D(12, 1.8), z: 0.02 }] }),
  ...run(s, 'studio side', [-10.9, -9.4], [2.5, -9.4], U - 0.02, 14.6, wallPaint, 1, { inside: 1, kind: 'partition', build: 'drywall', t: 0.24, holes: [{ ...D(8, 1.8), z: 0.02 }] }),
];
walls.link2 = P2('upper corridor wall', [-50.6, 5.4], [-14, 5.4], [D(6, 2), D(29, 2.2)], cream, 14.6);
walls.link3 = P2('upper corridor wall', [-14, -1.2], [-50.6, -1.2], [D(6, 2.2), D(28, 2)], cream, 14.6);
walls.link4 = P2('upper link wall', [-13.9, -1.2], [-13.9, -21.2], [D(13, 2)], cream, 14.6);
guard(s, 'stair guard', [-11.05, -2.2], [-11.05, -10.5], U, 1); guard(s, 'stair guard', [-13.8, -2.1], [-11.1, -2.1], U, 1); guard(s, 'balcony rail', [-13.7, 5.4], [-11, 5.4], U, 1);
guard(s, 'stair guard', [-50.55, 9.6], [-50.55, 17.1], U, 1); guard(s, 'stair guard', [-53.5, 9.5], [-50.6, 9.5], U, 1);
guard(s, 'stair guard', [75.45, 24.4], [75.45, 31.4], U, 1); guard(s, 'stair guard', [72.2, 24.3], [75.4, 24.3], U, 1);
guard(s, 'stair guard', [62.55, -13], [62.55, -6], U, 1); guard(s, 'stair guard', [65.45, -13], [65.45, -6], U, 1); guard(s, 'stair guard', [62.6, -13.1], [65.4, -13.1], U, 1);
guard(s, 'stair guard', [-11, -26.5], [-11, -19.2], F, 0); guard(s, 'stair guard', [-13.7, -26.7], [-11.1, -26.7], F, 0);
guard(s, 'lounge rail', [2.9, -3.05], [36.4, -3.05], U, 1);
// Slanted glass of the studio over the lobby: a timber box with a leaning window, as in the architect's view.
{
  const lo = U, top = 8.9, y0 = 5.9, y1 = 7.1, parts = 5;
  const sill = run(s, 'box sill', [2.5, y0], [-10.9, y0], 3.2, lo + 0.35, 'woodFloor#d7b681', 1, { inside: 1, kind: 'partition', build: 'drywall', t: 0.3 });
  const head = run(s, 'box head', [2.5, y1], [-10.9, y1], top, 14.6, 'woodFloor#d7b681', 1, { inside: 1, kind: 'partition', build: 'drywall', t: 0.3, supports: walls.studio });
  for (let i = 0; i < parts; i++) {
    const a = 2.5 - (13.4 * i) / parts, b = 2.5 - (13.4 * (i + 1)) / parts, len = hypot(top - lo - 0.35, y1 - y0), x = (a + b) / 2, w = a - b;
    const q = s.panel('leaning glass', [x, (y0 + y1) / 2, (top + lo + 0.35) / 2], PI, [w, len, 0.08], 'window', 'glass', 1, { inside: 1, supports: [sill[min(i, sill.length - 1)]] }, atan2(y1 - y0, top - lo - 0.35));
    for (const k of sides) q.box(k * (w / 2 - 0.03), 0, 0, 0.07, 0.12, len, 'paint#24292d', 60);
    for (const v of [-0.5, -0.17, 0.5]) q.box(0, 0, v * (len - 0.07), w, 0.12, 0.07, 'paint#24292d');
    s.panes.push({ panel: q.id, position: s.world(q.p), yaw: +(s.info.yaw + PI).toFixed(4), pitch: +atan2(y1 - y0, top - lo - 0.35).toFixed(4), w: +w.toFixed(3), h: +len.toFixed(3) });
  }
}
// Plant room under the link, level with the service yard.
const plant = (a, b, holes = []) => run(s, 'plant wall', a, b, B - 0.3, F - 0.24, 'block#a9a396', 0, { inside: 1, build: 'block', t: 0.3, holes });
plant([-13.8, -12], [0.9, -12]); plant([0.9, -12], [0.9, -27.4]); plant([-13.8, -27.4], [-13.8, -12]);
for (const y of [-17.4, -22.6]) cols.push(post('plant column', -5.6, y, B, F - 0.24, 0.5, 'concrete#97928a', 0, inner));

// ---------------------------------------------------------------- roofs
const old = [...walls.old, ...hall, ...walls.upper, ...walls.partyUp];
walls.partyTop = run(s, 'party wall', [2.7, 38.4], [2.7, -21.2], 8.4, 15, cream, 2, { t: 0.4, build: 'studStucco', supports: undefined, holes: [4.4, 9.6, 14.8, 20, 25.2].map((at) => ({ at, w: 1.25, z: 4.5, h: 1.25, edge: 0.6, fill: (q) => clear(s, q, { nx: 0 }) })) });
const truss = (x, y0, y1, z, h, st, carriers, m = 'paint#ded8c8', vertical = true) => {
  const ends = [...nearest(carriers, x, y0, 2), ...nearest(carriers, x, y1, 2)];
  const q = s.wall('truss', [x, y0], [x, y1], z, z + h, null, st, { inside: 1, t: 0.3, build: 'steelColumn', supports: ends }), len = y1 - y0, f = q.foot, n = max(4, 2 * Math.round(len / 3));
  for (const v of [0.08, h - 0.08]) f.box(0, 0, v, len, 0.2, 0.15, m);
  for (let i = 0; i < n; i++) f.rod([-len / 2 + (len * i) / n, 0, i % 2 ? h - 0.1 : 0.1], [-len / 2 + (len * (i + 1)) / n, 0, i % 2 ? 0.1 : h - 0.1], 0.045, m, 5, 0.045, false);
  return q;
};
const hallTruss = nodes.map((x) => truss(x, 0.4, 34.7, 10.4, 1.2, 1, hall)), carry = (list, n = 3) => (q) => (q.props.supports = nearest(list, q.p[0], q.p[1], n).map((v) => v.name).join(','));
const lid = { kind: 'roof', build: 'steelDeck', t: 0.24, under: 'corrugated#d8d2c2', need: 0.3 };
const oldRoofs = [...deck(s, 'court roof', [2.72, 0.4, 71.9, 34.7], 11.9, oldRoof, 2, { ...lid, size: 7.6 }), ...deck(s, 'track roof', [2.72, 34.7, 71.9, 38.36], 11.9, oldRoof, 2, { ...lid, size: 7.7, under: ceiling }),
  ...strips('south roof', [2.72, 12.75, 25.18, 38, 51.29, 61, 71.9], -40, 0.4, 11.9, oldRoof, 2, { ...lid, size: 6.8, under: ceiling, holes: [[39, -16, 47.2, -10.6]] }), ...strips('end roof', [71.9, 77.68, 80.43, 88.5, 91.05], -40, 40, 11.9, oldRoof, 2, { ...lid, size: 5.4, under: ceiling })];
oldRoofs.forEach(carry([...old, ...hallTruss]));
s.floor('roof stair head', 38.7, -15.8, 40.2, -13.6, 11.94, concrete, 2, { supports: nearest(walls.upper, 39, -15, 2) });
// Penthouse over the roof stair.
const pent = (a, b, holes = []) => run(s, 'penthouse', a, b, 11.8, 14, cream, 2, { build: 'studStucco', t: 0.2, holes, supports: nearest(walls.upper, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 3) });
const pents = [...pent([39, -10.6], [49.4, -10.6]), ...pent([49.4, -10.6], [49.4, -16]), ...pent([49.4, -16], [39, -16]), ...pent([39, -16], [39, -10.6], [{ at: 1.3, w: 1.3, z: 0.1, h: 2.05, fill: (q, h) => doorway(q, h, { leaves: 1, glassy: false }) }])];
for (const x of [39, 44.2]) s.floor('penthouse roof', x, -16.1, x + 5.3, -10.5, 14.2, oldRoof, 3, { ...lid, supports: nearest(pents, x + 2.6, -13.3, 4) });

const night = 'paint#25262a'; // the deck over the lobby is painted out above the white waves
/** A tiled skirt of slopes round a flat top, from the eave up. Hips are cut into the end pieces. */
function mansard([x, y, X, Y], eave, inset, rise, carriers, m) {
  const pitch = atan2(rise, inset), len = hypot(rise, inset), t = 0.26, out = [];
  for (const [A, C] of [[[x, y], [X, y]], [[X, y], [X, Y]], [[X, Y], [x, Y]], [[x, Y], [x, y]]]) {
    const Ld = hypot(C[0] - A[0], C[1] - A[1]), a = atan2(C[1] - A[1], C[0] - A[0]), n = max(1, ceil((Ld - 2 * inset) / 5.6)), cuts = [0, ...seq(n + 1).map((i) => inset + ((Ld - 2 * inset) * i) / n), Ld];
    for (let i = 0; i + 1 < cuts.length; i++) {
      const [u, v] = [cuts[i], cuts[i + 1]], w = v - u, mid = (u + v) / 2, h = len / 2;
      const shape = i === 0 ? [[-w / 2, -h], [w / 2, -h], [w / 2, h]] : i === cuts.length - 2 ? [[-w / 2, -h], [w / 2, -h], [-w / 2, h]] : [[-w / 2, -h], [w / 2, -h], [w / 2, h], [-w / 2, h]];
      const c = turn([mid, inset / 2], a, A), q = s.panel('tile slope', [c[0], c[1], eave + rise / 2 - t / 2], a, [w, len, t], 'roof', 'trussTile', 4, { outline: shape.flat(), supports: nearest(carriers, c[0], c[1], 3), need: 0.3 }, pitch);
      q.face(m, ...shape.map((p) => [...p, t / 2])); q.face(c[0] > -14.6 && c[1] > 4 ? night : 'paint#d9d2c0', ...[...shape].reverse().map((p) => [...p, -t / 2]));
      q.face(trim, [-w / 2, -h, -t / 2], [w / 2, -h, -t / 2], [w / 2, -h, t / 2], [-w / 2, -h, t / 2]);
      if (i === 0) q.rod([-w / 2, -h, t / 2], [w / 2, h, t / 2], 0.13, m, 5, 0.13, false);
      out.push(q);
    }
  }
  return out;
}
const upperFront = [...walls.front, ...walls.clere, ...walls.murals, ...walls.partyTop, ...walls.link2], upperBack = [...walls.back, ...walls.link3, ...walls.link4];
const frontTruss = seq(9).map((i) => truss(-48.4 + i * 5.7, 5.4, 38.4, 14.7, 1.5, 3, upperFront)), backTruss = seq(6).map((i) => truss(-48.4 + i * 5.9, -33.6, -2.2, 14.7, 1.5, 3, upperBack));
mansard([-54.5, 4.8, 3.4, 39.3], 15, 6.2, 3.1, [...upperFront, ...frontTruss], tileRoof);
deck(s, 'high roof', [-48.4, 10.9, -14, 33.2], 18.1, flatRoof, 4, { ...lid, size: 5.8 }).forEach(carry(frontTruss, 2));
deck(s, 'high roof', [-14, 10.9, -2.7, 33.2], 18.1, flatRoof, 4, { ...lid, size: 5.8, under: night }).forEach(carry(frontTruss, 2));
mansard([-54.5, -34.4, -13.5, -1.6], 15, 6.2, 3.1, [...upperBack, ...backTruss], tileRoof);
deck(s, 'high roof', [-48.4, -28.3, -19.6, -7.7], 18.1, flatRoof, 4, { ...lid, size: 5.8 }).forEach(carry(backTruss, 2));
deck(s, 'link roof', [-51, -1.6, -13.9, 5.2], 14.8, flatRoof, 3, { ...lid, size: 6.8, under: ceiling }).forEach(carry([...walls.link2, ...walls.link3], 3));
deck(s, 'link roof', [-13.9, -21.2, 2.7, 5], 14.8, flatRoof, 3, { ...lid, size: 6.6, under: ceiling }).forEach(carry([...walls.studio, ...walls.link, ...walls.partyTop, ...walls.link4], 3));
const poolTruss = seq(6).map((i) => { const x = -46.4 + i * 5.7; return truss(x, max(-68.7, span(x)[0] + 0.3), -34, 8.8, 1.2, 1, [...walls.pool, ...walls.back.filter((q) => q.p[2] < 10)], 'paint#f1f0ea'); });
strips('pool roof', [-49.2, -32.04, -14], -69, -33.9, 10.3, flatRoof, 2, { ...lid, size: 5.8, under: 'corrugated#eeece4' }).forEach(carry([...poolTruss, ...walls.pool], 3));

// ---------------------------------------------------------------- climbing towers: solid rock in the corner of the lobby
s.ladders.push({ name: 'Climbing wall to the lobby ledge', foot: s.world([-10.2, 36.1, W]), height: +(U - W + 0.1).toFixed(2) });
s.ladders.push({ name: 'Climbing wall, tower face', foot: s.world([-10.2, 41, W]), height: 15.4 });
const ledge = s.floor('climbing ledge', -14.1, 33.4, -10.9, 38.2, U, 'steel#8f9492', 1, { ...inner, build: 'steelDeck', supports: nearest([...walls.piers, ...walls.murals], -14, 36, 3) });
guard(s, 'ledge rail', [-13.6, 33.4], [-10.9, 33.4], U, 1, { support: ledge }); guard(s, 'ledge rail', [-10.9, 33.4], [-10.9, 35.2], U, 1, { support: ledge }); guard(s, 'ledge rail', [-10.9, 37.1], [-10.9, 38.2], U, 1, { support: ledge });

const ctx = { s, F, W, U, B, T, lap, leisure, water, walls, maples, weightFloor, gymFloor, backFloor, lobbyFloor, cardio, track, cols, hall, hallTruss, frontTruss, backTruss, poolTruss, shell, nearest, post, span, nodes };
if (!process.argv.includes('--bare')) dress(ctx);
if (!process.argv.includes('--bare')) cavalry(ctx);
if (!process.argv.includes('--bare')) weightWall(ctx, helpers(s).thing);

// ---------------------------------------------------------------- places and routes
const names = {
  'Main doors': [-1, 40.4, 0.1], Lobby: [-3, 14, F], 'Front desk': [-1.6, 2.6, F], 'Lobby opening to the courts': [1.6, 13, F], 'Climbing floor': [-9.4, 33, W], 'Climbing ledge': [-12.2, 36.6, U],
  'Court centre 1': [18, 17.5, F], 'Court centre 2': [38, 17.5, F], 'Court centre 3': [58, 17.5, F], 'Court gate inside': [33.85, 32.6, F], 'Court gate outside': [33.85, 40.6, 0.05], 'East hall': [80, 15.6, F], 'East roll door inside': [87.8, 16.6, F], 'East roll door outside': [94, 17.6, -0.05],
  'Track corner north': [5, 36.6, U], 'Track corner east': [70, 36.6, U], 'Track corner south': [70, -1.6, U], 'Track corner west': [5, -1.6, U],
  'Weight floor star': [-34, 23, W], 'Weights fields door': [-53.7, 22, -0.05], 'Weights fields door outside': [-56.4, 22, -0.1], 'Upstairs gym': [-32, 22, U], 'Court three': [-34, -17, U], 'Room A over the lobby': [-4, -2, U], 'Room C': [82, 14, U],
  'Pool deck corner north': [-47.6, -35.2, F], 'Pool deck corner east': [-16, -35.6, F], 'Pool deck corner south': [-32.8, -67.2, F], 'Pool deck corner west': [-47.8, -67.4, F], 'Wet classroom': [-20, -25.6, F],
  'Locker room one': [-40, -8.8, F], 'Locker room two': [-17, -8.8, F], 'Racquetball lounge': [22, -4.6, F], 'Boxing studio': [44, -13, F], 'Plant room': [-7.6, -20, B], 'Service yard': [-4, -31, -3.7],
  'Roof by the stair': [37, -14.7, 11.9], 'Roof over the courts': [30, 18, 11.9],
};
for (const [name, p] of Object.entries(names)) s.place(name, ...p);
const via = (name, ...p) => s.route(name, ...p);
via('Main doors to courts', [-1, 41, 0.1], [-1, 37, F], [-1, 13.3, F], [12, 13.3, F], [18, 17, F]);
via('Lobby stair to track', [-6, 1.4, F], [-12.4, 1.4, F], [-12.4, -2.4, F], [-12.4, -10.7, U], [-12.4, -12.6, U], [-8, -12.4, U], [0.4, -1.8, U].map((v, i) => [0.4, -11.4, U][i]), [0.4, -11.4, U]);
via('Upper link to track', [0.4, -11.4, U], [-3, -11.4, U], [-3, -7, U], [0.6, -1.6, U], [5, -1.6, U]);
via('Ramp to weights', [-6, 3, F], [-12.2, 3.4, F], [-12.2, 15.6, W], [-12.2, 19.2, W], [-18, 19.2, W], [-34, 23.6, W]);
via('Climbing steps', [-1, 31.6, F], [-4, 31.6, F], [-7, 31.6, W], [-9.4, 33, W], [-9.4, 42, W]);
via('Ledge to gym', [-12.2, 36.2, U], [-16, 35.8, U], [-20, 30, U]);
via('Weights to gym', [-34, 8, W], [-44, 8, W], [-46, 6.8, W], [-52, 6.8, W], [-52, 17.3, U], [-51.8, 19, U], [-48, 19, U], [-32, 22, U], [-20, 9, U], [-16, 7, U], [-12.6, 7, U].map((v, i) => [-16, 7, U][i]));
via('Gym to upper corridor and court three', [-20, 9, U], [-21.6, 7, U], [-21.6, 2, U], [-20, 1, U], [-20, -4, U], [-34, -17, U]);
via('Weights to the fields', [-34, 23, W], [-48.6, 22, W], [-53, 22, -0.05], [-57, 22, -0.1]);
via('Weights to the cardio deck', [-26.4, 30, W], [-26.4, 35.6, F], [-43.6, 35.6, F], [-43.6, 30, W]);
via('Track loop', [5, 36.6, U], [70, 36.6, U], [70, -1.4, U], [5, -1.4, U], [5, 36.6, U]);
via('Courts to track, east stair', [66, 13.4, F], [74, 13.4, F], [76.9, 17, F], [76.9, 21.6, F], [73.8, 22.6, F], [73.8, 31.5, U], [73.8, 33, U], [70, 33, U]);
via('Courts to track, lounge stair', [64.4, 3, F], [64.6, -4, F], [66.6, -8, F], [66.6, -14.6, F], [64, -14.6, F], [64, -5.9, U], [64, -1.4, U]);
via('East hall to the stair door', [76.9, 21.6, F], [76.9, 35.6, F], [77.2, 39.6, 0.05]);
via('Lobby to pool', [-4, 3, F], [-12, 2, F], [-32.2, 2, F], [-32.2, -31.6, F], [-31.8, -35.6, F]);
via('Pool deck loop', [-31.8, -35.2, F], [-21.2, -35.2, F], [-21.2, -51.8, F], [-32.4, -51.8, F], [-32.4, -67, F], [-47.6, -67.4, F], [-47.6, -35.2, F], [-31.8, -35.2, F]);
via('Pool door to the fields', [-47.6, -36.8, F], [-51.1, -36.8, F], [-51.1, -40, F], [-51.1, -47.6, -2.5], [-56, -47.6, -2.7]);
via('Out of the lap pool', [-36, -43, -1.67], [-41.4, -48, -1.35], [-41.9, -49.2, -1.35], [-46.6, -49.2, F]);
via('Out of the leisure pool', [-40, -61, -0.8], [-40, -56.4, -0.8], [-40, -52.6, F]);
via('Locker rooms', [-44.6, 2, F], [-44.6, -4, F], [-36, -14, F], [-32.2, -15.7, F], [-28, -15.7, F], [-17.2, -15.7, F], [-17.2, -4, F], [-19.6, -3.6, F], [-19.6, 2, F]);
via('Cross corridor to the west door', [-32, 2, F], [-49, 2.2, F], [-53.4, 2.2, 0.5]);
via('Yard to plant room to lobby', [-9.4, -31, -3.7], [-9.4, -26, B], [-9.4, -25, B], [-9.8, -26.9, B].map((v, i) => [-9.4, -26.6, B][i]), [-12.4, -26.7, B], [-12.4, -19, F], [-12.4, -17.4, F], [-8, -17.6, F], [-6, -10, F]);
via('Dock', [-4.4, -31, -3.7], [-4.4, -24, B]);
via('Back corridor and service door', [-3, -17, F], [-3, -19.6, F], [6.1, -19.6, F], [6.1, -23.6, 0]);
via('Back corridor to the studio', [6.1, -19.6, F], [20, -20, F], [35, -21, F], [39.6, -21.6, F], [39.6, -13, F], [40.6, -8, F], [40.6, -4.4, F], [12, -4.4, F], [5, -1.8, F], [1, -2, F]);
via('Mezzanine to roof', [52, -3.7, U], [40.6, -3.8, U], [39.75, -9, U], [39.75, -11.9, U], [47.6, -11.9, 8.05], [48.2, -14.7, 8.05], [40.2, -14.7, 11.94], [36.6, -14.7, 11.9], [30, 10, 11.9]);
via('End rooms upstairs', [70, 33, U], [76.5, 33, U], [76.5, 22, U], [74.6, 14, U], [74.6, 3.8, U], [80, 3.8, U], [84, 14, U]);
for (const k of ['Court centre 1', 'Court centre 2', 'Court centre 3']) void k;
const W3 = (...ps) => ps.map((p) => s.world(p));
s.extra = { pools: [['lap', lap, 1.05], ['leisure', leisure, 1.05]].map(([name, [x, y, X, Y], swim]) => ({ name, outline: [[x, y], [X, y], [X, Y], [x, Y]].map((p) => { const w = s.world([...p, 0]); return [w[0], w[2]]; }), level: +(s.info.origin[1] + water).toFixed(3), swim })), horse: [
  ['courts to lobby and out of the main doors', W3([38, 17.5, F], [16, 13.35, F], [-0.93, 13.35, F], [-0.93, 36.4, F], [-0.93, 43, 0.15]), ['front']],
  ['courts through the gate to the arcade', W3([33.85, 17.5, F], [33.85, 36.4, F], [33.85, 42, 0.1]), ['court']],
  ['courts through the east hall to the roll door', W3([58, 13.35, F], [76, 13.35, F], [85, 16.5, F], [92.6, 17.65, 0.1]), ['east']],
], panes: s.panes, ladders: s.ladders, gates: Object.fromEntries(Object.entries(s.gates).map(([k, v]) => [k, v.map((q) => q.id)])), sheets: s.sheets ?? [] };
// Indoors nothing rains: no streaks or splashes on paint, steel and floors. The army's things keep their dirt.
for (const q of s.panels) for (const k of Object.keys(q.channels)) {
  const dry = q.props.inside || /^(paint|block|ceilingTile|granite|tileFloor)/.test(k);
  if (q.props.set || k.includes('@') || !dry) continue;
  const to = (q.props.inside && k === cream ? 'paint#ece3d0' : k).replace(/(#\w{6})/, '$1@0'), from = q.channels[k], into = q.channels[to];
  if (into) { const n = into.p.length / 3; into.p.push(...from.p); into.n.push(...from.n); into.i.push(...from.i.map((i) => i + n)); } else q.channels[to] = from;
  delete q.channels[k];
}
s.info.lowLimit = 0.024; s.info.lowShare = 0.07; // the machines of the weight floor are many and small
fsWrite();
await s.save(notes);
import fs from 'node:fs';
function fsWrite() { fs.writeFileSync(new URL('hero.json', s.dir), JSON.stringify(s.info, null, 1) + '\n'); }
