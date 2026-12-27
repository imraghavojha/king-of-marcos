import type { Vec3 } from '../../../shared/types.ts';
import { look, thing, w, type Make } from './make.ts';

// Mission 16: what flies when the gate goes. The same timber as the wall and the heap (heave-breach.ts), so that one can follow a stake with the eye
// from the wall to where it lies afterwards. Each lies along z with its middle at the origin.

const bark = look('wood', (x, _y, z) => (Math.sin(z * 9 + x * 40) > 0.5 ? 0x5b4833 : 0x7d6243), { under: 0xb3976b, wear: 0.12 }), pale = look('wood', 0xb3976b, { under: 0xd0b88e, edge: 0 }), soot = look('wood', 0x2c2520, { under: 0x5a4a38, wear: 0.15 }), iron = look('metal', 0x4b4a48, { rough: 0.6, under: 0x7a6250, wear: 0.2 });
/** The torn end: slivers of every length, bent a little outwards. */
const torn = (m: Make, z: number, way: 1 | -1, wide: number, high: number, n: number, seed: number) => {
  for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * wide * 0.8, y = w(i + seed, 1.7) * high * 0.28, long = 0.07 + 0.2 * Math.abs(w(i + seed, 2.3)); m.rod(i % 3 ? pale : bark, [x, y, z - way * 0.04], [x * 1.25, y * 1.4 + 0.02 * w(i, 3), z + way * long], Math.min(high * 0.7, 0.035 + 0.02 * Math.abs(w(i + seed))), 0.006, 5); }
};
const log = (long: number, seed: number) => (m: Make) => {
  const h = long / 2, bend: Vec3 = [0.03 * w(seed), 0.02, 0.1 * long * w(seed, 2)];
  m.tube(bark, [[0, 0, -h], bend, [0, 0, h - 0.3]], (t) => 0.26 - 0.02 * t, 10, 6);
  m.rod(pale, [0, 0, h - 0.31], [0, 0, h], 0.235, 0.05, 9);
  torn(m, -h, -1, 0.24, 0.24, 9, seed);
  // The nail that held the rail, and where the rail was.
  m.box(pale, [0, 0.12, h * 0.3], [0.17, 0.02, 0.19], [0, 0, 0], 0.003); m.rod(iron, [0, 0.11, h * 0.3], [0.02, 0.2, h * 0.3 + 0.03], 0.014, 0.012, 6);
};
const clay = look('earth', 0x8a5a3c, { under: 0xa9775a, wear: 0.3 }), rag = look('cloth', 0xb9ac90, { edge: 0 });
export const breach = {
  /** A jar from somebody's kitchen, with a rag in its neck: what the town throws. Its middle at the origin. */
  fireJar: thing('hand', [0.16, 0.291, 0.168], (m) => { m.tube(clay, [[0, -0.12, 0], [0, -0.02, 0], [0, 0.07, 0]], (t) => 0.13 + 0.04 * Math.sin(t * 3.1), 10, 5); m.rod(clay, [0, 0.06, 0], [0, 0.1, 0], 0.06, 0.05, 8); m.rod(rag, [0, 0.09, 0], [0.02, 0.17, 0.01], 0.03, 0.012, 6); }),
  /** One of the logs of the wall, torn off above the ground. Its point is at +z. */
  wallStake: thing('stand', [0.26, 0.326, 3.413], log(3.15, 3)),
  /** The upper half of one. */
  wallStakeHalf: thing('stand', [0.267, 0.332, 1.917], log(1.65, 8)),
  /** A board out of a leaf of the gate, with a piece of its iron band. */
  gateBoard: thing('stand', [0.25, 0.066, 2.102], (m) => {
    m.box(look('wood', (x, _y, z) => (Math.sin(z * 7 + x * 60) > 0.6 ? 0x6f5638 : 0x8a6d49), { under: 0xc4a372, wear: 0.15 }), [0, 0, 0], [0.24, 0.045, 1.6], [0, 0, 0], 0.005);
    for (const s of [-1, 1] as const) torn(m, s * 0.79, s, 0.23, 0.045, 7, s + 4);
    m.box(iron, [0, 0.026, 0.35], [0.25, 0.008, 0.075], [0, 0, 0], 0.002); for (const x of [-0.07, 0.07]) m.rod(iron, [x, 0.028, 0.35], [x, 0.04, 0.35], 0.022, 0.016, 7);
  }),
  /** The same, burned black at one end and only an arm long. */
  gateSplinter: thing('hand', [0.134, 0.048, 1.302], (m) => { m.box(soot, [0, 0, 0], [0.11, 0.04, 0.8], [0, 0.03, 0], 0.004); torn(m, 0.39, 1, 0.11, 0.04, 5, 2); torn(m, -0.39, -1, 0.1, 0.04, 5, 9); }),
};
