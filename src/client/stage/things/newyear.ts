import type { Vec3 } from '../../../shared/types.ts';
import { blend, clamp, look, mix, near, sides, thing, w, type Draw, type Look, type Make, type P2 } from './make.ts';

// Mission 4, the small situations behind the ring: saddles whose girths have to hold tonight, the machine that has painted
// lines here for thirty years, the slate on which somebody keeps the odds, and what a trainer has on his table.

const HALF = Math.PI / 2;
const noise = (x: number, y: number, z: number): number => Math.sin(x * 23 + y * 11) * Math.sin(z * 19 - x * 7) + 0.5 * Math.sin(y * 31 + z * 37);
/** A strap: `way` is its middle, `wide` half its breadth. Two faces, `thick` apart, so that light falls on either as it should. */
export function strap(m: Make, l: Look, n: number, way: (t: number) => Vec3, wide: (t: number) => Vec3, off: Vec3, thick = 0.0024, across = 1): void {
  for (const f of sides) m.sheet(l, across, n, (u, t) => { const p = way(t), q = wide(t), b = (u * 2 - 1) * f; return [0, 1, 2].map((k) => p[k] + q[k] * b + off[k] * f * (thick / 2)) as Vec3; });
}
/** A closed ring of wire round z, or turned. */
export const ring = (m: Make, l: Look, at: Vec3, r: number, d: number, turn: Vec3 = [0, 0, 0], n = 14, s = 6): void => m.at(at, turn, () => m.tube(l, Array.from({ length: 8 }, (_, i): Vec3 => [r * Math.cos((i / 8) * Math.PI * 2), r * Math.sin((i / 8) * Math.PI * 2), 0]), d, s, n, true));

const steel = look('metal', 0x8b8f90, { under: 0xb9bdbf, wear: 0.15 }), iron = look('metal', (x, y, z) => (noise(x, y, z) > 0.7 ? 0x6a4630 : 0x4b4c4b), { rough: 0.6, under: 0x8a8d8a, wear: 0.15 });
const brass = look('metal', 0x9c7c40, { under: 0xc7a765, wear: 0.2 }), rubber = look('rubber', 0x26272a, { under: 0x55565a, wear: 0.15 });
const plank = look('wood', (x, y, z) => (noise(x, y, z) > 0.6 ? 0x6b573e : 0x7f684a), { under: 0xa78d68, wear: 0.15 });
const oil = (x: number, y: number, z: number): number => Math.sin(x * 37 + z * 29) * Math.sin(z * 41 - y * 33);

