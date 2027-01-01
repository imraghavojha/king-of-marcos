import type { Vec3 } from '../../../shared/types.ts';
import { blend, clamp, look, mix, near, sides, thing, w, type Draw, type Look, type Make } from './make.ts';

// Mission 6, the long evening: the gaoler's ring, a box with the horn's wires in it, what is pushed in front of doors, the
// telephones they took away, and the two horns on the roof with the cable that somebody has cut.

const HALF = Math.PI / 2, soot = (x: number, y: number, z: number): number => Math.sin(x * 47 + y * 13) * Math.sin(z * 39 - y * 21);
const steel = look('metal', (x, y, z) => (soot(x, y, z) > 0.6 ? 0x5c4a3c : 0x777c7e), { under: 0xb0b4b6, wear: 0.15 }), galv = look('metal', (x, y, z) => (soot(x, y, z) > 0.35 ? 0x8b9294 : 0x727a7d), { rough: 0.48, under: 0xb8bcbd, wear: 0.12 });
const grey = look('lacquer', (x, y, z) => (soot(x, y, z) > 0.7 ? 0x5d625f : 0x79807c), { rough: 0.55, under: 0x6a4a36, underMetal: 1, wear: 0.06 }), black = look('plastic', 0x1f2124, { under: 0x5c5e60, wear: 0.12 }), rubber = look('rubber', 0x1b1c1e, { under: 0x4a4a48 });
const brass = look('metal', (x, y, z) => (soot(x, y, z) > 0.4 ? 0x6e5a2e : 0x94793e), { under: 0xd8bd78, wear: 0.25 }), copper = look('metal', 0xb8693a, { under: 0xe0a070, wear: 0.3 }), red = look('plastic', 0xa82a20, { under: 0xd88a78, wear: 0.15 });
const ring = (r: number, at: (c: number, s: number) => Vec3, n = 10): Vec3[] => Array.from({ length: n }, (_, i) => at(r * Math.cos((i / n) * Math.PI * 2), r * Math.sin((i / n) * Math.PI * 2)));

