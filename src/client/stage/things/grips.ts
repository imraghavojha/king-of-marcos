import type { Vec3 } from '../../../shared/types.ts';
import { blend, look, mix, near, sides, thing, w, type Draw, type Look, type Make, type P2 } from './make.ts';

// What a player has in hand for longer than ten seconds, first part: missions 10, 9 and 5. A generator that is dragged and started,
// the bar on a door with forty people behind it, a hook that lets go of a chandelier; an aerial, a radio, a wrecking bar; a grate
// under water, the lever of a cable car and the key of a boat.

const HALF = Math.PI / 2, TURN = Math.PI * 2;
export const noise = (x: number, y: number, z: number): number => Math.sin(x * 23 + y * 11) * Math.sin(z * 19 - x * 7) + 0.5 * Math.sin(y * 31 + z * 37);
export const steel = look('metal', 0x8b8f90, { under: 0xc2c6c8, wear: 0.15 }), brass = look('metal', 0xa9853f, { under: 0xd4b56c, wear: 0.2 });
/** Black iron with rust in its corners. */
export const iron = look('metal', (x, y, z) => (noise(x * 3, y * 3, z * 3) > 0.6 ? 0x5a4436 : 0x3b3c3e), { rough: 0.6, under: 0x9a9c9c, wear: 0.2 });
export const rust = look('metal', (x, y, z) => (noise(x * 4, y * 4, z * 4) > 0.25 ? 0x7a4a2c : 0x4e3a30), { rough: 0.85, under: 0x8d6a50 });
export const oak = look('wood', (x, y, z) => (Math.sin((x + z) * 60 + Math.sin(y * 4) * 2) > 0.5 ? 0x7d5a38 : 0x8d6843), { under: 0xc4a274, wear: 0.15 });
export const rubber = look('rubber', 0x1d1e1f, { under: 0x4a4a48, wear: 0.15 }), tar = look('plastic', 0x1f2123, { under: 0x5c5e60, wear: 0.12 });
export const rope = look('cloth', (x, y, z) => (Math.sin((x + y + z) * 140) > 0 ? 0xb39a6c : 0x9a8258), { rough: 1, edge: 0 });
/** Paint on steel that is steel again where it rubs. */
export const paint = (c: number, wear: Look['wear'] = 0.14): Look => look('lacquer', (x, y, z) => (noise(x * 2, y * 2, z * 2) > 0.75 ? blend(c, 0x4a3a2c, 0.35) : c), { under: 0x8f9292, underMetal: 0.9, wear, edge: 0.85 });
/** Links of round iron from a to b, every second one across. */
export function links(m: Make, l: Look, a: Vec3, b: Vec3, n: number, thick = 0.009, wide = 0.034): void {
  const d = [0, 1, 2].map((k) => (b[k] - a[k]) / n), long = Math.hypot(d[0], d[1], d[2]), pitch = Math.asin(Math.max(-1, Math.min(1, d[1] / long))), yaw = Math.atan2(-d[0], -d[2]);
  for (let i = 0; i < n; i++) m.at([a[0] + d[0] * (i + 0.5), a[1] + d[1] * (i + 0.5), a[2] + d[2] * (i + 0.5)], [0, yaw, 0], () => m.at([0, 0, 0], [pitch, 0, 0], () => m.at([0, 0, 0], [0, 0, i % 2 ? HALF : 0.12], () => {
    const h = long / 2 + thick * 0.52, r = wide / 2 - thick / 2; m.tube(l, [[r, 0, -h + r], [r, 0, h - r], [0, 0, h], [-r, 0, h - r], [-r, 0, -h + r], [0, 0, -h]], thick, 4, 12, true);
  })));
}
/** A nut with its bolt, standing on y = 0. */
export const nut = (m: Make, at: Vec3, turn: Vec3 = [0, 0, 0], d = 0.022, l: Look = steel): void => m.at(at, turn, () => { m.rod(l, [0, -0.004, 0], [0, d * 0.62, 0], d, d, 6); m.rod(l, [0, 0, 0], [0, d * 0.95, 0], d * 0.5, d * 0.46, 5); });
/** A round tube bent through points, both ends closed. */
const pipe = (m: Make, l: Look, points: readonly Vec3[], d: number, steps = 14, closed = false): void => m.tube(l, points, d, 6, steps, closed);

