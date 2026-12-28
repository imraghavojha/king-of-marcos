import type { Vec3 } from '../../../shared/types.ts';
import { blend, look, mix, sides, thing, w, type Look, type Make } from './make.ts';

// Coats and blankets, which half of the missions hang over somebody. Wool that has slept outside.

const wool = (c: number, seed = 0): Look => look('cloth', (x, y, z) => { const n = Math.sin(x * 31 + seed) * Math.sin(y * 27 + z * 33 + seed); return n > 0.6 ? blend(c, 0x000000, 0.3) : n < -0.72 ? blend(c, 0xb8ad98, 0.18) : c; }, { edge: 0, under: blend(c, 0xb8ad98, 0.45), wear: 0.08 });
const lining = look('cloth', 0x5c3a2a, { edge: 0, rough: 0.55 });

/** A coat that lies over shoulders, open towards -z. */
function draped(m: Make, c = wool(0x4b4a42, 2)): void {
  const rows: Vec3[] = [[0.085, 0.045, 0.075], [0.14, 0.02, 0.09], [0.225, -0.03, 0.11], [0.268, -0.12, 0.135], [0.262, -0.28, 0.15], [0.272, -0.48, 0.17], [0.292, -0.68, 0.19], [0.3, -0.8, 0.2]];
  const at = (u: number, t: number, inwards: number): Vec3 => { const k = Math.round(t * 7), [x, y, z] = rows[k], a = mix(-2.36, 2.36, u), fold = k > 2 ? 1 + 0.055 * (k - 2) / 5 * Math.sin(a * 6 + 0.4 * k) : 1; return [(x * fold - inwards) * Math.sin(a), y - 0.012 * Math.cos(a * 3) * (k / 7), 0.03 + (z * fold - inwards) * Math.cos(a)]; };
  m.sheet(c, 26, 7, (u, t) => at(u, 1 - t, 0)); m.sheet(lining, 26, 7, (u, t) => at(1 - u, 1 - t, 0.007));
  // The edge, which is folded over and stitched, and shines a little from hands.
  for (const s of [0, 1]) m.tube({ ...c, wear: 0.35 }, Array.from({ length: 8 }, (_, k) => at(s, k / 7, 0.003)), 0.013, 5, 12); m.tube({ ...c, wear: 0.3 }, Array.from({ length: 14 }, (_, i) => at(i / 13, 1, 0.003)), 0.011, 4, 26);
  // Collar, turned down on one side only.
  m.sheet(look('cloth', 0x37312a, { edge: 0, wear: 0.2, under: 0x7a6f60 }), 16, 2, (u, t) => { const a = mix(-2.3, 2.3, u), up = u > 0.35 ? -1 : 0.6; return [(0.088 + 0.035 * t) * Math.sin(a), 0.047 + 0.038 * t * up, 0.03 + (0.078 + 0.03 * t) * Math.cos(a)]; });
  // Sleeves with nobody in them.
  for (const s of sides) { m.sheet({ ...c, wear: (_, y) => (y < -0.56 ? 0.5 : 0.08) }, 9, 6, (u, t) => { const a = -u * Math.PI * 2, r = mix(0.05, 0.078, t) * (1 + 0.09 * Math.sin(t * 13 + s)), y = mix(-0.6, -0.055, t); return [s * (0.262 + 0.05 * Math.sin((1 - t) * 1.8)) + r * 0.62 * Math.cos(a), y + 0.01 * Math.sin(a), -0.005 - 0.05 * (1 - t) + r * Math.sin(a)]; }, 'u'); for (const k of [0, 1]) m.ball(look('plastic', 0x2a1f16), [s * 0.312 + s * 0.029, -0.53 + 0.035 * k, -0.05], [0.012, 0.016, 0.016], [0, 0, 0], 6, 4); }
  for (let i = 0; i < 4; i++) m.ball(look('plastic', 0x2a1f16, { wear: 0.4 }), at(0.012, (i + 3) / 7, -0.004), [0.02, 0.02, 0.016], [0, 0, 0], 7, 4);
  // One pocket, torn at a corner and mended with the wrong thread.
  m.at([0.225, -0.5, 0.11], [0, 1.03, 0], () => { m.board({ ...c, wear: 0.25 }, [[-0.06, -0.055], [0.06, -0.055], [0.062, 0.03], [-0.06, 0.036]], 0.02, { round: 0.003 }); for (let i = 0; i < 4; i++) m.rod(look('cloth', 0xa89468, { edge: 0 }), [0.045 + 0.006 * i, 0.012, 0.001], [0.04 + 0.006 * i, 0.03, 0.001], 0.003, 0.003, 3); });
}