/** A steel box, 0.44 × 0.2 × 0.32, for the wires of the horn. `open` shows what is in it. */
const hornCase = (open: boolean): Draw => (m) => {
  const X = 0.22, Z = 0.16, H = 0.17, t = 0.006;
  m.box(grey, [0, t, 0], [X * 2, t * 2, Z * 2], [0, 0, 0], 0.003);
  for (const s of sides) { m.box(grey, [s * (X - t / 2), H / 2, 0], [t, H, Z * 2], [0, 0, 0], 0.002); m.box(grey, [0, H / 2, s * (Z - t / 2)], [X * 2, H, t], [0, 0, 0], 0.002); for (const x of sides) m.box(rubber, [x * 0.17, -0.004, s * 0.11], [0.04, 0.012, 0.04], [0, 0, 0], 0.003); }
  // The lid turns round its back edge, away from whoever kneels in front (-z).
  m.at([0, H, Z], [open ? 1.95 : 0, 0, 0], () => {
    m.box(grey, [0, 0.006, -Z], [X * 2 + 0.012, 0.012, Z * 2 + 0.012], [0, 0, 0], 0.004); m.box(grey, [0, -0.008, -2 * Z - 0.004], [X * 2 + 0.012, 0.03, 0.005], [0, 0, 0], 0.002);
    m.box({ ...steel, wear: 0.4 }, [0, -0.006, -2 * Z - 0.009], [0.04, 0.05, 0.006], [0, 0, 0], 0.002);
    m.tube(steel, [[-0.06, 0.012, -Z], [-0.055, 0.034, -Z], [0, 0.04, -Z], [0.055, 0.034, -Z], [0.06, 0.012, -Z]], 0.009, 6, 10);
    for (const s of sides) m.box(look('lacquer', 0xb08a28, { under: 0x5a5a50, wear: 0.35 }), [s * 0.14, 0.0125, -Z], [0.05, 0.0015, 0.12], [0, 0.5, 0], 0);
  });
  for (const s of sides) m.rod(steel, [s * 0.15 - 0.03, H, Z + 0.004], [s * 0.15 + 0.03, H, Z + 0.004], 0.014, 0.014, 7);
  m.tube(steel, [[-0.012, 0.125, -Z], [-0.012, 0.125, -Z - 0.02], [0.012, 0.125, -Z - 0.02], [0.012, 0.125, -Z]], 0.006, 5, 9);
  // The lock hangs in its eye, shut or not.
  m.at([open ? 0.004 : 0, 0.112, -Z - 0.017], [0.06, 0, open ? 0.5 : 0], () => { m.box(brass, [0, -0.03, 0], [0.042, 0.036, 0.018], [0, 0, 0], 0.005); m.tube(steel, [[-0.013, -0.016, 0], [-0.013, 0.008, 0], [0, 0.02, 0], [0.013, 0.008, 0], [0.013, open ? -0.004 : -0.016, 0]], 0.007, 6, 12); });
  // One cable goes in at the side.
  m.turn(black, [-X, 0.07, 0.05], [[0.019, 0], [0.019, 0.012], [0.014, 0.022], [0.012, 0.034], [0.006, 0.038]], 10, [0, 0, HALF]); m.tube(rubber, [[-X - 0.03, 0.07, 0.05], [-X - 0.08, 0.06, 0.055], [-X - 0.12, 0.012, 0.08], [-X - 0.13, 0.007, 0.17]], 0.013, 7, 12);
  if (!open) return;
  m.box(look('plastic', 0x2c4a3a, { under: 0xb8a060 }), [0, 0.018, 0], [0.34, 0.012, 0.22], [0, 0, 0], 0.002);
  m.box(black, [-0.09, 0.05, 0.03], [0.07, 0.055, 0.055], [0, 0, 0], 0.005); m.rod(copper, [0.02, 0.05, 0.02], [0.02, 0.05, 0.08], 0.045, 0.045, 10); for (const z of [0.018, 0.082]) m.box(black, [0.02, 0.05, z], [0.056, 0.056, 0.005], [0, 0, 0], 0.001);
  m.box(look('plastic', 0xc9c4b4), [0.02, 0.034, -0.07], [0.2, 0.026, 0.026], [0, 0, 0], 0.003); for (let i = 0; i < 6; i++) { const x = -0.06 + i * 0.032; m.rod(brass, [x, 0.045, -0.07], [x, 0.05, -0.07], 0.012, 0.012, 7); m.tube(look('rubber', [0xa82a20, 0xd0a020, 0x2a5a9a, 0x1f2124, 0xb8b4a8, 0x3a7a3a][i], { edge: 0 }), [[x, 0.049, -0.07], [x - 0.01, 0.075 + 0.02 * w(i), -0.035], [x - 0.05 + 0.03 * w(i), 0.08, 0.005], [-0.09 + 0.012 * (i - 2.5), 0.074, 0.03]], 0.005, 5, 9); }
};
/** A low locker of grey steel, one of many: 0.4 wide, 0.92 high, 0.45 deep. Its door turns to the left. */
const lockerPaint = look('lacquer', (x, y, z) => (soot(x, y, z) > 0.72 ? 0x4c5a62 : 0x5d6e78), { rough: 0.5, under: 0x7a7468, underMetal: 1, wear: (_, y) => 0.05 + 0.4 * clamp((0.1 - y) * 8) });
const locker: Draw = (m) => {
  const X = 0.2, H = 0.92, Z = 0.225, t = 0.008, paint = lockerPaint;
  m.box(paint, [0, 0.05, 0], [X * 2, 0.02, Z * 2], [0, 0, 0], 0.003); m.box(paint, [0, H - 0.01, 0], [X * 2, 0.02, Z * 2], [0, 0, 0], 0.004); m.box(paint, [0, H / 2, Z - t / 2], [X * 2, H - 0.04, t], [0, 0, 0], 0.002);
  for (const s of sides) { m.box(paint, [s * (X - t / 2), H / 2, 0], [t, H, Z * 2], [0, 0, 0], 0.003); m.box(paint, [s * (X - 0.016), H / 2, -Z + 0.006], [0.032, H, 0.012], [0, 0, 0], 0.002); }
  m.box(paint, [0, 0.64, 0], [X * 2 - 0.01, 0.008, Z * 2 - 0.02], [0, 0, 0], 0.002);
  // What was in it: a towel, two books, and on the shelf an empty place in the dust.
  const cloth = look('cloth', (x, y) => (Math.sin(x * 70) > 0.6 ? 0x7a2f2a : 0xb8b2a2), { edge: 0 });
  m.box(cloth, [0.03, 0.078, 0.02], [0.27, 0.036, 0.22], [0, 0.15, 0], 0.014); m.box({ ...cloth, c: 0xa9a292 }, [0.02, 0.112, 0.02], [0.25, 0.034, 0.2], [0, -0.08, 0], 0.014);
  m.box(look('paper', 0x2c4a6a, { under: 0xb0a890, wear: 0.15 }), [-0.09, 0.665, 0.05], [0.15, 0.035, 0.21], [0, 0.1, 0], 0.004); m.box(look('paper', 0x7a3a2a, { under: 0xb0a890, wear: 0.15 }), [-0.085, 0.696, 0.05], [0.14, 0.028, 0.2], [0, -0.12, 0], 0.004); m.box(look('earth', 0x8a8a84, { rough: 0.95 }), [0.1, 0.6445, -0.02], [0.13, 0.001, 0.2], [0, 0, 0], 0);
};
/** Its door. Origin at the foot of its hinges, the handle at x 0.314, 0.455 up; it opens with `yaw`. */
const lockerDoor: Draw = (m) => {
  const W = 0.354, y0 = 0.075, y1 = 0.885, paint = lockerPaint;
  m.box(paint, [W / 2, (y0 + y1) / 2, 0], [W, y1 - y0, 0.012], [0, 0, 0], 0.003);
  // Louvres above and below, a plate without anything but its two figures, a handle bent by many boots.
  for (const y of [0.17, 0.72]) for (let i = 0; i < 4; i++) m.box({ ...paint, c: 0x4a5860 }, [W / 2, y + i * 0.026, -0.009], [0.2, 0.012, 0.012], [0.55, 0, 0], 0.003);
  m.box(brass, [W / 2, 0.63, -0.008], [0.062, 0.034, 0.005], [0, 0, 0], 0.002);
  for (const x of [-0.011, 0.011]) m.at([W / 2 - x, 0.63, -0.0107], [0, Math.PI, 0], () => m.stroke(look('lacquer', 0x15130f, { edge: 0 }), [[-0.006, 0.006], [0, 0.01], [0.006, 0.005], [0, -0.003], [-0.006, -0.01], [0.007, -0.01]], 0.003, 0, 12));
  m.box(steel, [W - 0.04, 0.47, -0.012], [0.03, 0.11, 0.014], [0, 0, 0.05], 0.004); m.box({ ...steel, wear: 0.6 }, [W - 0.04, 0.455, -0.026], [0.018, 0.055, 0.02], [0.2, 0, 0.05], 0.005);
  m.box(look('paper', 0xc8b46a, { edge: 0 }), [0.09, 0.53, -0.0068], [0.07, 0.05, 0.001], [0, 0, 0.13], 0); for (const y of [0.17, 0.78]) m.rod(steel, [-0.004, y - 0.03, 0.002], [-0.004, y + 0.03, 0.002], 0.012, 0.012, 7);
};
/** A cage on four wheels for basketballs, 1.42 × 0.86 × 1.06; the balls come from the mission. `open`: its gate at +x hangs down. */
const cage = (open: boolean): Draw => (m) => {
  const X = 0.7, Z = 0.41, lo = 0.12, hi = 1.04, bar = 0.013;
  for (const y of [lo, 0.58, hi]) { for (const s of sides) m.rod(galv, [-X, y, s * Z], [X, y, s * Z], 0.026, 0.026, 7); m.rod(galv, [-X, y, -Z], [-X, y, Z], 0.026, 0.026, 7); if (!open || y === lo) m.rod(galv, [X, y, -Z], [X, y, Z], 0.026, 0.026, 7); }
  for (const x of sides) for (const z of sides) { m.rod(galv, [x * X, lo - 0.02, z * Z], [x * X, hi + 0.01, z * Z], 0.032, 0.032, 8); m.box(steel, [x * X, 0.092, z * Z], [0.05, 0.02, 0.05], [0, 0, 0], 0.003); m.at([x * X, 0.045, z * Z], [HALF, 0.4 * w(x + z * 3), 0], () => m.turn(rubber, [0, 0, 0], [[0, -0.014], [0.038, -0.014], [0.044, -0.008], [0.044, 0.008], [0.038, 0.014], [0, 0.014]], 12)); m.box(steel, [x * X, 0.066, z * Z], [0.022, 0.05, 0.036], [0, 0, 0], 0.003); }
  for (let i = 1; i < 11; i++) for (const s of sides) m.rod(galv, [-X + i * 0.1273, lo, s * Z], [-X + i * 0.1273, hi, s * Z], bar, bar, 5);
  for (let i = 1; i < 7; i++) { const z = -Z + i * 0.1171; m.rod(galv, [-X, lo, z], [-X, hi, z], bar, bar, 5); if (!open) m.rod(galv, [X, lo, z], [X, hi, z], bar, bar, 5); }
  for (let i = 1; i < 6; i++) m.rod(galv, [-X, lo, -Z + i * 0.1367], [X, lo, -Z + i * 0.1367], bar, bar, 5);
  if (open) m.at([X + 0.02, lo, 0], [0, 0, -1.69], () => { for (const y of [0, 0.46, 0.9]) m.rod(galv, [0, y, -Z + 0.02], [0, y, Z - 0.02], 0.026, 0.026, 7); for (let i = 0; i < 7; i++) { const z = -Z + 0.02 + i * 0.13; m.rod(galv, [0, 0.012, z], [0, 0.9, z], i % 6 ? bar : 0.026, i % 6 ? bar : 0.026, 6); } });
  else m.box({ ...steel, wear: 0.5 }, [X + 0.014, 0.6, 0], [0.02, 0.09, 0.05], [0, 0, 0], 0.004);
  // A plate of cardboard, tied on: whose it is has been crossed out.
  m.box(look('paper', (x, y) => (Math.abs(y - x * 0.35) < 0.012 ? 0x8a2a20 : 0x9a7a50), { under: 0xc0a478 }), [-0.1, 0.72, -Z - 0.0082], [0.42, 0.22, 0.004], [0, 0, 0.03], 0.001);
};
/** A cabinet on a pipe. Its front looks towards -z. */
const post = (high: number, wide: number, tall: number, face: (m: Make) => void): Draw => (m) => {
  m.turn(steel, [0, 0, 0], [[0.12, 0], [0.12, 0.01], [0.034, 0.016], [0.03, 0.03]], 14); for (let i = 0; i < 4; i++) m.rod(steel, [0.09 * Math.cos(i * HALF + 0.78), 0.008, 0.09 * Math.sin(i * HALF + 0.78)], [0.09 * Math.cos(i * HALF + 0.78), 0.024, 0.09 * Math.sin(i * HALF + 0.78)], 0.02, 0.02, 6);
  m.rod(galv, [0, 0.01, 0.02], [0, high, 0.02], 0.05, 0.05, 10); m.tube(rubber, [[0.034, 0.012, 0.03], [0.034, high * 0.5, 0.034], [0.034, high - tall + 0.01, 0.02]], 0.014, 6, 8); for (const y of [0.3, 0.6]) m.box(steel, [0.018, high * y, 0.03], [0.06, 0.014, 0.05], [0, 0, 0], 0.003);
  m.at([0, high - tall / 2, -0.05], [0, 0, 0], () => { m.box(grey, [0, 0, 0], [wide, tall, 0.13], [0, 0, 0], 0.012); m.box(grey, [0, 0, -0.068], [wide - 0.03, tall - 0.03, 0.012], [0, 0, 0], 0.004); for (const s of sides) m.box(steel, [wide / 2 - 0.004, s * tall * 0.3, -0.06], [0.014, 0.05, 0.03], [0, 0, 0], 0.003); m.at([0, 0, -0.075], [0, 0, 0], () => face(m)); });
};
/** A telephone that belongs to somebody: glass, a rubber shell with a lost corner. Lies flat, its face up, its top at -z. */
const phone = (lit: boolean): Draw => (m) => {
  const shell = look('rubber', (x, _, z) => (soot(x * 4, 0, z * 4) > 0.6 ? 0x2c3a4c : 0x38506c), { under: 0x7a8a9a, wear: 0.2 });
  m.box(shell, [0, 0.0055, 0], [0.079, 0.011, 0.159], [0, 0, 0], 0.0035); m.box(black, [0, 0.0095, 0], [0.073, 0.004, 0.153], [0, 0, 0], 0.0015);
  m.box(look('glass', lit ? 0x9ecbe8 : 0x0d1216, { glow: lit ? 90 : 0 }), [0, 0.0117, 0.001], [0.067, 0.0008, 0.143], [0, 0, 0], 0);
  // Somebody calls: a round face that is nobody's, and two dots, one to take it and one not to.
  if (lit) { const on = (x: number, z: number, r: number, c: number, g: number) => m.disc(look('glass', c, { glow: g }), [x, 0.01225, z], r, 12); on(0, -0.03, 0.014, 0x3a5a78, 30); on(-0.018, 0.048, 0.008, 0x48d070, 120); on(0.018, 0.048, 0.008, 0xe04838, 120); }
  else for (const [a, b] of [[[-0.03, -0.05], [0.006, -0.012]], [[0.006, -0.012], [0.03, -0.02]], [[0.006, -0.012], [-0.012, 0.045]]] as const) m.at([0, 0.0123, 0], [-HALF, 0, 0], () => m.stroke(look('glass', 0x8a9298, { rough: 0.5 }), [[a[0], -a[1]], [(a[0] + b[0]) / 2 + 0.003, -(a[1] + b[1]) / 2], [b[0], -b[1]]], 0.0009, 0, 4));
  m.rod(steel, [-0.0385, 0.006, -0.035], [-0.0405, 0.006, -0.035], 0.006, 0.006, 6); m.box(steel, [0.0397, 0.006, -0.03], [0.0015, 0.004, 0.022], [0, 0, 0], 0.0005);
  m.box(black, [-0.02, 0.0002, -0.057], [0.028, 0.0016, 0.03], [0, 0, 0], 0.0006);
};
/** Rubber cable that leaves the box on the mast and the pipe in the roof, in the measures of `roofBox`: origin at the foot of the mast. */
const jacket = (m: Make, points: readonly Vec3[], steps: number): void => m.tube(rubber, points, 0.024, 7, steps);
const frayed = (m: Make, at: Vec3, turn: Vec3): void => m.at(at, turn, () => {
  m.turn(rubber, [0, 0, 0], [[0.012, -0.03], [0.0128, -0.01], [0.0115, 0.002], [0.004, 0.003]], 8);
  for (let i = 0; i < 3; i++) { const a = i * 2.1, c = Math.cos(a), s = Math.sin(a), l = 0.05 + 0.02 * w(i); m.tube(look('rubber', [0xa82a20, 0xb8b4a8, 0x2a5a9a][i], { edge: 0 }), [[c * 0.005, -0.005, s * 0.005], [c * 0.01, l * 0.5, s * 0.01], [c * 0.026, l, s * 0.022]], 0.007, 5, 5); for (let k = 0; k < 3; k++) m.rod(copper, [c * 0.025, l - 0.004, s * 0.021], [c * (0.034 + 0.008 * w(k + i)), l + 0.022, s * 0.026 + 0.009 * w(k * 3 + i)], 0.0024, 0.0016, 4); }
});
const pipe: Draw = (m) => { m.turn(galv, [0.46, 0, 0.42], [[0.07, 0], [0.066, 0.012], [0.03, 0.02], [0.026, 0.12], [0.032, 0.125], [0.032, 0.15], [0.012, 0.156]], 12); };