// ---- 10. Five kilowatts on two wheels. x is its long side: the cord at -x, the alternator and the handles at +x, the sockets at -z.
const yellow = paint(0xb98a24, near([0.05, 0.62, -0.2], 0.24, 0.8)), black = paint(0x24262a);
const generator: Draw = (m) => {
  for (const z of sides) pipe(m, black, [[-0.37, 0.16, z * 0.26], [-0.37, 0.5, z * 0.26], [-0.33, 0.55, z * 0.26], [0.33, 0.55, z * 0.26], [0.37, 0.5, z * 0.26], [0.37, 0.16, z * 0.26], [0.33, 0.115, z * 0.26], [-0.33, 0.115, z * 0.26]], 0.028, 20, true);
  for (const z of sides) m.box(black, [-0.02, 0.128, z * 0.1], [0.5, 0.012, 0.06], [0, 0, 0], 0); for (const x of [-0.01, 0.29]) m.box(black, [x, 0.335, -0.255], [0.024, 0.45, 0.016], [0, 0, 0], 0);
  for (const [x, y] of [[-0.24, 0.115], [0.2, 0.115], [-0.33, 0.55], [0.33, 0.55]]) m.rod(black, [x, y, -0.262], [x, y, 0.262], 0.026, 0.026, 6);
  // Tank, with the seam all round, its cap and a gauge that nobody believes.
  m.box(yellow, [0, 0.615, 0], [0.56, 0.135, 0.41], [0, 0, 0], 0.035); m.box(paint(0x8e6a1c), [0, 0.6, 0], [0.585, 0.008, 0.435], [0, 0, 0], 0.003);
  for (const x of sides) for (const z of sides) m.box(black, [x * 0.27, 0.575, z * 0.235], [0.04, 0.055, 0.03], [0, 0, 0], 0.003);
  m.turn(tar, [0.1, 0.68, 0.02], [[0.042, 0], [0.044, 0.004], [0.044, 0.026], [0.036, 0.034], [0, 0.036]], 14); m.turn(steel, [-0.12, 0.679, -0.06], [[0.022, 0], [0.022, 0.007], [0.017, 0.008]], 10); m.disc(look('plastic', (x) => (x > 0.004 ? 0xb03a2a : 0xe0dccc)), [-0.12, 0.6875, -0.06], 0.0175, 10);
  // Engine: crankcase, a cylinder leaning back with its fins, the hot silencer in its cage, air filter, plug lead.
  m.box(steel, [-0.13, 0.25, 0], [0.22, 0.2, 0.24], [0, 0, 0], 0.02);
  m.at([-0.13, 0.33, 0.06], [0.42, 0, 0], () => { m.box(iron, [0, 0.08, 0], [0.13, 0.17, 0.13], [0, 0, 0], 0.01); for (let i = 0; i < 6; i++) m.box(steel, [0, 0.025 + i * 0.023, 0], [0.175, 0.006, 0.17], [0, 0, 0], 0); });
  m.rod(look('metal', (x, y) => (y > 0.1 ? 0x6b4a36 : 0x5a5450), { rough: 0.8, under: 0x9a7a60 }), [-0.21, 0.41, 0.2], [0.02, 0.41, 0.2], 0.115, 0.115, 8);
  for (let i = 0; i < 5; i++) m.box(steel, [-0.19 + i * 0.047, 0.41, 0.263], [0.02, 0.13, 0.004], [0, 0, 0], 0); for (const y of sides) m.box(steel, [-0.095, 0.41 + y * 0.062, 0.263], [0.23, 0.01, 0.005], [0, 0, 0], 0); for (const x of [-0.2, 0.01]) m.box(steel, [x, 0.41, 0.235], [0.008, 0.02, 0.058], [0, 0, 0], 0);
  m.box(tar, [-0.13, 0.418, -0.15], [0.17, 0.14, 0.1], [0, 0, 0], 0.018); m.rod(black, [-0.13, 0.42, -0.11], [-0.13, 0.4, 0.08], 0.03, 0.03, 6); m.turn(steel, [-0.13, 0.42, -0.199], [[0, -0.004], [0.012, 0], [0.012, 0.008], [0, 0.012]], 8, [-HALF, 0, 0]);
  pipe(m, rubber, [[-0.13, 0.5, 0.16], [-0.18, 0.525, 0.1], [-0.245, 0.45, 0.03], [-0.24, 0.36, -0.02]], 0.009, 9);
  // The starter: a pressed cover, open round its middle so that one sees the fan. The grip waits in its eye.
  m.turn(black, [-0.238, 0.29, 0], [[0.135, 0], [0.142, 0.012], [0.138, 0.045], [0.108, 0.06], [0.1, 0.058]], 14, [0, 0, HALF]);
  for (let i = 0; i < 6; i++) { const a = (i * TURN) / 6 + 0.2, at = (r: number): Vec3 => [-0.296, 0.29 + r * Math.sin(a), r * Math.cos(a)]; m.rod(black, at(0.026), at(0.106), 0.012, 0.016, 5); }
  m.turn(black, [-0.286, 0.29, 0], [[0.03, 0], [0.034, 0.006], [0.028, 0.016], [0, 0.018]], 10, [0, 0, HALF]);
  // Alternator, its bell with slots, two feet of rubber under it.
  m.turn(look('metal', 0x6f7374, { rough: 0.55, under: 0xb0b4b5 }), [-0.02, 0.27, 0], [[0, 0], [0.12, 0], [0.125, 0.008], [0.125, 0.23], [0.115, 0.27], [0.05, 0.295], [0, 0.297]], 16, [0, 0, -HALF]);
  for (let i = 0; i < 10; i++) { const a = (i * TURN) / 10; m.box(tar, [0.243, 0.27 + 0.0915 * Math.sin(a), 0.0915 * Math.cos(a)], [0.03, 0.045, 0.012], [-a, 0, 0], 0); }
  for (const x of [-0.13, 0.12]) for (const z of sides) m.rod(rubber, [x, 0.112, z * 0.1], [x, 0.18, z * 0.1], 0.04, 0.032, 6);
  // The board with the sockets, and what somebody has written on tape: whose it is.
  m.box(black, [0.14, 0.34, -0.245], [0.36, 0.24, 0.05], [0, 0, 0], 0.008);
  for (const [x, y] of [[0.06, 0.38], [0.16, 0.38], [0.06, 0.29], [0.16, 0.29]]) { m.box(tar, [x, y, -0.272], [0.07, 0.062, 0.01], [0, 0, 0], 0); for (const s of sides) m.box(look('plastic', 0x050505), [x + s * 0.011, y + 0.008, -0.2772], [0.004, 0.014, 0.001], [0, 0, 0], 0); }
  m.turn(look('plastic', (x, y, z) => (Math.hypot(x, z) > 0.021 ? 0x2a2c2e : Math.abs(x - z * 0.4) < 0.0025 ? 0x111111 : 0xe6e2d4)), [0.265, 0.385, -0.2705], [[0.028, 0], [0.028, 0.008], [0.021, 0.009], [0.008, 0.0092], [0, 0.0092]], 14, [-HALF, 0, 0]);
  m.box(look('plastic', 0xb02a20, { under: 0xe0a090, wear: 0.3 }), [0.265, 0.29, -0.275], [0.03, 0.045, 0.018], [0.25, 0, 0], 0.004); m.box(look('paper', (x, y) => (Math.abs(y - 0.004 * Math.sin(x * 160)) < 0.0035 && Math.abs(x) < 0.055 ? 0x1a2a5a : 0xd9d3bd)), [0.12, 0.438, -0.271], [0.15, 0.024, 0.002], [0, 0, 0.03], 0);
  // Wheels, their axle, and two handles folded out, worn bright at the grips.
  m.rod(steel, [-0.27, 0.1, -0.37], [-0.27, 0.1, 0.37], 0.018, 0.018, 6);
  for (const s of sides) {
    m.turn(rubber, [-0.27, 0.1, s * 0.335], [[0.05, -0.028], [0.085, -0.032], [0.1, -0.018], [0.1, 0.018], [0.085, 0.032], [0.05, 0.028]], 16, [HALF, 0, 0]); m.turn(paint(0xb8b4a6), [-0.27, 0.1, s * 0.335], [[0.02, -0.032], [0.052, -0.027], [0.052, 0.027], [0.02, 0.032]], 12, [HALF, 0, 0]);
    m.rod(steel, [-0.27, 0.1, s * 0.3045], [-0.27, 0.1, s * 0.368], 0.041, 0.041, 8); m.box(black, [-0.265, 0.107, s * 0.265], [0.07, 0.05, 0.05], [0, 0, 0], 0.004);
    m.box(black, [0.26, 0.075, s * 0.26], [0.035, 0.09, 0.03], [0, 0, 0], 0.004); m.rod(rubber, [0.26, 0, s * 0.26], [0.26, 0.034, s * 0.26], 0.05, 0.042, 8);
    m.box(steel, [0.365, 0.46, s * 0.277], [0.05, 0.05, 0.014], [0, 0, 0], 0);
    m.rod(paint(0x24262a, near([0.62, 0.52, 0], 0.4, 0.9)), [0.36, 0.46, s * 0.29], [0.72, 0.52, s * 0.29], 0.025, 0.025, 7); m.rod(rubber, [0.6, 0.5, s * 0.29], [0.735, 0.5225, s * 0.29], 0.036, 0.034, 8);
  }
};
const coolingFan: Draw = (m) => {
  m.turn(steel, [0, 0, 0.012], [[0, -0.004], [0.036, 0], [0.036, 0.012], [0, 0.016]], 12, [-HALF, 0, 0]); m.turn(steel, [0, 0, 0.018], [[0.03, 0], [0.095, 0], [0.095, 0.003], [0.03, 0.003]], 16, [-HALF, 0, 0]);
  // One blade is painted, so that one sees it turn.
  for (let i = 0; i < 9; i++) m.at([0, 0, 0.012], [0, 0, (i * TURN) / 9], () => m.box(i ? steel : paint(0xc8402a), [0.066, 0, 0], [0.056, 0.02, 0.003], [0.55, 0.12, 0], 0.001));
};
const pullCord: Draw = (m) => {
  pipe(m, look('cloth', (x, y, z) => (Math.sin(z * 260 + x * 90) > 0.2 ? 0xd9d2bf : 0xa89f88), { edge: 0 }), [[0, 0, 0], [0.004, -0.012, -0.2], [-0.003, -0.012, -0.42], [0, 0, -0.62]], 0.006, 9);
  m.rod(look('rubber', 0x2a2b2d, { under: 0x77706a, wear: 0.4 }), [-0.055, 0, -0.63], [0.055, 0, -0.63], 0.03, 0.03, 9); m.box(rubber, [0, 0, -0.612], [0.03, 0.022, 0.03], [0, 0, 0], 0.006);
  for (const i of [-0.032, 0, 0.032]) m.rod(look('rubber', 0x3a3b3d), [i - 0.007, 0, -0.63], [i + 0.007, 0, -0.63], 0.034, 0.034, 9);
};
const heavyPlug: Draw = (m) => {
  const cord = look('rubber', (x, y) => (Math.sin(y * 60) > 0.96 ? 0x2a2a2a : 0xc07a22), { under: 0xe0a860, wear: 0.15 });
  m.turn(look('rubber', 0x23262b, { under: 0x5c5e60, wear: 0.25 }), [0, 0.028, 0], [[0, 0], [0.026, 0.001], [0.029, 0.005], [0.028, 0.035], [0.023, 0.045], [0.022, 0.07], [0.012, 0.085], [0.01, 0.12], [0, 0.121]], 12);
  for (let i = 0; i < 6; i++) { const a = (i * TURN) / 6; m.box(rubber, [0.028 * Math.cos(a), 0.05, 0.028 * Math.sin(a)], [0.008, 0.032, 0.005], [0, -a, 0], 0.001); }
  for (const s of sides) m.box(brass, [s * 0.0065, 0.014, 0.002], [0.0016, 0.03, 0.0065], [0, 0, 0], 0); m.rod(brass, [0, 0, -0.01], [0, 0.03, -0.01], 0.005, 0.005, 6);
  pipe(m, cord, [[0, 0.13, 0], [0.008, 0.19, 0.01], [0.002, 0.26, 0.03], [-0.004, 0.33, 0.03]], 0.014, 8); m.rod(look('plastic', 0x2f5a8a), [0.0085, 0.198, 0.012], [0.0085, 0.222, 0.018], 0.017, 0.017, 8);
};

