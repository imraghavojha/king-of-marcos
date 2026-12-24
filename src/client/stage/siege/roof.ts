import type { Vec3 } from '../../../shared/types.ts';
import { Build, rand } from './build.ts';

// The top deck of the garage after a day of holding it: what people drove up here, dragged up here and hid behind. Places are metres
// along the parapet (a) and out from it (o, negative is the roof), as in content/missions/13-bus-loop/bridge.ts.
export interface Prop { kind: keyof typeof LOOKS; a: number; o: number; /** Turn against the parapet. */ turn: number; seed?: number }
const steel = 0x3a3c3d, rust = 0x3b2115, black = 0x121110, oak = 0x6b5036, sand = 0x6e6248, rubber = 0x141414, both = [-1, 1];
const poly = (n: number, r: number): [number, number][] => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * 6.2832) * r, Math.sin((i / n) * 6.2832) * r]);

function tyre(b: Build, at: Vec3, flat = false) {
  const n = b.fine ? 9 : 16; b.rod('paint', rubber, Array.from({ length: n + 1 }, (_, i) => { const c = Math.cos((i / n) * 6.2832) * 0.25, s = Math.sin((i / n) * 6.2832) * 0.25; return (flat ? [at[0] + c, at[1], at[2] + s] : [at[0], at[1] + c, at[2] + s]) as Vec3; }), 0.19, 1, 7);
}
export const LOOKS = {
  /** A saloon that has burnt out down to its springs. */
  burntCar(b: Build, seed: number) {
    const r = rand(seed), shell = seed % 2 ? 0x2a1a12 : 0x1c1815;
    for (const s of both) {
      b.plate('iron', shell, [s * 0.84, 0.55, 0], [0, 0, 1], [0, 1, 0], [[-2.15, -0.22], [-1.75, -0.28], [-1.7, 0], [-1.1, 0.02], [-1.05, -0.3], [1.0, -0.3], [1.05, 0.02], [1.68, 0], [1.72, -0.28], [2.1, -0.2], [2.12, 0.3], [1.1, 0.42], [-1.05, 0.38], [-2.1, 0.25]], 0.05, rust);
      b.rod('iron', shell, [[s * 0.74, 0.95, -1.05], [s * 0.6, 1.36, -0.35], [s * 0.6, 1.36, 0.75], [s * 0.72, 0.98, 1.45]], 0.075, 1, 5); b.rod('iron', shell, [[s * 0.78, 0.95, 0.15], [s * 0.6, 1.36, 0.2]], 0.07, 1, 4);
      for (const z of [-1.38, 1.38]) { b.rod('iron', rust, [[s * 0.62, 0.27, z], [s * 0.86, 0.27, z]], 0.42, 1, 10); if (r() < 0.4) tyre(b, [s * 0.8, 0.3, z]); }
    }
    b.beam('iron', shell, [0, 1.38, -0.38], [0, 1.3, 0.78], 1.16, 0.035, 0, 0.1); b.beam('iron', rust, [0, 0.86, -2.02], [0.1, 0.98, -1.05], 1.5, 0.04, 0.04, 0.2); b.beam('iron', shell, [0, 0.34, -1.9], [0, 0.34, 1.9], 1.4, 0.08); b.beam('iron', shell, [0, 0.88, 1.5], [0, 0.82, 2.08], 1.5, 0.05);
    for (const [x, z] of [[-0.38, -0.2], [0.38, -0.15], [0, 0.95]]) { b.beam('iron', rust, [x, 0.45, z], [x, 0.98, z + 0.18], 0.44, 0.05); b.beam('iron', black, [x, 0.46, z - 0.42], [x, 0.44, z], 0.44, 0.07); }
    for (let i = 0; i < 16; i++) b.beam('iron', black, [(r() - 0.5) * 2.4, 0.02, (r() - 0.5) * 4.8], [(r() - 0.5) * 2.4 + 0.1, 0.05, (r() - 0.5) * 4.8], 0.07, 0.02);
  },
  /** Bags in three courses, some of them split. No higher than one metre. */
  sandbags(b: Build, seed: number) {
    const r = rand(seed);
    for (let row = 0; row < 4; row++) for (let i = 0; i < 6 - (row > 1 ? row - 1 : 0); i++) { const x = (i - 2.5 + (row % 2) * 0.5) * 0.52, y = 0.12 + row * 0.225, c = [sand, 0x5e5540, 0x7a6d50][Math.floor(r() * 3)], z = (r() - 0.5) * 0.1; b.rod('cloth', c, [[x - 0.27, y - 0.02, z], [x - 0.15, y, z], [x + 0.15, y + 0.01, z], [x + 0.28, y - 0.02, z + 0.03]], 0.3, 0.92, b.fine ? 5 : 8); }
    for (let i = 0; i < 5; i++) b.rod('cloth', sand, [[(i - 2) * 0.55, 0.1, 0.42], [(i - 2) * 0.55 + 0.45, 0.11, 0.44 + 0.1 * r()]], 0.27, 1, 7);
  },
  /** A folding table on its side, with a door in front of it. */
  table(b: Build, seed: number) {
    b.beam('paint', 0x8d8b80, [-0.95, 0.42, 0], [0.95, 0.44, 0.03], 0.05, 0.78, 0.12); for (const s of both) { b.rod('iron', steel, [[s * 0.75, 0.2, 0.05], [s * 0.75, 0.18, 0.62]], 0.03, 1, 5); b.rod('iron', steel, [[s * 0.75, 0.68, 0.05], [s * 0.72, 0.62, 0.66]], 0.03, 1, 5); }
    b.beam('wood', oak, [-1.2 + 0.3 * (seed % 2), 0.4, -0.2], [0.9, 0.46, -0.22], 0.045, 0.8, -0.22); b.plate('paint', 0x8d1d1b, [0.75, 0.5, -0.3], [1, 0.06, 0], [0, 1, -0.2], poly(8, 0.36), 0.02, steel);
  },
  crates(b: Build, seed: number) {
    const r = rand(seed);
    for (const [x, y, z, s] of [[-0.55, 0, 0, 0.72], [0.35, 0, 0.12, 0.8], [-0.2, 0.74, 0.05, 0.62], [1.15, 0, -0.2, 0.5]]) { const h = s * 0.92; for (let i = 0; i < 4; i++) for (const k of both) { b.beam('wood', [oak, 0x57412c][i % 2], [x - s / 2, y + (i + 0.5) * (h / 4), z + (k * s) / 2], [x + s / 2, y + (i + 0.5) * (h / 4) + 0.01 * r(), z + (k * s) / 2], 0.025, h / 4 - 0.015); b.beam('wood', oak, [x + (k * s) / 2, y + (i + 0.5) * (h / 4), z - s / 2], [x + (k * s) / 2, y + (i + 0.5) * (h / 4), z + s / 2], 0.025, h / 4 - 0.015); } b.beam('wood', 0x7a5e40, [x - s / 2, y + h, z], [x + s / 2, y + h, z], s, 0.025); }
    b.sheet('cloth', 0x2d4152, [-0.3, 1.38, 0.2], [1, 0, 0], [0, -0.42, -1], 1.5, 1.3, seed, { nails: false, curl: 0.25, ragged: 0.06, sway: 0.1 });
  },
  /** Where people have slept: a tarp from a railing to two poles, bags and blankets under it. */
  shelter(b: Build, seed: number) {
    for (const s of both) { b.rod('iron', steel, [[s * 1.7, 0, 1.3], [s * 1.66, 1.75, 1.2]], 0.05, 1, 6); b.rope(0x8a7b58, [s * 1.66, 1.72, 1.2], [s * 2.3, 0.05, 2.3], 0.018, 0.02); b.rod('iron', steel, [[s * 1.7, 0, -1.3], [s * 1.7, 2.15, -1.3]], 0.05, 1, 6); }
    b.sheet('cloth', 0x24425c, [0, 2.17, -1.32], [-1, 0, 0], [0, -0.17, 1], 3.6, 2.75, seed, { nails: false, bulge: -0.2, curl: 0.1, ragged: 0.03, sway: 0.09 });
    for (const [x, c] of [[-1.05, 0x4c2325], [-0.1, 0x31402f], [0.9, 0x2b3547]] as const) { b.rod('cloth', c, [[x, 0.12, -1], [x + 0.06, 0.15, 0], [x, 0.1, 0.85]], 0.5, 0.8, b.fine ? 5 : 8); b.rod('cloth', 0x746a57, [[x - 0.2, 0.16, -1.15], [x + 0.2, 0.16, -1.15]], 0.24, 1, 7); }
    b.beam('cloth', 0x5b1c1c, [1.45, 0.25, 0.4], [1.45, 0.28, 0.75], 0.32, 0.46, 0, 0.06); b.beam('paint', 0x2a5b8a, [-1.6, 0.2, 0.65], [-1.15, 0.2, 0.65], 0.32, 0.36);
  },
  /** A petrol generator, two work lamps on a stand, the cable between them. */
  generator(b: Build) {
    b.beam('paint', 0x7a2a1c, [-0.42, 0.42, 0], [0.4, 0.42, 0], 0.5, 0.36); b.beam('paint', black, [-0.3, 0.68, 0], [0.2, 0.68, 0], 0.42, 0.16); for (const x of [-0.5, 0.5]) b.rod('iron', steel, [[x, 0.03, -0.3], [x, 0.85, -0.3], [x, 0.85, 0.3], [x, 0.03, 0.3], [x, 0.03, -0.3]], 0.035, 1, 5);
    b.rod('iron', steel, [[1.6, 0, 0], [1.6, 2.35, 0]], 0.05, 1, 6); for (const a of [0, 2.1, 4.2]) b.rod('iron', steel, [[1.6, 0.75, 0], [1.6 + Math.cos(a) * 0.62, 0.02, Math.sin(a) * 0.62]], 0.03, 1, 4); b.rod('iron', steel, [[1.15, 2.3, 0], [2.05, 2.3, 0]], 0.04, 1, 5);
    for (const s of both) { b.beam('paint', 0xb58a1c, [1.6 + s * 0.36, 2.3, 0.02], [1.6 + s * 0.36, 2.24, -0.15], 0.36, 0.27); b.beam('paint', 0xfff0d0, [1.6 + s * 0.36, 2.238, -0.152], [1.6 + s * 0.36, 2.232, -0.168], 0.31, 0.21, 0, 0, 85); }
    b.rod('iron', steel, [[1.6, 2.3, 0], [1.6, 2.72, 0]], 0.05, 1, 6); b.rod('iron', 0x4a4e50, [[1.6, 2.87, -0.26], [1.6, 2.87, 0.2]], 0.44, 0.86, 14); b.rod('paint', 0xf4f7ff, [[1.6, 2.87, -0.262], [1.6, 2.87, -0.275]], 0.38, 1, 14, 90);
    b.rod('paint', black, [[0.4, 0.4, 0.1], [0.75, 0.03, 0.45], [1.2, 0.02, 0.2], [1.55, 0.05, 0.1], [1.56, 2.2, 0.03]], 0.025, 1, 4);
  },
  /** Concrete kerb blocks with a rail laid over them. */
  blocks(b: Build, seed: number) {
    const r = rand(seed); for (const x of [-1, 0.15, 1.15]) b.beam('paint', 0x6d6b66, [x - 0.5, 0.36, (r() - 0.5) * 0.1], [x + 0.46, 0.36, (r() - 0.5) * 0.1], 0.46, 0.72, 0, 0.05);
    b.beam('wood', oak, [-1.7, 0.82, 0.02], [1.75, 0.86, -0.04], 0.24, 0.16, 0, 0.1); b.sheet('cloth', 0x5a5145, [0.3, 0.97, -0.16], [-1, 0, 0], [0, -1, -0.22], 1.3, 0.75, seed, { nails: false, ragged: 0.12, sway: 0.05 });
  },
  tyres(b: Build, seed: number) { const r = rand(seed); for (const [x, z, n] of [[0, 0, 4], [0.68, 0.12, 3], [0.3, 0.62, 2]]) for (let i = 0; i < n; i++) tyre(b, [x + (r() - 0.5) * 0.08, 0.1 + i * 0.19, z + (r() - 0.5) * 0.08], true); tyre(b, [1.35, 0.1, 0.6], true); },
  /** One of the deck's own lamp posts, brought down across its spaces. */
  lampPost(b: Build) {
    b.rod('iron', 0x4a4c4c, [[0, 0.62, 0], [0, 0.32, -3], [0, 0.12, -6.6]], 0.2, 0.62, 9); b.beam('iron', 0x4a4c4c, [0, 0.14, -6.5], [0.95, 0.1, -6.8], 0.13, 0.1); b.beam('iron', steel, [0.9, 0.1, -6.8], [1.6, 0.08, -6.95], 0.36, 0.13, 0.2);
    b.beam('paint', 0x6d6b66, [0, 0, 0.5], [0, 0.72, 0.5], 0.62, 0.62, 0.1, 0.05); for (let i = 0; i < 4; i++) b.rod('iron', rust, [[-0.2 + (i % 2) * 0.4, 0.7, 0.3 + (i >> 1) * 0.4], [-0.2 + (i % 2) * 0.4, 0.98, 0.2 + (i >> 1) * 0.4]], 0.035, 1, 4);
  },
  /** Arrows where they came down, all from the same side. */
  arrows(b: Build, seed: number) {
    const r = rand(seed); for (let i = 0; i < 15; i++) { const x = (r() - 0.5) * 5, z = (r() - 0.5) * 5, l = 0.5 + 0.14 * r(); b.rod('wood', 0x7c603f, [[x, 0, z], [x + (r() - 0.5) * 0.12, l, z - 0.34 - 0.1 * r()]], 0.016, 1, 3); b.beam('cloth', 0x8d846f, [x + 0.01, l - 0.12, z - 0.3], [x + 0.01, l, z - 0.37], 0.045, 0.006); }
  },
  /** What gets dropped when people run: nothing one could stumble over. */
  litter(b: Build, seed: number) {
    const r = rand(seed), at = () => (r() - 0.5) * 6.4;
    for (let i = 0; i < 9; i++) { const x = at(), z = at(), a = r() * 6.28, l = 0.3 + r() * 0.7; b.beam('wood', [oak, 0x57412c, 0x7c603f][i % 3], [x, 0.025, z], [x + Math.cos(a) * l, 0.03 + 0.03 * r(), z + Math.sin(a) * l], 0.05 + 0.09 * r(), 0.03, 0, 0.12); }
    for (let i = 0; i < 2; i++) { const x = at(), z = at(), t = r() * 3; b.plate('wood', [0x6b2320, 0x4c4a38][i], [x, 0.05, z], [Math.cos(t), 0.04, Math.sin(t)], [-Math.sin(t), 0.05, Math.cos(t)], poly(14, 0.4), 0.05, 0x2a1c12); b.beam('iron', steel, [x, 0.06, z], [x, 0.13, z], 0.16, 0.16); }
    const x = at(), z = at(); b.rod('cloth', 0x8a7b58, Array.from({ length: 26 }, (_, i) => [x + Math.cos(i * 0.62) * (0.34 + 0.05 * Math.sin(i)), 0.03 + (i % 9) * 0.006, z + Math.sin(i * 0.62) * (0.3 + 0.004 * i)] as Vec3), 0.035, 1, 4);
    b.sheet('cloth', [0x3a4a55, 0x5a4a3a, 0x4a2a28][seed % 3], [at(), 0.05, at()], [1, 0, 0.2], [0, 0.005, 1], 1.3, 1.6, seed, { nails: false, bulge: 0.03, curl: 0.05, ragged: 0.12, sway: 0 });
    for (let i = 0; i < 14; i++) { const u = at(), w = at(); b.beam('paint', 0xa8893c, [u, 0.012, w], [u + 0.03, 0.012, w + 0.045], 0.014, 0.014); }
  },
  /** On top of the wall and hung over it: bags, a door, tarps that beat in the wind. Origin on the crown of the parapet. */
  crown(b: Build, seed: number) {
    const r = rand(seed);
    for (let row = 0; row < 2; row++) for (let i = 0; i < 8 - row; i++) if (r() > 0.14) { const x = (i - 3.5 + row * 0.5) * 0.52; b.rod('cloth', [sand, 0x5e5540, 0x7a6d50][Math.floor(r() * 3)], [[x - 0.27, 0.11 + row * 0.22, 0], [x, 0.14 + row * 0.22, 0.03 * r()], [x + 0.28, 0.11 + row * 0.22, 0]], 0.29, 0.92, 7); }
    b.sheet('cloth', [0x24425c, 0x5a5145, 0x3b4a35][seed % 3], [-0.9, 0.36, 0.2], [1, 0, 0], [0, -1, 0.06], 1.9, 1.15, seed, { nails: false, ragged: 0.07, sway: 0.14 });
    b.beam('wood', oak, [0.4, 0.2, 0.22], [2.5, 0.26, 0.24], 0.04, 0.55, 0.12, 0.08); for (let i = 0; i < 4; i++) { const x = (r() - 0.5) * 4; b.rod('wood', 0x7c603f, [[x, 0.2, -0.1], [x + 0.1 * r(), 0.75, -0.55]], 0.018, 1, 3); }
  },
  /** For the owner of the mission as well: eight metres, two hooks at the top. Foot at the origin, leans towards -z when raised. */
  ladder(b: Build) {
    for (const s of both) { b.rod('wood', 0x7c603f, [[s * 0.27, 0, 0], [s * 0.25, 6, 0.03], [s * 0.23, 12.4, 0]], 0.1, 0.8, 6); b.rod('iron', steel, [[s * 0.23, 12.1, 0], [s * 0.23, 12.45, -0.05], [s * 0.23, 12.4, -0.5], [s * 0.23, 12.1, -0.55]], 0.05, 0.6, 5); }
    for (let i = 1; i < 34; i++) b.rod('wood', i % 4 ? oak : 0x57412c, [[-0.32, i * 0.36, 0], [0.32, i * 0.36 + 0.015 * (i % 3), 0]], 0.05, 1, b.fine ? 3 : 5);
  },
};
/** What stands on the deck. */
export const DECK: Prop[] = [
  // Cover in front of the bridge, none of it higher than 1.1 m, so that the head of the tower stays in sight.
  { kind: 'sandbags', a: 7, o: -11.4, turn: 0.05, seed: 1 }, { kind: 'table', a: 11.8, o: -12, turn: -0.12, seed: 2 }, { kind: 'blocks', a: 17.6, o: -11.6, turn: 0.1, seed: 3 },
  // Left end: where they slept and what they parked.
  { kind: 'burntCar', a: -8.5, o: -4.6, turn: 1.15, seed: 5 }, { kind: 'shelter', a: -18.2, o: -4.2, turn: 0.08, seed: 6 }, { kind: 'crates', a: -14.2, o: -3.2, turn: 0.4, seed: 7 }, { kind: 'generator', a: -3.4, o: -8.6, turn: 0.2 }, { kind: 'tyres', a: -4.6, o: -2.2, turn: 1, seed: 8 }, { kind: 'crates', a: -19.4, o: -10.5, turn: 1.3, seed: 9 },
  // Right end: a barricade somebody gave up.
  { kind: 'burntCar', a: 30.4, o: -5.4, turn: -0.5, seed: 12 }, { kind: 'sandbags', a: 31.6, o: -9.2, turn: 0.35, seed: 13 }, { kind: 'lampPost', a: 38.5, o: -8.8, turn: 1.35 }, { kind: 'tyres', a: 33.8, o: -2.6, turn: 2, seed: 14 }, { kind: 'blocks', a: 45.6, o: -4.4, turn: 1.2, seed: 15 }, { kind: 'crates', a: 47, o: -9.4, turn: 0.2, seed: 16 },
  // Behind, along the far wall.
  { kind: 'burntCar', a: 25, o: -32.6, turn: 1.6, seed: 18 }, { kind: 'crates', a: 3.5, o: -34, turn: 0.1, seed: 19 },
  ...[[4, -4, 31], [11, -8.5, 32], [19, -8, 33], [13.5, -3, 34], [-7, -11, 35], [31, -13, 36], [-16, -8, 37], [42, -6, 38], [20, -27, 39], [2, -29, 40]].map(([a, o, seed]): Prop => ({ kind: 'litter', a, o, turn: seed, seed })),
  { kind: 'arrows', a: 5, o: -5, turn: 0, seed: 21 }, { kind: 'arrows', a: 21, o: -4, turn: 0, seed: 22 }, { kind: 'arrows', a: -6, o: -7, turn: 0, seed: 23 }, { kind: 'arrows', a: 13, o: -10, turn: 0, seed: 24 }, { kind: 'arrows', a: 31, o: -8, turn: 0, seed: 25 },
];
/** Along the crown of the parapet, 26.05 m up. Not where the bridge comes down, nor where the ladders lean, nor where the wall is missing. */
export const CROWN: Prop[] = ([[-18, 41], [-12.5, 42], [-6.5, 43], [30, 45], [36, 46], [43, 47]] as const).map(([a, seed]) => ({ kind: 'crown', a, o: 0.02, turn: Math.PI, seed }));
/** Cars that are still whole. Drawn by the stage's own model. */
export const PARKED = [{ a: 15, o: -33.4, turn: 0.03 }, { a: 19, o: -33.2, turn: -0.04 }, { a: 33.5, o: -33.4, turn: 0 }, { a: 41, o: -33.3, turn: 0.05 }, { a: -20, o: -17.5, turn: 1.6 }];
/** Half sizes of what stops people. The rest one steps over. */
export const SOLID: Partial<Record<keyof typeof LOOKS, Vec3>> = { burntCar: [0.9, 0.68, 2.15], sandbags: [1.5, 0.48, 0.3], table: [1.1, 0.42, 0.18], blocks: [1.6, 0.46, 0.26], crates: [0.95, 0.42, 0.45], generator: [0.55, 0.45, 0.35], tyres: [0.6, 0.36, 0.5], lampPost: [0.35, 0.36, 0.35] };
/** True where somebody walks: the lane in front of the bridge, the ways from both stairs, and the students' way. Low cover is the exception. */
export function walked(a: number, o: number, margin = 0) {
  const line = (a0: number, o0: number, a1: number, o1: number, half: number) => { const x = a1 - a0, y = o1 - o0, t = Math.max(0, Math.min(1, ((a - a0) * x + (o - o0) * y) / (x * x + y * y))); return Math.hypot(a - a0 - x * t, o - o0 - y * t) < half + margin; };
  return (a > 1 - margin && a < 26 + margin && o > -13 - margin && o < 0.5) || line(-13.7, -26.7, 3, -12, 2) || line(10, -21, 10, -24, 1.5) || line(10, -24, -13.7, -26.7, 1.5) || line(41.5, -16.4, 26, -11, 1.8);
}
export const lookOf = (kind: keyof typeof LOOKS, seed: number, fine: 0 | 1 | 2) => { const b = new Build(fine); (LOOKS[kind] as (b: Build, seed: number) => void)(b, seed); return b.bake(); };
