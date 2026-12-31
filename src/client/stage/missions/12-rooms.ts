import { libraryId, floorUnder } from '../../../shared/library-furniture.ts';
import * as T from 'three/webgpu';
import type { Vec3 } from '../../../shared/types.ts';
import type { ClientContext } from '../../core/context.ts';
import { render } from '../../render/api.ts';
import { shape, type ThingName } from '../things/index.ts';
import { look, Make, mix, w, type Draw, type Look, type P2 } from '../things/make.ts';
import { material } from '../things/material.ts';
import type { Frame } from '../score.ts';

// The halls of a library in the second week of an army that copies books. Every floor is there for one thing:
//   1 what may burn: shelves sawn up, covers torn off, the pages tied and kept. The machines stand behind tables like prisoners.
//   2 the gate: whatever comes in is counted in rows of ten. The kitchen is where the copiers were. The way to the street is blocked.
//   3 the sorting: by tongue, each heap has its sign on the floor. Maps in a room of their own.
//   4 the school: benches before a board, two copies on every desk, pages that dry, beds for the shift that writes at night.
//   5 the old books: no flame, no paper on the floor, cords from shelf to shelf for one who does not see.
//   6 where they sleep and eat, and where pages hang to dry. Everybody has got up and gone to write.
//   7 what is finished, in rows along the walls, and more desks than there are writers.
// No lamp here burns: in this mission a light is a man (12.ts), so whatever stands alone is cold.
//
// Metres of the house: x along its short side to the east, z along its long side to the south, the floors as below. The house itself is
// turned by eight degrees, and everything here hangs on one anchor that is turned with it. One draw call for each kind of thing.
export const HOUSE = { at: [-407.49, 0, 43.915] as Vec3, yaw: 0.13859016089834197 };
export const FLOORS = [-3, 3.18, 8.6, 13, 17.4, 21.8, 26.2];

const r = (i: number): number => { const n = Math.sin(i * 127.1 + 3.7) * 43758.5453; return n - Math.floor(n); };
const HALF = Math.PI / 2;

// ---- What things are made of
const BINDINGS = [0x543438, 0x44727c, 0x503f37, 0xaf844b, 0x354357, 0xc5b697, 0x793d33, 0x4a5844].map((c, i) => look(i % 3 ? 'leather' : 'cloth', c, { wear: 0.15 }));
const bound = (i: number) => BINDINGS[Math.floor(r(i) * BINDINGS.length)];
const page = look('paper', 0xddd1b4, { edge: 0 }), white = look('paper', 0xe4e0d4, { edge: 0 }), ink = look('paper', 0x29262a, { edge: 0 }), red = look('paper', 0x9c3527, { edge: 0 });
const oak = look('wood', 0x9a6c42), raw = look('wood', 0xc19a69), dark = look('wood', 0x59402c), steel = look('metal', 0x7d8386), tin = look('metal', 0x8b8a82, { rough: 0.55 }), soot = look('metal', 0x35332f, { rough: 0.8 });
const grey = look('plastic', 0x33363a), ivory = look('plastic', 0xc9c4b6), glass = look('plastic', 0x15191d, { rough: 0.2 }), rubber = look('rubber', 0x24262a), wax = look('paper', 0xd9cda6, { rough: 0.5, edge: 0 }), wool = look('cloth', 0x5b5547), stripe = look('cloth', (_x, _y, z) => (Math.abs((z * 5) % 1) < 0.24 ? 0x87392f : 0x6d6654)), sheet = look('cloth', 0xb9b09a), sack = look('cloth', 0x9a8460), clay = look('earth', 0x7f4a31, { rough: 0.7 });
/** White here. Every single one gets its colour when it is put up: chalk on dark, charcoal on pale walls. */
const line: Look = look('paper', 0xffffff, { edge: 0, under: 0xffffff });

const slab = (m: Make, l: Look, at: Vec3, size: Vec3, turn: Vec3 = [0, 0, 0]) => m.box(l, at, size, turn, 0);
const quad = (m: Make, l: Look, a: Vec3, b: Vec3, c: Vec3, d: Vec3) => m.sheet(l, 1, 1, (u, v) => [0, 1, 2].map((k) => mix(mix(a[k], b[k], u), mix(d[k], c[k], u), v)) as Vec3);
/** Lying flat: covers, and pages that show on three sides. */
function lying(m: Make, i: number, at: Vec3, yaw: number, turn: [number, number] = [0, 0]): number {
  const wide = 0.15 + 0.06 * r(i), long = 0.21 + 0.09 * r(i + 0.3), thick = 0.025 + 0.035 * r(i + 0.6);
  m.at([at[0], at[1] + thick / 2, at[2]], [turn[0], yaw, turn[1]], () => { slab(m, bound(i), [0, 0, 0], [wide, thick, long]); slab(m, page, [0.004, 0, 0], [wide, thick * 0.72, long * 0.97]); });
  return thick;
}
function open(m: Make, i: number, size = 1): void {
  m.at([0, 0, 0], [0, 0, 0], () => {
    slab(m, bound(i), [0, 0.004, 0], [0.38, 0.008, 0.27]);
    m.sheet(page, 8, 1, (u, v) => [(u - 0.5) * 0.36, 0.01 + 0.03 * Math.abs(Math.sin(u * Math.PI * 2)) ** 0.7, (0.5 - v) * 0.25]);
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) quad(m, ink, [s * 0.09 - 0.055, 0.043, 0.07 - k * 0.042], [s * 0.09 + 0.055, 0.043, 0.07 - k * 0.042], [s * 0.09 + 0.055, 0.043, 0.06 - k * 0.042], [s * 0.09 - 0.055, 0.043, 0.06 - k * 0.042]);
  }, size);
}
function leaf(m: Make, i: number, at: Vec3, yaw: number, lift = 0.012): void {
  m.at(at, [0, yaw, 0], () => m.sheet(i % 3 ? page : white, 2, 1, (u, v) => [(u - 0.5) * 0.21, 0.004 + lift * (u - 0.5) ** 2 * 4 * (0.4 + r(i + v)), (0.5 - v) * 0.29]));
}
/** Burnt down to a stump, with what has run out of it. */
function stub(m: Make, at: Vec3, high: number): void {
  m.turn(wax, at, [[0.034, 0], [0.02, 0.008], [0.013, 0.02], [0.012, high], [0, high - 0.004]], 6); slab(m, soot, [at[0], at[1] + high + 0.006, at[2]], [0.003, 0.014, 0.003]);
}
function chair(m: Make, at: Vec3, turn: Vec3): void {
  m.at(at, turn, () => {
    slab(m, look('cloth', 0x7c3140), [0, 0.45, 0], [0.44, 0.06, 0.42]); slab(m, look('cloth', 0x7c3140), [0, 0.76, 0.2], [0.42, 0.3, 0.04], [0.1, 0, 0]);
    for (const x of [-1, 1]) for (const z of [-1, 1]) slab(m, steel, [x * 0.19, z > 0 ? 0.44 : 0.21, z * 0.18], [0.025, z > 0 ? 0.88 : 0.42, 0.025]);
  });
}
/** Two sides, five boards and a back: 2.4 by 2.1 metres, on its feet. */
function shelf(m: Make, without = -1): void {
  for (const x of [-1, 1]) m.box(oak, [x * 1.18, 1.05, 0], [0.04, 2.1, 0.32]);
  for (let k = 0; k < 6; k++) if (k !== without) m.box(oak, [0, 0.08 + k * 0.395, 0], [2.32, 0.028, 0.31]);
  slab(m, dark, [0, 1.05, 0.15], [2.32, 2, 0.012]);
}
const standing = (m: Make, from: number, to: number, y: number, z: number, seed: number, deep = 0.19) => {
  for (let x = from, i = seed; x < to - 0.02; i++) {
    const thick = Math.min(to - x, 0.022 + 0.034 * r(i)), high = 0.19 + 0.08 * r(i + 0.4), tilt = r(i + 0.8) > 0.9 ? 0.12 : 0;
    slab(m, bound(i), [x + thick / 2, y + high / 2, z], [thick, high, deep - 0.04 * r(i + 0.2)], [0, 0, -tilt]); x += thick + 0.002 + tilt * 0.2;
    if (!tilt) quad(m, page, [x - thick, y + high + 0.001, z + 0.06], [x - 0.006, y + high + 0.001, z + 0.06], [x - 0.006, y + high + 0.001, z - 0.06], [x - thick, y + high + 0.001, z - 0.06]);
  }
};
const wire = (m: Make, points: Vec3[], thick = 0.011, steps = (points.length - 1) * 4, l = rubber) => m.tube(l, points, thick, 3, steps);
const table = (m: Make) => { m.box(oak, [0, 0.735, 0], [1.7, 0.035, 0.8]); for (const x of [-1, 1]) for (const z of [-1, 1]) m.box(steel, [x * 0.78, 0.36, z * 0.33], [0.045, 0.72, 0.045]); slab(m, steel, [0, 0.68, 0.33], [1.52, 0.05, 0.025]); slab(m, steel, [0, 0.68, -0.33], [1.52, 0.05, 0.025]); };
function heap(m: Make, layers: number[], wide: number, seed: number): void {
  // Each layer lies on the one below it. The upper ones are fewer and tilt more.
  let y = 0, i = seed;
  for (const [k, n] of layers.entries()) {
    const reach = wide * (1 - k / (layers.length + 0.6));
    for (let j = 0; j < n; j++, i++) { const a = j * 2.4 + k, d = reach * Math.sqrt((j + 0.5) / n); lying(m, i, [Math.cos(a) * d, y + 0.012 * k * r(i), Math.sin(a) * d], r(i + 0.5) * 6.3, k ? [w(i) * 0.16, w(i + 9) * 0.16] : [0, 0]); }
    y += 0.036;
  }
}
const stroke = (m: Make, points: P2[], wide: number | ((t: number) => number) = 0.02, l = line, z = 0.004, steps = Math.max(1, (points.length - 1) * 3)) => m.stroke(l, points, wide, z, points.length === 2 ? 1 : steps);
/** A sheet on a wall: paper, a corner that has come loose, four dabs of paste that show through. */
function poster(m: Make, wide: number, high: number, ground: Look): void {
  m.sheet(ground, 4, 4, (u, v) => { const c = Math.max(0, u + 1 - v - 1.7); return [(u - 0.5) * wide - c * 0.06, (0.5 - v) * -high + c * 0.05, 0.001 + c * c * 0.25]; });
}
const round = (x: number, y: number, rad: number, from = 0, to = Math.PI * 2, n = 9): P2[] => Array.from({ length: n }, (_, i) => { const a = mix(from, to, i / (n - 1)); return [x + Math.cos(a) * rad, y + Math.sin(a) * rad]; });
const blackboard = look('paper', 0x26332d, { edge: 0 });