/** Horn towards -z. The origin is under the arch, where the spine of the horse is, or the peg. */
const saddle = (hide: number, dark: number, seat: number): Draw => (m) => {
  const leather = look('leather', (x, y, z) => blend(oil(x, y, z) > 0.35 ? dark : hide, dark, clamp((-y - 0.08) * 1.6)), { under: blend(hide, 0xd8b98a, 0.5), wear: near([0, 0.2, -0.2], 0.24, 0.8) });
  const smooth = look('leather', (x, _y, z) => blend(seat, dark, clamp(Math.abs(x) * 4 - 0.25) * 0.7 + 0.25 * clamp(oil(x, 0, z))), { rough: 0.4, under: blend(seat, 0xd8b98a, 0.45), wear: near([0, 0.12, 0.03], 0.2, 0.65) });
  const wool = look('cloth', (x, y, z) => (noise(x * 2, y * 2, z * 2) > 0.2 ? 0xcabf9e : 0xa79a78), { edge: 0 }), edge = look('leather', dark, { under: hide, wear: 0.4 });
  // The skirts: two halves over the back, square behind with round corners, sheepskin under them.
  const arc = (z: number): number => 0.37 * (Math.abs(z) > 0.27 ? Math.sqrt(1 - ((Math.abs(z) - 0.27) / 0.075) ** 2 * 0.55) : 1) - (z < -0.1 ? 0.05 * clamp((-z - 0.1) / 0.2) : 0);
  const over = (s: number, lift: number): [number, number] => { const a = Math.abs(s), x = 0.33 * Math.sin(clamp(a / 0.42) * 1.25), y = -0.36 * (1 - Math.cos(clamp(a / 0.42) * 1.35)); return [Math.sign(s) * (x + lift * 0.8 * clamp(a * 6)), y + lift]; };
  const drape = (l: Look, lift: number, out: number, grow: number) => m.sheet(l, 14, 10, (u, t) => { const z = (t - 0.5) * (0.69 + grow), s = (1 - 2 * u) * (arc(z / (1 + grow)) + grow / 2) * -out, [x, y] = over(s, lift); return [x, y + 0.012 * Math.cos(t * Math.PI * 2), z]; });
  drape(leather, 0.018, 1, 0); drape(wool, 0.004, -1, 0.012); drape(wool, 0.01, 1, 0.012);
  // Seat, from the fork over the lowest place to the cantle, and the jockeys at its sides.
  const ridge = (z: number): number => (z < -0.13 ? 0.17 : z < 0.03 ? mix(0.17, 0.115, Math.sin(((z + 0.13) / 0.16) * HALF)) : mix(0.115, 0.235, ((z - 0.03) / 0.2) ** 2));
  m.sheet(smooth, 14, 12, (u, t) => {
    const z = mix(-0.2, 0.225, t), a = Math.PI * u, half = 0.155 + 0.05 * Math.sin(t * Math.PI) + 0.02 * t, c = Math.cos(a), top = ridge(z);
    // Two hollows where somebody has sat for eleven years.
    const y = mix(-0.03 - 0.03 * Math.sin(t * Math.PI), top, Math.sin(a) ** 0.62) - 0.012 * Math.exp(-((Math.abs(c) - 0.45) ** 2) * 30) * Math.sin(t * Math.PI);
    return [half * c, y, z + (t > 0.6 ? -0.03 * Math.abs(c) ** 2 * (t - 0.6) * 2.5 : 0)];
  });
  // The back of the cantle, and its rolled rim.
  const rim = (k: number): Vec3 => { const c = Math.cos(Math.PI * k), s = Math.sin(Math.PI * k) ** 0.62; return [0.176 * c, mix(-0.03, 0.237, s), 0.228 - 0.03 * c * c]; };
  m.sheet(leather, 12, 3, (u, t) => { const [x, y, z] = rim(1 - u); return [x * (1 + 0.1 * t), mix(y, Math.max(-0.04, over(x, 0.022)[1]), t), z + 0.014 + 0.05 * t]; });
  m.tube(edge, Array.from({ length: 9 }, (_, i) => rim(i / 8)), 0.026, 7, 18);
  // Fork with its swells, gullet, horn wrapped in a strip of old tyre.
  m.ball(leather, [0, 0.085, -0.215], [0.335, 0.2, 0.115], [0.12, 0, 0], 16, 8, (x, y) => 1 - 0.18 * clamp(-y) * clamp(1.2 - Math.abs(x) * 2));
  m.turn(leather, [0, 0.165, -0.222], [[0.05, 0], [0.03, 0.022], [0.021, 0.05], [0.021, 0.075]], 12, [-0.2, 0, 0]);
  m.at([0, 0.165, -0.222], [-0.2, 0, 0], () => { for (let i = 0; i < 4; i++) ring(m, rubber, [0, 0.036 + 0.011 * i, 0], 0.023, 0.011, [HALF, 0, 0], 10, 5); m.turn({ ...leather, wear: 0.55 }, [0, 0.078, 0], [[0.02, 0], [0.037, 0.004], [0.039, 0.011], [0.033, 0.018], [0, 0.021]], 14); });
  for (const s of sides) {
    // Fender, leather of the stirrup and a stirrup of bent wood with iron round it.
    const x = (t: number) => mix(0.2, 0.345, Math.sin(t * HALF)) * s, way = (t: number): Vec3 => [x(t) + 0.012 * s, 0.01 - 0.47 * t, 0.0 - 0.02 * t];
    strap(m, leather, 8, way, (t) => [0, 0, 0.045 + 0.06 * Math.sin(clamp(t * 1.15) * Math.PI) ** 0.8], [s, 0.25, 0], 0.004, 2);
    strap(m, edge, 3, (t) => [s * (0.357 + 0.002 * t), -0.45 - 0.1 * t, -0.02], () => [0, 0, 0.029], [s, 0, 0], 0.006);
    m.box(iron, [s * 0.363, -0.475, -0.02], [0.007, 0.03, 0.075], [0, 0, 0], 0.002);
    const outer: P2[] = [[-0.075, -0.165], [0.075, -0.165], [0.08, -0.14], [0.052, -0.012], [0.03, 0], [-0.03, 0], [-0.052, -0.012], [-0.08, -0.14]], hole: P2[] = [[-0.06, -0.147], [0.06, -0.147], [0.063, -0.132], [0.04, -0.03], [-0.04, -0.03], [-0.063, -0.132]];
    m.at([s * 0.358, -0.532, 0.0175], [0, 0.12 * s, 0], () => m.board(look('wood', 0x8b6a42, { under: 0xc4a372, wear: 0.35 }), outer, 0.075, { holes: [hole], round: 0.005 }));
    // Rigging ring and the long strap that ought to hold it all.
    ring(m, steel, [s * 0.3, -0.16, -0.17], 0.034, 0.009, [0, HALF - 0.25 * s, 0.35 * s]);
    if (s < 0) strap(m, edge, 6, (t) => [-0.31 - 0.045 * Math.sin(t * HALF), -0.18 - 0.38 * t, -0.17 + 0.03 * Math.sin(t * 6)], () => [0, 0, 0.022], [-1, 0, 0], 0.004);
    else strap(m, edge, 3, (t) => [0.312 + 0.01 * t, -0.18 - 0.09 * t, -0.17], () => [0, 0, 0.022], [1, 0, 0], 0.005);
    // Round plates with two strings each.
    for (const z of [-0.265, 0.13, 0.29]) {
      const [px, py] = over(s * (z > 0.2 ? 0.2 : 0.23), 0.02);
      m.at([px, py, z], [0, 0, -s * 0.82], () => { m.turn(brass, [0, 0, 0], [[0.021, -0.012], [0.022, 0.002], [0.014, 0.006], [0, 0.008]], 10); });
      if (z !== 0.13) for (const k of [0, 1]) m.tube(edge, [[px + 0.006 * s, py + 0.006, z], [px + 0.035 * s, py - 0.05, z + 0.012 * k], [px + 0.05 * s, py - 0.13 - 0.03 * k, z + 0.03 * k - 0.01]], 0.006, 4, 6);
    }
  }
};