export const evening = {
  /** The gaoler's ring with a dozen keys, hanging. Origin where it hangs. */
  gaolKeys: thing('hand', [0.173, 0.209, 0.017], (m) => {
    m.tube({ ...steel, wear: 0.5 }, ring(0.048, (c, s) => [c, -0.05 + s, 0], 12), 0.0065, 5, 20, true);
    for (let i = 0; i < 12; i++) {
      const a = -HALF + (i - 5.5) * 0.15, l = 0.062 + 0.012 * w(i * 3), of = i % 4 === 1 ? brass : i % 3 ? steel : look('metal', 0x4a3a30, { rough: 0.7, under: 0x8a7a6a }), z = 0.012 * w(i * 5);
      m.at([0.048 * Math.cos(a), -0.05 + 0.048 * Math.sin(a), z * 0.2], [z * 9, 0, (a + HALF) * 0.75 + 0.05 * w(i)], () => {
        m.tube(of, ring(0.0095, (c, s) => [c * 1.15, -0.008 + s, 0], 6), 0.004, 4, 6, true); m.rod(of, [0, -0.0165, 0], [0, -0.018 - l, 0], 0.0048, 0.0044, 5);
        m.box(of, [0.0055, -0.012 - l, 0], [0.011, 0.012, 0.0024], [0, 0, 0], 0); if (i % 2) m.box(of, [0.005, -0.027 - l * 0.92, 0], [0.008, 0.004, 0.0024], [0, 0, 0], 0);
      });
    }
    // A plate of brass that says which house: a ball in a ring.
    m.at([0.026, -0.096, 0.003], [0.1, 0, 0.3], () => { m.at([0, 0, 0], [HALF, 0, 0], () => m.turn(brass, [0, 0, 0], [[0, -0.001], [0.015, -0.001], [0.015, 0.001], [0, 0.001]], 14)); });
    m.tube(look('leather', 0x3a2418, { under: 0x8a6a4a, wear: 0.2 }), [[-0.02, -0.006, 0.004], [-0.012, 0.012, 0.004], [0, 0.018, 0], [0.012, 0.012, -0.004], [0.004, -0.008, -0.004], [-0.012, -0.012, 0]], 0.008, 5, 16, true);
  }),
  hornCase: thing('stand', [0.582, 0.224, 0.359], hornCase(false)),
  hornCaseOpen: thing('stand', [0.582, 0.499, 0.489], hornCase(true)),
  lowLockerBox: thing('stand', [0.4, 0.92, 0.45], locker),
  lowLockerDoor: thing('stand', [0.361, 0.81, 0.046], lockerDoor),
  /** Six plates off a barbell, one on the other, none quite over the one below. A dumbbell goes on top at 0.41. */
  plateStack: thing('stand', [0.452, 0.41, 0.457], (m) => {
    let y = 0;
    for (let i = 0; i < 6; i++) {
      const thick = [0.082, 0.082, 0.07, 0.066, 0.058, 0.052][i], r = i < 3 ? 0.225 : 0.225 - 0.012 * (i - 2), c = [0x23262a, 0x7a2a26, 0x23262a, 0x2c4668, 0x23262a, 0x8a7430][i], skin = look('rubber', (x, _, z) => (soot(x, i, z) > 0.55 ? blend(c, 0x8a8478, 0.35) : c), { under: 0x6a675e, wear: 0.08, edge: 0.8 });
      const h = thick / 2;
      m.at([0.012 * w(i * 7), y + h, 0.012 * w(i * 11 + 2)], [0, i * 1.1, 0], () => m.turn(skin, [0, 0, 0], [[0.026, -h], [0.07, -h], [0.076, -h + 0.008], [0.165, -h + 0.008], [0.172, -h], [r - 0.012, -h], [r, -h + 0.012], [r, h - 0.012], [r - 0.012, h], [0.172, h], [0.165, h - 0.008], [0.076, h - 0.008], [0.07, h], [0.026, h]], 24));
      m.at([0.012 * w(i * 7), y + h, 0.012 * w(i * 11 + 2)], [0, 0, 0], () => m.sheet(steel, 12, 1, (u, t) => { const a = u * Math.PI * 2; return [0.026 * Math.cos(a), mix(-h, h, t), 0.026 * Math.sin(a)]; }, 'u'));
      y += thick;
    }
  }),
  ballCage: thing('stand', [1.488, 1.052, 0.87], cage(false)),
  ballCageOpen: thing('stand', [2.371, 1.053, 0.87], cage(true)),
  /** The switch for all the light in the hall: a lever as long as a forearm. Stands by itself; front to -z. */
  lightSwitch: thing('stand', [0.363, 1.7, 0.381], post(1.7, 0.36, 0.52, (m) => {
    m.box(look('lacquer', (x, y) => (Math.sin((x + y) * 90) > 0 ? 0xb8921e : 0x1c1c1a), { under: 0x7a7468, wear: 0.2 }), [0, 0.19, -0.001], [0.26, 0.05, 0.003], [0, 0, 0], 0.001);
    m.box(black, [0, 0.0, -0.008], [0.07, 0.26, 0.018], [0, 0, 0], 0.005); m.rod(steel, [0.075, -0.06, -0.02], [-0.045, -0.06, -0.02], 0.026, 0.026, 9); for (const s of sides) m.box(steel, [s * 0.045 + 0.01, -0.06, -0.018], [0.012, 0.06, 0.034], [0, 0, 0], 0.003);
    m.rod({ ...steel, wear: 0.3 }, [0.07, -0.06, -0.022], [0.07, 0.09, -0.085], 0.02, 0.018, 8); m.rod({ ...red, wear: 0.4 }, [0.07, 0.085, -0.083], [0.07, 0.19, -0.127], 0.034, 0.03, 10);
    m.ball(look('glass', 0x6cff8a, { glow: 30 }), [-0.1, 0.09, -0.006], [0.026, 0.026, 0.02], [0, 0, 0], 9, 6); m.box(look('paper', 0xb8ae8c, { edge: 0 }), [-0.1, -0.16, -0.0015], [0.09, 0.06, 0.001], [0, 0, 0.04], 0);
  })),
  /** What makes the seats go in and out: a green button, a red one as big as a fist, a key switch. Front to -z. */
  motorSwitch: thing('stand', [0.24, 1.12, 0.292], post(1.12, 0.21, 0.32, (m) => {
    m.box(look('lacquer', 0xb8921e, { under: 0x7a7468, wear: 0.2 }), [0, -0.055, -0.002], [0.12, 0.12, 0.004], [0, 0, 0], 0.001);
    const knob = (l: Look, y: number, r: number, out: number) => m.at([0, y, 0], [-HALF, 0, 0], () => { m.turn(steel, [0, 0, 0], [[r * 0.75, 0], [r * 0.75, 0.01], [r * 0.5, 0.011]], 14); m.turn(l, [0, 0, 0], [[r * 0.5, 0.008], [r * 0.5, out * 0.5], [r, out * 0.55], [r * 1.02, out * 0.75], [r * 0.8, out * 0.95], [0, out]], 16); });
    knob(red, -0.055, 0.036, 0.05); knob(look('plastic', 0x2f8a4a, { glow: 4, under: 0x9ac8a8, wear: 0.2 }), 0.05, 0.019, 0.024);
    m.at([0, 0.115, 0], [-HALF, 0, 0], () => m.turn(steel, [0, 0, 0], [[0.016, 0], [0.016, 0.008], [0.004, 0.01]], 12)); m.box(brass, [0, 0.115, -0.022], [0.004, 0.026, 0.03], [0, 0, 0.5], 0.001);
  })),
  /** The box on the scorer's table with the horn behind its grille. Its button is a thing of its own and sits on top at 0.146. Front to -z. */
  scorerBox: thing('stand', [0.362, 0.157, 0.3], (m) => {
    const shell = look('lacquer', (x, y, z) => (soot(x, y, z) > 0.65 ? 0x3c2422 : 0x5a2c28), { under: 0x8a8478, underMetal: 1, wear: 0.08 });
    m.at([0.18, 0, 0], [0, HALF, 0], () => m.board({ ...shell, under: 0x4a2622 }, [[0.13, 0.008], [0.13, 0.07], [0.055, 0.146], [-0.13, 0.146], [-0.13, 0.008]], 0.36, { round: 0.004 }));
    for (const x of sides) for (const z of sides) m.box(rubber, [x * 0.15, 0.005, z * 0.1], [0.03, 0.012, 0.03], [0, 0, 0], 0.003);
    // Sloping face: a grille, two dials, a row of switches, tape with a cross on it.
    m.at([0, 0.108, -0.0925], [0.779, Math.PI, 0], () => {
      for (let i = 0; i < 6; i++) m.box(black, [0.115, -0.034 + i * 0.0135, 0.001], [0.085, 0.006, 0.005], [0, 0, 0], 0.001);
      for (const x of [0.02, -0.03]) m.at([x, 0.014, 0], [HALF, 0, 0], () => { m.turn(black, [0, 0, 0], [[0.019, -0.001], [0.018, 0.014], [0.012, 0.017], [0, 0.017]], 12); m.box(look('plastic', 0xd8d2c0), [0, 0.0172, -0.01], [0.003, 0.001, 0.014], [0, 0, 0], 0); });
      for (let i = 0; i < 4; i++) { m.box(steel, [0.032 - i * 0.026, -0.027, 0.001], [0.014, 0.02, 0.003], [0, 0, 0], 0.001); m.rod(steel, [0.032 - i * 0.026, -0.027, 0], [0.032 - i * 0.026, -0.027 + (i % 3 ? 0.006 : -0.006), 0.015], 0.006, 0.005, 6); }
      m.box(look('cloth', 0xb8b098, { edge: 0 }), [-0.115, 0.012, 0.0004], [0.07, 0.024, 0.001], [0, 0, 0.05], 0); m.ball(look('glass', 0xff5a3a, { glow: 60 }), [-0.115, -0.026, 0.002], [0.011, 0.011, 0.01], [0, 0, 0], 8, 5);
    });
    m.turn(black, [0, 0.1455, 0.03], [[0.054, 0], [0.052, 0.008], [0.036, 0.01], [0.034, 0.002]], 16); m.tube(rubber, [[0.14, 0.05, 0.128], [0.14, 0.045, 0.155], [0.152, 0.012, 0.165], [0.18, 0.007, 0.15]], 0.01, 6, 9);
  }),
  /** The button that ends every game here, as wide as a palm. Origin at its underside; it goes down 14 mm. */
  buzzerButton: thing('hand', [0.089, 0.05, 0.088], (m) => {
    m.turn(steel, [0, 0, 0], [[0.02, -0.02], [0.02, 0.004]], 12); m.turn(look('plastic', (x, _, z) => (Math.hypot(x, z) < 0.018 ? 0xc04a38 : 0xa02018), { under: 0xd89080, wear: (x, _, z) => 0.5 * clamp(1 - Math.hypot(x - 0.008, z) / 0.03) }), [0, 0, 0], [[0, 0.002], [0.04, 0.002], [0.0445, 0.007], [0.0445, 0.013], [0.041, 0.02], [0.03, 0.0265], [0.015, 0.0295], [0, 0.03]], 22);
  }),
  takenPhone: thing('hand', [0.081, 0.013, 0.159], phone(false)),
  takenPhoneLit: thing('hand', [0.081, 0.013, 0.159], phone(true)),
  /** An ox horn with two bands of brass and a strap. It has been raining into it. Origin at the top of the strap, on its nail. */
  oxHorn: thing('hand', [0.467, 0.431, 0.118], (m) => {
    const way: Vec3[] = [[-0.2, -0.29, 0], [-0.13, -0.36, 0.006], [-0.02, -0.395, 0.012], [0.09, -0.365, 0.012], [0.17, -0.29, 0.004], [0.205, -0.21, -0.008]];
    const horn = look('leather', (x, y, z) => { const n = Math.sin(x * 60 + y * 25) * Math.sin(y * 80 + z * 50); return blend(n > 0.3 ? 0x5a4630 : 0x3c2e20, 0xb8a27a, clamp((-x - 0.02) * 4 + n * 0.12)); }, { rough: 0.35, edge: 0, under: 0xc8b48a, wear: 0.08 }), rim = (t: number) => 0.108 - 0.09 * t ** 0.8;
    m.tube(horn, way, rim, 14, 20); const dark = look('leather', 0x17110b, { edge: 0 });
    m.at([-0.2, -0.29, 0], [0, 0, 0.92], () => { m.turn(brass, [0, 0, 0], [[0.05, -0.024], [0.056, -0.022], [0.058, 0], [0.06, 0.006], [0.056, 0.009], [0.049, 0.004]], 18); m.disc(dark, [0, 0.0016, 0], 0.0505, 16); });
    m.at([0.205, -0.21, -0.008], [0, 0, -0.36], () => m.turn(brass, [0, 0, 0], [[0.0095, -0.02], [0.012, -0.018], [0.011, 0.004], [0.016, 0.018], [0.013, 0.021], [0, 0.016]], 12));
    const strap = look('leather', (x, y) => (Math.sin((x + y) * 45) > 0.8 ? 0x2a1a10 : 0x4a3020), { under: 0x9a7a54, wear: 0.2 });
    m.tube(strap, [[-0.168, -0.262, 0.01], [-0.09, -0.12, 0.012], [-0.012, -0.004, 0.006], [0.012, -0.004, -0.006], [0.09, -0.13, -0.006], [0.172, -0.262, -0.002]], 0.012, 5, 20);
    for (const [x, y, d] of [[-0.168, -0.3, 0.104], [0.176, -0.281, 0.05]]) m.at([x, y, 0.003], [0, 0, x < 0 ? 0.85 : -0.55], () => m.turn(strap, [0, 0, 0], [[d / 2 - 0.002, -0.009], [d / 2 + 0.004, -0.007], [d / 2 + 0.004, 0.007], [d / 2 - 0.002, 0.009]], 12));
  }),
  /** Same strap origin as oxHorn. The stake and its peg stay behind when this is taken. */
  hungHorn: thing('stand', [0.467, 0.431, 0.118], (m) => {
    m.at([0, 1.32, -0.16], [0, 0, 0], () => evening.oxHorn.draw(m));
  }),
  /** A painted sheet that somebody meant to unroll at half-time, 1.5 m, tied twice. Lies along x. */
  bannerRoll: thing('stand', [1.524, 0.127, 0.193], (m) => {
    const cloth = look('cloth', (x, y, z) => (Math.sin(x * 9) * Math.sin(Math.atan2(y - 0.065, z) * 3 + x * 5) > 0.45 ? 0xa8362c : Math.sin(x * 60 + y * 90) > 0.8 ? 0xb8b0a0 : 0xcac3b2), { edge: 0, under: 0xe0dacc });
    m.sheet(cloth, 22, 16, (u, t) => { const a = u * Math.PI * 2, x = (t - 0.5) * 1.5, tie = Math.exp(-((Math.abs(x) - 0.42) ** 2) / 0.0012), r = (0.062 - 0.014 * tie) * (1 + 0.05 * Math.sin(a * 3 + x * 7)); return [x + 0.012 * Math.sin(a * 2), 0.063 + r * Math.sin(a) * 0.98, r * 1.05 * Math.cos(a)]; }, 'u');
    // Its layers at both ends, and the edge that did not get rolled in.
    for (const s of sides) { m.disc({ ...cloth, c: 0x8a8476 }, [s * 0.746, 0.063, 0], 0.056, 14, [0, 0, -s * HALF]); m.at([s * 0.7475, 0.063, 0], [0, s * HALF, 0], () => m.stroke({ ...cloth, c: 0xd8d2c2 }, Array.from({ length: 15 }, (_, i) => [(0.01 + i * 0.003) * Math.cos(i * 0.9), (0.01 + i * 0.003) * Math.sin(i * 0.9)] as const), 0.004, 0.001, 34)); m.tube(look('cloth', 0x2c4a6a, { edge: 0, under: 0x8aa0b8 }), ring(0.0515, (c, k) => [s * 0.42 + k * 0.08, 0.063 + k, c * 1.05], 10), 0.009, 5, 20, true); m.tube(look('cloth', 0x2c4a6a, { edge: 0 }), [[s * 0.42, 0.113, 0], [s * 0.42 + 0.03, 0.124, 0.03], [s * 0.42 + 0.02, 0.1, 0.075], [s * 0.42 + 0.035, 0.03, 0.09]], 0.007, 5, 8); }
    for (const f of sides) m.sheet(cloth, 14, 2, (u, t) => { const x = (f > 0 ? u : 1 - u) * 1.44 - 0.72; return [x, 0.012 - 0.006 * t + f * 0.0012 + 0.003 * Math.sin(x * 14) * t, -0.045 - 0.055 * t]; });
  }),
  /** A small open box, and what was meant for half-time. */
  ringCase: thing('hand', [0.054, 0.076, 0.086], (m) => {
    const velvet = look('cloth', (x, y, z) => (soot(x * 9, y * 9, z * 9) > 0.3 ? 0x2c1a3c : 0x3c2650), { edge: 0.4, under: 0x7a6490 }), white = look('cloth', (_, __, z) => (z > 0 ? 0xc8c2b4 : 0xd6d0c4), { edge: 0 }), gold = look('metal', 0xc8963c, { under: 0xf0d898, wear: 0.4, rough: 0.2 });
    m.box(velvet, [0, 0.013, 0], [0.054, 0.026, 0.054], [0, 0, 0], 0.005); m.box(white, [0, 0.0245, 0], [0.046, 0.006, 0.046], [0, 0, 0], 0.002); m.rod(gold, [-0.02, 0.026, 0.0275], [0.02, 0.026, 0.0275], 0.0035, 0.0035, 6);
    m.at([0, 0.026, 0.028], [0.35, 0, 0], () => { m.box(velvet, [0, 0.027, 0.006], [0.054, 0.054, 0.018], [0, 0, 0], 0.005); m.box(white, [0, 0.027, -0.003], [0.045, 0.045, 0.003], [0, 0, 0], 0.001); });
    m.tube(gold, ring(0.0095, (c, s) => [c, 0.0355 + s, -0.002], 12), 0.0022, 6, 22, true);
    m.turn(gold, [0, 0.0445, -0.002], [[0.0012, 0], [0.0022, 0.0018], [0.0026, 0.0024]], 8); m.turn(look('glass', 0xdfeef6, { glow: 3 }), [0, 0.0465, -0.002], [[0, -0.002], [0.0034, 0.0012], [0.0022, 0.0026], [0, 0.0027]], 8);
  }),
  /** One of the two horns on the roof: sheet metal, folded twice, with its driver behind. Its mouth looks towards -z; the origin is where it is bolted to the mast. */
  roofHorn: thing('stand', [0.638, 0.638, 0.863], (m) => {
    const skin = look('lacquer', (x, y, z) => { const n = soot(x, y, z); return y < -0.18 && n > 0 ? 0x7a5a3c : n > 0.6 ? 0x6e7470 : 0x8d948f; }, { rough: 0.55, under: 0x7a4a2c, underMetal: 1, wear: (_, y) => 0.06 + 0.25 * clamp(-y * 3 - 0.4) }), inner = { ...skin, c: 0x5d6461 };
    const bell = (t: number): [number, number] => [0.06 + 0.25 * t ** 2.2, 0.06 - 0.56 * t];
    m.at([0, 0.05, 0], [0, 0, 0], () => {
      m.sheet(skin, 24, 9, (u, t) => { const [r, z] = bell(t), a = u * Math.PI * 2; return [r * Math.cos(a), r * Math.sin(a), z]; }, 'u');
      m.sheet(inner, 24, 9, (u, t) => { const [r, z] = bell(t), a = -u * Math.PI * 2; return [(r - 0.004) * Math.cos(a), (r - 0.004) * Math.sin(a), z - 0.001]; }, 'u');
      m.tube(skin, ring(0.312, (c, s) => [c, s, -0.5], 16), 0.016, 6, 32, true);
      // The middle piece throws the sound back into the bell.
      m.at([0, 0, -0.2], [-HALF, 0, 0], () => m.turn(skin, [0, 0, 0], [[0, -0.13], [0.03, -0.12], [0.062, -0.02], [0.1, 0.09], [0.106, 0.1], [0.098, 0.103], [0, 0.1]], 16)); for (let i = 0; i < 3; i++) m.rod(steel, [0.05 * Math.cos(i * 2.09 + 0.5), 0.05 * Math.sin(i * 2.09 + 0.5), -0.24], [0.17 * Math.cos(i * 2.09 + 0.5), 0.17 * Math.sin(i * 2.09 + 0.5), -0.3], 0.012, 0.012, 6);
      m.at([0, 0, 0.03], [HALF, 0, 0], () => m.turn(black, [0, 0, 0], [[0.058, 0], [0.066, 0.01], [0.068, 0.05], [0.09, 0.06], [0.092, 0.15], [0.086, 0.16], [0.05, 0.17], [0, 0.172]], 16));
      for (let i = 0; i < 4; i++) m.rod(steel, [0.075 * Math.cos(i * HALF + 0.78), 0.075 * Math.sin(i * HALF + 0.78), 0.195], [0.075 * Math.cos(i * HALF + 0.78), 0.075 * Math.sin(i * HALF + 0.78), 0.21], 0.014, 0.014, 6);
    });
    // Bracket: a bow under the throat, bolted to the mast behind.
    m.tube(galv, [[-0.082, 0.05, -0.02], [-0.09, -0.03, 0], [-0.055, -0.09, 0.02], [0, -0.1, 0.03], [0.055, -0.09, 0.02], [0.09, -0.03, 0], [0.082, 0.05, -0.02]], 0.02, 6, 20); m.rod(galv, [-0.095, 0.05, -0.02], [0.095, 0.05, -0.02], 0.018, 0.018, 7);
    m.box(galv, [0, -0.1, 0.17], [0.05, 0.02, 0.34], [0, 0, 0], 0.004); m.box(galv, [0, -0.1, 0.335], [0.18, 0.09, 0.014], [0, 0, 0], 0.003); for (const s of sides) m.rod(steel, [s * 0.07, -0.1, 0.322], [s * 0.07, -0.1, 0.355], 0.016, 0.016, 6);
    // What birds think of it.
    m.box(look('snow', 0xb8b8ae, { rough: 0.9 }), [0.02, 0.146, 0.13], [0.03, 0.004, 0.06], [0, 0.2, 0], 0.001);
  }),
  /** The box on the mast that feeds the horns, bolted on from behind. Origin at its lower edge in the middle; front to +z. */
  roofBox: thing('stand', [0.36, 0.408, 0.237], (m) => {
    m.box(grey, [0, 0.18, 0], [0.32, 0.36, 0.17], [0, 0, 0], 0.012); m.box(grey, [0, 0.18, 0.092], [0.29, 0.33, 0.014], [0, 0, 0], 0.005); m.box(grey, [0, 0.368, 0.01], [0.36, 0.012, 0.22], [0.09, 0, 0], 0.004);
    for (const s of sides) { m.box(steel, [-0.15, 0.18 + s * 0.11, 0.095], [0.02, 0.05, 0.022], [0, 0, 0], 0.004); m.box(galv, [0, 0.18 + s * 0.12, -0.1], [0.22, 0.03, 0.035], [0, 0, 0], 0.004); m.turn(black, [s * 0.08, -0.024, 0], [[0.012, 0], [0.019, 0.006], [0.019, 0.026]], 9); }
    m.box(steel, [0.115, 0.18, 0.105], [0.024, 0.075, 0.02], [0, 0, 0.1], 0.005); m.box(look('lacquer', 0xb8921e, { under: 0x7a7468, wear: 0.25 }), [-0.02, 0.24, 0.1], [0.1, 0.085, 0.002], [0, 0, 0], 0.001); m.at([-0.02, 0.24, 0.1015], [0, 0, 0], () => m.stroke(look('lacquer', 0x161512, { edge: 0 }), [[0.012, 0.032], [-0.004, 0.006], [0.004, -0.006], [-0.01, -0.034]], (t) => 0.011 - 0.006 * t, 0.0003, 12));
  }),
  /** The cable of the horns, cut through: one end swings under the box, the other sticks out of the roof. Origin at the foot of the mast, front to +z. */
  cutCable: thing('stand', [0.478, 0.761, 0.302], (m) => {
    jacket(m, [[0.08, 0.76, 0.2], [0.08, 0.66, 0.205], [0.095, 0.54, 0.24], [0.13, 0.43, 0.27]], 12); frayed(m, [0.1305, 0.425, 0.271], [-2.92, 0, 0.3]);
    pipe(m); jacket(m, [[0.46, 0.1, 0.42], [0.455, 0.2, 0.42], [0.42, 0.275, 0.4], [0.36, 0.26, 0.37], [0.32, 0.18, 0.35]], 16); frayed(m, [0.3185, 0.175, 0.3495], [2.95, 0, 0.45]);
    // It has come down on the cable all this time: a chafed guard of wire, bent open.
    m.tube(steel, [[0.4, 0.012, 0.46], [0.405, 0.08, 0.47], [0.46, 0.115, 0.475], [0.515, 0.08, 0.47], [0.52, 0.012, 0.46]], 0.008, 5, 12); m.box(steel, [0.46, 0.006, 0.45], [0.17, 0.012, 0.05], [0, 0, 0], 0.002);
  }),
  /** The same, mended with tape and teeth. */
  tapedCable: thing('stand', [0.479, 0.76, 0.302], (m) => {
    pipe(m); jacket(m, [[0.08, 0.76, 0.2], [0.08, 0.64, 0.205], [0.11, 0.46, 0.25], [0.21, 0.33, 0.31], [0.33, 0.29, 0.37], [0.435, 0.24, 0.415], [0.46, 0.1, 0.42]], 26);
    m.tube(look('cloth', (x) => (Math.sin(x * 420) > 0.2 ? 0x24262a : 0x3a3d42), { edge: 0, rough: 0.6 }), [[0.15, 0.4, 0.277], [0.21, 0.332, 0.31], [0.275, 0.302, 0.343], [0.34, 0.286, 0.374]], (t) => 0.03 + 0.024 * Math.sin(t * Math.PI) + 0.004 * Math.sin(t * 40), 8, 16);
    for (const f of sides) m.sheet(look('cloth', 0x2c2f34, { edge: 0 }), 1, 4, (u, t) => [0.24 + (f > 0 ? u : 1 - u) * 0.02 + 0.01 * t, 0.3 - 0.075 * t, 0.342 + 0.012 * Math.sin(t * 3) + f * 0.001]);
    m.tube(steel, [[0.4, 0.012, 0.46], [0.405, 0.08, 0.47], [0.46, 0.115, 0.475], [0.515, 0.08, 0.47], [0.52, 0.012, 0.46]], 0.008, 5, 12); m.box(steel, [0.46, 0.006, 0.45], [0.17, 0.012, 0.05], [0, 0, 0], 0.002);
  }),
};