interface Kind {
  draw: Draw;
  /** From how far away it is still drawn. */
  far: number;
}
const small = 13, middle = 22, large = 34;
const kind = (far: number, draw: Draw): Kind => ({ far, draw });
export const KINDS = {
  // ---- Books
  row: kind(middle, (m) => standing(m, -0.5, 0.5, 0, 0, 3)),
  rowB: kind(middle, (m) => standing(m, -0.5, 0.42, 0, 0, 40)),
  pile: kind(middle, (m) => { let y = 0; for (let i = 0; i < 9; i++) y += lying(m, i + 11, [w(i) * 0.02, y, w(i + 5) * 0.02], w(i + 2) * 0.35); }),
  pileB: kind(middle, (m) => { let y = 0; for (let i = 0; i < 14; i++) y += lying(m, i + 60, [w(i) * 0.02, y, w(i + 5) * 0.02], w(i + 3) * 0.3 + (i % 5 === 4 ? HALF : 0)); }),
  heap: kind(middle, (m) => heap(m, [14, 8, 4], 0.62, 100)),
  heapBig: kind(large, (m) => heap(m, [26, 20, 14, 9, 5, 2], 0.95, 200)),
  /** Laid like bricks, some with their pages outwards. */
  bookWall: kind(large, (m) => {
    for (let k = 0; k < 10; k++) for (let j = 0; j < 5; j++) {
      const i = k * 5 + j + 300, from = -0.6 + j * 0.25 + (k % 2 ? 0.06 : 0), wide = 0.235 - (k % 2 && j === 4 ? 0.06 : 0);
      slab(m, r(i) > 0.62 ? page : bound(i), [from + wide / 2, 0.036 + k * 0.074, w(i) * 0.012], [wide, 0.072, 0.24 - 0.03 * r(i + 0.1)]);
    }
  }),
  /** Pages out of their covers, tied crosswise. */
  bundles: kind(middle, (m) => {
    for (const [i, [x, y, z]] of ([[-0.24, 0, 0], [0.02, 0, 0.02], [0.27, 0, -0.01], [-0.1, 0.13, 0], [0.15, 0.13, 0.01]] as Vec3[]).entries()) m.at([x, y + 0.064, z], [0, w(i) * 0.1, 0], () => {
      slab(m, page, [0, 0, 0], [0.21, 0.126, 0.29]); slab(m, sack, [0, 0, 0.02], [0.214, 0.13, 0.006]); slab(m, sack, [0.01, 0, 0], [0.006, 0.13, 0.294]);
    });
  }),
  /** The covers that are left over. They burn well. */
  covers: kind(middle, (m) => { for (let i = 0; i < 18; i++) { const a = i * 2.4, d = 0.6 * Math.sqrt(i / 18), y = 0.012 + 0.2 * (1 - d / 0.6), g = 0.25 + 0.5 * r(i); m.at([Math.cos(a) * d, y * 0.9, Math.sin(a) * d], [w(i) * 0.2, a * 1.7, w(i + 3) * 0.2], () => { for (const s of [-1, 1]) slab(m, bound(i + 70), [s * 0.09 * Math.cos(g), 0.09 * Math.sin(g) * 0.6, 0], [0.18, 0.005, 0.27], [0, 0, s * g * 0.6]); }); } }),
  crate: kind(middle, (m) => { for (const z of [-1, 1]) for (const y of [0.07, 0.2]) slab(m, raw, [0, y, z * 0.19], [0.62, 0.1, 0.014]); for (const x of [-1, 1]) slab(m, raw, [x * 0.303, 0.14, 0], [0.014, 0.24, 0.37]); slab(m, raw, [0, 0.012, 0], [0.6, 0.012, 0.37]); standing(m, -0.28, 0.28, 0.02, 0, 500, 0.24); }),
  open: kind(small, (m) => open(m, 4)),

  // ---- Paper
  sheets: kind(small, (m) => { for (let i = 0; i < 11; i++) { const a = i * 2.4, d = 0.85 * Math.sqrt((i + 0.4) / 11); leaf(m, i, [Math.cos(a) * d, 0.001 * i, Math.sin(a) * d], r(i) * 6.3); } }),
  pageStack: kind(small, (m) => { slab(m, white, [0, 0.05, 0], [0.22, 0.1, 0.3]); leaf(m, 2, [0.01, 0.1, 0.004], 0.12); m.box(clay, [0.02, 0.135, 0], [0.1, 0.06, 0.2], [0, 0.4, 0]); slab(m, white, [0.27, 0.03, 0.02], [0.21, 0.06, 0.29], [0, 0.08, 0]); }),
  /** Three lines between two frames, and pages over them. */
  pageRack: kind(large, (m) => {
    for (const x of [-1, 1]) { m.box(raw, [x * 1.2, 0.85, 0], [0.045, 1.66, 0.045]); m.box(raw, [x * 1.2, 0.025, 0], [0.05, 0.05, 0.6]); slab(m, raw, [x * 1.2, 1.45, 0], [0.03, 0.03, 0.5]); }
    for (const [k, [y, z]] of ([[1.47, -0.23], [1.68, 0], [1.47, 0.23]] as P2[]).entries()) {
      wire(m, [[-1.2, y, z], [0, y - 0.04, z], [1.2, y, z]], 0.006, 4, sack);
      for (let j = 0; j < 8; j++) if (r(k * 9 + j) > 0.16) { const x = -1.02 + j * 0.29 + 0.03 * w(j + k), top = y - 0.035 * (1 - (x / 1.2) ** 2) + 0.004, s = w(j * 3 + k) * 0.03; quad(m, j % 4 ? page : white, [x - 0.105, top - 0.29, z + s], [x + 0.105, top - 0.29, z + s * 0.4], [x + 0.105, top, z], [x - 0.105, top, z]); }
    }
  }),
  map: kind(middle, (m) => {
    const land = look('paper', (x, _y, z) => { const n = Math.sin(x * 5.1 + 1) * Math.cos(z * 6.3) + 0.5 * Math.sin(x * 11 - z * 7); return Math.abs(n - 0.1) < 0.12 ? 0x7f8f93 : n > 0.1 ? 0xc9b98f : 0xb3b792; }, { edge: 0 });
    m.sheet(land, 12, 8, (u, v) => [(u - 0.5) * 1.5, 0.006 + 0.012 * Math.max(0, Math.sin(u * 9 + v * 4)) + 0.05 * Math.max(0, u - 0.9) * 8, (0.5 - v) * 1.02]);
    for (const [i, [x, z]] of ([[-0.62, 0.38], [0.6, -0.36], [-0.58, -0.4]] as P2[]).entries()) lying(m, i + 31, [x, 0.012, z], i);
  }),
  rolls: kind(small, (m) => { m.turn(sack, [0, 0, 0], [[0.17, 0], [0.2, 0.36], [0.185, 0.36], [0.16, 0.03]], 9); for (let i = 0; i < 6; i++) m.rod(i % 2 ? page : white, [w(i) * 0.08, 0.04, w(i + 3) * 0.08], [w(i) * 0.15, 0.62 + 0.2 * r(i), w(i + 3) * 0.15], 0.05, 0.05, 6); }),

  // ---- Wood
  /** A press with books on both sides, thinned out by those who carry them off. Broader backs than `standing`: a dozen of these are in the picture at once. */
  press: kind(large, (m) => {
    for (const x of [-1, 1]) m.box(oak, [x * 1.18, 1.05, 0], [0.04, 2.1, 0.5]);
    for (let k = 0; k < 6; k++) m.box(oak, [0, 0.08 + k * 0.395, 0], [2.32, 0.028, 0.48], [0, 0, 0], 0);
    slab(m, dark, [0, 1.05, 0], [2.32, 2, 0.012]);
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) for (let x = -1.14, i = 900 + k * 60 + (s > 0 ? 400 : 0); x < 1.06; i++) {
      const thick = 0.045 + 0.055 * r(i), gone = r(Math.floor(i / 6) + 0.7) > 0.72, high = 0.2 + 0.1 * r(i + 0.4);
      if (!gone) slab(m, bound(i), [x + thick / 2, 0.094 + k * 0.395 + high / 2, s * (0.13 - 0.02 * r(i + 0.2))], [thick - 0.003, high, 0.17], [0, 0, r(i + 0.8) > 0.93 ? -0.1 : 0]);
      x += thick;
    }
  }),
  shelfStands: kind(large, (m) => { shelf(m, 3); standing(m, -1.12, -0.3, 0.095, 0, 700); standing(m, 0.2, 0.75, 0.885, 0, 730); let y = 0.095; for (let i = 0; i < 4; i++) y += lying(m, i + 740, [0.6, y, 0], 1.5); }),
  /** On its back, as it fell, and what was in it. */
  shelfDown: kind(large, (m) => { m.at([0, 0.16, 1.05], [-HALF, 0, 0], () => shelf(m, 4)); for (let i = 0; i < 22; i++) lying(m, i + 800, [(r(i) - 0.5) * 2.1, i % 3 ? 0.03 : 0.1, -0.85 + 1.7 * r(i + 0.5)], r(i + 0.7) * 6, i % 3 ? [0, 0] : [0.3, 0.2]); for (let i = 0; i < 9; i++) lying(m, i + 830, [(r(i + 5) - 0.5) * 2, 0, -1.12 - 0.35 * r(i + 0.2)], r(i) * 6); }),
  /** Tipped against a wall behind it. */
  shelfLeans: kind(large, (m) => { m.at([0, 0.076, -0.52], [0.24, 0, 0], () => m.at([0, 0, 0.16], [0, 0, 0], () => shelf(m, 2))); for (let i = 0; i < 12; i++) lying(m, i + 860, [(r(i) - 0.5) * 2, 0, -0.74 - 0.4 * r(i + 0.5)], r(i + 0.7) * 6); }),
  boards: kind(middle, (m) => { for (let i = 0; i < 9; i++) m.box(i % 3 ? oak : raw, [w(i) * 0.08, 0.016 + 0.03 * Math.floor(i / 3), (i % 3 - 1) * 0.31 + w(i + 2) * 0.02], [2.3 - 0.5 * r(i), 0.028, 0.28], [0, w(i + 7) * 0.05, 0]); }),
  sawhorse: kind(middle, (m) => {
    for (const x of [-1, 1]) { for (const s of [-1, 1]) m.box(raw, [x * 0.45, 0.35, s * 0.17], [0.05, 0.76, 0.05], [s * 0.42, 0, 0]); slab(m, raw, [x * 0.45, 0.66, 0], [0.07, 0.06, 0.12]); }
    m.box(oak, [0.25, 0.705, 0], [1.75, 0.028, 0.3], [0, 0.06, 0]);
    m.at([-0.32, 0.79, 0], [0, 0, 0.15], () => { slab(m, steel, [0, 0, -0.05], [0.003, 0.11, 0.52]); m.box(dark, [0, 0.02, 0.26], [0.03, 0.13, 0.1]); });
    for (let i = 0; i < 5; i++) slab(m, raw, [-0.5 + 0.2 * w(i), 0.015 + 0.028 * (i % 2), 0.3 * w(i + 4)], [0.3, 0.028, 0.28], [0, i, 0]);
  }),
  ladder: kind(middle, (m) => m.at([0, 0, -0.62], [0.24, 0, 0], () => { for (const x of [-1, 1]) m.box(raw, [x * 0.2, 1.3, 0], [0.045, 2.6, 0.06]); for (let k = 0; k < 8; k++) slab(m, raw, [0, 0.25 + k * 0.3, 0], [0.38, 0.03, 0.045]); })),
  desk: kind(middle, (m) => { m.box(raw, [0, 0.722, 0], [0.92, 0.026, 0.56]); for (const x of [-1, 1]) { slab(m, raw, [x * 0.38, 0.355, 0], [0.05, 0.71, 0.4]); slab(m, raw, [x * 0.38, 0.03, 0], [0.06, 0.06, 0.5]); } slab(m, raw, [0, 0.3, 0], [0.74, 0.08, 0.025]); }),
  /** For one who writes alone: a board on a foot, no wider than his page. */
  pulpit: kind(middle, (m) => { m.box(raw, [0, 0.722, 0], [0.5, 0.026, 0.4]); m.box(raw, [0, 0.36, 0], [0.07, 0.7, 0.07]); m.box(raw, [0, 0.025, 0], [0.4, 0.05, 0.07]); m.box(raw, [0, 0.025, 0], [0.07, 0.05, 0.34]); }),
  stool: kind(middle, (m) => { m.turn(raw, [0, 0.4, 0], [[0.15, 0], [0.16, 0.01], [0.16, 0.03], [0, 0.034]], 10); for (let i = 0; i < 3; i++) { const a = i * 2.094; m.rod(raw, [Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17], [Math.cos(a) * 0.09, 0.405, Math.sin(a) * 0.09], 0.032, 0.028, 5); } }),
  /** A board on two piles of what nobody will copy. */
  bench: kind(middle, (m) => { m.box(oak, [0, 0.43, 0], [2, 0.03, 0.28]); for (const x of [-1, 1]) { let y = 0; for (let i = 0; y < 0.38; i++) { const t = Math.min(0.415 - y, 0.045 + 0.03 * r(i + x)); slab(m, i % 2 ? grey : bound(i + 90 + x), [x * 0.72 + 0.01 * w(i), y + t / 2, 0], [0.22, t, 0.27], [0, w(i + x) * 0.12, 0]); y += t; } } }),

  // ---- What stands in somebody's way
  tableUp: kind(large, (m) => m.at([0, 0.4, 0.735], [-HALF, 0, 0], () => table(m))),
  tangle: kind(large, (m) => { m.at([0, 0, 0], [0, 0, 0], () => { chair(m, [-0.42, 0, 0.05], [0, 0.3, 0]); chair(m, [0.36, 0, -0.06], [0, 2.7, 0]); chair(m, [-0.36, 0.955, 0], [Math.PI, 0.5, 0]); chair(m, [0.4, 0.955, 0.02], [Math.PI, -0.8, 0]); chair(m, [0.05, 0.24, -0.62], [-1.42, 0.3, 0]); }); }),
  machines: kind(middle, (m) => {
    const screen = (at: Vec3, turn: Vec3) => m.at(at, turn, () => { m.box(grey, [0, 0, 0], [0.55, 0.34, 0.04]); quad(m, glass, [-0.26, -0.155, -0.0212], [-0.26, 0.155, -0.0212], [0.26, 0.155, -0.0212], [0.26, -0.155, -0.0212]); });
    for (let i = 0; i < 4; i++) m.box(i % 2 ? grey : ivory, [-0.55 + i * 0.36, 0.2, 0.2 + w(i) * 0.03], [0.17, 0.4, 0.42], [0, w(i) * 0.15, 0]);
    for (let i = 0; i < 4; i++) screen([-0.5 + i * 0.33, 0.6, 0.18 + 0.03 * w(i)], [-0.2 - 0.1 * r(i), w(i + 5) * 0.5, 0.1 * w(i)]);
    screen([-0.3, 0.17, -0.2], [0.42, 0.2, 0]); screen([0.42, 0.17, -0.22], [0.4, -0.3, 0.05]);
    for (let i = 0; i < 3; i++) slab(m, grey, [-0.45 + i * 0.4, 0.012 + 0.024 * (i % 2), -0.55 + 0.05 * w(i)], [0.44, 0.022, 0.15], [0, w(i) * 0.9, 0]);
    wire(m, [[-0.6, 0.01, -0.4], [-0.2, 0.01, -0.75], [0.3, 0.01, -0.62], [0.7, 0.01, -0.3], [0.8, 0.01, 0.2]]);
  }),
  copierDown: kind(middle, (m) => { m.box(ivory, [0, 0.3, 0], [0.98, 0.6, 0.62]); m.box(grey, [0.5, 0.31, 0], [0.05, 0.56, 0.58]); for (let k = 0; k < 3; k++) slab(m, grey, [-0.3 + k * 0.24, 0.3, -0.313], [0.012, 0.52, 0.006]); m.box(ivory, [-0.2, 0.05, -0.62], [0.42, 0.09, 0.5], [0, 0.3, 0]); slab(m, white, [-0.2, 0.075, -0.62], [0.21, 0.05, 0.29], [0, 0.3, 0]); wire(m, [[0.4, 0.02, 0.32], [0.6, 0.01, 0.6], [0.95, 0.01, 0.5], [1.1, 0.01, 0.2]]); }),

  // ---- Lamps, all of them cold, and wires without power
  stubs: kind(small, (m) => { m.turn(tin, [0, 0, 0], [[0.14, 0], [0.16, 0.025], [0.15, 0.026], [0.13, 0.008], [0, 0.008]], 12); for (let i = 0; i < 6; i++) stub(m, [i ? Math.cos(i * 1.26) * 0.085 : 0, 0.008, i ? Math.sin(i * 1.26) * 0.085 : 0], 0.03 + 0.07 * r(i)); }),
  lantern: kind(small, (m) => { m.turn(tin, [0, 0, 0], [[0.07, 0], [0.07, 0.03], [0.05, 0.034]], 10); for (let i = 0; i < 4; i++) { const a = i * HALF + 0.78; slab(m, tin, [Math.cos(a) * 0.062, 0.12, Math.sin(a) * 0.062], [0.008, 0.18, 0.008]); } m.turn(soot, [0, 0.205, 0], [[0.075, 0], [0.03, 0.05], [0.02, 0.075], [0, 0.076]], 10); m.tube(steel, round(0, 0, 0.05, 0, Math.PI, 5).map(([x, y]) => [x, 0.27 + y, 0] as Vec3), 0.005, 3, 6); stub(m, [0, 0.032, 0], 0.06); }),
  coil: kind(small, (m) => { wire(m, Array.from({ length: 19 }, (_, i): Vec3 => [Math.cos(i * 1.05) * (0.16 + 0.012 * w(i)), 0.008 + 0.0035 * i, Math.sin(i * 1.05) * (0.16 + 0.012 * w(i + 2))]), 0.012, 36); }),
  wires: kind(small, (m) => {
    for (let k = 0; k < 3; k++) wire(m, Array.from({ length: 8 }, (_, i): Vec3 => [-1.6 + i * 0.457, 0.007, 0.05 * k + 0.16 * w(i + k * 3)]), 0.01 + 0.003 * k, 18, k === 1 ? ivory : rubber);
    m.box(ivory, [1.72, 0.018, 0.05], [0.34, 0.036, 0.06]); for (let i = 0; i < 4; i++) slab(m, rubber, [1.6 + i * 0.075, 0.0365, 0.05], [0.034, 0.002, 0.034]); m.box(rubber, [1.61, 0.0415, 0.05], [0.03, 0.014, 0.03]);
  }),

  // ---- Those who write
  copy: kind(small, (m) => {
    m.at([-0.17, 0.06, 0], [0.3, 0, 0], () => { slab(m, raw, [0, -0.008, 0], [0.42, 0.012, 0.32]); open(m, 7, 0.94); });
    leaf(m, 1, [0.17, 0, 0.02], 0.06, 0.004); for (let k = 0; k < 6; k++) quad(m, ink, [0.09, 0.009, 0.12 - k * 0.026], [k === 5 ? 0.16 : 0.24, 0.009, 0.12 - k * 0.026], [k === 5 ? 0.16 : 0.24, 0.009, 0.112 - k * 0.026], [0.09, 0.009, 0.112 - k * 0.026]);
    m.turn(clay, [0.35, 0, -0.1], [[0.026, 0], [0.032, 0.02], [0.018, 0.045], [0.022, 0.05], [0.012, 0.05], [0, 0.03]], 8); quad(m, white, [0.36, 0.03, -0.1], [0.4, 0.17, -0.05], [0.425, 0.19, -0.075], [0.375, 0.05, -0.115]); stub(m, [0.34, 0, 0.1], 0.045);
  }),
  /** Letters as one draws them, on three legs. The board is in front, and the pupils sit there. */
  easel: kind(middle, (m) => {
    m.box(raw, [0, 1.25, 0.03], [1.24, 0.9, 0.03], [0.12, 0, 0]); for (const x of [-1, 1]) m.box(raw, [x * 0.5, 0.86, 0.09], [0.05, 1.76, 0.04], [0.12, 0, 0]); m.box(raw, [0, 0.83, 0.52], [0.05, 1.72, 0.04], [-0.38, 0, 0]); m.box(raw, [0, 0.79, -0.05], [1.2, 0.03, 0.08]);
    m.at([0, 1.25, 0.012], [0.12, Math.PI, 0], () => { slab(m, blackboard, [0, 0, 0.004], [1.16, 0.82, 0.008]); for (const y of [-0.2, 0.02, 0.24]) stroke(m, [[-0.54, y - 0.02], [0.54, y - 0.02]], 0.005, look('paper', 0x8f9b90, { edge: 0 }), 0.0105); for (let k = 0; k < 6; k++) for (const y of [-0.2, 0.02]) if (y > 0 || k < 4) { const x = -0.46 + k * 0.17; stroke(m, round(x, y + 0.045, 0.045, 0.5, 6), 0.013, white, 0.012); stroke(m, [[x + 0.048, y + 0.1], [x + 0.046, y + 0.015], [x + 0.085, y]], 0.013, white, 0.012); } stroke(m, [[-0.3, 0.26], [-0.3, 0.37], [-0.18, 0.37], [-0.18, 0.31], [-0.29, 0.31], [-0.16, 0.25]], 0.016, white, 0.012); });
  }),

  // ---- Those who sleep and eat
  bed: kind(middle, (m) => { m.box(wool, [0, 0.05, 0], [0.78, 0.1, 1.86], [0, 0, 0], 0.03); m.sheet(stripe, 6, 8, (u, v) => { const x = (u - 0.5) * 1.02, z = 0.9 - v * 1.25, edge = Math.max(0, Math.abs(x) - 0.38); return [x * (1 - 0.1 * edge) + (v > 0.8 ? 0.15 * (v - 0.8) * 5 * (u - 0.2) : 0), Math.max(0.014, 0.115 + 0.035 * Math.max(0, Math.sin(u * 7 + v * 9)) + (v > 0.85 ? 0.04 : 0) - edge * 1.5), z]; }); m.ball(sheet, [0, 0.15, -0.74], [0.5, 0.13, 0.26], [0, 0.1, 0], 8, 5); }),
  bedMade: kind(middle, (m) => { m.box(wool, [0, 0.05, 0], [0.78, 0.1, 1.86], [0, 0, 0], 0.03); m.box(stripe, [0, 0.15, 0.66], [0.6, 0.1, 0.4], [0, 0.04, 0], 0.03); m.ball(sheet, [0, 0.15, -0.74], [0.5, 0.12, 0.26], [0, -0.06, 0], 8, 5); lying(m, 900, [0.12, 0.1, -0.35], 0.5); }),
  boots: kind(small, (m) => { for (const s of [-1, 1]) m.at([s * 0.065, 0, 0], [0, s * 0.08, 0], () => { slab(m, soot, [0, 0.008, 0], [0.085, 0.016, 0.27]); m.ball(BINDINGS[2], [0, 0.05, -0.05], [0.09, 0.09, 0.19], [0, 0, 0], 7, 4); m.turn(BINDINGS[2], [0, 0.015, 0.07], [[0.05, 0], [0.045, 0.12], [0.055, 0.24], [0.045, 0.235]], 7); }); }),
  screen: kind(large, (m) => { for (const x of [-1, 1]) { m.box(raw, [x * 1.1, 0.92, 0], [0.05, 1.84, 0.05]); slab(m, raw, [x * 1.1, 0.025, 0], [0.06, 0.05, 0.6]); } wire(m, [[-1.1, 1.8, 0], [0, 1.74, 0], [1.1, 1.8, 0]], 0.012, 6, sack); m.sheet(stripe, 12, 3, (u, v) => [(u - 0.5) * 1.96, 0.42 + v * (1.33 + 0.05 * (2 * u - 1) ** 2), 0.05 * Math.sin(u * 21) * (1.1 - v)]); }),
  coats: kind(middle, (m) => { m.box(raw, [0, 0.52, 0.02], [1.9, 0.08, 0.025]); for (let i = 0; i < 6; i++) { const x = -0.8 + i * 0.32, c = [0x4a4439, 0x5e4a35, 0x3d4640, 0x6b5a45, 0x46393a, 0x51523f][i]; slab(m, dark, [x, 0.52, 0.05], [0.02, 0.02, 0.06]); if (i !== 4) m.sheet(look('cloth', c), 6, 3, (u, v) => { const k = 0.05 + 0.11 * (1 - v) + 0.03 * v; return [x + (u - 0.5) * 2 * k, -0.5 + v * 1.02 + 0.04 * r(i), 0.05 + 0.07 * Math.sin(u * Math.PI) + 0.014 * Math.sin(u * 19)]; }); } }),
  counter: kind(middle, (m) => {
    // Two copiers under one shelf board. They have never been so useful.
    for (const x of [-1, 1]) { m.box(ivory, [x * 0.85, 0.42, 0.02], [0.64, 0.84, 0.6]); for (let k = 0; k < 3; k++) slab(m, grey, [x * 0.85, 0.14 + k * 0.2, -0.282], [0.56, 0.17, 0.006]); slab(m, soot, [x * 0.85 + 0.2, 0.77, -0.283], [0.14, 0.06, 0.006]); }
    m.box(oak, [0, 0.858, 0], [2.5, 0.034, 0.62]);
    m.box(raw, [-0.5, 0.887, -0.05], [0.44, 0.022, 0.27]); m.ball(look('leather', 0xa4713c), [-0.56, 0.945, -0.05], [0.24, 0.11, 0.17], [0, 0.4, 0], 9, 6); slab(m, steel, [-0.34, 0.901, -0.08], [0.024, 0.003, 0.18], [0, 0.6, 0]);
    for (let i = 0; i < 5; i++) m.ball(look('leather', 0xb07a3a), [0.18 + 0.075 * (i % 3), 0.905 + (i > 2 ? 0.05 : 0), 0.08 + 0.05 * w(i)], [0.07, 0.065, 0.07], [0, i, 0], 7, 5);
    m.turn(tin, [0.95, 0.875, 0.02], [[0.13, 0], [0.15, 0.02], [0.15, 0.2], [0.14, 0.2], [0.13, 0.02], [0, 0.02]], 12);
  }),
  bowls: kind(small, (m) => { for (let k = 0; k < 6; k++) m.turn(k % 2 ? tin : clay, [0.012 * w(k), k * 0.026, 0], [[0.035, 0], [0.07, 0.03], [0.078, 0.052], [0.07, 0.05], [0, 0.012]], 10); m.turn(clay, [0.2, 0, 0.05], [[0.035, 0], [0.07, 0.03], [0.078, 0.052], [0.07, 0.05], [0, 0.012]], 10); slab(m, raw, [0.2, 0.05, 0.05], [0.016, 0.008, 0.18], [0.25, 0.7, 0]); }),
  pans: kind(middle, (m) => { m.box(raw, [0, 0.3, 0.02], [1.6, 0.06, 0.03]); for (let i = 0; i < 4; i++) { const x = -0.6 + i * 0.4, d = 0.13 - 0.018 * i; m.turn(i % 2 ? tin : soot, [x, 0.1 - d, 0.03], [[d * 0.85, 0], [d, 0.05], [d * 0.96, 0.05], [d * 0.8, 0.008], [0, 0.008]], 12, [HALF, 0, 0]); slab(m, soot, [x, 0.2, 0.045], [0.024, 0.2, 0.01]); } }),
  barrel: kind(middle, (m) => { m.turn(dark, [0, 0, 0], [[0.25, 0], [0.3, 0.2], [0.31, 0.42], [0.3, 0.62], [0.26, 0.82], [0.235, 0.82], [0.23, 0.72], [0, 0.72]], 14); for (const [y, d] of [[0.14, 0.292], [0.66, 0.299]] as P2[]) m.turn(soot, [0, y, 0], [[d, 0], [d + 0.004, 0.02], [d, 0.04]], 14); }),
  sacks: kind(middle, (m) => { for (const [i, [x, y, z, a]] of ([[-0.26, 0.15, 0, 0.2], [0.3, 0.15, 0.05, -0.3], [0.03, 0.4, 0.02, 0.1]] as [number, number, number, number][]).entries()) m.ball(sack, [x, y, z], [0.62, 0.32, 0.42], [0, a, 0], 10, 7, (X, Y, Z) => 1 + 0.12 * Math.abs(X * Z) + 0.06 * Math.sin(X * 9 + Y * 5 + i)); }),
  broom: kind(small, (m) => { m.turn(tin, [0.3, 0, 0], [[0.12, 0], [0.15, 0.26], [0.142, 0.26], [0.11, 0.02], [0, 0.02]], 10); m.at([0, 0, -0.33], [0.2, 0, 0], () => { m.rod(raw, [0, 0.16, 0], [0, 1.45, 0], 0.026, 0.024, 6); m.box(look('bristle', 0x8f7442), [0, 0.08, 0], [0.3, 0.16, 0.05]); }); }),
  globe: kind(middle, (m) => { m.ball(look('lacquer', (x, y, z) => (Math.sin(x * 11 + 2) + Math.cos(z * 13) + Math.sin(y * 9 + x * 6) > 0.5 ? 0xa58a58 : 0x4e6a70)), [0, 0.72, 0], [0.52, 0.52, 0.52], [0, 0, 0.41], 18, 12); m.tube(look('metal', 0x8f7a4a), round(0, 0.72, 0.29, -2, 1.75, 9).map(([x, y]) => [x, y, 0] as Vec3), 0.018, 5, 14); m.rod(dark, [0, 0.03, 0], [0, 0.43, 0], 0.05, 0.04, 8); m.turn(dark, [0, 0, 0], [[0.22, 0], [0.22, 0.025], [0.05, 0.06]], 12); }),
  /** Drawers of the index of cards, one of them pulled out. */
  cards: kind(middle, (m) => { m.box(oak, [0, 0.52, 0], [0.92, 1.04, 0.42]); for (let k = 0; k < 5; k++) for (let j = 0; j < 4; j++) if (k !== 3 || j !== 1) { const x = -0.33 + j * 0.22, y = 0.13 + k * 0.195; slab(m, dark, [x, y, -0.212], [0.205, 0.18, 0.008]); slab(m, white, [x, y + 0.035, -0.217], [0.08, 0.035, 0.004]); slab(m, tin, [x, y - 0.03, -0.224], [0.04, 0.014, 0.02]); } m.box(dark, [-0.11, 0.7, -0.4], [0.2, 0.14, 0.4]); for (let i = 0; i < 6; i++) slab(m, page, [-0.11, 0.77, -0.55 + i * 0.05], [0.17, 0.1, 0.02], [-0.2 + 0.07 * i, 0, 0]); }),
  /** What nobody shall touch is under a cloth. */
  covered: kind(large, (m) => m.sheet(sheet, 14, 10, (u, v) => { const x = (u - 0.5) * 1.75, z = (0.5 - v) * 1.35, e = Math.max(Math.abs(x) - 0.62, Math.abs(z) - 0.42, 0), top = 0.66 + 0.08 * Math.sin(x * 7) * Math.cos(z * 6); return [x * (e > 0 ? 0.86 : 1), Math.max(0.006, top - e * 3.1) + (e > 0 ? 0.014 * Math.sin((u + v) * 40) : 0), z * (e > 0 ? 0.86 : 1)]; })),
  /** From one shelf to the next, a knot at each end and one in the middle for the hand that asks how far. */
  guide: kind(middle, (m) => { wire(m, [[0, 1.1, -1.25], [0, 1.03, -0.6], [0, 1.0, 0], [0, 1.03, 0.6], [0, 1.1, 1.25]], 0.014, 12, sack); for (const z of [-1.22, 0, 1.22]) m.ball(sack, [0, z ? 1.098 : 1.0, z], [0.04, 0.045, 0.04], [0, 0, 0], 6, 4); }),

  // ---- Paper on walls. Pictures only: half of them cannot read what the other half writes.
  hush: kind(middle, (m) => { poster(m, 0.62, 0.86, page); m.flat(ink, round(0, 0.05, 0.235, 0, Math.PI * 2 * 0.95, 18).map(([x, y]) => [x * 0.82, y * 1.15] as P2), 0.003); for (const s of [-1, 1]) stroke(m, [[s * 0.04, 0.12], [s * 0.09, 0.145], [s * 0.135, 0.12]], 0.02, page, 0.005); stroke(m, [[-0.07, -0.09], [0, -0.08], [0.07, -0.09]], 0.035, red, 0.005); m.flat(page, [[-0.022, -0.4], [0.03, -0.4], [0.026, -0.03], [0.012, -0.012], [-0.008, -0.012], [-0.02, -0.03]], 0.007); stroke(m, [[-0.24, -0.4], [0.24, -0.4]], 0.02, red); }),
  letters: kind(middle, (m) => { poster(m, 0.9, 0.62, page); for (let k = 0; k < 3; k++) for (const d of [0, 0.075]) stroke(m, [[-0.4, 0.17 - k * 0.19 + d], [0.4, 0.17 - k * 0.19 + d]], 0.003, look('paper', 0x8f7f66, { edge: 0 }), 0.003); for (let k = 0; k < 3; k++) for (let j = 0; j < 6; j++) { const x = -0.34 + j * 0.13, y = 0.17 - k * 0.19; if (k === 0) { stroke(m, round(x, y + 0.037, 0.034, 0.6, 5.7, 7), 0.013, ink, 0.005); } else if (k === 1) { stroke(m, [[x - 0.03, y + 0.075], [x - 0.03, y]], 0.013, ink, 0.005); stroke(m, [[x - 0.03, y + 0.06], [x + 0.01, y + 0.078], [x + 0.025, y]], 0.013, ink, 0.005); } else stroke(m, [[x + 0.02, y + 0.07], [x - 0.02, y + 0.06], [x + 0.02, y + 0.02], [x - 0.025, y + 0.004]], 0.013, j === 5 ? red : ink, 0.005); } }),
  /** Who has to be where between which bells: a grid, moons and candles, strokes for those who were. */
  rota: kind(middle, (m) => { poster(m, 0.7, 0.95, white); for (let k = 0; k <= 7; k++) stroke(m, [[-0.3, 0.28 - k * 0.1], [0.3, 0.28 - k * 0.1]], 0.005, ink); for (let j = 0; j <= 4; j++) stroke(m, [[-0.3 + j * 0.15, 0.4], [-0.3 + j * 0.15, -0.42]], 0.005, ink); for (let j = 0; j < 4; j++) stroke(m, round(-0.225 + j * 0.15, 0.34, 0.032, 0.7 + j, 0.7 + j + 1.6 + j * 1.2, 6), 0.012, j === 3 ? red : ink, 0.005); for (let k = 0; k < 7; k++) for (let j = 0; j < 4; j++) for (let i = 0; i < Math.floor(r(k * 4 + j) * 5); i++) stroke(m, [[-0.275 + j * 0.15 + i * 0.024, 0.205 - k * 0.1], [-0.27 + j * 0.15 + i * 0.024, 0.255 - k * 0.1]], 0.007, ink, 0.005); }),
  /** The house cut open: seven floors, a rope through four of them, the bell, and what is at the top. */
  plan: kind(middle, (m) => { poster(m, 0.78, 1.02, page); for (let k = 0; k <= 7; k++) stroke(m, [[-0.27, -0.42 + k * 0.115], [0.27, -0.42 + k * 0.115]], k ? 0.008 : 0.016, ink); for (const x of [-0.27, 0.27]) stroke(m, [[x, -0.42], [x, 0.385]], 0.012, ink); stroke(m, [[0.12, -0.42], [0.12, 0.03]], 0.008, red, 0.005); stroke(m, [[0.08, 0], [0.09, 0.03], [0.12, 0.05], [0.15, 0.03], [0.16, 0]], 0.012, red, 0.005); for (let k = 0; k < 7; k++) stroke(m, k % 2 ? [[-0.24, -0.42 + k * 0.115], [-0.13, -0.305 + k * 0.115]] : [[-0.13, -0.42 + k * 0.115], [-0.24, -0.305 + k * 0.115]], 0.006, ink, 0.005); stroke(m, [[-0.08, 0.3], [-0.03, 0.32], [0, 0.3], [0.03, 0.32], [0.08, 0.3]], 0.012, red, 0.005); stroke(m, [[0, 0.3], [0, 0.35]], 0.006, red, 0.005); }),
  /** From before: the library's own, faded and torn, an open book like a gull over the river. */
  gull: kind(middle, (m) => { poster(m, 0.6, 0.86, look('paper', 0x4c6a78, { edge: 0 })); m.flat(look('paper', 0xb9a25f, { edge: 0 }), round(0.1, 0.16, 0.13, 0, 5.9, 14), 0.003); stroke(m, [[-0.24, 0.1], [-0.1, 0.17], [0, 0.07], [0.1, 0.17], [0.24, 0.1]], (t) => 0.02 + 0.05 * Math.sin(t * Math.PI), white, 0.006); for (let k = 0; k < 3; k++) stroke(m, [[-0.27, -0.13 - k * 0.07], [-0.09, -0.1 - k * 0.07], [0.09, -0.14 - k * 0.07], [0.27, -0.11 - k * 0.07]], 0.02, look('paper', 0x2f4753, { edge: 0 }), 0.005); }),

  // ---- Chalk and charcoal
  tally: kind(middle, (m) => { for (let g = 0; g < 5; g++) { const x = -0.6 + g * 0.27, n = g === 4 ? 3 : 4; for (let i = 0; i < n; i++) stroke(m, [[x + i * 0.045, -0.09 + 0.012 * w(g * 5 + i)], [x + i * 0.045 + 0.01 * w(i + g), 0.09 + 0.012 * w(g + i)]], 0.012); if (n === 4) stroke(m, [[x - 0.03, -0.05], [x + 0.17, 0.05]], 0.012, line, 0.005); } }),
  up: kind(middle, (m) => { stroke(m, [[0, -0.28], [0.012, 0.02], [0, 0.28]], 0.03); stroke(m, [[-0.13, 0.13], [0, 0.29]], 0.03); stroke(m, [[0.13, 0.13], [0, 0.29]], 0.03); }),
  bar: kind(middle, (m) => stroke(m, [[-0.1, 0], [0.1, 0.008]], 0.028)),
  bookSign: kind(middle, (m) => { stroke(m, [[-0.2, 0.08], [-0.1, 0.12], [0, 0.07], [0.1, 0.12], [0.2, 0.08]], 0.018); stroke(m, [[-0.2, -0.09], [-0.1, -0.05], [0, -0.1], [0.1, -0.05], [0.2, -0.09]], 0.018); for (const x of [-0.2, 0, 0.2]) stroke(m, [[x, x ? 0.08 : 0.07], [x, x ? -0.09 : -0.1]], 0.016); }),
  flame: kind(middle, (m) => stroke(m, [[0, -0.14], [-0.09, -0.08], [-0.07, 0.04], [0.01, 0.17], [0.03, 0.06], [0.09, -0.03], [0.06, -0.12], [0, -0.14]], 0.018)),
  cross: kind(middle, (m) => { stroke(m, [[-0.2, -0.2], [0.2, 0.2]], 0.026, line, 0.006); stroke(m, [[-0.2, 0.2], [0.2, -0.19]], 0.026, line, 0.007); }),
  practice: kind(middle, (m) => { for (let k = 0; k < 4; k++) { stroke(m, [[-0.9, 0.33 - k * 0.24], [0.9, 0.325 - k * 0.24]], 0.006); for (let j = 0; j < 11 - k * 2; j++) { const x = -0.8 + j * 0.15, y = 0.38 - k * 0.24 + 0.012 * w(j + k); if ((j + k) % 3 === 0) stroke(m, round(x, y, 0.045, 0.5, 5.6 + 0.4 * w(j), 6), 0.012); else if ((j + k) % 3 === 1) stroke(m, [[x - 0.03, y + 0.06], [x - 0.02, y - 0.04], [x + 0.04, y - 0.045]], 0.012); else stroke(m, [[x - 0.04, y - 0.045], [x, y + 0.06], [x + 0.04, y - 0.045]], 0.012); } } }),
  signA: kind(middle, (m) => { stroke(m, [[-0.2, -0.25], [0, 0.25]], 0.035); stroke(m, [[0, 0.25], [0.2, -0.25]], 0.035); stroke(m, [[-0.13, -0.07], [0.13, -0.07]], 0.03); }),
  signO: kind(middle, (m) => { stroke(m, [[-0.22, -0.25], [-0.09, -0.24], [-0.21, 0.02], [0, 0.25], [0.21, 0.02], [0.09, -0.24], [0.22, -0.25]], 0.035); }),
  signJ: kind(middle, (m) => { stroke(m, [[0, 0.25], [0, -0.25]], 0.035); for (const s of [-1, 1]) { stroke(m, [[s * 0.24, 0.24], [s * 0.04, 0]], 0.032); stroke(m, [[s * 0.04, 0], [s * 0.25, -0.25]], 0.032); } }),
  signW: kind(middle, (m) => { stroke(m, [[0, 0.27], [0.03, 0.18]], 0.035); stroke(m, [[-0.25, 0.13], [0.25, 0.14]], 0.032); stroke(m, [[0.1, 0.12], [-0.02, -0.1], [-0.24, -0.26]], 0.032); stroke(m, [[-0.11, 0.12], [0.02, -0.1], [0.25, -0.26]], 0.032); }),
} satisfies Record<string, Kind>;
/** Things of other missions that also belong into a kitchen. */
const BORROWED = { stewPot: 18, fireCan: 18, flourSack: 14, tinMug: 9 } satisfies Partial<Record<ThingName, number>>;
export type KindName = keyof typeof KINDS | keyof typeof BORROWED;