/** 1.72 m of railway oak across a door. It lies in two hooks and has been taken out every evening. Its back is at z = 0. */
const doorBar: Draw = (m) => {
  const wood = look('wood', (x, y, z) => { const n = Math.sin(y * 90 + Math.sin(x * 5) * 3) * Math.sin(z * 70 + x * 2); return n > 0.55 ? 0x54402d : n < -0.6 ? 0x7e644a : 0x6a5240; }, { under: 0xb08f68, wear: (x) => Math.max(near([0.36, 0.05, -0.05], 0.22, 0.9)(x, 0.05, -0.05), near([-0.36, 0.05, -0.05], 0.22, 0.9)(x, 0.05, -0.05)) });
  m.box(wood, [0, 0, -0.055], [1.72, 0.14, 0.09], [0, 0, 0], 0.012);
  for (const s of sides) { m.box(iron, [s * 0.83, 0, -0.055], [0.045, 0.15, 0.1], [0, 0, 0], 0.004); for (const y of sides) m.ball(iron, [s * 0.83, y * 0.042, -0.106], [0.02, 0.02, 0.012], [0, 0, 0], 7, 4); }
  // Two splits that run with the grain, and chalk: how many are inside, counted and corrected.
  for (const [x, y, l] of [[-0.5, 0.018, 0.34], [0.52, -0.03, 0.22]]) m.box(look('wood', 0x2a2018), [x, y, -0.1003], [l, 0.004, 0.0008], [0, 0, 0.02], 0);
  const chalk = look('paper', 0xd9d6cc, { edge: 0 }), write = (p: readonly P2[], x: number) => m.at([x, 0, -0.1006], [0, Math.PI, 0], () => m.stroke(chalk, p, 0.007, 0.0004, 8));
  write([[0.02, 0.035], [-0.02, -0.008]], 0.07); write([[-0.021, -0.008], [0.032, -0.008]], 0.07); write([[0.014, 0.018], [0.014, -0.036]], 0.07); m.at([0.005, 0, -0.1006], [0, Math.PI, 0], () => m.stroke(chalk, [[0, 0.034], [0.017, 0.02], [0.021, 0], [0.015, -0.022], [0, -0.034], [-0.016, -0.02], [-0.021, 0], [-0.015, 0.022], [0.002, 0.034]], 0.007, 0.0004, 16)); write([[-0.04, -0.005], [0.04, 0.012]], 0.22); for (let i = 0; i < 4; i++) write([[0, 0.03], [0.003, -0.03]], 0.195 + i * 0.016);
};
// What the army built out of the pews of the First United Methodist Church next door, in one night. Front and back are the same, the front is towards +z. Foot in the middle at y = 0.
const pewWood = (i: number): Look => look('wood', (x, y, z) => { const n = Math.sin(y * 70 + Math.sin(x * 3 + i) * 4) * Math.sin(x * 3.1 + i * 2); return n > 0.55 ? 0x3c2415 : n < -0.55 ? 0x6e4529 : 0x54331d; }, { under: 0xa67c50, wear: 0.16 });
/** The back of one pew, `wide` long and `high`, with its panels and the rail one holds on to in front. */
function pewBack(m: Make, at: Vec3, wide: number, high: number, tilt: number, i: number): void {
  const l = pewWood(i), d = pewWood(i + 5);
  m.at(at, [0, 0, tilt], () => {
    m.box(d, [0, high / 2, 0], [wide + 0.02, high + 0.02, 0.026], [0, 0, 0], 0.003); m.box(l, [0, high - 0.04, 0], [wide, 0.07, 0.066], [0, 0, 0], 0.014); m.box(l, [0, 0.045, 0], [wide, 0.075, 0.05], [0, 0, 0], 0.006);
    const n = Math.max(2, Math.round(wide / 0.48)); for (let k = 0; k <= n; k++) m.box(l, [(k / n - 0.5) * (wide - 0.07), high / 2, 0], [0.065, high - 0.15, 0.046], [0, 0, 0], 0.005);
  });
}
function pews(m: Make, wide: number, high: number, seed: number): void {
  const n = Math.round(high / 0.56), h = high / n;
  for (let k = 0; k < n; k++) pewBack(m, [0, k * h, 0], wide, h, k ? 0.006 * w(k + seed) : 0, k * 3 + seed);
  // Two planks upright on either side hold them together, with nails nobody has hammered in all the way.
  const plank = look('wood', (x, y, z) => (noise(x * 4, y * 0.7, z * 4) > 0.8 ? 0x6b5234 : 0x9a7a50), { under: 0xc4a274, wear: 0.1 });
  for (const s of sides) for (const z of sides) { const x = s * (wide / 2 - 0.2); m.box(plank, [x, high / 2, z * 0.047], [0.13, high - 0.03, 0.026], [0, 0, 0.006 * w(seed + s + z)], 0.003); for (let k = 0; k < n; k++) for (const u of sides) m.rod(iron, [x + u * 0.035, (k + 0.5) * h + u * 0.05, z * 0.058], [x + u * 0.035, (k + 0.5) * h + u * 0.05, z * 0.067], 0.011, 0.011, 6); }
}
/** The door in it, 1.2 m: pew seats upright on two rails, strap hinges at -x, and a rope to pull. */
const pewDoor: Draw = (m) => {
  for (let i = 0; i < 5; i++) m.box(pewWood(i * 2 + 1), [-0.472 + i * 0.236, 1.13, 0], [0.23, 2.24 - 0.014 * Math.abs(w(i)), 0.042], [0, 0, 0], 0.006);
  for (const y of [0.34, 1.92]) { m.box(oak, [0, y, -0.033], [1.1, 0.15, 0.028], [0, 0, 0], 0.005); m.box(iron, [-0.2, y, 0.025], [0.76, 0.05, 0.008], [0, 0, 0], 0.002); for (let i = 0; i < 4; i++) m.ball(iron, [-0.5 + i * 0.2, y, 0.03], [0.022, 0.022, 0.012], [0, 0, 0], 7, 4); }
  m.tube(rope, [[0.45, 1.16, 0.022], [0.46, 1.1, 0.05], [0.455, 0.98, 0.052], [0.45, 0.92, 0.022]], 0.02, 6, 12, false);
};
const pewBoards: Draw = (m) => { for (let i = 0; i < 6; i++) m.box(pewWood(i), [0.02 * w(i), 0.21 + i * 0.412, 0.03 * (i % 2 ? 1 : -0.4)], [1.74, 0.36, 0.035], [0, 0, i ? 0.016 * w(i + 2) : 0], 0.005); for (const s of sides) m.box(oak, [s * 0.74, 1.24, -0.034], [0.12, 2.44, 0.03], [0, 0, 0], 0.004); };
const barHook: Draw = (m) => {
  m.box(iron, [0, -0.02, -0.004], [0.06, 0.32, 0.008], [0, 0, 0], 0.002); for (const y of [0.1, 0.06, -0.14]) m.ball(iron, [0.012 * Math.sign(y - 0.07), y, -0.008], [0.024, 0.024, 0.014], [0, 0, 0], 8, 4);
  // Bent out of one flat bar: under the oak and up in front of it, its tip hammered outwards.
  m.sheet(look('metal', (x, y) => (noise(x * 5, y * 5, 0) > 0.6 ? 0x5a4436 : 0x3b3c3e), { rough: 0.6, under: 0xa8aaaa, wear: (x, y, z) => (z < -0.07 ? 0.7 : 0.15) }), 12, 12, (u, v) => {
    const path: P2[] = [[-0.006, -0.12], [-0.03, -0.092], [-0.06, -0.083], [-0.095, -0.084], [-0.115, -0.07], [-0.12, -0.03], [-0.119, 0.01], [-0.135, 0.045]], k = v * (path.length - 1), i = Math.min(path.length - 2, Math.floor(k)), t = k - i;
    const z = mix(path[i][0], path[i + 1][0], t), y = mix(path[i][1], path[i + 1][1], t), dz = path[i + 1][0] - path[i][0], dy = path[i + 1][1] - path[i][1], l = Math.hypot(dz, dy), a = u * TURN, x = 0.024 * Math.sign(Math.cos(a)) * Math.min(1, Math.abs(Math.cos(a)) * 1.7), h = 0.0045 * Math.sign(Math.sin(a)) * Math.min(1, Math.abs(Math.sin(a)) * 1.7);
    return [x, y - (dz / l) * h, z + (dy / l) * h];
  }, 'u');
};

