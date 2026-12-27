import type { Vec3 } from '../../../shared/types.ts';
import { blend, clamp, look, mix, near, sides, thing, w, type Draw, type P2 } from './make.ts';
import { strap } from './newyear.ts';

// Mission 1, the small situations of a house on the evening when the power goes: a pram without its child, the monitor that still
// listens to it, a machine that gives ice for nothing, a star on a pole, a fire between two parking lines, a lamp in the east lot.

const HALF = Math.PI / 2;
const noise = (x: number, y: number, z: number): number => Math.sin(x * 23 + y * 11) * Math.sin(z * 19 - x * 7) + 0.5 * Math.sin(y * 31 + z * 37);
const steel = look('metal', 0x8b8f90, { under: 0xc2c6c8, wear: 0.15 }), dark = look('metal', 0x35383b, { rough: 0.55, under: 0x8a8d8a, wear: 0.2 }), brass = look('metal', 0xa9853f, { under: 0xd4b56c, wear: 0.2 });
const black = look('plastic', 0x232529, { under: 0x5f6165, wear: 0.12 }), tyre = look('rubber', (_x, y) => blend(0x2a2b2d, 0x7a7263, 0.6 * clamp(1 - y * 22)), { under: 0x66645e, wear: 0.15 });
const bark = look('wood', (x, y, z) => (noise(x * 5, y * 2, z * 5) > 0.3 ? 0x4b3a2a : 0x634d37), { under: 0xa98a60, wear: 0.12 });

/** The five bars stand in five slots of the case: 0.04 apart, 0.79 over the floor when the monitor stands on a chair. */
const bar = (c: number): Draw => (m) => { m.box(look('plastic', c, { glow: 24, edge: 0 }), [0, 0, 0], [0.018, 0.034, 0.004], [0, 0, 0], 0.001); m.box(look('plastic', blend(c, 0xffffff, 0.55), { glow: 30, edge: 0 }), [0, 0, -0.0022], [0.007, 0.022, 0.001], [0, 0, 0], 0); };