// ---- And what else lies about
// Found with a tool that knows every way through the house, and then left as it is. rooms-12.test.ts looks at each of them: centimetres and degrees.
// At the feet of the walls and in the open first, then on the walls: which way one looks, where the wall is, [kind, along it, how high].
const ABOUT: Partial<Record<KindName, number[]>>[] = [
  { boards: [-2275, -860, 89, -2274, -1905, 89, -2273, -1652, 91, -1013, 2061, -1, -761, 2062, -1, -1135, 1937, 179, -879, 1938, 180, 296, 1938, 180, 818, -4111, 137, -1760, -2615, 221, -1792, 2428, 273, -197, 4390, 183], row: [-2313, -242, 90, -2308, -3723, 90, -2311, -3030, 90, -2308, -1352, 90, 1129, -1865, 91, 2022, -4739, -90, 204, 2026, -1], rowB: [-2313, -128, 91, -2316, 4957, 90, -2308, -1244, 91, 1131, -1980, 91, 755, 1974, 180], bundles: [-2307, 180, 90, 636, -1772, 89, 2016, 4143, -90, 2016, 4312, -89, 2021, -1114, -89, 2021, 1072, -91, 2022, 1237, -91, -1014, -4428, 251, 651, -4124, 350, 615, -4192, 343, 1178, -3309, 57, 263, -2612, 41, -1954, -114, 118, -1877, -101, 128, -1517, -87, 42, -1907, 213, 252, -1970, 258, 262, -26, 428, 290, -698, 813, 135, 1242, 1058, 11, 655, 1429, 290, 578, 1427, 286, 1515, 2909, 334, 224, 3911, 31, 242, 3836, 20, 1250, 4164, 82, 1542, 4198, 181, 1564, 4272, 187, -869, 4765, 109], crate: [-2302, 266, 89, -2297, -3412, 91, 2020, -1199, -91, -125, -4431, 14, 657, -2593, 25, 1840, -2505, 305, -594, -2365, 252, 516, -2333, 35, -1074, -1974, 241, 1718, -1796, 350, -1888, -1621, 55, 47, -1438, 222, 1356, -1189, 288, 1595, -723, 141, 1608, -484, 230, 1775, -108, 269, 180, 798, 230, 1209, 801, 145, 1774, 831, 52, 1250, 1131, 12, -998, 2545, 116, -266, 3858, 168, 1186, 4200, 79, -942, 4772, 103], pileB: [-2304, 579, 91, 2015, -2524, -89, 2015, 1820, -89, 2014, 4548, -91, 2019, -846, -89, 123, 2035, 0], covers: [-2252, 1299, 91, -2246, -2302, 91, -1328, 2087, 0, -1502, 1912, 180, 398, -2293, 39, -199, -1933, 175, -1520, -1642, 155, -296, -1655, 150, 1270, 239, 318, -1511, 699, 283, 1211, 676, 154, -215, 3745, 175, 1073, 4147, 89, -216, 4687, 189], shelfLeans: [573, 2039, 0], pile: [-956, -4410, 250, 624, -4069, 363, -1850, 232, 240, 1505, 2969, 337], sawhorse: [833, -3901, 140, -1965, -2567, 221, -1015, 534, 261, -1906, 853, 180, -1965, 2311, 268, -929, 3816, 260, 865, 4191, 104, -333, 4549, 184], shelfDown: [1197, -3822, 159, 7, -2336, 81, -1574, -1396, 156, -1648, 488, 291, -968, 1472, 51, 1555, 2087, 75, 223, 4227, 272, 1599, 4530, 9], tally: [-928, -3595, 180, 1447, -2061, 180, 852, -201, 270, 1459, -224, 0, -308, 547, 90, 866, 396, 90, -589, 1151, 360, 276, 1163, 270, -46, 1344, 270], tangle: [-1544, -2319, 212, -902, -1720, 179, -1907, -723, 211, -1517, 1119, 310, -1020, 1022, 79, -1557, 1457, 328, -1867, 1780, 78, 1513, 1715, 326, -318, 4135, 193], heapBig: [-1226, -2008, 247, 1576, 3582, 17, -1943, 4576, 278] },
  { crate: [-2297, -2840, 90, -1701, 4632, -90, -1701, 4757, -89, 965, 2965, -89, 964, 3083, -91, 2015, 2923, -89, 2014, 3042, -89, 2016, 4802, -91, 2012, 4913, -90, 2021, -2463, -90, 1343, -3315, 233, -1632, 1535, 316, -952, 2560, 104, -1578, 3282, 268, -715, 3596, 227, -884, 3793, 185, -618, 4864, 347], pileB: [-1263, 2235, 89, -1697, 4694, -90, -1338, 3930, -89, -1379, -3349, 333, -623, 1814, 245, -355, 1989, 271, -894, 2557, 111], sacks: [-1258, 2602, 90, 959, 3371, -90, 2008, 5205, -89, 2018, -2212, -90, -1624, -4822, 328, -267, 2669, 192, -348, 4751, 27, 661, 4816, 22], rowB: [-1274, 3121, 90, -1273, 3877, 90, 1026, 3657, 91, 971, 2718, -89, 2022, 1883, -91, 2024, 4542, -91], bundles: [-1267, 3420, 90, 2020, 2157, -89, 2018, 4048, -89], pile: [-1269, 3485, 89, 633, -1967, 90, 968, 2233, -89, 1736, -4495, 232, -1705, -4137, 237, 1017, 295, 298, 488, 2379, 347, -703, 2568, 88, 471, 2783, 356, 182, 3612, 248, 1694, 3385, 123, 1222, 4995, 336], row: [-1274, 3652, 90, 629, -1726, 90, 1026, 3438, 89, 973, 2496, -90, 975, 3662, -91, 2023, 1767, -91, 2023, 2505, -91, 2023, 4318, -89], barrel: [951, 3477, -91, 2002, 1551, -90], flourSack: [-1631, -4725, 326, -1600, -596, 115, 320, 2392, 279, 635, 3607, 318], sheets: [955, -4223, 347, -1290, -3843, 329, -585, -2049, 246, -34, -1714, 149, -1847, -780, 87, 980, -396, 347, -1348, -101, 109, -413, -106, 359, 580, -190, 125, -2195, 158, 152, 547, 137, 333, -363, 807, 205, -1634, 1107, 292, 1538, 1011, 221, -914, 2067, 211, -1887, 2995, 203, -1573, 3563, 52, 1453, 3835, 321], tally: [-1190, -2936, 360, -1220, -2260, 180, -381, -1684, 360, -1646, -165, 270, -975, 94, 180, 340, 526, 360, -634, 778, 180, 339, 795, 360, -1001, 1125, 90, -1580, 2252, 270, -1902, 3536, 90, -1949, 4134, 0, 1568, 4201, 90], shelfDown: [-1307, 4556, 199, 949, 4455, 269], heap: [-1104, 4415, 195], heapBig: [34, 4528, 180] },
  { pileB: [-2303, -4815, 90, -2299, 1978, 91, -2302, 3656, 91, -219, -3537, 89, 1137, -1537, 90, -1848, -3140, -90, 860, -1974, -91, 2017, 2718, -91, 2013, 3784, -91, 2015, 4372, -89, 1596, 1445, 1, -129, -4397, 22, 757, -4456, 38, 1585, -3570, 237, 864, -3238, 313, 1549, -1758, 43, 529, -860, 9, -669, -389, 311, -1541, 224, 332, -961, 428, 11, -1127, 747, 196, 67, 1262, 180, -159, 1832, 30, 361, 1822, 296, -230, 2500, 307, 948, 2414, 195], row: [-2308, -4540, 91, -2309, -2130, 89, -2310, 1570, 91, -2310, 4013, 90, -2307, 4237, 90, -2310, 4826, 89, 631, -1479, 90, -1842, -2030, -90, 372, -1930, -91, 872, -1714, -90, 2022, -3827, -89, 2023, -1972, -91, 2023, -1456, -89, 2022, 2427, -91, 2023, 3294, -91, 2025, 4068, -91, 1941, 1437, 1, -1991, -1136, 179, 1711, -1136, 180], rowB: [-2309, -4432, 89, -2307, 4120, 91, -275, -3617, -89, 870, -1598, -89, 2022, -2080, -91], heap: [-2255, -1988, 91, -2256, 4967, 90, -1587, 4869, 89, -1025, -2656, 90, -1892, -1896, -90, -328, -2893, -91, 319, -1794, -91, 1285, -4342, -90, 1970, 3436, -89, 1969, 5098, -90, 1176, -4833, 329, -1120, -4301, 31, 943, -4145, 128, -370, -1980, 192, -633, -1063, 327, 575, -149, 11, -1363, 262, 114, -631, 1164, 146, 457, 1204, 295], pile: [-2302, -1769, 91, -1846, -1600, -91, 363, -1516, -91, 2019, 2098, -89, 2019, 3739, -90, -347, -688, 320, -10, -172, 190, -204, 755, 165, 737, 822, 280, 1277, 673, 181, -1888, 2484, 10, 48, 3346, 277, 1207, 4769, 126], crate: [-2298, -1676, 90, -2298, 4517, 90, -217, -3327, 90, -1849, -1501, -91, -286, -3263, -89, 358, -1413, -91, 861, -1911, -91, 2015, -1705, -89, 2013, 2198, -90, 2013, 2983, -91, 2011, 4607, -89, -2199, 1445, 0, -1294, -4431, 264, -1235, -4396, 260, -407, -4432, 310, 347, -4449, 103, -38, -2019, 226, -1028, -843, 123, -472, -848, 324, 354, 427, 111, -222, 957, 190, -1846, 2285, 13, 821, 3262, 36, -1996, 4184, 92], rolls: [-1068, -3060, 91, -1850, -2825, -89, -1137, -2736, -91, 2016, -1640, -90, 2016, 4673, -89, -2210, -1144, 181, 1440, -1144, 181, -1322, -621, 329, -1541, -270, 175, -452, 333, 97, 1617, 1774, 279], sheets: [-1878, -4814, 123, -1237, -185, 146, 883, 1395, 57, 1228, 1724, 7, 1243, 2965, 225], tally: [1144, -3299, 270, 967, 1662, 0], shelfDown: [-1547, -2305, 203], heapBig: [-77, -1059, 283, -1600, 2870, 273] },
  { crate: [-2297, -4489, 90, -2301, 3940, 90, 1032, 2870, 89, 967, 3085, -90, 2012, -1221, -91, 2014, 2310, -89, 2012, 4191, -90, -2063, 1447, -1, -2199, -1148, 180, -816, 1966, 180, 1585, -4867, 90, -286, -4472, 180, -1039, -2272, 360, 943, -533, 90, -1222, 1381, 180, 900, 1334, 90, 232, 3937, 180, 294, 4258, 180], boots: [-2304, -2129, 90, 971, 3562, -90, 2017, -2675, -91, 2020, 4652, -90], rowB: [-2307, 2011, 89, 2024, 3976, -90, 801, 2026, 1], bench: [-2304, 4282, 90, -2305, 4678, 89, -1673, 3126, 89, 2018, -2394, -91, 2018, 2729, -91, 2020, 3186, -89, 2021, 4524, -90, 2017, 4967, -91, -1312, 2028, 1, 147, 1970, 180, -2021, -4814, 262, -807, -3491, 193, -125, -1502, 91, 41, 497, 180, -934, 1401, 180], pageStack: [-2304, 4947, 89, 367, -1788, -90, 971, 2309, -89, 2019, 1559, -90, 2018, 3502, -89, 2017, 5213, -91, 1610, 1441, -1, 333, 2030, 1, 1083, -4478, 281, 547, -4258, 167, -1652, -2214, 80, -608, -2216, 271, 107, -2451, 82, 505, -2414, 0, -1395, -2203, 260, 1118, 753, 279], copy: [-2305, 5038, 89, 967, 2403, -90, 2016, -1982, -90, 2017, 1657, -89, 427, 2031, -1, 752, -2315, 368, -731, 471, 261], pile: [-2304, 5106, 89, -1670, 2133, 89, 362, -1629, -89, 970, 2476, -89, 2017, -3852, -89, 2018, 3660, -91, 1767, 1444, 0, -1469, 1970, 180, -1033, -2216, 360, -221, 712, 266, -1237, 1435, 189, -999, 3072, 173], bundles: [-1669, 2836, 91, 2019, 4277, -91, -268, -4401, 194, -935, 2976, 174], row: [371, -1457, -90, 2023, -3569, -90, 2023, -1627, -90, 2025, 1964, -89], easel: [295, -4513, 360], pageRack: [1221, -4433, 270, 520, -4116, 180, 968, -3266, 90, -1556, -2323, 90, -1311, -2085, 270, 540, 3855, 180], sheets: [-938, -3899, 142, 1289, -1699, 297, 1563, -1449, 243, 604, 393, 32, 45, 1021, 328, 619, 1343, 46, -303, 1650, 26, 1191, 2013, 235, 1287, 4151, 211], tangle: [-1872, -1627, 270] },
  { pileB: [-2299, -4772, 89, -2301, -1327, 91, 2016, -4624, -90, 2018, 1535, -90, -2172, -1146, 180, 1842, -1144, 179], bookWall: [-2306, -4517, 91, -2304, -1593, 91, -2308, 1583, 91, -2306, 2792, 90, -2305, 3291, 91, -2304, 3434, 90, -2305, 4571, 89, -2304, 5148, 90, 634, -1476, 91, -1843, -3030, -89, -1843, -2017, -91, -1843, -1409, -91, 367, -1822, -91, 2021, -4347, -90, 2019, -2420, -90, 2021, -2279, -89, 2018, -1181, -91, 2018, 1806, -91, 2022, 1947, -90, 2018, 3006, -89, 2020, 3591, -89, 2019, 4752, -89, 1720, 1437, 1, -1936, -1137, 179, 1583, -1142, 180, 1575, -4771, 0, -698, -4500, 0, 207, -4411, 180, -607, -4131, 0, 222, -2942, 90, -1282, -2683, 90, -1210, -2293, 90, -5, -1780, 90, -1611, -1084, 90, -1632, -156, 90, -1019, 108, 0, -1311, 475, 180, -1335, 743, 180, -1204, 1102, 270, 609, 1115, 180, -1581, 1767, 270, -1209, 1695, 360, 316, 1677, 90, -615, 2011, 270, 1140, 2957, 270, -1016, 3256, 180, -350, 3579, 180, 636, 3565, 90, -1937, 3869, 90, -710, 3841, 360, 577, 4136, 90, 882, 4166, 360], row: [-2310, -4120, 91, -2307, 1895, 91, -2307, 3761, 89, -1840, -2698, -91, 2025, -2001, -90, 2022, -1776, -90, 2025, 2162, -91, 2022, 3986, -91, 2024, 4211, -91], rowB: [-2311, -4008, 89, -2311, 2004, 91, 2025, -1885, -90], covered: [-2262, -1850, 91, -2259, 2427, 91, -2208, -4136, -89, 1974, -1448, -89, 1975, 4511, -90, -1283, -4178, 180, -920, -2700, 270, -950, -1007, 0, -1544, -485, 270, -823, 895, 175, 267, 1169, 270, 602, 1411, 270, -415, 2995, 0, 301, 3548, 270, -55, 4245, 180], pile: [-2303, -1369, 91, -2305, 3022, 90, -2301, 4829, 90, -1846, -1697, -90, 364, -1531, -91, 2017, -2727, -89, 2020, 3245, -90, 2018, 5039, -91, -2217, -1144, 180, 1799, -1141, 179, 1561, -4848, 13, -31, -3245, 346, 287, -2613, 77, -1277, -2335, 96, -79, -1752, 89, 659, 1054, 176, 591, 2332, -7, -1514, 3566, 168, -952, 3558, -7, -1893, 3804, 81, -1184, 4006, 91, 936, 4223, 370], boots: [-2302, 4660, 91, 1132, -1587, 89, 2020, -2953, -91], stool: [153, -4351, 181, 1220, -4107, 360, -716, -3879, 270, 1758, -3563, 90, -17, -1412, 90, -1212, -1074, 171, -1551, -161, 85, -249, -41, 102, -966, 46, 1, -1576, 476, 90, -578, 443, 270, -45, 818, 263, 266, 799, 0, -1262, 1045, 268, -915, 1396, 90, -1154, 1756, 361, 234, 1680, 94, -1511, 2286, 360, -1004, 2588, 90, -1193, 3005, 90, 353, 2992, 83, 1553, 2902, 104, -1016, 3337, 167, 716, 3547, 77, -775, 3791, 361, -681, 4235, 180, 520, 4195, 82, 1212, 4836, 90] },
  { sacks: [-2295, -4605, 89, 1142, -1398, 90, 356, -1920, -89, 2011, -4473, -90, 2010, -2674, -91, -1982, 1452, 0], bed: [-2226, -4371, 90, -2226, 4228, 91, -2223, 4669, 89, 288, -1640, -89, 1943, -2448, -89, 1941, -2033, -89, 1941, 4854, -91, 1620, -1218, 179, 479, -3863, 190, -609, -2507, 190, -1549, -1468, 180, -553, -1259, 176, 150, -900, 190, 662, -420, 90, 1028, -268, 99, 587, 546, 90, -962, 838, 270, -126, 526, 8, -857, 1230, 190, -1641, 1741, 360, 1476, 2652, 180, 642, 2886, 270], bedMade: [-2225, -4226, 90, -2227, 4378, 90, -2245, -3995, -90, 1942, -2303, -89, 1266, -4821, 180, -37, -2580, 360, -1900, -1452, 90, -1870, -1620, 76, -292, 2397, 90, -1537, 2921, 270, -1400, 3023, 271, 42, 3568, 180, 212, 3550, 184, 1281, 3811, 90], bench: [-2305, -1744, 89, -2306, 5101, 90, 867, -1800, -91, 2020, -3453, -89, 2020, -1673, -90, 2020, 4526, -89, 1865, 1442, 0, -358, -4230, 0, -74, -3494, 360, 1236, -2291, 180, 1547, -1676, 180, -273, 183, 270, -679, 438, 270, -303, 855, 270, 44, 1460, 270, 560, 2070, 270, 821, 2258, 90, 864, 3260, 90, -645, 3542, 270], boots: [-2303, -1213, 89, 1136, -1629, 90, 2020, -4701, -89, 2020, -2914, -91, 2020, 5038, -91, -2217, 1440, 0, 4, -4385, 261, 802, -4445, 354, 674, -535, 101, 605, 659, 77, -1207, 1853, 175, -1533, 2490, 191, -258, 4559, 0], bowls: [629, -1648, 89, 1125, -2002, 90, 874, -1665, -90, 2025, -1538, -89, 451, -4453, 281, -270, -4304, -3, -349, -4115, -10, -1352, -3940, 94, -29, -3389, 370, 1182, -2189, 181, -1344, -2030, 284, -1151, -1959, 273, 1597, -1572, 185, -121, -1359, 84, 122, -1083, 168, 863, -1029, 183, 895, -1232, 181, 789, -680, 89, -1506, -378, 191, 60, -400, 98, -163, 216, 279, -610, 345, 266, -410, 898, 281, -34, 1375, 281, 464, 2134, 257, 750, 2167, 86, 936, 2255, 86, -694, 2723, 99, 924, 3161, 78, 909, 3366, 92, -548, 3603, 257, -752, 3585, 271, -1666, 3778, -10], crate: [2016, -3689, -91, 2012, 4203, -90, 1601, 1446, 1], pageStack: [-1566, -4697, 86, -1523, -4114, 193, 1075, -3979, 278, 176, -2826, 99, 1014, 295, 270, 1359, 248, 94, 1014, 983, 190, 1292, 1796, 92, -1961, 2610, 0, 841, 4025, -10, -1369, 4267, 279, -911, 4376, 175], screen: [669, -3895, 180, -649, -2318, 180, -616, -1441, 180, -1016, -695, 0, -579, -92, 90, 1207, -196, 90, -50, 703, 0, -689, 1134, 180, 881, 1475, 90, 1155, 2406, 360, 1165, 3495, 180, -669, 4524, 90], sheets: [1157, -3597, 168, 894, -2987, 349, 1159, -2933, 210, 598, -2697, 176, 871, -2679, 187, -60, -2072, 205, -284, -705, 227, 565, -764, 275, 290, 392, 115, -1305, 1673, 356, 603, 3333, 294, 1536, 4231, 86], pageRack: [274, -2933, 90, 1135, 215, 270, 956, 851, 180, 1163, 1731, 90, -1852, 2706, 0, -1270, 4163, 270, -1559, 4800, 270] },
  { row: [-2311, -4642, 91, -2311, -3484, 90, -2308, 4442, 91, -1272, 2920, 90, 631, -1930, 90, 1031, -2215, 91, 1030, 1647, 90, 1127, -1980, 91, -1330, 557, -91, -1328, 985, -91, -1331, 1101, -90, -1329, 2637, -89, -1331, 2754, -90, 371, -1555, -89, 872, -1561, -89, 971, -2993, -89, 971, -2659, -91, 973, 3278, -89, 2024, -4570, -90, 2023, -4244, -90, 2022, -3113, -90, 2024, -2761, -91, 2022, -1257, -89, 2022, 2620, -90, 2023, 4077, -90, 2024, 5101, -91, -2079, 1437, 0, 1784, 1435, 0, -2180, -1133, 179, 1788, -1136, 181], rowB: [-2312, -4414, 91, -2308, -3369, 89, -2310, 4189, 89, -2309, 4669, 89, -1271, 3144, 89, 630, -1818, 91, 1027, 2255, 89, 1130, -1869, 90, 870, -1446, -90, 2023, -4022, -89, 2023, -2544, -89, 2024, -1478, -89, 2024, 2255, -91, 2024, 3713, -90, -2069, -1134, 179], bundles: [-2305, -4196, 90, -2305, -4026, 90, -2301, 4930, 90, -2302, 5088, 91, -1263, -2941, 89, -1264, -2769, 91, -1265, 3374, 90, 634, -1619, 90, 1034, -2830, 89, 1134, -1620, 89, 1137, -1466, 89, -1334, -3120, -89, -1336, 1490, -90, -1336, 1649, -89, -1334, 3169, -89, -1335, 3334, -89, 863, -1992, -91, 2020, -2343, -91, 2019, -2188, -91, 2018, 2950, -91, 2017, 4412, -90, 2015, 4568, -89, -1526, -4668, 315, 1667, -4752, 296, 1147, -4416, 36, 441, -4174, 267, -1001, -3205, 300, -969, -2914, 240, -892, -2907, 244, -699, -2618, 330, -706, -2541, 336, 643, -2783, 136, -499, -2326, 25, -1131, -2172, 85, -67, -2047, 151, -57, -2123, 138, -830, -1679, 235, 1582, -1632, 337, 1565, -1557, 335, -1082, -1094, 26, -287, -1194, 188, 194, -1012, 34, -357, -755, 330, -365, -679, 333, -2, -598, 341, -16, -121, 241, -451, 226, 45, 498, 538, 59, -755, 1725, 214, 1514, 1775, 241, 1591, 1784, 228, -1020, 2010, 12, 1576, 2259, 155, 520, 2995, 61, -1953, 3337, 131, -892, 4818, 293], crate: [-2301, -4110, 89, -1263, -2855, 91, -1262, -2299, 89, 639, -1537, 90, 1038, 2555, 90, 2013, 3035, -90, 644, -4463, 2, 1251, -4147, 120, 1848, -3608, 196, -1073, -3220, 287, 333, -2318, 240, -1942, -2017, 217, -1532, -1447, 269, -995, -1196, 42, -719, -391, 168, 323, 3273, 120, -1001, 3916, 184, -713, 3956, 149, -272, 3951, 36, -965, 4812, 286], pageStack: [-2302, -3786, 90, 1034, -2546, 91, 1034, 1403, 91, 1037, 2923, 91, -1334, 1943, -90, 367, -1785, -90, 867, -1808, -89, 964, 3013, -89, 2017, -3358, -90, 2016, -1920, -90, 2019, 1793, -89, 2016, 3346, -90, 2017, 4784, -90, 991, -4114, 243, -1816, -3353, 327, 84, -1811, 164, -55, -1026, 370, 558, -570, 133, -720, -99, 46, -928, 216, 302, -160, 590, 355, -996, 985, 333, 1446, 2902, 67, -61, 3094, 172, -4, 3479, 175, -1068, 4280, 9, -207, 4834, 237], pile: [-2300, -3718, 89, 1036, -2482, 91, 1037, 1466, 89, 867, -1739, -90, 2018, -4817, -89, 2015, 1861, -90], sacks: [-1891, -4852, 36, 566, -830, 328, 556, -473, 145, 1543, 2907, 57, -104, 3181, 170, -59, 3559, 178, 352, 3622, 283, -1948, 3862, 230, -999, 4212, 9], pageRack: [855, -4164, 254, -1844, -3495, 313, -1013, -2090, 89, -1875, -1752, 78, 37, -738, 340, 597, -84, 245, -97, 459, 350, 1572, 2403, 146, 570, 3872, 107, 1153, 3924, 210, -52, 4172, 122], tally: [-1570, -3804, 90, -910, -3562, 270, 1577, -3582, 90, -21, -2987, 90, -692, -1414, 270, -107, -1435, 0, 267, 201, 0, 1579, 4162, 0], sheets: [-284, -3911, 129, 609, -3538, 261, 1208, -3490, 241, -1659, -2075, 46, -648, -1077, 20], pileB: [391, -2312, 237, -696, -444, 157] },
];
const HUNG: [number, 'N' | 'S' | 'W' | 'E', number, ...[KindName, number, number][]][] = [
  [1, 'E', 20.41, ['hush', -4685, 156], ['hush', -4327, 151], ['hush', -3422, 154], ['hush', -3029, 183], ['tally', -2656, 152], ['flame', -2206, 178], ['bookSign', 1582, 153], ['gull', 1979, 157], ['bookSign', 2421, 152], ['tally', 2762, 180], ['hush', 3109, 161], ['tally', 3513, 178], ['tally', 3855, 157], ['flame', 4298, 151], ['hush', 4665, 176], ['tally', 5045, 178]],
  [1, 'E', 20.46, ['hush', -1133, 179], ['gull', -786, 157], ['flame', -443, 178], ['tally', -2, 180], ['flame', 634, 156], ['bookSign', 1007, 162]],
  [1, 'N', 20.08, ['bookSign', -1484, 179], ['gull', -1100, 154], ['flame', -728, 157], ['gull', 67, 185], ['bookSign', 413, 161]],
  [1, 'S', 19.93, ['flame', 783, 165]],
  [1, 'W', -23.31, ['tally', -841, 177], ['bookSign', -457, 159], ['bookSign', -105, 172], ['hush', 272, 167], ['gull', 722, 181], ['gull', 1099, 181]],
  [1, 'W', -23.26, ['hush', -4689, 184], ['hush', -4345, 171], ['tally', -3889, 151], ['bookSign', -3527, 154], ['tally', -2395, 157], ['gull', -2034, 174], ['flame', -1655, 185], ['hush', -1248, 177]],
  [1, 'W', 6.12, ['flame', -1922, 161], ['bookSign', -1582, 164]],
  [2, 'E', -21.44, ['gull', 4482, 170]],
  [2, 'E', 8.88, ['tally', -1949, 170]],
  [2, 'E', 13.56, ['gull', -4437, 166], ['plan', 4472, 167], ['gull', 4914, 156]],
  [2, 'E', 20.41, ['gull', 1650, 183], ['rota', 2033, 178], ['letters', 3700, 167], ['rota', 4045, 173], ['rota', 4949, 155]],
  [2, 'E', 20.49, ['rota', -4778, 154], ['rota', -2738, 172], ['rota', -2302, 177]],
  [2, 'N', -15.83, ['rota', -1311, 174]],
  [2, 'N', -10.26, ['rota', 2236, 180]],
  [2, 'W', -23.26, ['gull', -4736, 164], ['letters', -3913, 167], ['tally', -3506, 168], ['plan', -3028, 180], ['rota', -2093, 155], ['plan', -1644, 172]],
  [2, 'W', -21.28, ['tally', 4856, 182]],
  [2, 'W', -16.56, ['tally', -4505, 164], ['tally', -4094, 162], ['rota', 4527, 180]],
  [2, 'W', 10.1, ['letters', 2319, 180], ['gull', 2684, 152], ['gull', 3140, 159], ['plan', 3544, 151], ['rota', 3929, 163]],
  [2, 'W', 18.44, ['rota', 4433, 172]],
  [3, 'E', -21.44, ['gull', -4117, 153]],
  [3, 'E', -18.23, ['letters', -3379, 150], ['plan', -2631, 156], ['gull', -1956, 183], ['plan', -1493, 183]],
  [3, 'E', 8.88, ['plan', -1968, 162]],
  [3, 'E', 13.56, ['gull', -4389, 170], ['practice', 4424, 165], ['practice', 4824, 158]],
  [3, 'E', 20.41, ['plan', -4699, 182], ['practice', -4252, 177], ['plan', -3800, 165], ['plan', -3340, 166], ['practice', -2490, 158], ['plan', -2051, 171], ['practice', -1711, 167], ['practice', -1326, 174], ['plan', 1665, 157], ['plan', 2051, 154], ['plan', 2495, 183], ['plan', 2848, 173], ['plan', 3274, 168], ['practice', 3685, 157], ['practice', 4052, 172], ['gull', 5008, 164]],
  [3, 'N', 14.19, ['plan', -1772, 165], ['practice', 1550, 155]],
  [3, 'S', -11.19, ['letters', -2097, 152], ['plan', 1496, 162]],
  [3, 'W', -23.26, ['gull', -4755, 180], ['plan', -4341, 181], ['practice', -3958, 161], ['letters', -1930, 173], ['plan', -1435, 164], ['gull', 1593, 170], ['gull', 1988, 184], ['plan', 2453, 175], ['plan', 2935, 185], ['letters', 3329, 158], ['plan', 3797, 163], ['letters', 4184, 174], ['plan', 4644, 159], ['letters', 5125, 172]],
  [3, 'W', -16.56, ['practice', -4437, 156], ['practice', -4033, 173], ['letters', 4569, 167]],
  [3, 'W', -10.93, ['practice', -2574, 162]],
  [3, 'W', -10.92, ['practice', -3787, 173], ['letters', -3331, 169]],
  [3, 'W', -2.43, ['gull', -2620, 150]],
  [3, 'W', 6.12, ['letters', -1922, 161], ['gull', -1474, 176]],
  [3, 'W', 18.44, ['letters', -4492, 183], ['gull', -4095, 183], ['gull', 4487, 156]],
  [4, 'E', -21.44, ['letters', -4096, 182], ['letters', 4450, 175]],
  [4, 'E', 8.88, ['letters', -1970, 154]],
  [4, 'E', 13.56, ['rota', -4083, 154], ['practice', 4479, 180], ['letters', 4825, 172]],
  [4, 'E', 20.41, ['letters', -4776, 162], ['practice', -4402, 155], ['rota', -3513, 155], ['practice', -3055, 163], ['practice', -2641, 157], ['letters', -2213, 179], ['rota', -1826, 156], ['letters', -1354, 158], ['letters', 1572, 183], ['practice', 1947, 151], ['rota', 2432, 171], ['letters', 4114, 175]],
  [4, 'N', 14.19, ['rota', -2140, 169], ['letters', 1538, 151]],
  [4, 'N', 20.08, ['rota', -1105, 156], ['letters', -3, 158], ['letters', 782, 151]],
  [4, 'S', -11.19, ['rota', -2168, 162], ['letters', 1546, 182]],
  [4, 'S', 19.93, ['rota', -655, 180]],
  [4, 'W', -23.26, ['letters', -4681, 169], ['rota', -4336, 185], ['practice', -3928, 152], ['letters', -1690, 175], ['letters', -1332, 154], ['rota', 1585, 170], ['practice', 2511, 160], ['rota', 3783, 171], ['practice', 4196, 167], ['letters', 4686, 180], ['rota', 5040, 179]],
  [4, 'W', -16.93, ['rota', 2723, 173], ['letters', 3651, 162]],
  [4, 'W', -16.56, ['practice', -4475, 161], ['rota', -4084, 175], ['letters', 4493, 172]],
  [4, 'W', 6.12, ['letters', -1862, 157]],
  [4, 'W', 10.07, ['letters', 2625, 184], ['letters', 3457, 161], ['letters', 3807, 176]],
  [4, 'W', 18.44, ['letters', -4062, 175], ['letters', 4429, 166], ['practice', 4837, 180]],
  [5, 'E', -18.23, ['hush', -3357, 171], ['bookSign', -2880, 168], ['bookSign', -1962, 152], ['hush', -1503, 163]],
  [5, 'E', 8.88, ['hush', -1436, 170]],
  [5, 'E', 13.56, ['hush', 4435, 167]],
  [5, 'E', 20.41, ['bookSign', -4692, 178], ['hush', -4270, 182], ['hush', -2997, 150], ['gull', -2560, 169], ['hush', -2088, 156], ['hush', -1604, 161], ['gull', 1603, 158], ['hush', 2049, 182], ['bookSign', 2462, 159], ['hush', 2834, 153], ['hush', 3275, 181], ['hush', 3635, 163], ['hush', 4980, 164]],
  [5, 'N', 14.19, ['gull', -2157, 161], ['bookSign', 1571, 159]],
  [5, 'S', -11.19, ['gull', -2157, 164], ['bookSign', 1663, 178]],
  [5, 'W', -23.26, ['hush', -4693, 164], ['bookSign', -4282, 183], ['gull', -3891, 173], ['hush', -2660, 166], ['bookSign', -2169, 185], ['gull', -1798, 153], ['bookSign', -1380, 153], ['gull', 1645, 162], ['hush', 1999, 156], ['hush', 2353, 171], ['bookSign', 2722, 150], ['bookSign', 3126, 150], ['bookSign', 3475, 157], ['bookSign', 3846, 170], ['bookSign', 4319, 156], ['gull', 4770, 162]],
  [5, 'W', -16.56, ['hush', -4125, 176], ['bookSign', 4496, 165]],
  [5, 'W', 6.12, ['bookSign', -1880, 184], ['gull', -1463, 177]],
  [5, 'W', 11.12, ['hush', -1964, 181], ['hush', -1621, 163]],
  [5, 'W', 18.44, ['hush', -4091, 169], ['hush', 4459, 159]],
  [6, 'E', -21.44, ['letters', 4506, 166]],
  [6, 'E', 3.87, ['tally', -1498, 156]],
  [6, 'E', 13.56, ['hush', 4433, 155]],
  [6, 'E', 20.41, ['hush', -4685, 154], ['coats', -3801, 135], ['tally', -3403, 164], ['tally', -3021, 162], ['tally', -2542, 183], ['rota', -2059, 160], ['coats', -1695, 135], ['hush', -1335, 158], ['letters', 2403, 169], ['tally', 4926, 158]],
  [6, 'N', 14.19, ['letters', 1651, 179]],
  [6, 'S', -11.19, ['letters', -2122, 173], ['coats', 1692, 135]],
  [6, 'W', -23.26, ['hush', -4761, 156], ['letters', -4343, 153], ['rota', -3892, 182], ['tally', -1835, 160], ['tally', -1368, 175], ['hush', 1594, 184], ['hush', 3323, 177], ['letters', 3756, 155], ['coats', 4679, 135], ['rota', 5073, 162]],
  [6, 'W', -16.56, ['letters', -4110, 172], ['letters', 4559, 176]],
  [6, 'W', 6.12, ['hush', -1869, 151], ['letters', -1382, 178]],
  [6, 'W', 11.12, ['tally', -1923, 163], ['rota', -1455, 156]],
  [6, 'W', 18.44, ['hush', -4438, 174], ['rota', -4126, 153], ['letters', 4500, 173]],
  [7, 'E', -21.44, ['practice', 4861, 165]],
  [7, 'E', -13.12, ['plan', -2765, 169], ['letters', 1638, 167], ['letters', 2591, 180]],
  [7, 'E', 13.56, ['letters', -4393, 157], ['plan', 4500, 155], ['letters', 4850, 175]],
  [7, 'E', 20.41, ['practice', -4279, 170], ['letters', -3861, 166], ['letters', -3380, 171], ['letters', -2994, 163], ['letters', -2565, 178], ['plan', -2113, 175], ['letters', -1767, 185], ['letters', -1293, 159], ['letters', 1613, 174], ['rota', 2794, 175], ['letters', 3693, 161]],
  [7, 'N', 14.19, ['practice', -2119, 161], ['letters', 1699, 166]],
  [7, 'S', -11.19, ['rota', -2130, 163], ['practice', 1681, 165]],
  [7, 'W', -23.26, ['letters', -4752, 172], ['letters', -4378, 170], ['letters', -3894, 169], ['rota', -3412, 177], ['plan', -2575, 184], ['practice', 1627, 167], ['plan', 2039, 179], ['rota', 2883, 179], ['practice', 3347, 177], ['rota', 5054, 182]],
  [7, 'W', -16.56, ['rota', -4455, 178], ['letters', -4125, 157], ['rota', 4489, 170]],
  [7, 'W', -12.88, ['practice', -3032, 156], ['practice', -2261, 159], ['rota', -1811, 160], ['plan', 159, 183], ['plan', 1114, 154], ['rota', 2973, 179]],
  [7, 'W', 6.12, ['plan', -1887, 172], ['practice', -1395, 180]],
  [7, 'W', 10.12, ['letters', -3165, 166], ['plan', -2745, 156], ['practice', -2365, 152], ['rota', -1041, 167], ['letters', -203, 183], ['rota', 693, 154], ['letters', 1172, 167], ['practice', 1653, 172], ['rota', 2992, 158], ['letters', 3361, 178]],
  [7, 'W', 11.12, ['letters', -1922, 151], ['letters', -1457, 157]],
  [7, 'W', 18.44, ['letters', -4473, 169], ['rota', -4057, 180], ['letters', 4519, 167], ['practice', 4831, 174]],
];
// ---- End of it
// ---- Where everything is
export interface Item { kind: KindName; at: Vec3; yaw: number; pitch: number; size: number; tint: T.Color }
const CHALK = 0xd6d3c6, COAL = 0x2c2724;
type More = { up?: number; size?: number; tint?: number; pitch?: number };
let plan: Item[] | undefined;
/** Everything, in metres of the house. Worked out once. */
export function layout(): Item[] {
  if (plan) return plan;
  const list: Item[] = plan = [], n = () => list.length;
  const put = (floor: number, kind: KindName, x: number, z: number, yaw = 0, { up = 0, size = 1, tint, pitch = 0 }: More = {}) => {
    const light = tint === undefined ? new T.Color(1, 1, 1).multiplyScalar(0.84 + 0.22 * r(n() + 0.13)) : new T.Color(tint);
    list.push({ kind, at: [x, FLOORS[floor - 1] + up, z], yaw, pitch, size, tint: light });
  };
  /** On a wall that one sees when one looks that way. `face` is where its front is, `along` the place on it. */
  const wall = (floor: number, looks: 'N' | 'S' | 'W' | 'E', face: number, along: number, up: number, kind: KindName, tint?: number) => {
    const yaw = { N: 0, S: Math.PI, W: HALF, E: -HALF }[looks], d = 0.012 * (looks === 'N' || looks === 'W' ? 1 : -1);
    put(floor, kind, looks === 'N' || looks === 'S' ? along : face + d, looks === 'N' || looks === 'S' ? face + d : along, yaw, { up, tint });
  };
  /** Written on the floor, to be read by somebody who looks north, or turned. */
  const floor = (n: number, kind: KindName, x: number, z: number, yaw = 0, tint = CHALK, size = 1) => put(n, kind, x, z, yaw, { pitch: -HALF, tint, size, up: 0.022 });
  /** The same thing again and again between two points. Every third one is another of its kind. */
  const line = (n: number, kinds: KindName[], x0: number, z0: number, x1: number, z1: number, step: number, yaw: number, loose = 0.02) => {
    const long = Math.hypot(x1 - x0, z1 - z0), many = Math.max(1, Math.round(long / step));
    for (let i = 0; i <= many; i++) put(n, kinds[i % kinds.length], mix(x0, x1, i / many) + loose * w(i), mix(z0, z1, i / many) + loose * w(i + 3), yaw + loose * 2 * w(i + 5));
  };
  /** On a table or a counter: 0.747 m on the desks of the house. */
  const top = (n: number, kind: KindName, x: number, z: number, yaw = 0, up = 0.75) => put(n, kind, x, z, yaw, { up });

  // ==== 1, the wood yard. What burns here is wood, and covers. Never a page.
  put(1, 'shelfDown', -21.4, -45.6, 0.06); put(1, 'shelfDown', -18.3, -45.4, -0.05); put(1, 'shelfDown', -15.2, -45.8, 0.12); put(1, 'shelfLeans', -21.8, -48.72, Math.PI);
  put(1, 'boards', -22.4, -41.2, HALF); put(1, 'boards', -22.4, -38.6, HALF + 0.04); put(1, 'boards', -22.4, -41, HALF - 0.03, { up: 0.09 });
  put(1, 'sawhorse', -18.8, -41.2, 0.25); put(1, 'sawhorse', -18.2, -38, -0.12); put(1, 'ladder', -23.21, -35.6, -HALF); put(1, 'broom', -22.88, -33.4, -HALF);
  put(1, 'tangle', -21.8, -30.6, 0.4); put(1, 'tangle', -21.7, -28.2, 0.5); put(1, 'boards', -19.4, -34.6, 0.1);
  put(1, 'fireCan', -16.3, -37.2); put(1, 'covers', -15.4, -38.6); put(1, 'covers', -15.2, -36.2, 1); put(1, 'covers', -16.6, -35.4, 2.2);
  wall(1, 'W', -23.26, -31, 1.95, 'bookSign', COAL); wall(1, 'W', -23.26, -30.2, 1.95, 'flame', COAL); wall(1, 'W', -23.26, -30.2, 1.95, 'cross', 0x8c2f22);
  // He in the middle takes them apart: covers to his left, pages to his right.
  put(1, 'covers', -4.4, -2.6, 0.4); put(1, 'covers', -4, -7.4, 1.4); put(1, 'covers', -7.4, -7.1, 2); put(1, 'fireCan', -9, -2.6);
  for (const x of [-9, -7.6, -6.2, -4.8, -3.4, -2]) top(1, x === -6.2 ? 'pileB' : 'bundles', x, -10, 0.05 * w(x), 1.0); line(1, ['bundles', 'bundles', 'pageStack'], -7.6, -11, -1.4, -11, 0.85, 0);
  for (const [x, z] of [[-12, 0], [-6, 0], [-12, -5], [-6, -5]]) { top(1, 'pile', x + 1.35, z + 0.2, 0.3); top(1, 'bundles', x, z, 0.1); }
  // The machines, behind tables. A rope would not have been enough for some of the brothers.
  for (const [x, z, a] of [[11.6, -47.6, 3], [13.4, -47.9, 3.3], [15.3, -47.7, 3.1], [17.4, -47.9, 2.9], [19.2, -46.6, 1.7], [19.4, -44.4, 1.5], [12.4, -45.6, 0.4], [16.2, -45.4, 2.2]]) put(1, 'machines', x, z, a);
  for (const [x, a] of [[10.6, 0.03], [12.5, -0.04], [14.4, 0.05], [16.3, 0], [18.2, -0.06]]) put(1, 'tableUp', x, -42.7, a + Math.PI);
  for (const [x, z] of [[14.2, -44.4], [18, -44.6], [10.8, -44.6]]) put(1, 'coil', x, z, x); put(1, 'wires', 14.6, -46.4, 0.2); put(1, 'wires', 11.5, -41.2, -0.3);
  wall(1, 'E', 20.41, -40.5, 1.6, 'hush'); line(1, ['row', 'rowB'], 20.2, -38, 20.2, -30.5, 1.08, HALF);
  for (const x of [-12, -6, 0, 6]) for (const z of [-34, -28]) { top(1, z < -30 ? 'pileB' : 'pile', x - 1.35, z + 0.1, x); if (x < 6) top(1, 'pile', x, z - 0.1, z); }
  line(1, ['heap', 'crate', 'pile'], -8.6, -39.2, -1.6, -39.2, 1.75, 0.3, 0.12); put(1, 'heapBig', -7.6, -41.9, 1); put(1, 'heapBig', -4.4, -41.6, 2.1); put(1, 'crate', -2, -41.9, 0.4);
  // South: the store for the winter, and a lesson on what burns.
  line(1, ['row', 'rowB', 'row'], -22.98, 16, -22.98, 34, 1.06, HALF); line(1, ['crate', 'crate', 'sacks'], -22.7, 36, -22.7, 48.5, 1.15, HALF);
  for (const z of [22.2, 25, 27.8, 36.8]) put(1, 'shelfStands', -16.72, z, -HALF); for (const z of [22.4, 25.4, 31.6]) put(1, 'shelfStands', 9.72, z, HALF); put(1, 'tangle', 8.6, 38.4, 0.3); put(1, 'tangle', 6.6, 38.6, 2.2);
  for (const x of [-12, -6, 0, 6]) for (const z of [35, 31, 27, 23]) { if ((x + z) % 4 && (x !== -12 || z !== 27)) top(1, (x + z) % 5 ? 'pile' : 'bundles', x + 1.3 * w(x + z), z, x * z); }
  wall(1, 'N', 40.07, -12.4, 1.6, 'bookSign', COAL); wall(1, 'N', 40.07, -11.6, 1.6, 'flame', COAL); wall(1, 'N', 40.07, -10.2, 1.62, 'tally', COAL); wall(1, 'N', 40.07, -14, 1.6, 'rota');
  for (const x of [-14, -11.6, -9.2]) for (const z of [43.2, 44.8]) put(1, 'bench', x, z, 0.03 * w(x + z)); put(1, 'covers', -7, 42.6); put(1, 'fireCan', -7.4, 41.1);
  line(1, ['machines', 'copierDown', 'machines'], 1.5, 46.6, 9.6, 46.6, 2.1, 3.1, 0.06); put(1, 'coil', 4.6, 45.2); put(1, 'wires', 6.4, 45.4, 0.1);

  // Round the open stair the presses still stand, with what nobody has carried off yet. Off every way anybody has walked.
  for (const z of [-19.8, -22.4]) put(1, 'press', 19.3, z, HALF + 0.01 * w(z)); for (const z of [-29.8, -32, -34.2]) put(1, 'press', 16.8, z, 0.02 * w(z)); for (const [x, z] of [[1.9, -16.2], [1.9, -18.4], [-12.4, -17.2], [-12.4, -23.2], [11.6, 14], [14.4, 14.1], [17.2, 14]]) put(1, 'press', x, z, 0.02 * w(x + z));

  // ==== 2, the gate. Whatever comes in is counted. The kitchen, because the copiers had the only good sockets.
  put(2, 'counter', -22.92, -25.86, -HALF); put(2, 'counter', -22.92, -23.35, -HALF); wall(2, 'W', -23.26, -25.9, 1.5, 'pans'); wall(2, 'W', -23.26, -23.5, 1.5, 'pans');
  put(2, 'stewPot', -22.35, -21.7, 0.6); put(2, 'barrel', -20.8, -21.4); put(2, 'barrel', -20.3, -27.6); put(2, 'sacks', -19.8, -13.2, 0.1); put(2, 'flourSack', -21.9, -14.2, 0.4); put(2, 'flourSack', -22.6, -13.6, 1.2); put(2, 'broom', -23, -19.2, -HALF);
  top(2, 'bowls', -16.3, -20.2, 1.9, 1.14); top(2, 'bowls', -16.1, -26.6, 2.1, 1.14); top(2, 'bowls', -15.9, -19.2, 1, 1.14); for (let i = 0; i < 6; i++) top(2, 'tinMug', -16.2 + 0.13 * (i % 3), -25.6 + 0.16 * Math.floor(i / 3), i, 1.14); top(2, 'stubs', -16, -21.2, 0, 1.14); top(2, 'lantern', -15.9, -18.6, 0.5, 1.14);
  put(2, 'copierDown', -20.2, -31.6, 0.4); put(2, 'copierDown', -19.4, -29.4, -0.3); put(2, 'copierDown', -22.4, -36, HALF); put(2, 'boards', -22.7, -33.4, HALF); put(2, 'coil', -20.4, -32.9); put(2, 'wires', -20.6, -29.8, 0.3); put(2, 'sheets', -20.6, -35.8);
  for (const z of [-19.6, -17.7, -15.2]) wall(2, 'E', 3.87, z, 1.35, 'coats'); for (let i = 0; i < 9; i++) put(2, 'boots', 3.6 + 0.02 * w(i), -20.2 + i * 0.36, HALF + 0.1 * w(i + 2));
  // Ten rows, a mark for each. What is over goes on the table.
  for (const [k, z] of [-44.3, -40, -35.6, -34.4].entries()) for (let j = 0; j < 9; j++) if ((k + j) % 7 !== 5) { const x = -8.6 + j * 1.85; if (k === 1 && j < 3 || k === 3 && j === 5) continue; put(2, (j + k) % 3 ? 'row' : 'rowB', x, z, 0.03 * w(j + k)); if (k % 2) floor(2, 'tally', x, z + 0.35, 0, CHALK, 0.62); }
  for (const [x, z] of [[-8, -32], [-2, -32], [-8, -38], [-2, -38], [5, -38], [-8, -42], [-2, -42], [5, -42]]) { top(2, 'pileB', x - 1.1, z, x); top(2, 'pile', x - 0.75, z + 0.15, z); top(2, (x + z) % 3 ? 'copy' : 'bundles', x + 0.6, z + 0.25, Math.PI + 0.1 * w(x)); }
  put(2, 'heapBig', -21.6, -37.8, 2);
  line(2, ['row', 'rowB'], 20.26, -46, 20.26, -26, 1.1, HALF); for (const z of [-44, -39.6, -35.2, -30.8]) wall(2, 'E', 20.49, z, 1.35, 'tally', COAL); wall(2, 'E', 20.49, -41.8, 1.6, 'plan'); wall(2, 'E', 20.49, -33, 1.6, 'gull');
  line(2, ['crate', 'sacks', 'crate'], -22.7, -47.6, -22.7, -39.4, 1.2, HALF); wall(2, 'W', -23.26, -44, 1.6, 'rota');
  // South lobby: the grille has to hold, so they have put behind it what there was.
  for (const [x, z, a] of [[2.3, 15.5, 0.05], [4.3, 15.4, -0.05], [6.3, 15.5, 0.03], [8.3, 15.4, 0.02]]) put(2, 'tableUp', x, z, a); for (const [x, a] of [[8, 0.03], [9.3, 0.08]]) put(2, 'bookWall', x, 17, a); put(2, 'tangle', 12.8, 16.2, 0.2); put(2, 'tangle', 14.7, 16.2, 2.6); put(2, 'heap', 13.6, 18.6); put(2, 'sheets', 3.2, 18.6); put(2, 'crate', 11.2, 18.2, 0.3);
  for (const [z, k] of [[23, 'hush'], [26, 'plan'], [30.8, 'letters'], [32.6, 'gull'], [35.6, 'rota']] as [number, KindName][]) wall(2, 'E', -13.1, z, 1.6, k); wall(2, 'E', -13.1, 38.4, 1.5, 'up', COAL);
  // On the grille itself, for those who wait before it: who has the watch, and that one is quiet here.
  wall(2, 'S', 13.68, -5.5, 1.6, 'rota'); wall(2, 'S', 13.79, -2.6, 1.65, 'letters'); wall(2, 'S', 13.79, -1.5, 1.6, 'hush');
  // Two of the watch sleep beside the door, in their boots if they are wise.
  for (const z of [19, 21.4, 23.8]) { put(2, z === 21.4 ? 'bedMade' : 'bed', -22.25, z, HALF); put(2, 'boots', -20.95, z + 0.6, -HALF); } put(2, 'crate', -22.8, 20.2, HALF); top(2, 'lantern', -22.8, 20.2, 1, 0.27); put(2, 'bowls', -21.8, 22.6); line(2, ['row', 'rowB', 'pile'], -23, 26, -23, 39, 1.2, HALF);
  for (const z of [22.9, 26.4, 29.4, 32.4]) put(2, 'shelfStands', 10.32, z, -HALF); line(2, ['crate', 'bundles', 'crate', 'machines'], 11, 35.4, 11, 41, 1.4, -HALF); put(2, 'shelfDown', 13.9, 24.6, 1.4); put(2, 'heap', 14.2, 21.6); put(2, 'heapBig', 12.8, 28.4); wall(2, 'E', 20.41, 27, 1.6, 'gull'); wall(2, 'E', 20.41, 31, 1.6, 'rota');
  put(2, 'easel', -1.6, 41.4, 0, { up: 0.45 }); for (const x of [-7, -5.6, 3, 4.6]) put(2, x < 0 ? 'bookWall' : 'pileB', x, 42.4, 0.05 * x, { up: 0.45 }); put(2, 'stubs', -3.4, 40.4, 0, { up: 0.45 });

  // ==== 3, the sorting. Every tongue has its sign, and nobody knows what to do with the last heap.
  const signs: KindName[] = ['signA', 'signO', 'signJ', 'signW'];
  line(3, ['row', 'rowB'], -23.1, -36.5, -23.1, -29.4, 1.07, HALF); line(3, ['rowB', 'row'], -23.1, -26.6, -23.1, -23.4, 1.07, HALF); line(3, ['row', 'row', 'rowB'], -23, -14.6, -23, -12.2, 1.07, HALF); signs.forEach((s, i) => wall(3, 'W', -23.26, -35.4 + i * 3.4, 1.35, s, COAL)); put(3, 'pile', -22.45, -27, 1);
  put(3, 'shelfDown', -14.8, -14.6, 0.12); put(3, 'shelfDown', -11.4, -13.8, -0.2); put(3, 'shelfDown', -15.6, -18.2, 1.4); put(3, 'heapBig', -11.6, -16.9, 0.6); put(3, 'heapBig', -9.4, -15.3, 2.4); put(3, 'heap', -13, -18.6, 1); put(3, 'open', -12.9, -16.1, 0.7); put(3, 'ladder', -18.03, -16.4, -HALF);
  put(3, 'pulpit', -12.15, -21.35, -0.8 - 0.1386);
  signs.forEach((s, i) => { const x = -6.4 + i * 2.2; floor(3, s, x, -13.2); put(3, 'pileB', x - 0.4, -14.4, i); put(3, 'pile', x + 0.1, -14.2, i * 2); put(3, i % 2 ? 'pile' : 'pileB', x + 0.5, -14.5, i * 3); put(3, 'rowB', x, -15.2, 0.04); });
  // The room of the maps
  for (const z of [-27, -32, -37]) { top(3, 'map', -7.8, z, 0.06 * w(z)); if (z !== -32) top(3, 'pile', -7, z + 0.2, z); } put(3, 'globe', -10.3, -38.9); put(3, 'globe', -3.4, -25.2, 1.3); put(3, 'cards', -10.68, -34.4, -HALF); put(3, 'cards', -10.68, -33.4, -HALF); put(3, 'rolls', -10.6, -29.6); put(3, 'rolls', -10.5, -28.9, 2); put(3, 'rolls', -3.1, -38.9, 1); put(3, 'map', -3.9, -32.2, HALF + 0.1); wall(3, 'E', -2.57, -36.4, 1.6, 'plan'); wall(3, 'E', -2.57, -34.6, 1.6, 'gull'); wall(3, 'W', -10.93, -30.6, 1.6, 'gull');
  for (const z of [-28, -33, -37.1]) { top(3, 'pileB', -16.7, z, z); top(3, 'copy', -15.6, z, 0); } line(3, ['pile', 'pileB', 'crate'], -11.6, -38.4, -11.6, -29, 0.95, 0.4, 0.05); wall(3, 'W', -18.08, -31, 1.6, 'letters');
  line(3, ['row', 'rowB', 'row'], 20.15, -36, 20.15, -25, 1.1, HALF); wall(3, 'E', 20.41, -30.5, 1.4, 'signO', COAL);
  // South: pulled out, looked at, put down where one stood.
  put(3, 'bookWall', -21.6, 15, 0.02); put(3, 'bookWall', -20.2, 14.95, -0.04); put(3, 'bookWall', -18.8, 15, 0.03); floor(3, 'signA', -20.2, 16.2, Math.PI); line(3, ['pileB', 'pile', 'crate', 'pile'], -21.8, 17.8, -13.6, 17.8, 1.15, 0.5, 0.1); put(3, 'shelfLeans', -13, 14.72, 0); put(3, 'heapBig', -9.4, 16.2, 1.7); put(3, 'heap', -7, 16.6); put(3, 'cards', -4.2, 14.9, Math.PI); put(3, 'cards', -3.2, 14.9, Math.PI);
  for (const [k, z] of [20.25, 22.75, 25.25, 27.75, 30.25, 32.75, 35.25, 37.75].entries()) { put(3, 'heap', -9.4 + 1.4 * w(k), z, k); put(3, k % 2 ? 'pile' : 'open', -5.6 + 1.6 * w(k + 3), z + 0.3, k); if (k !== 1 && k !== 2) put(3, k % 2 ? 'heap' : 'pileB', 3.4 + 2 * w(k + 6), z, k * 2); }
  put(3, 'pulpit', 1.3, 22.88, 0.2 - 0.1386);
  for (const z of [37, 32, 26, 21]) { top(3, 'pileB', -14.6, z, z); top(3, 'pile', -13.5, z + 0.1, z * 2); top(3, 'pile', 11, z, z); } for (const x of [-10, -5, 0, 5]) { top(3, 'pileB', x + 0.9, 45, x); top(3, 'copy', x - 0.4, 45.05, Math.PI); }
  for (const x of [-11.4, -10.4, -9.4, -7.6, -6.6, 1.4, 2.4, 3.4]) put(3, 'cards', x, 41.7, x > 0 ? 0.02 : -0.03); for (const [x, z, a] of [[-12, 47.8, 0.3], [-8.4, 48.2, 1], [3, 48, 2], [8.6, 47.9, 0.5]]) put(3, 'heapBig', x, z, a); signs.forEach((s, i) => floor(3, s, -12 + i * 5.2, 46.6)); put(3, 'cross', -3.4, 47.9, 0, { pitch: -HALF, tint: CHALK, up: 0.022 });
  for (const z of [22.1, 26.7, 31.3, 35.9]) { top(3, 'pile', -20.3, z, z); top(3, 'pile', 17.3, z, z); }

  // ==== 4, the school. One reads aloud, ten write. What is dry is carried up.
  put(4, 'easel', -22, -30.7, -HALF - Math.PI, {}); for (const x of [-20.1, -18.7]) for (const z of [-32.4, -29]) put(4, 'bench', x, z, HALF + 0.03 * w(x + z)); wall(4, 'W', -23.26, -35, 1.5, 'practice', COAL); wall(4, 'W', -23.26, -26, 1.5, 'practice', COAL); wall(4, 'W', -23.26, -33.2, 1.6, 'letters'); wall(4, 'W', -23.26, -28, 1.6, 'letters'); wall(4, 'W', -23.26, -23, 1.6, 'rota');
  for (const x of [-12, -6, 0]) for (const z of [-34, -28]) { top(4, 'copy', x + 0.05, z - 0.36, 0); top(4, 'copy', x + 0.05, z + 0.36, Math.PI); top(4, 'pile', x - 1.5, z, x + z); if (x < 0) top(4, 'stubs', x + 1.52, z, z); } top(4, 'pileB', 7.4, -34, 1); top(4, 'copy', 6.1, -34.36, 0);
  
  for (const [x, z, a] of [[-0.4, -19.6, 0], [-6.8, -19.6, 0.04], [-3.6, -19.6, -0.03], [-0.4, -17.4, 0.03], [-6.8, -17.4, 0], [-3.6, -17.4, 0.05], [-5.2, -15.2, -0.04]]) put(4, 'pageRack', x, z, a); line(4, ['bundles', 'crate', 'bundles'], -22.8, -20.6, -22.8, -12.4, 1.1, HALF); put(4, 'sheets', -8.3, -18.4); put(4, 'sheets', -5, -16.4, 2); put(4, 'wires', -9, -31, 0.1); put(4, 'wires', -3, -30.8, 3.2); put(4, 'coil', -14.4, -31.4);
  line(4, ['row', 'rowB', 'bundles'], -20.6, -11.5, -17.4, -11.5, 1.06, 0); wall(4, 'S', -11.19, -19, 1.5, 'tally', COAL);
  for (const x of [-9, -7.9, -6.5, -4.4]) top(4, x === -7.9 ? 'pileB' : 'pile', x, -10, x, 1.0); line(4, ['row', 'rowB', 'pile'], -16.3, -9.6, -16.3, 12.4, 1.15, HALF);
  for (const x of [-12, -6, 0]) for (const z of [-5, 0]) { top(4, 'copy', x + 0.05, z - 0.36, 0); if (x !== 0) top(4, 'pile', x + 1.5, z + 0.1, x); top(4, 'copy', x + 0.05, z + 0.36, Math.PI); } line(4, ['crate', 'pageStack', 'crate'], -15, 4, -15, 12, 1.6, HALF, 0.05); for (const [x, z] of [[-12.4, 5.2], [-12.4, 7.6], [-9, 6.4]]) put(4, 'pageRack', x, z, 0.04 * w(x + z)); put(4, 'sheets', -10.6, 9.4, 1);
  // Between the two halls and south of them the presses the brothers have left standing, thinned out. Off every way anybody has walked.
  for (const x of [-13.3, -10.7, -8.1]) for (const z of [17.6, 11.8, 10]) if (x !== -10.7 || z !== 17.6) put(4, 'press', x, z, 0.012 * w(x + z)); for (const z of [17, 14.6, 12.2]) put(4, 'press', 3.6, z, 0.015 * w(z));
  for (const z of [-13.4, -15.8, -18.2]) put(4, 'press', -14.2, z, 0.015 * w(z)); for (const x of [-5.6, 0.6, 3.1]) put(4, 'press', x, -43.4, 0.01 * w(x));
  // The night shift lies along the west wall.
  for (let i = 0; i < 9; i++) if (i !== 1) { const z = 16.4 + i * 2.5; put(4, i % 3 === 1 ? 'bedMade' : 'bed', -22.25, z, HALF, {}); if (i % 2) put(4, 'boots', -20.95, z + 0.55, -HALF); else put(4, 'crate', -22.8, z + 1.2, HALF); } wall(4, 'W', -23.26, 21, 1.5, 'tally', COAL); wall(4, 'W', -23.26, 29, 1.6, 'hush'); wall(4, 'W', -23.26, 35, 1.45, 'coats');
  // The laboratory: what is on the machines is read aloud while there is power. There is none any more.
  put(4, 'wires', -14.6, 25.2, 0.2); put(4, 'wires', -9.4, 25, 0.05); put(4, 'wires', -14.4, 33, -0.1); put(4, 'wires', 3, 25.1, 0); put(4, 'wires', 6.6, 33.1, 3); for (const [x, z] of [[-15.6, 29], [-15.4, 21.8], [-9, 33.2], [8.6, 24.8]]) put(4, 'coil', x, z, x); for (const z of [23, 26, 36.4]) put(4, 'shelfStands', -16.72, z, -HALF); put(4, 'machines', -15.6, 38.6, 0.2); put(4, 'machines', -13.4, 38.7, 3);
  for (const x of [-12, -6, 0, 6]) for (const z of [23, 27, 31, 35]) { const reader = x < -5 && (z === 27 || z === 31); if (!reader) { top(4, 'copy', x, z - 0.36, 0); if ((x + z) % 3) top(4, 'pile', x + 1.52, z, z); } } wall(4, 'S', 39.92, -9, 1.6, 'letters'); wall(4, 'S', 39.92, 4, 1.6, 'rota'); wall(4, 'N', 20.08, 5, 1.6, 'hush');
  // South windows: from there one is seen, and there they will come up.
  for (const [i, x] of [-12.6, -10.6, -4.6, -2.6, 3.4, 5.4].entries()) put(4, 'tableUp', x, 48.6, Math.PI + 0.05 * w(i)); for (const x of [-7.6, 0.4, 7.8]) put(4, 'tangle', x, 48.5, x); for (const [i, x] of [-12.2, -10.8, -4.2, -2.8, 3.8, 5.2].entries()) put(4, 'bookWall', x, 47.3, 0.04 * w(i)); put(4, 'heap', -7.4, 47); put(4, 'heap', 1.2, 46.9, 2); put(4, 'sheets', 7.2, 46.6);
  wall(4, 'W', 10.08, 23, 1.6, 'plan'); wall(4, 'W', 10.08, 31.4, 1.6, 'letters'); wall(4, 'E', 20.41, 30, 1.6, 'rota'); wall(4, 'E', 20.41, 35, 1.6, 'gull'); wall(4, 'E', -17.08, 24, 1.6, 'rota'); wall(4, 'E', -17.08, 32, 1.6, 'letters'); wall(4, 'S', 19.93, -14, 1.5, 'practice', COAL);

  // ==== 5, the old books. Whoever comes up leaves his light at the stair. Nothing lies on the floor that could rustle.
  for (const [x, z, a] of [[12.4, 41.6, 0.05], [-15.4, -48.9, 0]]) put(5, 'bench', x, z, a); for (let i = 0; i < 7; i++) { put(5, i % 3 ? 'lantern' : 'stubs', 11.6 + i * 0.27, 41.6, i, { up: 0.446, size: i % 3 ? 1 : 0.8 }); put(5, i % 2 ? 'lantern' : 'stubs', -16.2 + i * 0.27, -48.9, i, { up: 0.446, size: 0.85 }); }
  for (const [looks, face, z] of [['E', 20.41, 40.2], ['W', -23.26, -33], ['E', 20.41, -36]] as ['E' | 'W', number, number][]) { wall(5, looks, face, z, 1.6, 'flame', COAL); wall(5, looks, face, z, 1.6, 'cross', 0x8c2f22); wall(5, looks, face, z + 1.2, 1.6, 'hush'); }
  for (const z of [20.25, 22.75, 25.25, 27.75, 30.25, 32.75, 35.25, 37.75]) put(5, 'guide', 0.13, z); for (const z of [-41.75, -39.25, -36.75, -26.75, -24.25]) put(5, 'guide', -2.74, z);
  // His own place: a chair with a wall of books on three sides, which he knows by their smell.
  for (const [x, z, a] of [[-9.9, -18.2, 0], [-8.6, -18.2, 0.03], [-10.7, -17.3, HALF], [-10.7, -16, HALF], [-7.8, -17.3, HALF]]) put(5, 'bookWall', x, z, a); put(5, 'stool', -9.3, -17); put(5, 'bedMade', -9.6, -15.6, HALF); put(5, 'open', -8.6, -17.2, 0.5);
  line(5, ['row', 'rowB'], -23, -38, -23, -21, 1.08, HALF); line(5, ['row', 'rowB'], -22.2, 14.5, -17.4, 14.5, 1.05, Math.PI); line(5, ['row', 'rowB'], -23, 40, -23, 42, 1.05, HALF); put(5, 'ladder', -18.03, -30.6, -HALF); put(5, 'cards', -17.84, -28.6, -HALF); put(5, 'cards', -17.84, -27.6, -HALF);
  for (const [i, x] of [-12.4, -9.4, -6.4, -3.4, -0.4, 2.6, 5.6, 8.6].entries()) put(5, 'covered', x, 48.2 + 0.2 * w(i), 0.08 * w(i + 2)); for (const [x, z] of [[-5.6, -19.4], [-5.4, -17.4], [-5.7, -15.4], [-13.2, -19.8]]) put(5, 'covered', x, z, 0.06 * w(x)); for (const [x, z] of [[-21.9, 17.6], [-19.8, 17.4], [-5.8, 15.2]]) put(5, 'covered', x, z, 0.1);
  for (const x of [-10, -5, 0, 5]) { top(5, 'pile', x + 1, 45, x); top(5, 'open', x - 0.3, 45, Math.PI); } for (const z of [22.1, 26.7, 31.3, 35.9]) { top(5, 'pile', -20.3, z, z); top(5, 'pile', 17.3, z, z); }

  // ==== 6, where they sleep, eat, and dry what they have written. The blankets are thrown back. Nobody is here.
  for (let i = 0; i < 12; i++) for (const [c, x] of [-22.25, -18.6].entries()) { const z = -37.2 + i * 1.72; if (Math.abs(z + 18) < 0.95 && c === 0 || c === 1 && i === 0) continue; put(6, (i + c) % 4 === 2 ? 'bedMade' : 'bed', x, z, HALF + 0.03 * w(i + c)); if ((i + c) % 3 === 0) put(6, 'boots', x + 1.2, z + 0.42, -HALF + 0.2 * w(i)); if ((i + c) % 3 === 1) put(6, 'crate', x - 0.6, z + 0.85, HALF); if (i % 4 === 2) put(6, 'stubs', x - 0.3, z + 0.8, 0); }
  for (const z of [-34, -28, -22]) wall(6, 'W', -23.26, z, 1.3, 'tally', COAL); wall(6, 'W', -23.26, -31, 1.45, 'coats'); wall(6, 'W', -23.26, -25, 1.45, 'coats'); put(6, 'screen', -16.4, -34, HALF); put(6, 'screen', -16.4, -29.6, HALF);
  for (const [x, z] of [[-7.6, -39], [-4.4, -39], [-1.2, -39], [2, -39], [-7.6, -36.6], [-4.4, -36.6], [-7.6, -30], [-4.4, -30], [-7.6, -27.6], [-4.4, -27.6], [-7.6, -20], [-4.4, -20]]) put(6, 'pageRack', x, z, 0.03 * w(x + z)); put(6, 'sheets', -6, -37.8); put(6, 'sheets', -2.8, -37.8, 1); put(6, 'sheets', -6, -28.8, 2); put(6, 'sheets', -6.2, -18.6, 2); put(6, 'broom', 3.68, -14.2, HALF);
  for (const [x, z] of [[-12, -35], [-12, -23], [5, -23], [-12, 25], [5, 25], [-12, 37], [5, 37]]) { top(6, 'pageStack', x - 1.1, z + 0.3, 0.2, 0.775); top(6, 'pageStack', x - 0.2, z - 0.25, 1.8, 0.775); top(6, 'bundles', x + 0.9, z + 0.1, 0.1, 0.775); }
  // Between the two halls they eat. Every bowl is upside down, so that no dust falls in.
  for (const [x, z] of [[-12, -11], [-12, 1], [-12, 13], [5, 13]]) { for (const s of [-1, 1]) { put(6, 'bench', x - 0.85 + 0.03, z + s * 1.06, 0.02 * s); if (x < 0) put(6, 'bench', x + 1.2, z + s * 1.08, -0.02 * s); } for (let i = 0; i < 3; i++) top(6, 'bowls', x - 1.2 + i * 1.1, z + 0.35 * (i % 2 ? -1 : 1), i, 0.775); top(6, 'stubs', x + 0.4, z, 0, 0.775); } line(6, ['crate', 'barrel', 'sacks'], -14.8, 4.4, -14.8, 8, 1.2, HALF);
  for (let i = 1; i < 14; i++) { const z = 16.2 + i * 1.9; { put(6, i % 4 === 1 ? 'bedMade' : 'bed', -22.25, z, HALF + 0.02 * w(i)); put(6, i % 4 === 3 ? 'bedMade' : 'bed', 19.4, z, -HALF + 0.02 * w(i + 3)); if (i % 3 === 0) put(6, 'boots', -20.95, z + 0.45, -HALF); if (i % 3 === 1) put(6, 'boots', 18.1, z + 0.45, HALF); if (i % 3 === 2) { put(6, 'crate', -22.8, z + 0.95, HALF); put(6, 'crate', 20, z + 0.95, HALF); } } }
  for (const z of [20, 30, 40]) { wall(6, 'W', -23.26, z, 1.3, 'tally', COAL); wall(6, 'E', 20.41, z + 1, 1.3, 'tally', COAL); wall(6, 'E', 20.41, z - 3, 1.45, 'coats'); } wall(6, 'W', -23.26, 25, 1.6, 'hush');
  for (const z of [18, 20.6, 29.4, 32, 41.4]) for (const x of [-7.4, -4.2, -1]) put(6, 'pageRack', x, z, 0.03 * w(x + z)); put(6, 'sheets', -5.8, 19.3); put(6, 'sheets', -2.6, 30.8, 1); put(6, 'sheets', -5.8, 40, 2); for (const [x, z] of [[-17.6, 21], [-17.6, 33], [14.6, 21], [14.6, 33]]) put(6, 'screen', x, z, HALF); line(6, ['sacks', 'crate', 'bundles', 'crate'], -11, 48.4, 9, 48.4, 1.5, 0, 0.05);
  // One bed for a sick man, behind a blanket, where the draught does not come.
  put(6, 'bed', 12.8, 47.6, 0); put(6, 'screen', 11.6, 46.2, HALF); put(6, 'stool', 12.9, 46.1); put(6, 'bowls', 12.35, 46.2);

  // ==== 7, what is finished. Forty desks, and six who still write.
  for (const z of [31, 23, 15, 7, -1, -9, -17]) { for (const d of [-1.25, 0.1, 1.3]) { put(7, d ? 'row' : 'rowB', -9.6, z + d, HALF, { up: 1.225 }); if (z !== -17) put(7, 'row', 7.4, z + d, HALF, { up: 1.225 }); } }
  line(7, ['row', 'rowB', 'row'], -12.64, -20, -12.64, 13.6, 1.06, HALF); line(7, ['row', 'rowB', 'row'], -12.64, 18, -12.64, 25, 1.06, HALF); line(7, ['row', 'rowB', 'row'], 9.62, -11.6, 9.62, 14, 1.06, HALF); line(7, ['row', 'rowB', 'row'], 9.62, 18, 9.62, 25, 1.06, HALF); for (const z of [-14, -4, 6, 21]) wall(7, 'W', -12.88, z, 1.5, 'tally', COAL); for (const z of [-6, 4, 22]) wall(7, 'E', 9.88, z, 1.5, 'tally', COAL);
  for (let k = 0; k < 7; k++) for (const x of [-4.8, -2, 0.8, 3.6]) { const z = 8 + k * 3.4; put(7, 'desk', x, z, 0.02 * w(k + x)); put(7, 'stool', x + 0.06 * w(k), z + 0.62, 0); if ((k * 4 + x) % 3 !== 0) put(7, 'copy', x - 0.04, z, 0, { up: 0.736 }); else put(7, 'pageStack', x - 0.1, z, 0.1, { up: 0.736 }); }
  for (const [x, z, a] of COPY_DESKS.values()) put(7, 'pulpit', x, z, a);
  for (const [x, z] of [[-8.6, 33.8], [-7.8, 34.1], [8.6, 33.9]]) put(7, 'barrel', x, z); put(7, 'sacks', 7.2, 34); put(7, 'crate', -11.6, 34.2, 0.2); put(7, 'crate', -10.8, 34.2, -0.1); wall(7, 'S', 34.87, -7, 1.6, 'letters'); wall(7, 'S', 34.87, 5, 1.6, 'rota');
  // Outside that room: paper that still waits, and what is going to be bound.
  line(7, ['bundles', 'bundles', 'crate'], -22.9, -31, -22.9, -13, 1.15, HALF); line(7, ['bundles', 'crate', 'bundles'], -17.2, 4, -17.2, 12.4, 1.2, HALF); line(7, ['crate', 'bundles', 'sacks'], -22.8, 15.6, -22.8, 40, 1.2, HALF); line(7, ['shelfStands'], -13.36, -29.2, -13.36, -21.2, 2.7, HALF); for (const [x, z] of [[-17, -8], [-17, -3], [-17, 2], [-20.4, 20], [-20.4, 26]]) put(7, 'pageRack', x, z, HALF); put(7, 'shelfDown', -14.5, 23.9, 0.05); put(7, 'heap', -15.6, 25); put(7, 'tangle', -15, 29.4, 0.4); put(7, 'boards', -14.4, 32.6, HALF); wall(7, 'E', -13.12, -8, 1.5, 'practice', COAL); wall(7, 'E', -13.12, 6, 1.6, 'letters');
  for (let i = 0; i < 6; i++) { const z = 18 + i * 3; put(7, i % 3 === 1 ? 'bedMade' : 'bed', 11.3, z, HALF); put(7, 'boots', 12.6, z + 0.5, -HALF); } line(7, ['crate', 'bundles'], 10.5, -10, 10.5, 12, 1.3, HALF); put(7, 'pageRack', 13.4, -6, HALF); put(7, 'pageRack', 13.4, 0, HALF); put(7, 'pageRack', 13.4, 6, HALF); put(7, 'sheets', 12.4, -3, 1); wall(7, 'W', 10.12, 24, 1.45, 'coats');
  line(7, ['bundles', 'crate', 'sacks', 'crate'], -11, -44.3, -2, -44.3, 1.5, 0, 0.05); for (const x of [-9, -5.5, -2]) put(7, 'pageRack', x, -43, 0.03 * w(x)); for (const [x, k] of [[-11.4, 'letters'], [-8.6, 'hush'], [-6, 'rota'], [2.6, 'letters'], [5.2, 'plan'], [8, 'hush']] as [number, KindName][]) wall(7, 'S', -33.13, x, 1.6, k); line(7, ['covered'], -14, 45.2, 11, 45.2, 3.6, 0.03);

  // What else lies about. The writing on the floor lies flat, the papers do by themselves.
  for (const [f, of] of ABOUT.entries()) for (const [kind, p] of Object.entries(of) as [KindName, number[]][]) for (let i = 0; i < p.length; i += 3) { const [x, z, a] = [p[i] / 100, p[i + 1] / 100, (p[i + 2] / 180) * Math.PI]; if (kind === 'tally') floor(f + 1, kind, x, z, a, CHALK, 0.8); else put(f + 1, kind, x, z, a); }
  for (const [n, looks, face, ...of] of HUNG) for (const [kind, along, up] of of) wall(n, looks, face, along / 100, up / 100, kind);

  // ==== The stairs. On every landing: how high one is, which way is up, who has been here.
  for (const [k, [x, look]] of ([[-19, 'N'], [16, 'N'], [-19, 'S'], [16, 'S']] as [number, 'N' | 'S'][]).entries()) for (let n = 2; n < 7; n++) {
    const up = (FLOORS[n] - FLOORS[n - 1]) / 2, face = look === 'N' ? -46.42 : 49.92, s = look === 'N' ? 1 : -1;
    // Somebody counts there how many go past him (life.ts), and has the wall to himself.
    if (k === 3 && n === 4) continue; const free = !(k === 1 && n === 3) && !(k === 2 && n === 5);
    wall(n, look, face, x - s * 1.5, up + 1.5, 'up', COAL); for (let i = 0; i <= n; i++) wall(n, look, face, x - s * 1.1, up + 1.24 + i * 0.075, 'bar', COAL);
    if ((n + k) % 3 === 0) wall(n, look, face, x + s * 0.5, up + 1.5, 'tally', COAL); else if (free) wall(n, look, face, x + s * 0.6, up + 1.6, (['hush', 'plan', 'rota', 'gull', 'letters'] as const)[(n * 2 + k) % 5]);
    if (n > 4 && k % 2 === 0) { wall(n, look, face, x + s * 1.6, up + 1.5, 'bookSign', COAL); }
  }
  // The open stair, on the wall of the lifts beside it.
  for (let n = 1; n < 5; n++) { wall(n, 'W', 11.12, -14.6, 1.6, 'up', COAL); for (let i = 0; i < n; i++) wall(n, 'W', 11.12, -15, 1.34 + i * 0.075, 'bar', COAL); wall(n, 'W', 11.12, -16.6, 1.6, n === 1 ? 'hush' : n === 2 ? 'plan' : n === 3 ? 'letters' : 'rota'); wall(n, 'W', 11.12, -18.4, 1.45, 'tally', COAL); }
  return list;
}
/** Under the candles of those who still write (COPYISTS in places.ts), 0.8 m in front of each. The other four have none: a beam falls on one, and past the rest people run. */
export const COPY_DESKS = new Map<number, [number, number, number]>(
  [[2, -5.9, -30, 2.6], [5, 6.3, -30.7, -1.4]].map(([i, x, z, a]) => {
    const b = a - HOUSE.yaw;
    return [i, [x - Math.sin(b) * 0.8, z - Math.cos(b) * 0.8, b]];
  }),
);