/** Ends a chain so that one blow lets it go: a jaw on a hinge, and a ring that holds it shut. Origin where it hangs, the plate on the ground under it. */
const slipHook: Draw = (m) => {
  m.box(iron, [0, 0.008, 0], [0.26, 0.016, 0.2], [0, 0.1, 0], 0.004); for (const x of sides) for (const z of sides) nut(m, [x * 0.1 + z * 0.008, 0.015, z * 0.07 - x * 0.008], [0, x + z, 0], 0.024);
  m.tube(iron, [[-0.05, 0.01, 0], [-0.05, 0.07, 0], [0, 0.105, 0], [0.05, 0.07, 0], [0.05, 0.01, 0]], 0.02, 7, 12);
  for (const s of sides) m.box(steel, [s * 0.014, 0.16, 0], [0.01, 0.15, 0.036], [0, 0, 0], 0.004); m.rod(steel, [-0.024, 0.1, 0], [0.024, 0.1, 0], 0.018, 0.018, 8); m.rod(brass, [-0.026, 0.215, 0], [0.026, 0.215, 0], 0.014, 0.014, 8);
  // The jaw goes over the last link and comes back down beside the shank; the ring sits on its tip.
  m.tube(look('metal', 0x9a9ea0, { under: 0xd4d8da, wear: near([0, 0.3, -0.05], 0.12, 0.8) }), [[0, 0.212, 0], [0, 0.27, 0.012], [0, 0.325, -0.012], [0, 0.325, -0.05], [0, 0.27, -0.062], [0, 0.2, -0.05], [0, 0.14, -0.04]], (t) => mix(0.022, 0.013, t), 7, 16);
  m.tube(paint(0xb0322a, 0.45), Array.from({ length: 8 }, (_, i): Vec3 => { const a = (i * TURN) / 8; return [0.034 * Math.cos(a), 0.17 + 0.012 * Math.sin(a), -0.02 + 0.042 * Math.sin(a)]; }), 0.009, 5, 14, true);
  links(m, iron, [0, 0.285, -0.026], [0, 0.415, -0.026], 3, 0.013, 0.05);
  m.box(look('paper', (x, y) => (Math.abs(y) < 0.022 && Math.sin(x * 260) > 0.2 ? 0x8a2a20 : 0xd9d0b8)), [0.052, 0.135, 0.022], [0.06, 0.075, 0.0015], [0.1, 0.3, -0.12], 0); m.tube(rope, [[0.03, 0.17, 0.004], [0.045, 0.182, 0.012], [0.052, 0.168, 0.02]], 0.003, 4, 6);
};