export const newyear = {
  /** A working saddle, 27 inches of skirt, seat worn smooth. The arch is the origin; it hangs 0.7 m down on both sides. */
  workSaddle: thing('stand', [0.874, 0.962, 0.702], saddle(0x7a4a2a, 0x3d2417, 0x8f5c34)),
  /** The same by another hand: nearly black, and the seat red. */
  workSaddleDark: thing('stand', [0.874, 0.962, 0.702], saddle(0x4a3226, 0x20160f, 0x6d2f26)),
  /** What it rests on: a round post tied to a rail with rope, 0.7 m out towards -z, a strut down to the lower rail. Origin on top of the rail. */
  saddlePeg: thing('stand', [0.146, 0.831, 0.782], (m) => {
    m.rod(plank, [0, 0.03, 0.1], [0, 0.05, -0.68], 0.105, 0.098, 12); m.rod(plank, [0, -0.72, 0.02], [0, 0.0, -0.44], 0.062, 0.055, 8);
    const rope = look('cloth', (x, y, z) => (Math.sin((x + y + z) * 420) > 0 ? 0xa08a5e : 0x7b6845), { edge: 0 });
    for (const k of [-1, 0, 1]) m.tube(rope, [[-0.062, 0.03, k * 0.016 + 0.01], [0, 0.092, 0.03 + k * 0.014], [0.062, 0.03, k * 0.016 - 0.01], [0.045, -0.06, k * 0.014], [0, -0.09, 0.01 + k * 0.012], [-0.045, -0.06, k * 0.014]], 0.013, 5, 14, true);
    m.tube(rope, [[0.05, -0.05, 0.02], [0.07, -0.1, 0.03], [0.06, -0.17, 0.02]], (t) => 0.012 + 0.008 * clamp(t * 6 - 5), 5, 6);
    // Where a hundred saddles have been pushed over it.
    m.turn({ ...plank, wear: 0.7 }, [0, 0.04, -0.3], [[0.053, -0.16], [0.0545, -0.1], [0.0545, 0.1], [0.053, 0.16]], 12, [HALF, 0, 0]);
  }),
  /** The girth of a saddle: mohair strings, two rings. Hangs from its upper ring; laid flat with `pitch: 1.57`. */
  saddleGirth: thing('hand', [0.118, 0.781, 0.017], (m) => {
    const cord = look('cloth', (x, y) => (Math.sin(y * 300 + x * 90) > 0.2 ? 0xb9ad93 : Math.abs(y + 0.39) < 0.1 ? 0x7a2d2a : 0x968a70), { edge: 0, under: 0x6a5d49, wear: 0.15 });
    for (const y of [-0.045, -0.735]) { ring(m, steel, [0, y, 0], 0.036, 0.009); m.rod(steel, [0, y, 0.002], [0, y + (y > -0.1 ? 0.045 : -0.045), 0.008], 0.007, 0.006, 5); }
    for (let i = 0; i < 11; i++) { const x = (i - 5) * 0.0098, e = (i - 5) * 0.0045; m.tube(cord, [[e, -0.08, 0], [x, -0.14, 0.001], [x * 1.02, -0.39, 0.002 * w(i)], [x, -0.64, 0.001], [e, -0.7, 0]], 0.0092, 4, 9); }
    for (const y of [-0.2, -0.39, -0.58]) m.box(cord, [0, y, 0], [0.111, 0.014, 0.013], [0, 0, 0], 0.004);
  }),
  /** The machine that paints lines on floors: tank, pump, four small wheels, a nozzle in front of all. The handle is 1.05 m up at z 1.02; hands at x -0.2 and 0.2. The nozzle is at z -0.61. */
  lineMarker: thing('stand', [0.538, 1.068, 1.702], (m) => {
    const red = look('lacquer', (x, y, z) => (noise(x, y, z) > 0.75 ? 0x6f241d : 0x9a2f26), { under: 0x7d7f80, underMetal: 1, wear: near([0, 0.4, 0.4], 0.4, 0.4) }), drip = look('lacquer', 0xe7e2d2, { edge: 0, under: 0xb9b3a2 });
    const tank = look('plastic', (x, y, z) => (y > 0.74 ? 0xd9d6cb : noise(x * 2, y, z * 2) > 0.55 ? 0xb9b4a3 : 0xc9c5b6), { under: 0x8f8a7a, wear: 0.15 });
    for (const s of sides) {
      m.tube(red, [[s * 0.17, 0.2, -0.58], [s * 0.19, 0.24, -0.3], [s * 0.19, 0.24, 0.36], [s * 0.2, 0.4, 0.56], [s * 0.225, 0.98, 0.98], [s * 0.215, 1.045, 1.02], [s * 0.15, 1.05, 1.02]], 0.03, 8, 24);
      for (const z of [-0.36, 0.42]) {
        m.at([s * 0.245, 0.127, z], [0, 0, HALF], () => { m.turn(rubber, [0, 0, 0], [[0.1, -0.022], [0.121, -0.017], [0.127, 0], [0.121, 0.017], [0.1, 0.022], [0.1, -0.022]], 14); m.turn(steel, [0, 0, 0], [[0.02, -0.024], [0.03, -0.018], [0.1, -0.008], [0.1, 0.008], [0.03, 0.018], [0.02, 0.024]], 10); m.disc(steel, [0, 0.024, 0], 0.02, 8); m.disc(steel, [0, -0.024, 0], 0.02, 8, [Math.PI, 0, 0]); });
        m.rod(iron, [s * 0.2, 0.127, z], [s * 0.2, 0.25, z], 0.022, 0.022, 6);
      }
      // Grips worn down to the cord in them, and on the right the lever that lets the paint out.
      m.rod({ ...rubber, wear: 0.45 }, [s * 0.13, 1.05, 1.02], [s * 0.262, 1.05, 1.02], 0.036, 0.036, 10);
    }
    m.rod(red, [-0.16, 1.05, 1.02], [0.16, 1.05, 1.02], 0.028, 0.028, 8); for (const z of [-0.42, 0.3]) m.rod(iron, [-0.23, 0.127, z + (z < 0 ? 0.06 : 0.12)], [0.23, 0.127, z + (z < 0 ? 0.06 : 0.12)], 0.016, 0.016, 6);
    m.box(red, [0, 0.265, 0.02], [0.4, 0.022, 0.72], [0, 0, 0], 0.005);
    m.turn(tank, [0, 0.276, -0.12], [[0.13, 0], [0.152, 0.018], [0.156, 0.16], [0.151, 0.175], [0.156, 0.19], [0.154, 0.36], [0.13, 0.395], [0.075, 0.405]], 20); m.turn(rubber, [0, 0.681, -0.12], [[0.075, -0.004], [0.079, 0.004], [0.079, 0.026], [0.07, 0.034], [0, 0.036]], 16);
    // It has been filled in a hurry, more than once.
    for (const [a, long, r] of [[0.3, 0.2, 0.02], [0.75, 0.11, 0.015], [2.6, 0.16, 0.018], [4.1, 0.24, 0.02], [5.2, 0.08, 0.014]] as const) m.tube(drip, [0, 0.35, 0.7, 1].map((t): Vec3 => [0.157 * Math.cos(a + 0.05 * t), 0.655 - long * t, -0.12 + 0.157 * Math.sin(a + 0.05 * t)]), (t) => r * (0.5 + 0.6 * t), 5, 6);
    m.box(iron, [0, 0.36, 0.26], [0.2, 0.17, 0.19], [0, 0, 0], 0.02); m.turn(iron, [0, 0.36, 0.355], [[0.07, 0], [0.07, 0.02], [0.03, 0.028], [0, 0.03]], 12, [HALF, 0, 0]);
    m.at([0, 0.47, 0.26], [0.5, 0, 0], () => { m.turn(brass, [0, 0, 0], [[0.012, -0.05], [0.012, 0], [0.036, 0.004], [0.038, 0.022], [0.032, 0.026]], 14); m.disc(look('paper', 0xe3ddc8, { edge: 0 }), [0, 0.025, 0], 0.033, 14); m.box(rubber, [0.008, 0.027, -0.006], [0.028, 0.002, 0.003], [0, 0.7, 0], 0); });
    // Hose to the nozzle, the wire to the lever, and a nozzle that is mostly paint.
    m.tube(rubber, [[0.08, 0.4, 0.2], [0.2, 0.47, 0.02], [0.19, 0.42, -0.34], [0.06, 0.32, -0.55], [0, 0.24, -0.62]], 0.018, 6, 18); m.box(red, [0, 0.21, -0.585], [0.36, 0.03, 0.03], [0, 0, 0], 0.005);
    m.turn(drip, [0, 0.05, -0.61], [[0.006, 0], [0.012, 0.02], [0.02, 0.04], [0.024, 0.09], [0.018, 0.15], [0.02, 0.19]], 10); for (const s of sides) m.box(drip, [s * 0.07, 0.125, -0.6], [0.006, 0.15, 0.13], [0, 0, 0.08 * s], 0.002);
    m.box(steel, [0.19, 1.02, 0.965], [0.1, 0.009, 0.014], [0, 0.12, 0], 0.003); m.tube(rubber, [[0.15, 1.02, 0.97], [0.17, 0.85, 0.84], [0.1, 0.55, 0.5], [0.05, 0.3, -0.1], [0.02, 0.2, -0.56]], 0.007, 4, 14);
  }),
  /** Mason's cord, 1.9 m from the origin upwards, white with a red thread. For a row of them end to end. */
  masonCord: thing('hand', [0.027, 1.9, 0.016], (m) => m.tube(look('cloth', (_x, y) => (Math.sin(y * 95) > 0.55 ? 0xa3362c : Math.sin(y * 210) > 0 ? 0xe2dccb : 0xb8b09b), { edge: 0 }), [[0, 0, 0], [0.012, 0.5, 0.006], [-0.008, 1.0, -0.004], [0.006, 1.45, 0.005], [0, 1.9, 0]], 0.007, 5, 40)),
  /** A nail in a wall with the reel of that cord hanging from it. The wall is behind it, at z 0. */
  cordReel: thing('hand', [0.096, 0.241, 0.091], (m) => {
    m.rod(steel, [0, 0, 0], [0, 0.012, -0.09], 0.007, 0.007, 6); m.disc(steel, [0, 0.012, -0.0905], 0.009, 8, [-HALF, 0, 0]);
    const wood = look('wood', 0x93683c, { under: 0xc9a573, wear: 0.4 }), cord = look('cloth', (_x, y) => (Math.sin(y * 900) > 0 ? 0xddd6c3 : 0xa9a08a), { edge: 0 });
    m.at([0, -0.15, -0.05], [0, 0, 0.12], () => { m.turn(wood, [0, 0, 0], [[0, -0.07], [0.04, -0.066], [0.042, -0.054], [0.02, -0.046]], 14); m.turn(cord, [0, 0, 0], [[0.02, -0.047], [0.035, -0.04], [0.038, 0], [0.034, 0.04], [0.02, 0.047]], 14); m.turn(wood, [0, 0, 0], [[0.02, 0.046], [0.042, 0.054], [0.04, 0.066], [0, 0.07]], 14); });
    m.tube(cord, [[-0.012, -0.08, -0.052], [-0.012, -0.02, -0.055], [0, 0.012, -0.055], [0.011, -0.01, -0.055], [0.004, -0.045, -0.055], [-0.008, -0.05, -0.05]], 0.004, 4, 16);
  }),
  /** The slate with the odds: two shields, strokes for every stake, one sum wiped off with a sleeve. Stands on its lower edge and leans on its own leg; the front is towards -z. */
  oddsSlate: thing('hand', [0.42, 0.521, 0.214], (m) => {
    const oak = look('wood', (x, y, z) => (noise(x, y, z) > 0.5 ? 0x6d5233 : 0x826441), { under: 0xb99565, wear: near([0.2, 0.25, 0], 0.16, 0.6) }), slate = look('earth', (x, y) => { const wiped = Math.exp(-((x * 5 + 0.3) ** 2) - ((y - 0.2) * 9) ** 2); return blend(Math.sin(x * 41 + y * 13) * Math.sin(y * 29 - x * 9) > 0.4 ? 0x34393c : 0x282c2f, 0x8b8f8d, 0.5 * wiped); }, { rough: 0.8 });
    m.at([0, 0, 0], [0.2, 0, 0], () => {
      for (const s of sides) { m.box(oak, [s * 0.193, 0.265, 0], [0.034, 0.53, 0.02], [0, 0, 0], 0.005); m.box(oak, [0, s * 0.248 + 0.265, 0], [0.352, 0.034, 0.018], [0, 0, 0], 0.005); }
      m.sheet(slate, 10, 12, (u, t) => [0.177 - 0.354 * u, 0.031 + 0.468 * t, -0.004]); m.box(oak, [0, 0.265, 0.004], [0.356, 0.47, 0.006], [0, 0, 0], 0);
      const chalk = look('paper', 0xe9e6da, { edge: 0, under: 0x8f918c, wear: 0.42 }), red = look('paper', 0xcf6a55, { edge: 0, under: 0x7c4a42, wear: 0.4 });
      // Seen from the front, so x runs the other way.
      m.at([0, 0, -0.0045], [0, Math.PI, 0], () => {
        const line = (l: Look, pts: P2[], wide = 0.006) => m.stroke(l, pts, (t) => wide * (0.8 + 0.3 * Math.sin(t * 9 + pts[0][0] * 60)), 0.0012, Math.max(1, (pts.length - 1) * 2));
        line(chalk, [[-0.003, 0.05], [0.002, 0.25], [-0.002, 0.48]]); line(chalk, [[-0.16, 0.372], [0, 0.378], [0.162, 0.37]]);
        for (const [s, l] of [[-1, chalk], [1, red]] as const) {
          line(l, [[s * 0.085 - 0.034, 0.475], [s * 0.085, 0.482], [s * 0.085 + 0.034, 0.475]]); line(l, [[s * 0.085 - 0.034, 0.475], [s * 0.085 - 0.034, 0.435], [s * 0.085 - 0.018, 0.405], [s * 0.085, 0.392]]); line(l, [[s * 0.085 + 0.034, 0.475], [s * 0.085 + 0.034, 0.435], [s * 0.085 + 0.018, 0.405], [s * 0.085, 0.392]]);
        }
        line(chalk, [[-0.112, 0.45], [-0.06, 0.42]]); line(chalk, [[-0.112, 0.42], [-0.06, 0.45]]); line(red, [[0.085, 0.47], [0.085, 0.402]]);
        // Eleven for one of them, three for the other, who is a friend.
        for (let i = 0; i < 11; i++) { const five = Math.floor(i / 5), k = i % 5, x = -0.15 + 0.017 * k, y = 0.33 - 0.062 * five; if (k < 4) line(chalk, [[x, y], [x + 0.003 * w(i), y - 0.04]]); else line(chalk, [[-0.156, y - 0.034], [-0.092, y - 0.006]]); }
        for (let i = 0; i < 3; i++) line(chalk, [[0.04 + 0.018 * i, 0.33], [0.042 + 0.018 * i, 0.29]]);
        // One against three and a half: rings for the coins.
        for (const [x, y] of [[-0.12, 0.105], [0.04, 0.12], [0.085, 0.12], [0.13, 0.12]] as const) line(x < 0 ? chalk : red, Array.from({ length: 7 }, (_, i): P2 => [x + 0.017 * Math.cos(i * 1.047), y + 0.017 * Math.sin(i * 1.047)]), 0.0045);
        line(red, [[0.045, 0.085], [0.06, 0.068], [0.045, 0.055]], 0.0045);
      });
      // A stub of chalk on a string, and the leg.
      m.tube(look('cloth', 0xa3977c, { edge: 0 }), [[-0.193, 0.5, -0.012], [-0.2, 0.4, -0.02], [-0.196, 0.3, -0.02]], 0.004, 4, 6); m.rod(look('paper', 0xeae6d8, { edge: 0 }), [-0.196, 0.31, -0.02], [-0.194, 0.262, -0.02], 0.012, 0.01, 6);
    });
    m.at([0, 0.42, 0.088], [-0.26, 0, 0], () => m.box(oak, [0, -0.205, 0.006], [0.04, 0.42, 0.012], [0, 0, 0], 0.003));
    m.box(brass, [0, 0.42, 0.1], [0.05, 0.03, 0.012], [0.2, 0, 0], 0.002);
  }),
  /** The table on which a trainer tapes ankles: six feet, a pad of maroon oilcloth with a mended place, a shelf under it. Long side x, top 0.8 m up. */
  tapingTable: thing('stand', [1.83, 0.801, 0.62], (m) => {
    const pad = look('leather', (x, y, z) => (Math.abs(x + 0.55) < 0.35 && Math.abs(z) < 0.22 && noise(x, y, z) > -0.4 ? 0x7d2c30 : noise(x, y, z) > 0.6 ? 0x4d1a1e : 0x672227), { rough: 0.45, under: 0xb39a86, wear: near([-0.6, 0.8, 0], 0.5, 0.45) });
    m.box(pad, [0, 0.765, 0], [1.83, 0.07, 0.62], [0, 0, 0], 0.026); m.box(plank, [0, 0.714, 0], [1.76, 0.035, 0.56], [0, 0, 0], 0.006); m.box(plank, [0, 0.27, 0], [1.68, 0.022, 0.48], [0, 0, 0], 0.005);
    for (const x of sides) for (const z of sides) { m.box(plank, [x * 0.83, 0.35, z * 0.235], [0.072, 0.7, 0.072], [0, 0, 0], 0.007); m.rod(steel, [x * 0.83, 0.62, z * 0.26], [x * 0.83, 0.62, z * 0.279], 0.021, 0.021, 8); }
    for (const z of sides) m.box(plank, [0, 0.655, z * 0.245], [1.6, 0.085, 0.022], [0, 0, 0], 0.004);
    // Tape over a tear, and what is on the shelf: towels, and a box of rolls.
    m.box(look('cloth', 0xd9d3c2, { edge: 0, under: 0x9a917d, wear: 0.4 }), [0.42, 0.8, -0.1], [0.24, 0.002, 0.038], [0, 0.5, 0], 0);
    for (let i = 0; i < 4; i++) m.box(look('cloth', i % 2 ? 0xcfcabb : 0x8b9aa0, { edge: 0.2 }), [0.5 + 0.01 * w(i), 0.3 + 0.036 * i, 0.01 * w(i * 3)], [0.42, 0.036, 0.3], [0, 0.05 * w(i), 0], 0.014);
    m.box(look('paper', 0xa58a62, { under: 0xc9b48e }), [-0.45, 0.375, 0], [0.4, 0.19, 0.3], [0, 0.1, 0], 0.003);
  }),
  /** A roll of white athletic tape, an inch and a half wide, its end hanging loose. Lies on its side. */
  tapeRoll: thing('hand', [0.112, 0.038, 0.096], (m) => {
    const tape = look('cloth', (x, y, z) => (Math.sin(Math.hypot(x, z) * 1900) > 0.3 ? 0xbdb7a6 : 0xe2ddcf), { edge: 0, under: 0x9d8f77, wear: 0.12 }), core = look('paper', 0x9b7f58, { edge: 0 });
    m.turn(tape, [0, 0, 0], [[0.02, 0], [0.046, 0], [0.048, 0.002], [0.048, 0.036], [0.046, 0.038], [0.02, 0.038]], 20); m.sheet(core, 14, 1, (u, t) => [0.02 * Math.cos(u * Math.PI * 2), 0.038 * t, 0.02 * Math.sin(u * Math.PI * 2)], 'u');
    strap(m, tape, 3, (t) => [0.044 + 0.02 * t, 0.019, 0.018 + 0.03 * t - 0.012 * t * t], () => [0, 0.018, 0], [0.5, 0, -0.8], 0.001);
  }),
  /** A sock somebody has pulled off and dropped, inside out at the toe. */
  droppedSock: thing('hand', [0.278, 0.06, 0.165], (m) => {
    const knit = look('cloth', (x, y, z) => { const q = Math.sin((x - z) * 260) > 0 ? 0xd7d1c2 : 0xb9b2a0; return x > 0.06 && x < 0.085 ? 0x7a2a30 : x > 0.1 && x < 0.12 ? 0x7a2a30 : x < -0.1 ? blend(q, 0x6f675a, 0.45) : q; }, { edge: 0 });
    m.at([0, 0.03, 0], [0, 0, 0], () => m.at([0, 0, 0], [0, 0, 0], () => m.tube(knit, [[0.14, -0.004, -0.03], [0.09, 0.006, -0.05], [0.03, 0, -0.02], [-0.01, 0.004, 0.045], [-0.06, 0, 0.055], [-0.12, -0.004, 0.02]], (t) => 0.056 + 0.012 * Math.sin(t * 17) - 0.02 * clamp(t * 6 - 5.2), 9, 20), [1, 0.85, 1]));
    ring(m, knit, [0.137, 0.03, -0.031], 0.026, 0.008, [0, HALF - 0.35, 0], 12, 5);
  }),
  /** A grey wool blanket with two maroon stripes, folded for a shelf. 0.115 m high, so that several lie on each other. */
  foldedBlanket: thing('stand', [0.598, 0.113, 0.418], (m) => {
    const wool = look('cloth', (x, y, z) => (Math.abs(Math.abs(x) - 0.21) < 0.022 ? 0x6d2428 : noise(x, y, z) > 0.4 ? 0x77746a : 0x67645c), { edge: 0.2, under: 0x8f8b7e });
    // Four layers, open behind, folded in front.
    for (let k = 0; k < 4; k++) m.sheet(wool, 12, 10, (u, t) => {
      const a = t * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = Math.sign(c) * Math.abs(c) ** 0.3, h = Math.sign(s) * Math.abs(s) ** 0.6, z = -0.208 + 0.006 * k + (e + 1) * (0.2 - 0.004 * Math.abs(w(k))), x = (u - 0.5) * (0.594 + 0.006 * w(k * 3));
      return [x, 0.0145 + 0.0285 * k + h * (0.0145 - 0.001 * (k % 2)) * (1 - 0.2 * Math.abs(e)) + 0.002 * Math.sin(x * 21 + z * 13 + k), z];
    }, 'v');
    // The ends of the layers, so that nobody looks into it.
    for (const s of sides) for (let k = 0; k < 4; k++) m.box(wool, [s * 0.288, 0.0145 + 0.0285 * k, 0], [0.018, 0.021, 0.39], [0, 0, 0], 0.006);
  }),
  /** The same blanket, dropped on the ground by somebody who has run. */
  blanketHeap: thing('stand', [1.28, 0.252, 0.869], (m) => {
    const wool = look('cloth', (x, y, z) => (Math.abs(Math.sin(x * 2.1 + z * 0.9 + 0.5)) < 0.055 ? 0x6d2428 : blend(noise(x, y, z) > 0.4 ? 0x77746a : 0x67645c, 0x2c2a26, clamp(0.45 - y * 4))), { edge: 0, under: 0x8f8b7e });
    m.sheet(wool, 34, 13, (u, t) => {
      const a = -u * Math.PI * 2, r = 1 - t, edge = 0.52 + 0.09 * Math.sin(a * 2 + 0.6) + 0.045 * Math.sin(a * 5 + 1.2) + 0.02 * Math.sin(a * 9);
      const fold = Math.abs(Math.sin(a * 3.5 + r * 5)) ** 1.4 * 0.09 * Math.sin(clamp(r * 1.05) * Math.PI), up = 0.17 * (1 - r) ** 0.8 + 0.05 * Math.sin(a + r * 4) * Math.sin(r * Math.PI);
      return [Math.cos(a) * edge * r * 1.06, Math.max(0.002, (r > 0.985 ? 0.002 : 0.012) + up + fold), Math.sin(a) * edge * r * 0.86];
    }, 'u');
  }),
  /** A linen shirt on one nail, its collar over it, sleeves down. The nail is the origin, the wall is behind it. */
  shirtOnNail: thing('stand', [0.456, 0.938, 0.112], (m) => {
    const linen = look('cloth', (x, y, z) => blend(noise(x, y, z) > 0.45 ? 0xb0a78f : 0xc0b8a2, 0x6b614e, clamp((-y - 0.62) * 1.6) + 0.35 * clamp(1 - Math.hypot(x - 0.05, y + 0.4) * 7)), { edge: 0, under: 0x8a8069, wear: 0.08 }), seam = look('cloth', 0x9b917a, { edge: 0 });
    m.rod(iron, [0, 0.002, 0.012], [0, 0.012, -0.055], 0.009, 0.008, 6); m.disc(iron, [0, 0.012, -0.056], 0.01, 8, [-HALF, 0, 0]);
    // Hung by one place, it narrows upwards, and its folds run down from there.
    m.sheet(linen, 30, 12, (u, t) => { const a = -u * Math.PI * 2, k = Math.sin(clamp(t * 1.12) * HALF), half = mix(0.022, 0.215, k ** 0.75), c = Math.cos(a), s = Math.sin(a); return [half * c + 0.015 * t * Math.sin(t * 5), -0.8 * t - 0.03 * t * Math.sin(a * 2 + 1), -0.045 + (0.014 + 0.022 * k) * s * (1 + 0.55 * Math.sin(a * 5 + t * 2) * t)]; }, 'u');
    for (const s of sides) { m.tube(linen, [[s * 0.055, -0.13, -0.045], [s * 0.125, -0.24, -0.05], [s * 0.172, -0.45, -0.058], [s * 0.19, -0.68, -0.058], [s * 0.194, -0.86, -0.052]], (t) => 0.05 + 0.03 * Math.sin(t * Math.PI) + 0.005 * Math.sin(t * 21), 8, 16); m.tube(seam, [[s * 0.194, -0.85, -0.052], [s * 0.195, -0.915, -0.05]], 0.057, 8, 2); }
    m.tube(seam, [[-0.045, -0.05, -0.05], [-0.024, -0.012, -0.055], [0, 0.004, -0.05], [0.024, -0.012, -0.055], [0.045, -0.05, -0.05], [0.012, -0.17, -0.078], [0, -0.26, -0.082]], 0.014, 6, 18);
  }),
  /** The counter in the hand of somebody who counts heads: chrome, four white windows, a thumb lever, a ring for the finger. 45 mm, upright, windows towards -z. */
  headCounter: thing('hand', [0.059, 0.079, 0.038], (m) => {
    const chrome = look('metal', 0x9da2a5, { rough: 0.22, under: 0x8a7446, wear: near([0, 0.03, 0], 0.03, 0.6) }), dial = look('paper', 0xeae6d8, { edge: 0 }), ink = look('plastic', 0x202226, { edge: 0 });
    m.turn(chrome, [0, 0, 0.013], [[0, 0], [0.019, 0.001], [0.0225, 0.005], [0.0225, 0.021], [0.02, 0.025], [0, 0.0265]], 20, [-HALF, 0, 0]);
    for (let i = 0; i < 4; i++) { const x = 0.0126 - 0.0084 * i; m.box(dial, [x, 0.001, -0.0135], [0.0072, 0.011, 0.0012], [0, 0, 0], 0); m.box(ink, [x, 0.001, -0.0144], [i === 3 ? 0.0012 : 0.0036, 0.007, 0.0006], [0, 0, 0], 0); if (i === 1 || i === 2) m.box(dial, [x, 0.001, -0.0149], [0.0016, 0.0036, 0.0005], [0, 0, 0], 0); }
    m.box(chrome, [0, 0.026, 0], [0.012, 0.013, 0.012], [0, 0, 0], 0.003); m.box({ ...chrome, wear: 0.5 }, [0, 0.033, 0.002], [0.02, 0.004, 0.018], [0.2, 0, 0], 0.0018);
    m.rod(chrome, [0.021, 0, 0], [0.034, 0, 0], 0.009, 0.009, 8); m.rod(chrome, [0.0335, 0, 0], [0.0365, 0, 0], 0.014, 0.014, 10); ring(m, chrome, [0, -0.0315, 0.012], 0.0095, 0.003, [0, HALF, 0], 12, 5);
    m.box(chrome, [0, -0.0225, 0.012], [0.007, 0.004, 0.008], [0, 0, 0], 0.001);
  }),
};