/** Where the draught from the doors goes round in a corner: floor, middle, how wide, how many. Between two gusts they lie still. */
export const EDDIES: [number, number, number, number, number][] = [[1, 9.4, -37.4, 0.7, 4], [1, -19.8, 18.4, 0.8, 5], [2, -9.6, 16.4, 0.8, 5], [2, 12.6, 18.4, 0.9, 5], [2, 8.6, -45, 0.6, 3], [3, -20.6, -21.6, 0.8, 5], [3, 9.8, 47.6, 0.8, 4], [4, -13, -22.6, 0.8, 5], [4, 10, 46.2, 0.8, 5], [6, 0, -42.6, 0.9, 6], [6, 2.4, 20, 0.8, 5], [6, 9, 30, 0.9, 5], [7, -16.6, 12, 0.8, 5], [7, 16, 32, 0.9, 5]];
/** One loose sheet at a time t. It never goes backwards: speed follows the gusts, and those die away to nothing. */
export function sheetAt(e: number, i: number, t: number): { at: Vec3; yaw: number; tilt: number } {
  const [floor, x, z, wide] = EDDIES[e], w1 = 0.42 + 0.11 * r(e), gone = t - Math.sin(w1 * t + e) / w1, gust = 1 - Math.cos(w1 * t + e), turn = 0.55 * gone * (0.8 + 0.3 * r(i + e)) + i * 2.1, d = wide * (0.35 + 0.65 * r(i * 3 + e)) * (1 + 0.12 * Math.sin(turn * 2 + i));
  return { at: [x + Math.cos(turn) * d, FLOORS[floor - 1] + 0.012 + 0.05 * Math.max(0, gust - 0.7) * (1 + Math.sin(turn * 3 + i)), z + Math.sin(turn) * d], yaw: -turn * 1.3 + i, tilt: 0.3 * Math.max(0, gust - 0.7) * Math.sin(turn * 5 + i) };
}