// ---- 9. A mast of three legs with its struts, ropes at 2.3 m, a whip, and the cable taped down one leg
const galvanised = look('metal', (x, y, z) => (noise(x, y * 0.8, z) > 0.5 ? 0x8f9696 : noise(x, y * 2, z) < -0.8 ? 0x7c6a58 : 0xa4abab), { rough: 0.5, under: 0xc8cece, wear: 0.1 });
const latticeMast: Draw = (m) => {
  const R = 0.165, H = 2.44, leg = (i: number, y: number): Vec3 => { const a = (i * TURN) / 3 + 0.5236; return [R * Math.cos(a), y, R * Math.sin(a)]; }, orange = paint(0xc05a28, near([0, 1.1, 0], 0.5, 0.5));
  for (let i = 0; i < 3; i++) {
    // Red and white in thirds, as the rules want it, and bright where hands have pushed it up before.
    for (const [a, b, l] of [[0.03, 0.84, orange], [0.84, 1.64, paint(0xd6d2c4, near([0, 0.2, 0], 0.6, 0.5))], [1.64, H, orange]] as const) m.rod(l, leg(i, a), leg(i, b), 0.032, 0.032, 6);
    for (let k = 0; k < 6; k++) { const y = 0.08 + k * 0.39, up = k % 2 === 0; m.rod(galvanised, leg(i, up ? y : y + 0.38), leg(i + 1, up ? y + 0.38 : y), 0.01, 0.01, 4); m.rod(galvanised, leg(i, y), leg(i + 1, y), 0.01, 0.01, 4); }
    m.rod(galvanised, leg(i, H - 0.02), leg(i + 1, H - 0.02), 0.012, 0.012, 4); m.rod(galvanised, leg(i, 0.05), [0, 0.05, 0], 0.03, 0.03, 5);
    // The collar for the ropes.
    const e = leg(i, 2.3); m.rod(iron, e, [0, 2.3, 0], 0.014, 0.014, 5); m.box(iron, [e[0] * 1.18, 2.3, e[2] * 1.18], [0.05, 0.05, 0.008], [0, -((i * TURN) / 3 + 0.5236), 0], 0.002); m.tube(steel, [0, 1, 2, 3, 4, 5].map((k): Vec3 => { const a = (k * TURN) / 6, r = 1.36 + 0.13 * Math.cos(a); return [e[0] * r, 2.3 + 0.022 * Math.sin(a), e[2] * r]; }), 0.006, 4, 9, true);
  }
  m.rod(iron, [-0.09, 0.05, 0], [0.09, 0.05, 0], 0.045, 0.045, 8);
  m.rod(galvanised, [0, 2.28, 0], [0, 2.66, 0], 0.036, 0.034, 8); m.turn(tar, [0, 2.64, 0], [[0.01, 0], [0.032, 0.001], [0.034, 0.01], [0.022, 0.07], [0.008, 0.1], [0, 0.102]], 10); m.rod(steel, [0, 2.72, 0], [0.015, 3.52, 0.01], 0.007, 0.0035, 5); m.ball(brass, [0.015, 3.52, 0.01], [0.012, 0.012, 0.012], [0, 0, 0], 6, 4);
  // A lamp for the pilots, and the coax with its turns of tape.
  m.rod(steel, [0, 2.42, 0], [0.1, 2.46, 0], 0.014, 0.014, 5); m.turn(look('glass', 0x8a1c14, { rough: 0.2, glow: 20 }), [0.1, 2.46, 0], [[0.026, 0], [0.032, 0.012], [0.03, 0.045], [0.016, 0.062], [0, 0.066]], 10); m.turn(tar, [0.1, 2.446, 0], [[0, 0], [0.03, 0.001], [0.032, 0.014]], 10);
  const c = (y: number, k = 1.13): Vec3 => { const e = leg(0, y); return [e[0] * k, y, e[2] * k]; }; pipe(m, tar, [[0.02, 2.62, 0.01], [0.07, 2.54, 0.05], c(2.2), c(1.6, 1.15), c(1), c(0.4, 1.15), [0.24, 0.16, 0.16], [0.42, 0.02, 0.3]], 0.011, 26); for (const y of [2.1, 1.55, 1, 0.45]) { const e = c(y, 1.03); m.rod(look('plastic', 0x15161a), [e[0], y - 0.015, e[2]], [e[0], y + 0.018, e[2]], 0.052, 0.052, 7); }
};
const mastFoot: Draw = (m) => {
  m.box(galvanised, [0, 0.006, 0], [0.46, 0.012, 0.36], [0, 0, 0], 0.003); for (const s of sides) { m.box(galvanised, [s * 0.112, 0.045, 0], [0.012, 0.085, 0.1], [0, 0, 0], 0.003); m.box(galvanised, [s * 0.112, 0.02, 0.09], [0.012, 0.03, 0.1], [0, 0, 0], 0.002); }
  m.rod(steel, [-0.15, 0.05, 0], [0.145, 0.05, 0], 0.02, 0.02, 7); nut(m, [0.12, 0.05, 0], [0, 0, -HALF], 0.034); m.rod(steel, [-0.153, 0.05, 0], [-0.138, 0.05, 0], 0.036, 0.036, 6);
  for (const x of sides) for (const z of sides) { nut(m, [x * 0.19, 0.011, z * 0.14], [0, x * 2 + z, 0], 0.028); }
  // Sand, because the roof has never let a bolt hold.
  for (const [x, z, a] of [[-0.24, 0.16, 0.5], [0.23, 0.17, -0.4], [0.02, -0.2, 0.06]]) { m.ball(look('cloth', (u, y, v) => (Math.abs(u - 0.14) < 0.012 ? 0x4a5a3a : noise(u, y, v) > 0.6 ? 0x8a7a58 : 0x9c8c68), { edge: 0 }), [x, 0.066, z], [0.42, 0.13, 0.25], [0, a, 0], 12, 7, (u, y, v) => (y < -0.55 ? 0.93 : 1.02 + 0.05 * Math.sin(u * 7 + v * 4))); }
};
/** What is dug out of the store of the corps, on a crate, with a car battery beside it. The front looks towards -z. */
const olive = paint(0x4a5238, near([0, 0.74, -0.22], 0.2, 0.55));
const radioPost: Draw = (m) => {
  const board = (seed: number): Look => look('wood', (x, y, z) => (noise(x * 0.5 + seed, y * 4 + seed, z * 0.5) > 0.35 ? 0x8a7450 : 0xa08a62), { under: 0xc8b48c, wear: 0.15 });
  for (let i = 0; i < 4; i++) for (const s of sides) m.box(board(i), [0, 0.075 + i * 0.147, s * 0.27], [0.86, 0.14, 0.018], [0, 0, 0.004 * w(i + s)], 0.003); for (let i = 0; i < 4; i++) for (const s of sides) m.box(board(i + 5), [s * 0.42, 0.075 + i * 0.147, 0], [0.018, 0.14, 0.52], [0, 0, 0], 0.003);
  for (const x of sides) for (const z of sides) m.box(board(9), [x * 0.385, 0.3, z * 0.288], [0.07, 0.59, 0.018], [0, 0, 0], 0.003); for (let i = 0; i < 5; i++) m.box(board(i + 12), [0, 0.594, -0.236 + i * 0.118], [0.88, 0.02, 0.112], [0, 0.004 * w(i), 0], 0.003);
  // Stencilled arrows for the side that is up. It stands on another.
  m.at([-0.05, 0.3, -0.2795], [0, Math.PI, 0], () => { for (const x of sides) { m.flat(look('scenic', 0x2a2a26, { edge: 0 }), [[x * 0.09 - 0.05, 0.02], [x * 0.09, -0.06], [x * 0.09 + 0.05, 0.02]], 0); m.flat(look('scenic', 0x2a2a26, { edge: 0 }), [[x * 0.09 - 0.018, 0.02], [x * 0.09 + 0.018, 0.02], [x * 0.09 + 0.018, 0.1], [x * 0.09 - 0.018, 0.1]], 0); } });
  m.at([-0.04, 0.606, 0], [0, 0, 0], () => {
    m.box(olive, [0, 0.062, 0.02], [0.29, 0.115, 0.34], [0, 0, 0], 0.012); m.box(look('metal', 0x3c4430, { under: 0x9a9c8c, wear: 0.2 }), [0, 0.062, -0.153], [0.276, 0.102, 0.012], [0, 0, 0], 0.003);
    for (const x of sides) m.at([x * 0.118, 0.062, -0.17], [HALF, 0, 0], () => m.tube(olive, [[0, -0.012, 0.045], [0, 0.03, 0.045], [0, 0.036, 0], [0, 0.03, -0.045], [0, -0.012, -0.045]], 0.01, 5, 10));
    // Band, two for the frequency with a window over each, volume; the plugs under them; a lid for the light.
    for (const [x, y, r] of [[-0.075, 0.04, 0.017], [-0.02, 0.04, 0.02], [0.035, 0.04, 0.02], [0.085, 0.045, 0.014]]) { m.turn(tar, [x, y, -0.157], [[r * 1.15, 0], [r * 1.15, 0.004], [r, 0.006], [r * 0.92, 0.022], [0, 0.024]], 11, [-HALF, 0, 0]); m.box(look('plastic', 0xe8e4d4), [x + r * 0.35, y + r * 0.35, -0.1815], [0.003, r * 0.8, 0.001], [0, 0, 0.8], 0); }
    for (const x of [-0.02, 0.035]) { m.box(steel, [x, 0.086, -0.159], [0.042, 0.02, 0.006], [0, 0, 0], 0.002); m.box(look('paper', (u) => (Math.sin(u * 420) > 0.1 ? 0xf0ead2 : 0x20221c), { glow: 14 }), [x, 0.086, -0.1624], [0.03, 0.012, 0.0012], [0, 0, 0], 0); }
    for (const x of [-0.105, 0.105]) m.turn(steel, [x, 0.088, -0.157], [[0.011, 0], [0.011, 0.012], [0.008, 0.013], [0, 0.009]], 9, [-HALF, 0, 0]);
    m.turn(tar, [-0.115, 0.118, -0.09], [[0.016, 0], [0.016, 0.015], [0.009, 0.05], [0.004, 0.08], [0, 0.081]], 9); m.rod(look('metal', 0x5a6048, { under: 0xa8a890 }), [-0.115, 0.19, -0.09], [-0.18, 1.02, -0.02], 0.011, 0.004, 5);
    // The wires for the car battery come out behind, twisted, and the last two metres of coax that nobody has cut.
    for (const s of sides) pipe(m, look('rubber', s > 0 ? 0xa82a20 : 0x1c1d1f), [[0.05 + s * 0.02, 0.06, 0.19], [0.18 + s * 0.012, 0.03, 0.24], [0.36, 0.012 + s * 0.006, 0.2 + s * 0.02], [0.5, -0.03, 0.12 + s * 0.03], [0.55, -0.24, 0.05 + s * 0.08], [0.6 + s * 0.012, -0.385, 0.02 + s * 0.085]], 0.007, 18);
    m.tube(tar, Array.from({ length: 13 }, (_, i): Vec3 => [0.28 + 0.075 * Math.cos(i * 1.57), 0.003 + i * 0.0035, 0.1 + 0.075 * Math.sin(i * 1.57)]), 0.009, 5, 36);
  });
  // The battery: posts, plugs, a strap to carry it, acid that has eaten the paint of the floor.
  m.at([0.56, 0, 0.02], [0, 0.05, 0], () => {
    m.box(look('plastic', 0x23272c, { under: 0x6a6c6e, wear: 0.2 }), [0, 0.09, 0], [0.18, 0.18, 0.25], [0, 0, 0], 0.008); m.box(look('plastic', 0x33383e), [0, 0.187, 0], [0.186, 0.022, 0.256], [0, 0, 0], 0.006);
    for (const s of sides) { m.rod(look('metal', 0x7a7d80, { rough: 0.7 }), [0, 0.195, s * 0.085], [0, 0.222, s * 0.085], 0.02, 0.017, 9); for (const k of sides) m.box(look('metal', s > 0 ? 0xa84a30 : 0x6a6c6e, { under: 0xd0b8a0, wear: 0.3 }), [0.012 * k, 0.222, s * 0.085 + 0.012], [0.006, 0.026, 0.075], [0, 0.14 * k, 0], 0.002); }
    for (let i = 0; i < 3; i++) m.turn(tar, [-0.05, 0.197, -0.06 + i * 0.06], [[0.013, 0], [0.013, 0.006], [0, 0.007]], 8); m.box(look('paper', (x, y) => (y > 0.02 ? 0xc8a02a : 0xd9d5c8)), [-0.0912, 0.09, 0], [0.001, 0.09, 0.16], [0, 0, 0], 0);
  });
};
const radioHandset: Draw = (m) => {
  const shell = look('rubber', 0x24282a, { under: 0x5c625c, wear: near([0, 0.03, 0], 0.07, 0.5) });
  m.tube(shell, [[-0.085, 0.014, 0], [-0.05, 0.036, 0], [0, 0.041, 0], [0.05, 0.036, 0], [0.085, 0.014, 0]], (t) => 0.03 + 0.012 * Math.abs(t - 0.5) * 2, 8, 12);
  for (const s of sides) { m.turn(shell, [s * 0.09, 0, 0], [[0, -0.008], [0.022, -0.007], [0.027, 0], [0.027, 0.018], [0.018, 0.03], [0, 0.032]], 12); for (let i = 0; i < 5; i++) m.disc(look('plastic', 0x070707), [s * 0.09 + (i ? 0.011 * Math.cos(i * HALF) : 0), -0.0084, i ? 0.011 * Math.sin(i * HALF) : 0], 0.003, 5, [Math.PI, 0, 0]); }
  m.box(look('rubber', 0x5a5f56, { under: 0x9a9c90, wear: 0.5 }), [0, 0.036, -0.019], [0.05, 0.014, 0.008], [0, 0, 0], 0.003); m.box(brass, [0.055, 0.05, 0], [0.014, 0.003, 0.02], [0, 0, -0.4], 0.001);
  m.tube(rubber, Array.from({ length: 38 }, (_, i): Vec3 => { const t = i / 37, a = i * 1.57; return [0.1 + 0.2 * t + 0.011 * Math.cos(a), 0.004 + 0.011 * (1 + Math.sin(a)), 0.02 + 0.12 * Math.sin(t * 2.6)]; }), 0.005, 4, 111);
};
/** 36 inches of three-quarter hexagon. Lies along z, the goose neck at -z, its middle at the origin. */
const wreckingBar: Draw = (m) => {
  const blue = look('metal', (x, y, z) => (noise(x * 2, y * 2, z * 1.4) > 0.55 ? 0x6b4a36 : 0x2f4668), { rough: 0.5, under: 0xa4a8aa, wear: near([0, 0, 0.12], 0.3, 0.75) }), bare = look('metal', 0x7e8284, { under: 0xc4c8ca, wear: 0.5 });
  m.tube(blue, [[0, 0, 0.36], [0, 0, 0], [0, 0, -0.3], [0, 0.006, -0.36], [0, 0.036, -0.412], [0, 0.082, -0.426], [0, 0.118, -0.402]], 0.0205, 6, 26);
  // Its claw, split for the nail, and the other end: drawn out flat and bent a little.
  for (const s of sides) { m.rod(bare, [s * 0.006, 0.11, -0.407], [s * 0.013, 0.142, -0.374], 0.018, 0.015, 6); m.rod(bare, [s * 0.0125, 0.14, -0.376], [s * 0.016, 0.158, -0.342], 0.0145, 0.005, 6); }
  m.sheet(bare, 8, 5, (u, t) => { const a = -u * TURN, k = Math.min(1, Math.abs(Math.cos(a)) * 1.3) * Math.sign(Math.cos(a)); return [mix(0.0102, 0.021, t) * k, 0.016 * t * t + mix(0.0102, 0.0014, t) * Math.sin(a), 0.352 + 0.105 * t]; }, 'u');
  m.box(bare, [0, 0.0161, 0.4555], [0.041, 0.003, 0.006], [0, 0, 0], 0.001);
  // It is his. A ring of yellow tape says so.
  m.rod(look('plastic', 0xc8a02a, { under: 0x7a6a3a, wear: 0.4 }), [0, 0, 0.2], [0, 0, 0.225], 0.0235, 0.0235, 6);
};
/** Fourteen inches. The hand is at the origin, the jaws at -z. */
const pipeWrench: Draw = (m) => {
  const red = paint(0xa83224, near([0, 0, 0.03], 0.09, 0.8));
  m.at([0, 0, 0.09], [0, 0, HALF], () => m.at([0, 0, 0], [HALF, 0, 0], () => m.board(red, [[-0.01, 0], [0.012, -0.004], [0.016, -0.1], [0.022, -0.2], [0.03, -0.235], [0.026, -0.29], [-0.014, -0.29], [-0.018, -0.235], [-0.012, -0.2], [-0.014, -0.1]], 0.018, { round: 0.004 })));
  m.at([0.009, 0, 0], [0, 0, 0], () => { m.box(steel, [0, 0.026, -0.17], [0.016, 0.03, 0.02], [0, 0, 0], 0.002); m.rod(steel, [0, 0.002, -0.165], [0, 0.002, -0.186], 0.036, 0.036, 9); m.box(steel, [0, 0.002, -0.24], [0.02, 0.02, 0.17], [0, 0, 0], 0.002); m.box(steel, [0, 0.03, -0.315], [0.02, 0.075, 0.022], [0, 0, 0], 0.004); for (let i = 0; i < 6; i++) m.box(iron, [0, 0.036 + i * 0.005, -0.3035], [0.016, 0.002, 0.003], [0, 0, 0], 0); });
};