export const quiet = {
  /** A pram, its hood half up, nobody in it: a blanket thrown back, a cloth rabbit, the small unit that listens. Head and hood at -z, handle at +z. */
  pram: thing('stand', [0.556, 1.09, 1.032], (m) => {
    const cloth = look('cloth', (x, y, z) => blend(noise(x * 0.9, y * 0.9, z * 0.9) > 0.4 ? 0x35495c : 0x40566b, 0x9aa0a0, 0.3 * clamp((0.5 - y) * 5)), { rough: 0.8, under: 0x8fa3b3, wear: near([0, 0.8, 0.36], 0.25, 0.35) }), lining = look('cloth', (x, _y, z) => (Math.sin(x * 90) > 0.8 || Math.sin(z * 90) > 0.8 ? 0xb9a27e : 0xd8cfba), { edge: 0 });
    // The tub: an oval that narrows downwards, with a rim.
    const oval = (u: number, r: number, y: number, flip = 1): Vec3 => { const a = -u * Math.PI * 2 * flip, c = Math.cos(a), s = Math.sin(a); return [0.215 * r * Math.sign(c) * Math.abs(c) ** 0.72, y, 0.4 * r * Math.sign(s) * Math.abs(s) ** 0.72]; };
    m.sheet(cloth, 22, 4, (u, t) => oval(u, [0.72, 0.86, 0.94, 0.99, 1.01][Math.round(t * 4)], [0.5, 0.53, 0.62, 0.72, 0.765][Math.round(t * 4)]), 'u'); m.sheet(cloth, 22, 1, (u, t) => oval(u, 0.72 * t, 0.5), 'u');
    m.sheet(lining, 20, 2, (u, t) => oval(u, mix(0.965, 0.84, t), mix(0.765, 0.6, t), -1), 'u'); m.sheet(lining, 20, 3, (u, t) => { const p = oval(u, 0.85 * (1 - t), 0.6); return [p[0], 0.6 + 0.018 * Math.sin(p[0] * 20 + 1) * Math.cos(p[2] * 9) + 0.01, p[2]]; }, 'u'); m.tube(look('leather', 0x5a3d28, { under: 0xa9835a, wear: 0.3 }), Array.from({ length: 16 }, (_, i) => oval(i / 16, 0.99, 0.768)), 0.014, 5, 22, true);
    // The hood, three ribs of it, a third folded down.
    const arch = (f: number, t: number, k = 1): Vec3 => { const a = t * Math.PI, ang = mix(0.12, 1.22, f), r = (0.33 + 0.012 * Math.sin(f * Math.PI * 3) ** 2) * k, up = Math.sin(a) ** 0.8; return [0.222 * k * Math.cos(a), 0.775 + r * up * Math.sin(ang), -0.06 - r * up * Math.cos(ang)]; };
    m.sheet(cloth, 7, 12, (u, t) => arch(1 - u, 1 - t)); m.sheet(lining, 7, 12, (u, t) => arch(u, 1 - t, 0.985)); m.tube(cloth, Array.from({ length: 9 }, (_, i) => arch(1, i / 8)), 0.014, 6, 16);
    for (const s of sides) { m.turn(brass, [s * 0.216, 0.772, -0.06], [[0.016, 0], [0.014, 0.005], [0, 0.007]], 8, [0, 0, -s * HALF]); m.tube(steel, [[s * 0.216, 0.768, 0.02], [s * 0.232, 0.85, 0.02], [s * 0.214, 0.93, -0.12]], 0.006, 5, 6); }
    // Chassis: two bent pipes crossing, springs, four wheels with spokes.
    for (const s of sides) {
      m.tube(steel, [[s * 0.2, 0.17, -0.33], [s * 0.205, 0.33, -0.18], [s * 0.21, 0.5, 0.1], [s * 0.215, 0.76, 0.38], [s * 0.21, 0.98, 0.52]], 0.016, 6, 14); m.tube(steel, [[s * 0.2, 0.17, 0.33], [s * 0.205, 0.33, 0.16], [s * 0.21, 0.52, -0.2]], 0.016, 6, 8);
      for (const z of [-0.33, 0.33]) { const x = s * 0.245; m.at([x, 0.17, z], [0, HALF, 0], () => { m.tube(tyre, Array.from({ length: 16 }, (_, i): Vec3 => [0.158 * Math.cos(i * 0.3927), 0.158 * Math.sin(i * 0.3927), 0]), 0.022, 5, 16, true); for (let i = 0; i < 4; i++) { const a = i * 0.785 + 0.2; m.rod(steel, [-0.15 * Math.cos(a), -0.15 * Math.sin(a), 0], [0.15 * Math.cos(a), 0.15 * Math.sin(a), 0], 0.004, 0.004, 3); } }); m.rod(steel, [s * 0.19, 0.17, z], [s * 0.266, 0.17, z], 0.022, 0.02, 8); }
    }
    for (const z of [-0.33, 0.33]) m.rod(steel, [-0.2, 0.17, z], [0.2, 0.17, z], 0.012, 0.012, 6); m.rod(look('leather', 0x5a3d28, { under: 0xa9835a, wear: 0.4 }), [-0.215, 0.98, 0.52], [0.215, 0.98, 0.52], 0.027, 0.027, 9);
    for (const [z, y] of [[0.1, 0.497], [-0.2, 0.512]] as const) m.rod(steel, [-0.212, y, z], [0.212, y, z], 0.016, 0.016, 6);
    // The shopping net below, a blanket thrown back over the rim, and somebody with long ears.
    m.box(look('cloth', 0x4a4d44, { edge: 0 }), [0, 0.27, 0.0], [0.38, 0.012, 0.34], [0, 0, 0], 0.004); for (const s of sides) m.box(look('cloth', 0x4a4d44, { edge: 0 }), [s * 0.198, 0.3, 0], [0.008, 0.08, 0.34], [0, 0, 0], 0.003);
    const wool = look('cloth', (x, y, z) => (Math.sin((z + y) * 70) > 0.55 ? 0xc9a05a : 0xb9bfae), { edge: 0, rough: 0.95 }), throwOver = (u: number, t: number): Vec3 => { const x = 0.05 + 0.24 * t, z = 0.06 + 0.26 * u; return [x, t < 0.55 ? 0.645 + 0.14 * clamp((t - 0.15) * 2.6) + 0.012 * Math.sin(z * 40 + t * 6) : 0.785 - 0.3 * (t - 0.55) - 0.008 * Math.sin(z * 30), z + 0.01 * Math.sin(t * 9)]; };
    m.sheet(wool, 6, 9, (u, t) => throwOver(u, t)); m.sheet(wool, 6, 9, (u, t) => { const p = throwOver(1 - u, t); return [p[0] - 0.003 * clamp(t * 2 - 1), p[1] - 0.005, p[2]]; });
    const plush = look('cloth', (x, y, z) => (noise(x * 4, y * 4, z * 4) > 0.3 ? 0xb8a78e : 0xcabba2), { edge: 0, rough: 1 }); m.ball(plush, [-0.06, 0.645, -0.14], [0.075, 0.07, 0.11], [0.2, 0.5, 0], 8, 6); m.ball(plush, [-0.09, 0.665, -0.215], [0.066, 0.062, 0.062], [0, 0, 0], 8, 6); for (const s of sides) m.ball(plush, [-0.092 + s * 0.017, 0.668, -0.262], [0.022, 0.014, 0.1], [0, s * 0.3, 0], 6, 5); for (const s of sides) m.ball(look('glass', 0x17140f), [-0.09 + s * 0.02, 0.69, -0.232], [0.009, 0.009, 0.009], [0, 0, 0], 5, 4);
    // Its unit, clipped to the rim beside the handle.
    m.box(look('plastic', 0xd9d8d0, { under: 0x9a988e, wear: 0.15 }), [0.2, 0.81, 0.1], [0.05, 0.09, 0.03], [0, 0, 0], 0.008); m.rod(black, [0.215, 0.845, 0.1], [0.215, 0.9, 0.1], 0.007, 0.005, 5);
  }),
  /** The receiver, on its foot: 0.24 m wide, five dark slots, a grille, an aerial. The front looks towards -z; the slots are 0.17 up, 0.04 apart, the first at x -0.08. */
  babyMonitor: thing('stand', [0.242, 0.349, 0.085], (m) => {
    const shell = look('plastic', (x, y, z) => blend(0xd6d5cc, 0x9a9484, 0.3 * clamp(noise(x, y, z)) + 0.3 * clamp(1 - y * 20)), { rough: 0.5, under: 0x8a887e, wear: near([0.1, 0.03, -0.03], 0.05, 0.4) });
    m.box(shell, [0, 0.008, 0.005], [0.17, 0.016, 0.085], [0, 0, 0], 0.005); m.box(shell, [0, 0.112, 0.008], [0.24, 0.2, 0.05], [0, 0, 0], 0.018); m.box(black, [0, 0.17, -0.0168], [0.205, 0.046, 0.002], [0, 0, 0], 0.0006);
    for (let i = 0; i < 5; i++) m.box(look('plastic', i > 2 ? 0x3f2a18 : 0x1d3a26, { edge: 0 }), [-0.08 + 0.04 * i, 0.17, -0.0182], [0.022, 0.038, 0.0012], [0, 0, 0], 0);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) if ((r > 0 && r < 3) || (i > 0 && i < 8)) m.box(look('plastic', 0x2f3032, { edge: 0 }), [-0.065 + 0.0115 * i, 0.07 + 0.014 * r, -0.0173], [0.006, 0.006, 0.001], [0, 0, 0], 0);
    m.turn(shell, [0.082, 0.09, -0.016], [[0.019, 0], [0.017, 0.009], [0.012, 0.011], [0, 0.011]], 14, [-HALF, 0, 0]); m.box(black, [0.082, 0.1, -0.0275], [0.003, 0.012, 0.001], [0, 0, 0], 0); m.rod(black, [0.095, 0.2, 0.015], [0.1, 0.235, 0.017], 0.015, 0.012, 8); m.rod(steel, [0.1, 0.23, 0.017], [0.118, 0.345, 0.025], 0.005, 0.004, 5); m.ball(steel, [0.118, 0.345, 0.025], [0.008, 0.008, 0.008], [0, 0, 0], 6, 4);
    // Somebody's sticker: a moon.
    m.at([-0.088, 0.062, -0.0172], [0, Math.PI, 0], () => m.flat(look('paper', 0xd9b84a, { edge: 0 }), [...Array.from({ length: 9 }, (_, i): P2 => { const a = 0.9 + (i / 8) * 4.5; return [0.013 * Math.cos(a), 0.013 * Math.sin(a)]; }), [0.0, -0.007], [-0.004, 0], [0.001, 0.008]] as P2[], 0));
  }),
  /** The flashing lamp on the roof of a maintenance truck: a rubber foot and an amber hood with ribs, and the bulb behind it. It stands on its origin. */
  roofBeacon: thing('stand', [0.2, 0.19, 0.2], (m) => {
    m.turn(look('rubber', 0x1b1b1c, { edge: 0 }), [0, 0, 0], [[0.1, 0], [0.1, 0.022], [0.088, 0.036], [0, 0.036]], 20);
    m.turn(look('plastic', (_x, y) => blend(0xff9a1f, 0xffc861, clamp((y - 0.05) * 9)), { glow: 40, edge: 0 }), [0, 0.034, 0], [[0.079, 0], [0.079, 0.07], [0.072, 0.108], [0.05, 0.136], [0.022, 0.148], [0, 0.15]], 20);
    for (let i = 0; i < 10; i++) { const t = (i / 10) * Math.PI * 2; m.box(look('plastic', 0xd86a08, { glow: 16, edge: 0 }), [Math.cos(t) * 0.079, 0.07, Math.sin(t) * 0.079], [0.005, 0.066, 0.009], [0, -t, 0], 0); }
  }),
  /** A bar that is lit, green; the last two are amber. Its middle is the origin, the light looks towards -z. */
  monitorBar: thing('hand', [0.018, 0.034, 0.005], bar(0x6fe08a)),
  monitorBarHigh: thing('hand', [0.018, 0.034, 0.005], bar(0xffa53a)),
  /** The machine on every floor of a house like this: a chute in a niche, a button as large as a hand, a grate. The front looks towards **+z**, like the makeshift: chute at 0.98, grate at 0.3. */
  iceMachine: thing('stand', [0.724, 1.825, 0.68], (m) => {
    const tin = look('lacquer', (x, y, z) => blend(noise(x * 0.8, y * 0.8, z * 0.8) > 0.55 ? 0xb9bdb9 : 0xc8ccc8, 0x7a6a50, 0.5 * clamp(1 - y * 6)), { rough: 0.42, under: 0x7d7364, wear: (x, y, z) => 0.5 * clamp(1 - Math.hypot(x - 0.3, y - 1.12, z - 0.29) / 0.12) + 0.05 }), hole = look('plastic', (_x, y) => blend(0x2f3a40, 0x15191b, clamp((y - 0.3) * 1.6)), { edge: 0 }), blue = look('lacquer', 0x2f6f9a, { under: 0xc2c6c8, wear: 0.12 });
    // Round the niche: sides, head, foot, back.
    for (const s of sides) m.box(tin, [s * 0.29, 0.93, 0], [0.14, 1.76, 0.6], [0, 0, 0], 0.012); m.box(tin, [0, 1.42, 0], [0.46, 0.78, 0.6], [0, 0, 0], 0.006); m.box(tin, [0, 0.17, 0], [0.46, 0.24, 0.6], [0, 0, 0], 0.006); m.box(hole, [0, 0.66, -0.12], [0.46, 0.76, 0.3], [0, 0, 0], 0.002);
    for (const s of sides) for (const z of sides) m.turn(look('rubber', 0x28292b, { under: 0x66666a, wear: 0.3 }), [s * 0.3, 0, z * 0.24], [[0.024, 0], [0.026, 0.006], [0.02, 0.055]], 8);
    // The chute, with frost at its lip.
    m.sheet(steel, 4, 6, (u, t) => { const a = Math.PI * (1 - u); return [0.085 * Math.cos(a), mix(1.05, 0.97, t) + 0.0, mix(0.02, 0.2, t) + 0.05 * Math.sin(a)]; }); m.box(steel, [0, 1.0, 0.1], [0.2, 0.1, 0.2], [0.35, 0, 0], 0.01); m.box(dark, [0, 0.963, 0.18], [0.15, 0.012, 0.075], [0.35, 0, 0], 0.002); for (let i = 0; i < 6; i++) m.ball(look('snow', 0xe3eaec, { edge: 0 }), [-0.08 + 0.032 * i, 0.952 + 0.004 * w(i), 0.205], [0.036, 0.014 + 0.012 * Math.abs(w(i * 3)), 0.02], [0, 0, 0], 6, 4);
    // The grate one stands a bucket on, and the tray under it.
    m.box(dark, [0, 0.278, 0.25], [0.42, 0.03, 0.26], [0, 0, 0], 0.005); for (let i = 0; i < 9; i++) m.box(steel, [-0.18 + 0.045 * i, 0.295, 0.25], [0.012, 0.01, 0.25], [0, 0, 0], 0.002);
    // On the front: a panel with a mountain of ice, the button, a lamp, a slot nobody has ever found the coins for.
    m.box(blue, [0, 1.5, 0.302], [0.6, 0.42, 0.008], [0, 0, 0], 0.003); const white = look('lacquer', 0xe6eef0, { edge: 0, under: 0x2f6f9a, wear: 0.06 }), pale = look('lacquer', 0x9cc8dc, { edge: 0, under: 0x2f6f9a, wear: 0.06 });
    for (const [x, y, s, a] of [[-0.13, 1.45, 0.075, 0.2], [0.0, 1.43, 0.09, -0.15], [0.12, 1.45, 0.07, 0.35], [-0.06, 1.56, 0.075, -0.3], [0.07, 1.575, 0.065, 0.1]] as const) m.at([x, y, 0.3068], [0, 0, a], () => { m.flat(white, [[-s, -s * 0.8], [s * 0.3, -s], [s * 0.3, s * 0.35], [-s, s * 0.5]], 0); m.flat(pale, [[s * 0.3, -s], [s, -s * 0.55], [s, s * 0.6], [s * 0.3, s * 0.35]], 0.0002); m.flat(look('lacquer', 0xf6fafa, { edge: 0 }), [[-s, s * 0.5], [s * 0.3, s * 0.35], [s, s * 0.6], [-s * 0.25, s * 0.85]], 0.0004); });
    m.box(dark, [0.29, 1.12, 0.303], [0.11, 0.15, 0.012], [0, 0, 0], 0.003); m.box(look('plastic', (x, y) => blend(0xb03a2e, 0x7a2a22, clamp(Math.hypot(x - 0.29, y - 1.12) * 14)), { under: 0xd9a094, wear: near([0.29, 1.12, 0.32], 0.035, 0.6) }), [0.29, 1.12, 0.313], [0.08, 0.1, 0.016], [0, 0, 0], 0.006); m.box(steel, [-0.29, 1.12, 0.303], [0.07, 0.1, 0.008], [0, 0, 0], 0.002); m.box(look('plastic', 0x101214, { edge: 0 }), [-0.29, 1.14, 0.3078], [0.006, 0.034, 0.001], [0, 0, 0], 0);
    for (let i = 0; i < 6; i++) for (const s of sides) m.box(dark, [s * 0.3605, 0.45 + 0.05 * i, 0], [0.003, 0.014, 0.36], [0, 0, 0], 0); m.box(tin, [0, 1.815, 0], [0.7, 0.02, 0.58], [0, 0, 0], 0.006);
    // Rust has run down from the grate.
    m.flat(look('lacquer', 0x8a5f38, { edge: 0, under: 0xb9bdb9, wear: 0.4 }), [[-0.09, 0.09], [-0.05, 0.08], [-0.03, 0.262], [-0.12, 0.262]], 0.3008);
  }),
  /** One piece of ice as such machines make it: 28 mm, a dent in the middle. The middle is the origin. */
  iceCube: thing('hand', [0.028, 0.026, 0.028], (m) => { m.box(look('glass', (x, y, z) => (Math.hypot(x, y, z) < 0.0155 || y > 0.012 ? 0xe6eef0 : 0xa9c6d0), { edge: 0 }), [0, 0, 0], [0.028, 0.026, 0.028], [0, 0, 0], 0.004); m.disc(look('snow', 0xf2f6f7, { edge: 0 }), [0, 0.01315, 0], 0.008, 7); }),
  /** A star somebody has made of tent poles, tin and tape, on a pipe in the foot of a sunshade. 4.42 m to its middle. */
  starPole: thing('stand', [0.704, 4.79, 0.53], (m) => {
    m.turn(look('scenic', (x, y, z) => (noise(x * 3, y, z * 3) > 0.4 ? 0x8a877e : 0x9c998f), { under: 0xb9b6aa, wear: 0.2 }), [0, 0, 0], [[0.255, 0], [0.265, 0.015], [0.26, 0.07], [0.2, 0.095], [0.034, 0.1]], 20); m.turn(dark, [0, 0.09, 0], [[0.034, 0.01], [0.036, 0.02], [0.036, 0.26], [0.03, 0.27], [0.0178, 0.272]], 10); m.rod(steel, [0.03, 0.29, 0], [0.075, 0.29, 0], 0.01, 0.01, 6); m.ball(black, [0.08, 0.29, 0], [0.02, 0.04, 0.03], [0, 0, 0], 7, 5);
    const pipe = look('metal', (_x, y, z) => (Math.abs(y - 1.5) < 0.05 || Math.abs(y - 3) < 0.05 ? 0xb9b4a0 : noise(0, y, z) > 0.8 ? 0x6b5f52 : 0x868a8b), { under: 0xc2c6c8, wear: 0.12 }); m.rod(pipe, [0, 0.12, 0], [0, 4.42, 0], 0.036, 0.03, 9);
    const tin = look('metal', (x, y) => blend(0xb9a56a, 0x7f6a3c, clamp(noise(x, y, 0))), { rough: 0.35, under: 0xe0cf98, wear: 0.15 });
    for (const f of sides) for (let i = 0; i < 5; i++) for (const s of sides) { const a = HALF + (i / 5) * Math.PI * 2, b = a + s * 0.6283, tip: Vec3 = [0.37 * Math.cos(a), 4.42 + 0.37 * Math.sin(a), 0], dent: Vec3 = [0.15 * Math.cos(b), 4.42 + 0.15 * Math.sin(b), 0], mid: Vec3 = [0, 4.42, f * 0.055]; const tri = f * s > 0 ? [mid, tip, dent] : [mid, dent, tip]; m.sheet(tin, 1, 1, (u, t) => (t < 0.5 ? tri[0] : u < 0.5 ? tri[1] : tri[2])); }
    for (let i = 0; i < 4; i++) m.box(look('cloth', 0xb9b4a0, { edge: 0 }), [0, 4.15 + 0.02 * i, 0], [0.042, 0.016, 0.044], [0, 0, 0.12 * w(i)], 0.003); m.tube(look('rubber', 0x254234, { edge: 0 }), [[0.0, 4.3, 0.02], [0.03, 3.2, 0.025], [-0.022, 2, 0.026], [0.024, 0.9, 0.024], [0.05, 0.32, 0.05], [0.24, 0.1, 0.12], [0.34, 0.008, 0.18]], 0.009, 5, 26);
  }),
  /** Its light, when the battery holds: a ring of bulbs on the star. Put it at the place of the pole. */
  starLit: thing('stand', [0.725, 0.696, 0.189], (m) => { const glow = look('glass', 0xffe2a8, { glow: 60, edge: 0 }); for (let i = 0; i < 10; i++) { const a = HALF + (i / 10) * Math.PI * 2, r = i % 2 ? 0.145 : 0.36; for (const f of sides) m.ball(glow, [r * Math.cos(a), 4.42 + r * Math.sin(a), f * 0.03], [0.045, 0.045, 0.06], [0, 0, 0], 7, 5); } for (const f of sides) m.ball(look('glass', 0xfff0cc, { glow: 90, edge: 0 }), [0, 4.42, f * 0.06], [0.1, 0.1, 0.07], [0, 0, 0], 9, 6); }),
  /** A cooking place on asphalt: stones, two forked sticks, a bar with a hook, ash. The bar is along x at 0.56, the hook at 0.47. The fire itself comes from the mission. */
  cookFire: thing('stand', [0.98, 0.648, 0.68], (m) => {
    const stone = (i: number) => look('earth', (x, y, z) => blend([0x7a7268, 0x8a7f70, 0x6a6660][i % 3], 0x1f1a17, clamp(1.15 - Math.hypot(x, z) * 3.4) + (noise(x * 3, y * 3, z * 3) > 0.6 ? 0.12 : 0)), { edge: 0, under: 0xa79d8e, wear: 0.1 });
    m.sheet(look('earth', (x, _y, z) => { const r = Math.hypot(x, z * 1.2); return r < 0.13 ? 0x8f8a82 : noise(x * 3, 0, z * 3) > 0.2 ? 0x2a2522 : 0x181514; }, { edge: 0 }), 20, 4, (u, t) => { const a = -u * Math.PI * 2, r = (0.33 + 0.03 * Math.sin(a * 5)) * (1 - t); return [r * Math.cos(a), 0.004 + 0.022 * clamp(1 - r * 4), r * Math.sin(a) * 0.95]; }, 'u');
    for (let i = 0; i < 10; i++) { const a = i * 0.628 + 0.1 * w(i * 3), r = 0.285 + 0.02 * w(i * 7); m.ball(stone(i), [r * Math.cos(a), 0.045, r * Math.sin(a) * 0.95], [0.15 + 0.03 * w(i), 0.1 + 0.025 * w(i + 4), 0.12 + 0.02 * w(i + 8)], [0.2 * w(i), a, 0.2 * w(i + 2)], 8, 6, (x, y, z) => 1 + 0.12 * Math.sin(x * 5 + i) * Math.cos(y * 7 + z * 6)); }
    for (const s of sides) { m.rod(bark, [s * 0.4, 0, 0.02 * s], [s * 0.42, 0.52, 0], 0.036, 0.03, 7); for (const z of sides) m.rod(bark, [s * 0.42, 0.51, 0], [s * 0.425, 0.63, z * 0.045], 0.026, 0.018, 6); for (let i = 0; i < 3; i++) { const a = i * 2.1 + s; m.ball(stone(i), [s * 0.4 + 0.047 * Math.cos(a), 0.024, 0.02 * s + 0.047 * Math.sin(a)], [0.075, 0.055, 0.07], [0, a, 0], 6, 5); } }
    m.rod(look('wood', (x) => blend(0x5a4632, 0x1a1512, clamp(1.1 - Math.abs(x) * 5)), { under: 0xa98a60, wear: 0.08 }), [-0.49, 0.555, 0], [0.49, 0.565, 0], 0.028, 0.026, 8); m.tube(dark, [[0, 0.578, 0.004], [0.004, 0.55, 0.018], [0.004, 0.51, 0.012], [0.004, 0.475, 0], [-0.012, 0.462, 0], [-0.026, 0.478, 0]], 0.007, 5, 12);
    for (let i = 0; i < 5; i++) { const a = i * 1.25 + 0.4; m.rod(look('wood', (x, _y, z) => blend(0x5a4632, 0x121010, clamp(1.4 - Math.hypot(x, z) * 5)), { edge: 0 }), [0.03 * Math.cos(a + 1), 0.036, 0.03 * Math.sin(a + 1)], [0.235 * Math.cos(a), 0.022 + 0.01 * (i % 2), 0.235 * Math.sin(a)], 0.034, 0.04, 6); }
  }),
  /** A pot for four, black below, on a wire handle. The top of the handle is the origin: it hangs on the hook. */
  campPot: thing('hand', [0.27, 0.363, 0.252], (m) => {
    const tin = look('metal', (x, y, z) => blend(noise(x * 2, y * 2, z * 2) > 0.5 ? 0x7f8283 : 0x8f9293, 0x151312, clamp((-y - 0.24) * 11 + 0.3 * noise(x * 3, y, z * 3))), { rough: 0.5, under: 0xb9bdbf, wear: near([0.12, -0.17, 0], 0.08, 0.4) });
    m.turn(tin, [0, -0.36, 0], [[0.1, 0], [0.114, 0.01], [0.118, 0.16], [0.126, 0.166], [0.126, 0.174], [0.114, 0.175]], 20); m.disc(tin, [0, -0.3595, 0], 0.1, 16, [Math.PI, 0, 0]); m.sheet(look('metal', 0x5a5c5b, { edge: 0 }), 18, 1, (u, t) => { const a = u * Math.PI * 2, r = 0.113; return [r * Math.cos(a), -0.185 - 0.045 * t, r * Math.sin(a)]; }, 'u');
    m.sheet(look('glass', (x, _y, z) => (noise(x * 5, 1, z * 5) > 0.7 ? 0xc27a3a : noise(x * 5, 2, z * 5) > 0.7 ? 0x5f7a3a : 0x8a5a32), { rough: 0.3, edge: 0 }), 16, 4, (u, t) => { const a = -u * Math.PI * 2, r = 0.114 * (1 - t); return [r * Math.cos(a), -0.225 + 0.004 * Math.sin(r * 90 + a * 3), r * Math.sin(a)]; }, 'u');
    for (const s of sides) m.box(tin, [s * 0.124, -0.2, 0], [0.012, 0.034, 0.03], [0, 0, 0], 0.003); m.tube(dark, [[-0.132, -0.2, 0], [-0.125, -0.1, 0], [-0.07, -0.025, 0], [0, 0, 0], [0.07, -0.025, 0], [0.125, -0.1, 0], [0.132, -0.2, 0]], 0.0065, 5, 18);
    m.rod(look('wood', 0x9a7a4c, { under: 0xcfb083, wear: 0.3 }), [0.02, -0.24, 0.03], [0.1, -0.1, 0.085], 0.012, 0.014, 6);
  }),
  /** An enamel plate, washed. Four lie in a stack, 9 mm apart. */
  tinPlate: thing('hand', [0.23, 0.024, 0.23], (m) => {
    const enamel = look('lacquer', (x, _y, z) => (Math.hypot(x, z) > 0.109 ? 0x2f4a7a : 0xdedcd0), { rough: 0.3, under: 0x2c2826, wear: near([0.085, 0.02, 0.05], 0.035, 0.7) });
    m.turn(enamel, [0, 0, 0], [[0.07, 0], [0.078, 0.003], [0.086, 0.016], [0.114, 0.021], [0.115, 0.0235], [0.087, 0.019], [0.076, 0.006], [0, 0.005]], 24); m.disc(enamel, [0, 0.0001, 0], 0.07, 14, [Math.PI, 0, 0]);
  }),
  /** The pole of a garage lamp: three legs with a brick on each foot, a pipe up to 3.4 m, its cable down to a box with an eye. */
  workLampPole: thing('stand', [0.983, 3.413, 0.914], (m) => {
    const pipe = look('lacquer', (_x, y) => (y > 1.9 ? 0x8b8f90 : 0xb58a26), { under: 0x6b6258, underMetal: 1, wear: 0.15 }), brick = look('earth', (x, y, z) => (noise(x * 3, y * 3, z * 3) > 0.5 ? 0x7f4434 : 0x95523f), { under: 0xb9806a, wear: 0.2 });
    m.rod(pipe, [0, 0.34, 0], [0, 2.0, 0], 0.045, 0.045, 10); m.rod(pipe, [0, 1.9, 0], [0, 3.41, 0], 0.032, 0.03, 9); m.turn(black, [0, 1.95, 0], [[0.03, 0], [0.031, 0.05], [0.02, 0.06]], 10); m.rod(black, [0.02, 1.98, 0], [0.065, 1.98, 0], 0.014, 0.024, 7); m.turn(black, [0, 0.78, 0], [[0.024, 0], [0.034, 0.005], [0.034, 0.05], [0.024, 0.055]], 10);
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4, c = Math.cos(a), s = Math.sin(a); m.rod(pipe, [0.02 * c, 0.81, 0.02 * s], [0.52 * c, 0.014, 0.52 * s], 0.026, 0.026, 7); m.rod(pipe, [0.02 * c, 0.37, 0.02 * s], [0.29 * c, 0.385, 0.29 * s], 0.018, 0.018, 6); m.at([0.47 * c, 0.115, 0.47 * s], [0, -a, 0], () => m.box(brick, [0, 0, 0], [0.09, 0.06, 0.2], [0, 0, -0.98], 0.005)); }
    m.turn(pipe, [0, 0.34, 0], [[0.022, 0], [0.034, 0.004], [0.034, 0.05], [0.022, 0.055]], 10); m.tube(look('rubber', 0xb5582a, { edge: 0, under: 0x4a3020, wear: 0.15 }), [[0.02, 3.35, 0.02], [0.04, 2.8, 0.0], [-0.03, 2.2, 0.02], [-0.035, 1.5, 0.0], [0.03, 0.95, 0.03], [0.05, 0.7, 0.06], [0.09, 0.2, 0.14], [0.22, 0.012, 0.3], [0.4, 0.01, 0.34]], 0.011, 5, 34);
    // The eye that sees whoever comes, tied on by somebody with a lot of tape.
    m.box(look('plastic', 0xd6d5cc, { under: 0x8a887e, wear: 0.12 }), [0, 2.9, -0.04], [0.06, 0.09, 0.045], [0, 0, 0], 0.008); m.ball(look('glass', 0x8f9396, { edge: 0 }), [0, 2.882, -0.066], [0.05, 0.05, 0.045], [0, 0, 0], 10, 7); for (let i = 0; i < 3; i++) m.box(look('cloth', 0x9a9c9b, { edge: 0 }), [0, 2.875 + 0.024 * i, 0.001], [0.066, 0.018, 0.042], [0, 0, 0.1 * w(i)], 0.004);
  }),
  /** Its head: a flood lamp in a yoke, fins behind, a wire guard. The bolt of the yoke is the origin; the light goes towards -z and a little down. */
  workLampHead: thing('hand', [0.36, 0.267, 0.165], (m) => {
    const cast = look('lacquer', 0x2b2e31, { under: 0x8d9294, underMetal: 1, wear: 0.15 }), glass = look('glass', (x, y) => blend(0xd6dcd9, 0x8f9896, clamp(Math.hypot(x, y - 0.13) * 7)), { edge: 0 });
    m.rod(steel, [0, -0.03, 0], [0, 0.02, 0], 0.034, 0.034, 8); m.box(cast, [0, 0.008, 0], [0.33, 0.006, 0.03], [0, 0, 0], 0.002); for (const s of sides) { m.box(cast, [s * 0.164, 0.075, 0], [0.006, 0.14, 0.03], [0, 0, 0], 0.002); m.rod(black, [s * 0.15, 0.13, 0], [s * 0.18, 0.13, 0], 0.034, 0.034, 8); }
    m.at([0, 0.13, 0], [-0.25, 0, 0], () => { m.box(cast, [0, 0, -0.015], [0.3, 0.22, 0.06], [0, 0, 0], 0.012); for (let i = 0; i < 9; i++) m.box(cast, [-0.12 + 0.03 * i, 0, 0.032], [0.005, 0.18, 0.05], [0, 0, 0], 0.001); m.box(steel, [0, 0, -0.046], [0.27, 0.19, 0.006], [0, 0, 0], 0.002); m.box(glass, [0, 0, -0.0495], [0.25, 0.17, 0.003], [0, 0, 0], 0.001); for (let i = 0; i < 5; i++) m.rod(steel, [-0.1 + 0.05 * i, -0.105, -0.062], [-0.1 + 0.05 * i, 0.105, -0.062], 0.004, 0.004, 4); for (const y of [-0.105, 0, 0.105]) m.rod(steel, [-0.13, y, -0.062], [0.13, y, -0.062], 0.004, 0.004, 4); for (const s of sides) for (const y of sides) m.rod(steel, [s * 0.1, y * 0.105, -0.064], [s * 0.1, y * 0.1, -0.03], 0.005, 0.005, 4); });
  }),
  /** Gauze that has rolled off a step of its own accord, and the roll. Beside her box. */
  gauzeRoll: thing('hand', [0.398, 0.052, 0.088], (m) => {
    const gauze = look('cloth', (x, y, z) => (Math.sin(x * 900) * Math.sin(z * 900) > 0.3 ? 0xc9c6ba : 0xe6e3d8), { edge: 0 }); m.sheet(gauze, 18, 1, (u, t) => { const a = -u * Math.PI * 2; return [0.026 * Math.cos(a), 0.027 + 0.026 * Math.sin(a), 0.035 * (t * 2 - 1)]; }, 'u');
    for (const s of sides) { m.disc(look('cloth', (x, y) => (Math.sin(Math.hypot(x, y - 0.027) * 2400) > 0 ? 0xe0ddd0 : 0xb4b0a2), { edge: 0 }), [0, 0.027, s * 0.035], 0.026, 16, [s * HALF, 0, 0]); } strap(m, gauze, 16, (t) => [0.002 + 0.37 * t, 0.0025 + 0.004 * Math.sin(t * 9) ** 2, 0.02 * Math.sin(t * 2.4)], () => [0, 0, 0.033], [0, 1, 0], 0.0016);
    m.rod(steel, [0.18, 0.012, -0.01], [0.215, 0.012, -0.005], 0.004, 0.004, 4);
  }),
};