// ---- Drawing it
const names = [...Object.keys(KINDS), ...Object.keys(BORROWED)] as KindName[];
const drawn = new Map<KindName, T.BufferGeometry>();
export const farOf = (k: KindName): number => (k in KINDS ? KINDS[k as keyof typeof KINDS].far : BORROWED[k as keyof typeof BORROWED]);
export function shapeOf(k: KindName): T.BufferGeometry {
  let g = drawn.get(k);
  if (!g) { if (k in KINDS) { const m = new Make(); KINDS[k as keyof typeof KINDS].draw(m); g = m.bake(); } else g = shape(k as ThingName); drawn.set(k, g); }
  return g;
}
const spin = new T.Euler(0, 0, 0, 'YXZ'), q = new T.Quaternion(), p = new T.Vector3(), s = new T.Vector3();
export const matrixOf = (o: Item, m = new T.Matrix4()): T.Matrix4 => m.compose(p.set(...o.at), q.setFromEuler(spin.set(o.pitch, o.yaw, 0)), s.setScalar(o.size));
/** Whether a thing is drawn for an eye at this place, in metres of the house. One floor at a time: there is a ceiling between any two. */
export const shows = (at: Vec3, far: number, eye: Vec3): boolean => Math.abs(at[1] - eye[1] + 1.35) < 3.4 && (at[0] - eye[0]) ** 2 + (at[2] - eye[2]) ** 2 < far * far;