// ---- 5. The box of tin has a floor in one corner, of iron bars, and her foot is through it
const drowned = look('metal', (x, y, z) => { const n = noise(x * 2.5, y * 2.5, z * 2.5); return n > 0.5 ? 0x4a5a3c : n < -0.4 ? 0x3a302a : 0x6a4632; }, { rough: 0.9, under: 0x8a6448, wear: 0.15 });
const grateFrame: Draw = (m) => {
  for (const s of sides) { m.box(drowned, [s * 0.485, -0.02, 0], [0.05, 0.006, 1.02], [0, 0, 0], 0.002); m.box(drowned, [s * 0.507, 0.005, 0], [0.006, 0.055, 1.02], [0, 0, 0], 0.002); m.box(drowned, [0, -0.02, s * 0.485], [1.02, 0.006, 0.05], [0, 0, 0], 0.002); m.box(drowned, [0, 0.005, s * 0.507], [1.02, 0.055, 0.006], [0, 0, 0], 0.002); }
  // Hung from the roof of the box, two lugs for the hinge, weed that has found the edge.
  for (const x of sides) for (const z of sides) m.rod(drowned, [x * 0.5, 0, z * 0.5], [x * 0.5, 1.42, z * 0.5], 0.018, 0.018, 5);
  for (const s of sides) m.box(drowned, [s * 0.33, 0.012, 0.488], [0.05, 0.03, 0.045], [0, 0, 0], 0.004);
  for (let i = 0; i < 9; i++) { const x = -0.45 + i * 0.112, l = 0.14 + 0.1 * Math.abs(w(i)); m.sheet(look('cloth', i % 2 ? 0x3f5a30 : 0x2e4628, { edge: 0 }), 2, 4, (u, t) => [x + (u - 0.5) * 0.02 * (1 - t * 0.7) + 0.02 * Math.sin(t * 4 + i), -0.018 - l * t, -0.506 + 0.012 * t * Math.sin(t * 5 + i) - 0.004 * u]); }
};
/** Its hinge at the origin, it reaches 0.92 m towards -z. Hanging: `pitch` -1.35. */
const grateLeaf: Draw = (m) => {
  for (const s of sides) m.box(drowned, [s * 0.44, 0, -0.46], [0.03, 0.028, 0.92], [0, 0, 0], 0.004); for (const z of [-0.012, -0.908]) m.box(drowned, [0, 0, z], [0.9, 0.028, 0.03], [0, 0, 0], 0.004);
  // Eleven bars, and two of them have been bent apart by somebody who had more time.
  for (let i = 0; i < 11; i++) { const x = -0.37 + i * 0.074, b = i === 5 ? -0.03 : i === 6 ? 0.034 : 0.004 * w(i); m.tube(i === 5 || i === 6 ? look('metal', 0x6a4632, { rough: 0.8, under: 0xb0a090, wear: near([0, 0, -0.42], 0.2, 0.9) }) : drowned, [[x, 0, -0.01], [x + b * 0.4, 0, -0.26], [x + b, 0, -0.42], [x + b * 0.4, 0, -0.6], [x, 0, -0.91]], 0.015, 5, 8); }
  m.box(drowned, [0, -0.012, -0.68], [0.88, 0.012, 0.03], [0, 0, 0], 0.003); for (const s of sides) m.rod(drowned, [s * 0.29, 0.002, 0], [s * 0.37, 0.002, 0], 0.034, 0.034, 8);
};
/** The driver stands at its -z side. The lever is a thing of its own, its pivot 0.66 m up. */
const cream = paint(0xc9bd98, 0.18), maroon = paint(0x6e2a28, 0.2);
const skyLever: Draw = (m) => {
  m.turn(maroon, [0, 0, 0], [[0.17, 0], [0.17, 0.02], [0.13, 0.035], [0.075, 0.06], [0.055, 0.12], [0.05, 0.5], [0.07, 0.56], [0.075, 0.6], [0, 0.6]], 16); for (let i = 0; i < 4; i++) nut(m, [0.145 * Math.cos(i * HALF + 0.785), 0.022, 0.145 * Math.sin(i * HALF + 0.785)], [0, i, 0], 0.022);
  // Two cheeks with the quadrant between them: stop, slow, away. The notches are worn round.
  for (const s of sides) m.at([s * 0.036 + 0.005, 0, 0], [0, HALF, 0], () => m.board(cream, [[-0.055, 0.575], [0.055, 0.575], [0.06, 0.66], [0.145, 0.78], ...Array.from({ length: 7 }, (_, i): P2 => { const a = 0.69 + (i * 1.76) / 6; return [0.215 * Math.cos(a), 0.66 + 0.215 * Math.sin(a)]; }), [-0.145, 0.78], [-0.06, 0.66]], 0.01));
  for (let i = 0; i < 9; i++) { const a = 0.75 + (i * 1.64) / 8; m.box(steel, [0, 0.66 + 0.213 * Math.sin(a), 0.213 * Math.cos(a)], [0.076, 0.01, 0.01], [-a, 0, 0], 0.002); }
  m.rod(steel, [-0.058, 0.66, 0], [0.058, 0.66, 0], 0.022, 0.022, 9); for (const s of sides) nut(m, [s * 0.044, 0.66, 0], [0, 0, -s * HALF], 0.034, brass);
  // A plate, worn with polishing, a bell push, and the wire that goes down through the floor.
  m.box(brass, [0, 0.47, -0.056], [0.085, 0.1, 0.005], [0, 0, 0], 0.002); m.at([0, 0.47, -0.0592], [0, Math.PI, 0], () => { const ink = look('lacquer', 0x2a1c14, { edge: 0 }); m.stroke(ink, [[-0.028, 0.026], [0.024, 0.026]], 0.004, 0, 2); m.stroke(ink, [[0.014, 0.034], [0.026, 0.026], [0.014, 0.018]], 0.004, 0, 6); m.stroke(ink, [[-0.028, 0.002], [0.028, 0.002]], 0.0022, 0, 2); m.flat(ink, [[-0.014, -0.034], [0.014, -0.034], [0.014, -0.012], [-0.014, -0.012]], 0); });
  m.turn(brass, [0, 0.38, -0.05], [[0.026, 0], [0.028, 0.004], [0.018, 0.012]], 12, [-HALF, 0, 0]); m.ball(look('plastic', 0xd8d0b8, { under: 0x9a907a, wear: 0.4 }), [0, 0.38, -0.062], [0.026, 0.026, 0.014], [0, 0, 0], 9, 5);
  pipe(m, tar, [[0, 0.36, 0.04], [0, 0.3, 0.075], [0, 0.12, 0.085], [0, 0.02, 0.15]], 0.012, 8);
};
/** Its pivot at the origin, 0.52 m upwards. `pitch` -0.7 towards the driver, +0.7 away. */
const skyLeverArm: Draw = (m) => {
  m.turn(steel, [0.024, 0, 0], [[0, 0], [0.034, 0], [0.036, 0.004], [0.036, 0.044], [0.034, 0.048], [0, 0.048]], 12, [0, 0, HALF]); m.box(look('metal', 0x7e8284, { under: 0xc8ccce, wear: 0.4 }), [0, 0.2, 0], [0.012, 0.36, 0.03], [0, 0, 0], 0.003); m.rod(steel, [0, 0.36, 0], [0, 0.43, 0], 0.022, 0.018, 8);
  m.turn(look('wood', 0x3a2418, { rough: 0.4, under: 0xa07850, wear: near([0, 0.08, 0], 0.07, 0.8) }), [0, 0.4, 0], [[0.012, 0], [0.017, 0.012], [0.019, 0.05], [0.017, 0.085], [0.023, 0.108], [0.019, 0.128], [0, 0.134]], 12); m.turn(brass, [0, 0.392, 0], [[0.013, 0], [0.017, 0.003], [0.015, 0.012]], 10);
  // The catch one squeezes with the lever, and its rod down to the notches.
  m.tube(steel, [[0, 0.405, -0.012], [0, 0.42, -0.034], [0, 0.46, -0.04], [0, 0.5, -0.036]], 0.009, 5, 8); m.rod(steel, [0, 0.41, -0.021], [0, 0.22, -0.021], 0.007, 0.007, 5); m.box(steel, [0, 0.215, -0.012], [0.02, 0.03, 0.026], [0, 0, 0], 0.003);
};
/** Forged by the choir's smith: three feet, a crook, and the key of the boat in it. The hook is 1.29 m up and 0.19 m in front. */
const keyCrook: Draw = (m) => {
  for (let i = 0; i < 3; i++) { const a = (i * TURN) / 3 + 0.4, p = (r: number, y: number): Vec3 => [r * Math.cos(a), y, r * Math.sin(a)]; m.tube(iron, [p(0.006, 0.3), p(0.05, 0.21), p(0.14, 0.1), p(0.2, 0.02), p(0.235, 0.012), p(0.25, 0.04), p(0.232, 0.055)], (t) => mix(0.02, 0.01, t), 5, 13); }
  m.tube(look('metal', (x, y, z) => (noise(x * 3, y * 3, z * 3) > 0.6 ? 0x5a4436 : 0x3b3c3e), { rough: 0.6, under: 0xa8aaaa, wear: near([0, 1, 0], 0.3, 0.6) }), [[0, 0.24, 0], [0, 0.7, 0], [0, 1.2, 0.005], [0, 1.42, 0], [0, 1.52, -0.05], [0, 1.5, -0.14], [0, 1.39, -0.19], [0, 1.3, -0.196], [0, 1.284, -0.186], [0, 1.3, -0.172]], (t) => mix(0.021, 0.011, t), 7, 34);
  m.turn(iron, [0, 0.27, 0], [[0.012, 0], [0.026, 0.008], [0.026, 0.026], [0.012, 0.034]], 9);
  // Twisted square in the middle, wax that ran down from the candle on its shoulder.
  for (let i = 0; i < 9; i++) m.box(iron, [0, 0.62 + i * 0.024, 0.002], [0.027, 0.026, 0.027], [0, i * 0.35, 0], 0.002);
  m.turn(iron, [0, 1.1, 0.075], [[0, 0], [0.036, 0.004], [0.042, 0.016], [0.038, 0.016], [0, 0.008]], 11); m.tube(iron, [[0, 1.02, 0.003], [0, 1.03, 0.045], [0, 1.104, 0.075]], 0.01, 5, 6); const wax = look('plastic', 0xd9cfb0, { rough: 0.6, edge: 0 }); m.turn(wax, [0, 1.106, 0.075], [[0.014, 0], [0.013, 0.05], [0.009, 0.058], [0, 0.054]], 9); for (let i = 0; i < 4; i++) m.ball(wax, [0.03 * Math.cos(i * 2), 1.1 - 0.012 * i, 0.075 + 0.034 * Math.sin(i * 2)], [0.012, 0.05 + 0.01 * i, 0.012], [0, 0, 0], 6, 4);
};
/** Hangs from its ring at the origin: 0.29 m, with a float of cork, so that it can be let fall. */
const boatKey: Draw = (m) => {
  m.tube(steel, Array.from({ length: 8 }, (_, i): Vec3 => [0.017 * Math.sin((i * TURN) / 8), -0.012 + 0.017 * Math.cos((i * TURN) / 8), 0]), 0.0035, 5, 14, true); links(m, brass, [0.003, -0.027, 0], [0.006, -0.082, 0.002], 4, 0.003, 0.011);
  const cork = look('wood', (x, y, z) => (noise(x * 14, y * 14, z * 14) > 0.4 ? 0x7a5534 : 0xb08a58), { rough: 0.95, under: 0xd0b080 }); m.turn(cork, [0.007, -0.152, 0.002], [[0, 0], [0.016, 0.003], [0.026, 0.018], [0.028, 0.036], [0.024, 0.056], [0.012, 0.07], [0, 0.072]], 13); m.turn(look('lacquer', 0xa83226, { under: 0xb08a58, underMetal: 0, wear: 0.35 }), [0.007, -0.152, 0.002], [[0.0275, 0.024], [0.0288, 0.03], [0.0288, 0.042], [0.0275, 0.048]], 13);
  m.rod(steel, [0.007, -0.16, 0.002], [0.007, -0.146, 0.002], 0.004, 0.004, 5); links(m, brass, [0.007, -0.158, 0.002], [0.008, -0.18, 0.002], 2, 0.003, 0.011);
  m.at([0.008, -0.2, 0.002], [0, 0, 0], () => { m.tube(iron, Array.from({ length: 8 }, (_, i): Vec3 => [0.018 * Math.sin((i * TURN) / 8), 0.004 + 0.015 * Math.cos((i * TURN) / 8), 0]), 0.0062, 5, 14, true); m.rod(iron, [0, -0.012, 0], [0, -0.09, 0], 0.0085, 0.0075, 7); for (const y of [-0.016, -0.024]) m.rod(iron, [0, y - 0.002, 0], [0, y + 0.002, 0], 0.014, 0.014, 8); m.box(look('metal', 0x5a5c5e, { under: 0xb4b8ba, wear: 0.5 }), [0.0135, -0.076, 0], [0.022, 0.024, 0.004], [0, 0, 0], 0.001); m.box(iron, [0.0265, -0.081, 0], [0.006, 0.01, 0.004], [0, 0, 0], 0.001); });
  // The number of the boat on a brass tag.
  m.at([-0.012, -0.05, 0.004], [0, 0.3, 0.25], () => { m.rod(brass, [0, 0, -0.001], [0, 0, 0.001], 0.034, 0.034, 12); const cut = look('lacquer', 0x2a1c14, { edge: 0 }); m.stroke(cut, [[-0.005, 0.008], [0.005, 0.008], [-0.001, -0.009]], 0.0022, 0.0012, 6); }); m.rod(brass, [0.003, -0.029, 0.001], [-0.008, -0.036, 0.004], 0.003, 0.003, 4);
};