/** Dropped: it lies in a round heap, a sleeve outside. */
function heap(m: Make, c = wool(0x3a3d44, 5)): void {
  m.sheet(c, 26, 8, (u, t) => { const a = -u * Math.PI * 2, k = Math.cos(t * Math.PI / 2), r = (1 + 0.13 * Math.sin(a * 3 + 1) + 0.06 * Math.sin(a * 7 + t * 5)) * k; return [0.34 * r * Math.cos(a), t === 0 ? 0.002 : 0.19 * Math.sin(t * Math.PI / 2) * (1 + (1 - t) * 0.35 * Math.sin(a * 4 + t * 9)), 0.25 * r * Math.sin(a)]; }, 'u');
  // Folds that lie over each other, a sleeve that has stayed outside, a bit of its lining.
  for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.4; m.tube(c, [[0.3 * Math.cos(a), 0.05, 0.22 * Math.sin(a)], [0.17 * Math.cos(a + 0.5), 0.155 + 0.02 * w(i), 0.13 * Math.sin(a + 0.5)], [0.1 * Math.cos(a + 1.7), 0.17, 0.09 * Math.sin(a + 1.7)]], (t) => 0.045 + 0.03 * Math.sin(t * 3), 7, 8); }
  m.tube(c, [[0.16, 0.13, -0.06], [0.28, 0.1, -0.16], [0.37, 0.045, -0.21], [0.46, 0.04, -0.14]], (t) => 0.095 - 0.012 * Math.sin(t * 9), 9, 10); m.sheet(lining, 6, 4, (u, t) => { const a = -(0.9 + 1.1 * u), r = 0.6 + 0.42 * (1 - t); return [0.34 * r * Math.cos(a), 0.19 * Math.sqrt(1 - Math.min(1, r * r * 0.86)) + 0.03 + 0.008 * Math.sin(u * 14), 0.25 * r * Math.sin(a)]; });
  for (let i = 0; i < 3; i++) m.ball(look('plastic', 0x1c1713, { wear: 0.4 }), [0.415 - 0.028 * i, 0.086, -0.2 + 0.028 * i], [0.018, 0.012, 0.018], [0, 0, 0], 7, 4);
}

const violet = wool(0x35294c, 5);