interface Batch { mesh: T.InstancedMesh; far: number; items: { owner?: number; at: Vec3; matrix: T.Matrix4; tint: T.Color }[] }
export class Rooms {
  readonly root = new T.Group();
  readonly batches: Batch[] = [];
  readonly loose: T.InstancedMesh;
  private world?: NonNullable<ClientContext['level']>['world'];
  private revision = -1;
  private readonly seen = new T.Vector3(1e6, 0, 0);
  private readonly eye = new T.Vector3();
  constructor() {
    const by = new Map<KindName, Batch['items']>();
    for (const o of layout()) (by.get(o.kind) ?? by.set(o.kind, []).get(o.kind)!).push({ at: o.at, matrix: matrixOf(o), tint: o.tint });
    for (const k of names) {
      const items = by.get(k); if (!items) continue;
      // Never more than one floor and its stairs at a time.
      const mesh = this.mesh('rooms/' + k, shapeOf(k), items.length); mesh.setColorAt(0, items[0].tint);
      mesh.instanceMatrix.setUsage(T.StaticDrawUsage);
      mesh.frustumCulled = true;
      this.batches.push({ mesh, far: farOf(k), items });
    }
    const m = new Make(); leaf(m, 1, [0, 0, 0], 0, 0.02); this.loose = this.mesh('rooms/loose', m.bake(), EDDIES.reduce((n, e) => n + e[4], 0));
    this.root.name = 'Rooms of the library';
  }
  private mesh(name: string, g: T.BufferGeometry, most: number): T.InstancedMesh {
    const mesh = new T.InstancedMesh(g, material(), most); mesh.name = name; mesh.receiveShadow = true; mesh.castShadow = false; mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); mesh.count = 0; mesh.visible = false; this.root.add(mesh); return mesh;
  }
  update(ctx: ClientContext, t: number): void {
    const { root, eye, seen } = this; root.updateWorldMatrix(true, false); root.worldToLocal(eye.copy(ctx.camera.position));
    const at: Vec3 = [eye.x, eye.y, eye.z];
    const world = ctx.level?.world;
    if (world !== this.world && world) {
      this.world = world;
      this.revision = -1;
      const floors: number[] = [];
      for (let i = world.panelBase(libraryId) ?? -1; world.boxes[i]?.b === libraryId; i++)
        if (world.boxes[i].panel.kind === 'floor') floors.push(i);
      const c = Math.cos(HOUSE.yaw), s = Math.sin(HOUSE.yaw);
      for (const { mesh, items } of this.batches) {
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
        const mid = mesh.geometry.boundingBox!.getCenter(new T.Vector3());
        for (const o of items) {
          const { x, z } = p.copy(mid).applyMatrix4(o.matrix);
          o.owner = floors.find(i => floorUnder(world.boxes[i].panel, HOUSE.at[0]+x*c+z*s, o.at[1], HOUSE.at[2]-x*s+z*c));
        }
      }
    }
    if (seen.distanceToSquared(eye) > 1 || (world && this.revision !== world.revision)) {
      this.revision = world?.revision ?? -1;
      seen.copy(eye); const near = ctx.tier === 'low' ? 0.72 : 1;
      for (const { mesh, far, items } of this.batches) {
        let n = 0; for (const o of items) if ((o.owner === undefined || !world || world.active(o.owner)) && shows(o.at, far * near, at)) { mesh.setMatrixAt(n, o.matrix); mesh.setColorAt(n++, o.tint); }
        mesh.count = n; mesh.visible = n > 0;
        if (n) {
          mesh.computeBoundingSphere();
          mesh.instanceMatrix.needsUpdate = mesh.instanceColor!.needsUpdate = true;
        }
      }
    }
    // The papers in the draught move in every frame, but only the few that one can see.
    let n = 0; const { loose } = this;
    for (const [e, [floor, x, z, , many]] of EDDIES.entries()) if (shows([x, FLOORS[floor - 1], z], small, at)) for (let i = 0; i < many; i++) { const o = sheetAt(e, i, t); loose.setMatrixAt(n++, scratch.compose(p.set(...o.at), q.setFromEuler(spin.set(o.tilt, o.yaw, o.tilt * 0.6)), s.setScalar(1))); }
    loose.count = n; loose.visible = n > 0; if (n) loose.instanceMatrix.needsUpdate = true;
  }
}
const scratch = new T.Matrix4();
let made: Rooms | undefined;
if (typeof document !== 'undefined') {
  // Each batch brings its own vertex buffers, even when two use the same shader.
  made = new Rooms();
  render.prepare(made.root);
}

/**
 * The furniture. The stage only knows single things, so one of them, a penny under the floor of the hall, is asked for like any other, and
 * everything else hangs on it: it comes and goes with the mission.
 */
export function rooms(f: Frame): void {
  f.put('rooms', 'penny', [HOUSE.at[0], -6, HOUSE.at[2]], { yaw: HOUSE.yaw, far: 1e6 });
  const ctx = (globalThis as { __game?: { ctx: ClientContext } }).__game?.ctx;
  if (!ctx || !made) return;
  const anchor = made.root.parent?.parent ? made.root.parent : ctx.scene.getObjectByName('stage/rooms');
  if (!anchor) return;
  if (made.root.parent !== anchor) { made.root.position.y = 6; anchor.add(made.root); }
  made.update(ctx, f.t);
}