export const grips = {
  /** Her generator. Foot at the origin, it stands on two wheels at -x and two feet; the handles at +x: whoever drags it goes there. */
  generator: thing('stand', [1.134, 0.716, 0.74], generator),
  /** Behind the open cover of the starter: put it 0.262 m towards -x of the generator, 0.29 m up, looking the same way as the cord. Runs: `roll`. */
  coolingFan: thing('hand', [0.19, 0.19, 0.025], coolingFan),
  pullCord: thing('hand', [0.11, 0.033, 0.647], pullCord),
  heavyPlug: thing('hand', [0.064, 0.332, 0.067], heavyPlug),
  doorBar: thing('stand', [1.72, 0.15, 0.107], doorBar),
  barHook: thing('hand', [0.06, 0.32, 0.139], barHook),
  pewWall: thing('stand', [1.9, 4, 0.134], (m) => pews(m, 1.9, 4, 1)), pewWallB: thing('stand', [1.9, 4, 0.134], (m) => pews(m, 1.9, 4, 4)), pewWallShort: thing('stand', [1.2, 4, 0.134], (m) => pews(m, 1.2, 4, 7)),
  pewOver: thing('stand', [1.28, 3.99, 0.134], (m) => { pews(m, 1.2, 1.72, 2); /* The post and the lintel the door shuts against. */ m.box(oak, [0.625, -0.27, 0], [0.06, 3.98, 0.1], [0, 0, 0], 0.006); m.box(oak, [0, 0.01, -0.03], [1.2, 0.07, 0.05], [0, 0, 0], 0.005); }), pewDoor: thing('stand', [1.19, 2.26, 0.11], pewDoor), pewBoards: thing('stand', [1.78, 2.5, 0.1], pewBoards),
  slipHook: thing('hand', [0.278, 0.427, 0.224], slipHook),
  latticeMast: thing('stand', [0.64, 3.511, 0.553], latticeMast),
  mastFoot: thing('stand', [0.846, 0.132, 0.641], mastFoot),
  radioPost: thing('stand', [1.099, 1.626, 0.594], radioPost),
  radioHandset: thing('hand', [0.425, 0.065, 0.169], radioHandset),
  wreckingBar: thing('hand', [0.042, 0.172, 0.892], wreckingBar),
  pipeWrench: thing('hand', [0.045, 0.086, 0.416], pipeWrench),
  grateFrame: thing('stand', [1.02, 1.666, 1.032], grateFrame),
  grateLeaf: thing('stand', [0.91, 0.037, 0.94], grateLeaf),
  skyLever: thing('stand', [0.34, 0.878, 0.34], skyLever),
  skyLeverArm: thing('hand', [0.048, 0.57, 0.08], skyLeverArm),
  keyCrook: thing('stand', [0.437, 1.525, 0.405], keyCrook),
  boatKey: thing('hand', [0.066, 0.297, 0.057], boatKey),
};