export const cloth = {
  /** A coat over somebody's shoulders, or on a rack, or laid over something. Origin between the shoulders, 1.4 m up on a grown person who stands; open towards -z, sleeves empty. */
  looseCoat: thing('stand', [0.694, 0.887, 0.364], draped),
  /** Dropped. Origin on the ground. */
  coatHeap: thing('stand', [0.826, 0.205, 0.544], heap),
  /** The same two of the violet wool of the brothers' coats, mission 5: what he throws off has the colour of what he had on. */
  brotherCoat: thing('stand', [0.694, 0.887, 0.364], (m) => draped(m, violet)),
  brotherHeap: thing('stand', [0.826, 0.205, 0.544], (m) => heap(m, violet)),
  /** Folded as one was taught to, collar on top, with the badge somebody has cut half off. Origin underneath. */
  foldedCoat: thing('stand', [0.42, 0.12, 0.35], (m) => {
    const c = wool(0x4a2c2c, 3);
    for (let i = 0; i < 3; i++) m.sheet(c, 26, 6, (u, t) => { const a = -u * Math.PI * 2, b = (t - 0.5) * Math.PI, q = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) ** 0.8, k = t === 0 || t === 1 ? 0 : Math.cos(b) ** 0.28; return [(0.2 - 0.006 * i) * k * Math.cos(a) * q * (1 + 0.01 * w(i)), 0.019 + 0.034 * i + 0.019 * Math.sin(b) + (t === 1 || t === 0 ? 0 : 0.003 * Math.sin(a * 5 + i * 2)), (0.165 - 0.005 * i) * k * Math.sin(a) * q]; }, 'u');
    m.sheet(look('cloth', 0x2a2422, { edge: 0, wear: 0.25, under: 0x7a6f60 }), 12, 3, (u, t) => { const x = mix(-0.11, 0.11, u); return [x, 0.108 + 0.012 * Math.sin(t * Math.PI), 0.1 - 0.07 * t - 0.6 * x * x]; });
    for (let i = 0; i < 3; i++) m.ball(look('metal', 0x8a7a4a), [0.005, 0.1115, 0.0 - 0.045 * i], [0.022, 0.009, 0.022], [0, 0, 0], 9, 4);
    m.at([-0.1, 0.1102, -0.06], [-Math.PI / 2, 0, 0.1], () => { m.board(look('cloth', 0xa8894a, { edge: 0 }), [[-0.034, -0.036], [0.034, -0.03], [0.036, 0.034], [0, 0.044], [-0.034, 0.034]], 0.006, { round: 0.001 }); m.flat(look('cloth', 0x2a1a18, { edge: 0 }), [[-0.024, -0.012], [0.02, -0.014], [0.027, 0.004], [0.012, 0.022], [-0.018, 0.018], [-0.026, 0.004]], 0.0008); });
  }),
  /** Clean, with a red stripe, over an arm or beside a cup. Origin underneath. */
  foldedTowel: thing('hand', [0.3, 0.05, 0.2], (m) => {
    const c = look('cloth', 0xb9b5a8, { edge: 0, under: 0xd0ccc0 });
    for (const s of sides) for (const d of [0, 0.014]) m.at([s * (0.1 + d), 0.0468, 0], [-Math.PI / 2, 0, 0], () => m.flat(look('cloth', d ? 0x9d5a50 : 0x8a2f2a, { edge: 0 }), [[-0.005, -0.088], [0.005, -0.088], [0.005, 0.088], [-0.005, 0.088]], 0));
    for (let i = 0; i < 2; i++) m.sheet(c, 24, 6, (u, t) => { const a = -u * Math.PI * 2, b = (t - 0.5) * Math.PI, q = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) ** 0.85, k = t === 0 || t === 1 ? 0 : Math.cos(b) ** 0.25; return [0.147 * k * Math.cos(a) * q, 0.012 + 0.0225 * i + 0.012 * Math.sin(b), (0.098 - 0.003 * i) * k * Math.sin(a) * q]; }, 'u');
  }),
  /** Striped, 1.5 by 1.05 m, as somebody has got up from it. Origin on the ground. */
  groundBlanket: thing('stand', [1.5, 0.07, 1.06], (m) => {
    const c = look('cloth', (x, _, z) => { const s = Math.abs(z); return s > 0.36 && s < 0.41 ? 0x7a2f2a : s > 0.43 && s < 0.455 ? 0x24303c : Math.sin(x * 19) * Math.sin(z * 23) > 0.72 ? 0x5d5648 : 0x847a64; }, { edge: 0, under: 0xa39a86, wear: 0.1 }), h = (x: number, z: number): number => 0.007 + 0.028 * Math.abs(Math.sin(x * 6 + z * 3.4)) * (0.35 + 0.65 * Math.exp(-((x - 0.2) ** 2 + z * z) * 5)) + 0.022 * Math.max(0, Math.sin(z * 11 + x * 4 + 1)) * Math.exp(-((x + 0.35) ** 2) * 9);
    m.sheet(c, 30, 26, (u, t) => { const x = mix(-0.74, 0.74, u), z = mix(0.52, -0.52, t); return [x + 0.018 * Math.sin(z * 7), h(x, z), z + 0.016 * Math.sin(x * 5)]; });
    // One corner has been thrown back.
    m.sheet(look('cloth', 0x6d6452, { edge: 0 }), 7, 7, (u, t) => { const x = mix(0.4, 0.74, u), z = mix(0.52, 0.2, t) * 1, k = Math.max(0, u - t * 0.98); return [x - 0.16 * k, h(x, z) + 0.004 + 0.05 * Math.sin(k * 3), z - 0.14 * k]; });
    for (const s of sides) for (let i = 0; i < 24; i++) { const z = -0.5 + i * 0.0435; m.rod(look('cloth', 0x9a8f78, { edge: 0 }), [s * 0.735 + 0.018 * Math.sin(z * 7), h(s * 0.74, z) - 0.001, z + 0.016 * Math.sin(s * 3.7)], [s * 0.75 + 0.018 * Math.sin(z * 7), 0.003, z + 0.012 * w(i)], 0.006, 0.004, 3); }
  }),
};
