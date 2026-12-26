import type { Vec3 } from '../../../shared/types.ts';
import { blend, clamp, look, mix, near, sides, thing, w, type Draw, type Look, type Make, type P2 } from './make.ts';
import { strap } from './newyear.ts';

// Mission 14, the small situations of an army that has found paper: forms folded into planes, hard hats, a clock that has
// stood at twenty to four since the power went, a 3D printer laid out to its last screw, fish that are carried out in buckets.

const HALF = Math.PI / 2;
const noise = (x: number, y: number, z: number): number => Math.sin(x * 23 + y * 11) * Math.sin(z * 19 - x * 7) + 0.5 * Math.sin(y * 31 + z * 37);
const steel = look('metal', 0x8b8f90, { under: 0xc2c6c8, wear: 0.15 }), dark = look('metal', 0x3a3c3e, { rough: 0.5, under: 0x8a8d8a, wear: 0.15 }), brass = look('metal', 0xa9853f, { under: 0xd4b56c, wear: 0.2 });
const black = look('plastic', 0x232529, { under: 0x5f6165, wear: 0.12 }), red = look('plastic', (x, y, z) => (noise(x * 4, y * 4, z * 4) > 0.8 ? 0x842a20 : 0xa5362a), { under: 0xc97a6a, wear: 0.12 });
const paper = (c = 0xe6e1d2): Look => look('paper', c, { edge: 0, under: 0xb9ae94 });

/** Hung on something or lying on its rim, which is the origin. The brim is in front, towards -z. */
const hat = (c: number, scuff: number): Draw => (m) => {
  const shell = look('plastic', (x, y, z) => (noise(x * 3 + 1, y * 3, z * 3) > 0.95 ? blend(c, 0x3b352b, 0.45) : blend(c, 0x5a4a30, 0.12 * clamp(noise(x, y, z)))), { rough: 0.4, under: scuff, wear: (x, y, z) => 0.55 * clamp(1 - Math.hypot(x - 0.05, y - 0.13, z - 0.02) / 0.06) + 0.5 * clamp(1 - Math.hypot(x + 0.07, y - 0.08, z + 0.07) / 0.05) });
  const N = 28, at = (u: number, t: number, thick: number): Vec3 => {
    const a = -u * Math.PI * 2, c0 = Math.cos(a), s = Math.sin(a), b = t * HALF, r = Math.cos(b) ** 0.72, h = Math.sin(b) ** 0.92;
    // Three ridges from front to back, and a gutter above the brim.
    const x = (0.104 - thick) * c0 * r, z = (0.124 - thick) * s * r + 0.006, rib = t > 0.25 ? 0.0065 * (Math.exp(-((x / 0.012) ** 2)) + 0.7 * Math.exp(-(((Math.abs(x) - 0.038) / 0.01) ** 2))) * clamp((t - 0.25) * 4) : 0;
    return [x, 0.012 + (0.138 - thick) * h + rib, z];
  };
  m.sheet(shell, N, 8, (u, t) => at(u, t, 0), 'u'); m.sheet(look('plastic', blend(c, 0x2a241c, 0.5), { edge: 0 }), N, 4, (u, t) => at(1 - u, t, 0.003), 'u');
  // The brim: a hand wide in front, a finger all round. Two faces.
  const out = (u: number, t: number, y: number): Vec3 => { const a = -u * Math.PI * 2, c0 = Math.cos(a), s = Math.sin(a), front = clamp(-s * 1.25 - 0.1) ** 1.2, reach = 0.009 + 0.04 * front; return [(0.103 + reach * t * 0.6) * c0, y - 0.011 * t * front - 0.002 * t, (0.123 + reach * t) * s + 0.006]; };
  m.sheet(shell, N, 2, (u, t) => out(u, 1 - t, 0.0135), 'u'); m.sheet(shell, N, 2, (u, t) => out(u, t, 0.0105), 'u'); m.sheet(shell, N, 1, (u, t) => out(u, 1, 0.0105 + 0.003 * t), 'u');
  // Straps inside, and the band with its wheel at the back.
  const web = look('cloth', 0x3a3c40, { edge: 0 }); for (const k of [0, 1]) m.at([0, 0, 0.006], [0, k * HALF + 0.785, 0], () => m.tube(web, [[-0.098, 0.018, 0], [-0.07, 0.085, 0], [0, 0.108, 0], [0.07, 0.085, 0], [0.098, 0.018, 0]], 0.007, 4, 10));
  m.sheet(look('leather', 0x4a4038, { edge: 0 }), 20, 1, (u, t) => { const a = u * Math.PI * 2; return [0.089 * Math.cos(a), 0.004 + 0.03 * t, 0.107 * Math.sin(a) + 0.008]; }, 'u'); m.turn(black, [0, 0.014, 0.115], [[0.014, 0], [0.013, 0.009], [0, 0.01]], 10, [HALF, 0, 0]);
  // A sticker that has been half pulled off: a green cross on white.
  m.at([0.0, 0.072, -0.1075], [0.42, Math.PI, 0], () => { m.box(paper(), [0, 0, 0.0], [0.034, 0.03, 0.004], [0, 0, 0.06], 0.001); m.box(look('paper', 0x3c7a4a, { edge: 0 }), [0, 0, 0.0022], [0.019, 0.006, 0.0006], [0, 0, 0.06], 0); m.box(look('paper', 0x3c7a4a, { edge: 0 }), [0, 0, 0.0022], [0.006, 0.019, 0.0006], [0, 0, 0.06], 0); });
};
const bucketOf = (full: boolean): Draw => (m) => {
  const pail = look('plastic', (x, y, z) => blend(noise(x, y, z) > 0.7 ? 0xb9b7ab : 0xd6d4c9, 0x6f6a58, 0.4 * clamp(1 - y * 9)), { under: 0x8e8b7f, wear: near([0, 0.33, 0.14], 0.16, 0.4) });
  m.turn(pail, [0, 0, 0], [[0.112, 0], [0.12, 0.004], [0.146, 0.262], [0.156, 0.264], [0.157, 0.278], [0.148, 0.281], [0.151, 0.335], [0.157, 0.339], [0.156, 0.349], [0.149, 0.35]], 22); m.disc(pail, [0, 0.0005, 0], 0.112, 16, [Math.PI, 0, 0]);
  m.sheet(look('plastic', 0xa9a79b, { edge: 0 }), 22, 2, (u, t) => { const a = u * Math.PI * 2, r = [0.149, 0.14, 0.108][Math.round(t * 2)], y = [0.35, 0.25, 0.012][Math.round(t * 2)]; return [r * Math.cos(a), y, r * Math.sin(a)]; }, 'u'); m.disc(look('plastic', 0x8d8b80, { edge: 0 }), [0, 0.012, 0], 0.108, 16);
  if (full) m.sheet(look('glass', (x, _y, z) => blend(0x2c4a4a, 0x86a6a0, 0.5 + 0.5 * Math.sin(Math.hypot(x - 0.02, z + 0.01) * 150)), { edge: 0 }), 20, 4, (u, t) => { const a = -u * Math.PI * 2, r = 0.1385 * (1 - t); return [r * Math.cos(a), 0.252 + 0.0022 * Math.sin(r * 150), r * Math.sin(a)]; }, 'u');
  // The handle leans on the rim where the last one has let go of it.
  for (const s of sides) m.rod(steel, [s * 0.15, 0.302, 0], [s * 0.166, 0.302, 0], 0.016, 0.012, 7);
  m.tube(steel, [[-0.163, 0.302, 0], [-0.158, 0.335, 0.05], [-0.115, 0.3525, 0.115], [0, 0.35, 0.166], [0.115, 0.3525, 0.115], [0.158, 0.335, 0.05], [0.163, 0.302, 0]], 0.0055, 5, 24); m.rod(look('wood', 0x8b6a42, { under: 0xc4a372, wear: 0.45 }), [-0.045, 0.3505, 0.162], [0.045, 0.3505, 0.162], 0.02, 0.02, 9);
};
/** Where the hands of a clock turn. Its face looks towards -z. */
const hand = (long: number, wide: number, z: number): Draw => (m) => {
  const l = look('metal', 0x1d1f22, { rough: 0.6, under: 0x55585c, wear: 0.05 });
  m.at([0, 0, z], [0, Math.PI, 0], () => { m.board(l, [[-wide * 0.45, -long * 0.22], [wide * 0.45, -long * 0.22], [wide * 0.6, 0], [wide * 0.35, long], [-wide * 0.35, long], [-wide * 0.6, 0]], 0.0012, { round: 0.0003 }); m.turn(brass, [0, 0, 0], [[wide * 0.8, -0.0014], [wide * 0.8, 0.0012], [0, 0.002]], 12, [HALF, 0, 0]); });
};
/** Several small things in a row along x, so many in a metre, the first a little larger than the last. */
const line = (n: number, each: (m: Make, i: number, k: number) => void): Draw => (m) => { for (let i = 0; i < n; i++) m.at([-0.49 + (0.98 * i) / (n - 1), 0, 0.006 * w(i * 3)], [0, 0.14 * w(i * 7), 0], () => each(m, i, 1 - (0.25 * i) / n)); };

export const offices = {
  /** What an axe leaves of a young elm: bark that runs out into roots, a pale cut in two steps, splinters where it broke, chips. */
  elmStump: thing('stand', [0.658, 0.4, 0.692], (m) => {
    const bark = look('wood', (x, y, z) => { const a = Math.atan2(z, x); return Math.sin(a * 13 + 2 * Math.sin(y * 9)) > 0.1 ? 0x4d4238 : 0x68594a; }, { rough: 1, under: 0xb08e60, wear: 0.1 });
    const cut = look('wood', (x, y, z) => (Math.sin(Math.hypot(x, z) * 260) > 0.35 ? 0xb99a6a : 0xcfb486), { rough: 0.9, edge: 0 }), core = look('wood', 0xc7a772, { rough: 1, edge: 0 });
    m.turn(bark, [0, 0, 0], [[0.235, 0], [0.2, 0.05], [0.178, 0.13], [0.168, 0.24], [0.164, 0.335]], 15); m.turn(cut, [0, 0.334, 0], [[0.163, 0], [0.15, 0.012], [0, 0.026]], 15);
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.3 * w(i), r = 0.34 + 0.05 * w(i + 7); m.rod(bark, [0.12 * Math.cos(a), 0.09, 0.12 * Math.sin(a)], [r * Math.cos(a), 0.013, r * Math.sin(a)], 0.075, 0.026, 7); }
    for (let i = 0; i < 6; i++) { const a = -0.5 + i * 0.2; m.rod(core, [0.1 * Math.cos(a), 0.345, 0.1 * Math.sin(a)], [0.108 * Math.cos(a + 0.05), 0.38 + 0.028 * Math.abs(w(i + 3)), 0.108 * Math.sin(a + 0.05)], 0.013, 0.002, 4); }
    // Chips lie where they fell: five against the foot between the roots, four half over one of those.
    for (let i = 0; i < 9; i++) { const over = i > 4, a = (i % 5) * 1.257 + 0.63 + (over ? 0.09 : 0) + 0.12 * w(i % 5), r = over ? 0.272 : 0.25 + 0.006 * w(i + 2); m.box(core, [r * Math.cos(a), over ? 0.012 : 0.0075, r * Math.sin(a)], [0.055, 0.009, 0.026], [0.06 * w(i), i * 2.4 * 1.7, 0.1 * w(i + 5)], 0); }
  }),
  /** A form that somebody has folded: 0.29 m, nose towards -z. The origin is where a hand holds it. */
  formPlane: thing('hand', [0.192, 0.05, 0.296], (m) => {
    const front = look('paper', (x, y, z) => { const row = Math.sin(z * 300 + Math.abs(x) * 120); return row > 0.82 && Math.abs(x) > 0.012 ? 0x8f887a : y < -0.01 ? 0xc9c3b2 : 0xe8e4d6; }, { edge: 0, under: 0xb9ae94 }), back = paper(0xdcd6c5);
    const tail = 0.148;
    for (const s of sides) {
      // Half of the keel, a wing that bends a little under its own weight, and the fold that lies on it.
      const wing = (u: number, t: number): Vec3 => { const z = mix(-0.148, tail, t), r = 0.099 * (t < 0.92 ? t : 0.92 + (t - 0.92) * 0.3) * u; return [s * (0.0025 * t + r), 0.004 + 0.012 * u * u * t - 0.006 * u ** 3 * t, z]; };
      m.sheet(front, 6, 10, (u, t) => wing(s > 0 ? 1 - u : u, t)); m.sheet(back, 6, 10, (u, t) => { const p = wing(s > 0 ? u : 1 - u, t); return [p[0], p[1] - 0.0008, p[2]]; });
      const keel = (u: number, t: number): Vec3 => [s * (0.0025 * t) * u, 0.004 * u - 0.04 * (1 - u) * t ** 0.8, mix(-0.148, tail, t)];
      m.sheet(back, 2, 10, (u, t) => keel(s > 0 ? u : 1 - u, t)); m.sheet(back, 2, 10, (u, t) => { const p = keel(s > 0 ? 1 - u : u, t); return [p[0] - s * 0.0008, p[1], p[2]]; });
      const fold = (u: number, t: number): Vec3 => { const p = wing(u * 0.62, Math.max(0.001, t * 0.72)); return [p[0], p[1] + 0.0011, p[2]]; };
      m.sheet(back, 4, 6, (u, t) => fold(s > 0 ? 1 - u : u, t));
    }
    // One corner of the stamp that made it a document.
    m.at([0.045, 0.0095, 0.1], [-HALF, 0, 0.3], () => m.stroke(look('paper', 0xa8433a, { edge: 0, under: 0xe8e4d6, wear: 0.4 }), [[-0.014, -0.009], [0.014, -0.009], [0.014, 0.009], [-0.014, 0.009]], 0.0022, 0.0005, 6));
  }),
  /** A yellow hard hat with a brim in front, scuffed on top. Its rim is the origin. */
  hardHat: thing('hand', [0.217, 0.159, 0.304], hat(0xd9a520, 0xf0dc9a)),
  /** The white one, of him who gave the orders. */
  hardHatWhite: thing('hand', [0.217, 0.159, 0.304], hat(0xd8d6cc, 0x9a968a)),
  /** The board beside the shelf: green cross, a helmet, a field for the days, and a sleeve has gone across it. 1.3 m, its middle is the origin, the front looks towards +z like the sheet it replaces. */
  dayBoard: thing('stand', [1.3, 0.88, 0.033], (m) => {
    const ply = look('wood', (x, y, z) => (noise(x, y, z) > 0.5 ? 0x77603f : 0x8a7048), { under: 0xb99565, wear: 0.15 }), white = look('lacquer', (x, y) => blend(0xd9d6c9, 0x8c8570, 0.3 * clamp(noise(x, y, 0)) + 0.3 * clamp(-y * 1.4)), { under: 0x8a7048, wear: (x, y) => 0.45 * clamp(1 - Math.min(0.62 - Math.abs(x), 0.42 - Math.abs(y)) * 14) });
    m.box(ply, [0, 0, 0], [1.3, 0.88, 0.018], [0, 0, 0], 0.003); m.sheet(white, 10, 7, (u, t) => [(u - 0.5) * 1.27, (t - 0.5) * 0.85, 0.0096]);
    const green = look('lacquer', 0x2f6b42, { edge: 0, under: 0xb9b6a6, wear: 0.15 }), ink = look('lacquer', 0x26282a, { edge: 0, under: 0xb9b6a6, wear: 0.15 }), yellow = look('lacquer', 0xc99a24, { edge: 0, under: 0xb9b6a6, wear: 0.15 });
    m.flat(green, [[-0.62, 0.24], [0.62, 0.24], [0.62, 0.41], [-0.62, 0.41]], 0.0105);
    m.flat(white, [[-0.05, 0.3], [0.05, 0.3], [0.05, 0.35], [-0.05, 0.35]], 0.0115); m.flat(white, [[-0.025, 0.275], [0.025, 0.275], [0.025, 0.375], [-0.025, 0.375]], 0.0118);
    // On the left what one has to wear, on the right a small sun over a line: one day is one stroke.
    const cap: P2[] = Array.from({ length: 11 }, (_, i): P2 => { const a = (i / 10) * Math.PI; return [-0.47 + 0.075 * Math.cos(a), 0.03 + 0.075 * Math.sin(a)]; }); m.flat(yellow, cap, 0.0108); m.stroke(yellow, [[-0.585, 0.026], [-0.47, 0.03], [-0.385, 0.03]], 0.016, 0.0112, 4);
    m.stroke(ink, [[-0.47, 0.015], [-0.43, -0.005], [-0.425, -0.05], [-0.47, -0.085], [-0.515, -0.05], [-0.51, -0.005], [-0.47, 0.015]], 0.01, 0.0108, 18);
    m.stroke(ink, [[0.4, -0.02], [0.56, -0.02]], 0.01, 0.0108, 1); m.flat(yellow, Array.from({ length: 11 }, (_, i): P2 => { const a = (i / 10) * Math.PI; return [0.48 + 0.045 * Math.cos(a), -0.014 + 0.045 * Math.sin(a)]; }), 0.0108); for (let i = 0; i < 5; i++) { const a = 0.4 + i * 0.585; m.stroke(yellow, [[0.48 + 0.06 * Math.cos(a), -0.014 + 0.06 * Math.sin(a)], [0.48 + 0.085 * Math.cos(a), -0.014 + 0.085 * Math.sin(a)]], 0.009, 0.0108, 1); }
    for (const [a, b] of [[[-0.36, -0.2], [0.36, -0.2]], [[0.36, -0.2], [0.36, 0.19]], [[0.36, 0.19], [-0.36, 0.19]], [[-0.36, 0.19], [-0.36, -0.2]]] as [P2, P2][]) m.stroke(ink, [a, b], 0.009, 0.0108, 1);
    // The smear of the sleeve. What was under it could be a hundred and twelve.
    m.stroke(look('scenic', 0x9b988d, { edge: 0, under: 0xd9d6c9, wear: 0.45 }), [[-0.3, -0.12], [-0.05, -0.02], [0.12, -0.06], [0.31, 0.06]], (t) => 0.1 + 0.05 * Math.sin(t * 5), 0.0103, 14);
    for (const x of sides) for (const y of sides) m.turn(steel, [x * 0.6, y * 0.39, 0.009], [[0.012, 0], [0.01, 0.004], [0, 0.005]], 8, [HALF, 0, 0]);
    // Chalk on a string.
    m.tube(look('cloth', 0xa3977c, { edge: 0 }), [[0.6, 0.38, 0.013], [0.61, 0.1, 0.018], [0.6, -0.12, 0.018]], 0.004, 4, 6); m.rod(look('paper', 0xefece0, { edge: 0 }), [0.6, -0.115, 0.018], [0.603, -0.175, 0.018], 0.014, 0.012, 6);
  }),
  /** One of the two posts on which board and shelf hang: a foot, a brace, and an arm for a plank whose underside is at 0.975. The arm points to +z. */
  hatPost: thing('stand', [0.07, 2.06, 0.6], (m) => {
    const post = look('wood', (x, y, z) => blend(noise(x * 3, y, z * 3) > 0.5 ? 0x6f5a3c : 0x86704c, 0x3f3a30, 0.6 * clamp(1 - y * 4)), { under: 0xb99565, wear: near([0, 1.1, -0.13], 0.4, 0.3) });
    m.box(post, [0, 1.03, -0.17], [0.07, 2.06, 0.07], [0, 0, 0], 0.005); m.box(post, [0, 0.035, 0], [0.07, 0.07, 0.6], [0, 0, 0], 0.005); m.box(post, [0, 0.2, 0], [0.05, 0.05, 0.4], [0.75, 0, 0], 0.004);
    m.box(post, [0, 0.945, -0.02], [0.06, 0.06, 0.29], [0, 0, 0], 0.005); m.box(post, [0, 0.85, -0.06], [0.045, 0.045, 0.25], [-0.8, 0, 0], 0.004);
    for (const y of [0.945, 1.35, 1.85]) m.turn(steel, [0, y, -0.134 + (y < 1 ? 0.262 : 0)], [[0.011, 0], [0.009, 0.003], [0, 0.004]], 8, [HALF, 0, 0]);
  }),
  /** Somebody lies under a sheet, on their back, head towards +x, boots out at the other end. On the ground, 1.9 m. */
  underSheet: thing('stand', [2.004, 0.277, 0.85], (m) => {
    const linen = look('cloth', (x, y, z) => blend(noise(x, y, z) > 0.5 ? 0xc4bfae : 0xd6d1c1, 0x7f7a6a, 0.6 * clamp(1 - y * 9)), { edge: 0, under: 0xa39d8b });
    const back: P2[] = [[-0.86, 0.12], [-0.7, 0.11], [-0.5, 0.17], [-0.3, 0.17], [-0.05, 0.2], [0.2, 0.25], [0.42, 0.24], [0.55, 0.15], [0.66, 0.22], [0.78, 0.25], [0.88, 0.16], [0.97, 0.02]];
    m.sheet(linen, 18, 26, (u, t) => {
      const k = t * (back.length - 1), i = Math.min(back.length - 2, Math.floor(k)), q = k - i, s = (u - 0.5) * 2, x = mix(back[i][0], back[i + 1][0], q), h = mix(back[i][1], back[i + 1][1], q), wide = x > 0.6 ? 0.2 : x > 0.1 ? 0.3 : 0.24, f = clamp((Math.abs(s) * 0.41 - wide * 0.45) / (wide * 0.75));
      return [x + 0.02 * Math.sin(s * 9 + x * 5) * f, Math.max(0.006, h * (1 - f * f * (3 - 2 * f)) + 0.014 * Math.sin(x * 13 + s * 6) * (1 - f) * f * 4), s * (0.4 + 0.025 * Math.sin(x * 11))];
    });
    const boot = look('leather', (x, y, z) => (noise(x * 3, y * 3, z * 3) > 0.4 ? 0x3d2c20 : 0x513a29), { under: 0x9a8468, wear: 0.25 }), sole = look('rubber', 0x25211d, { under: 0x6f6858, wear: 0.4 });
    for (const s of sides) m.at([-0.93, 0.055, s * 0.1], [0, 0, 0], () => m.at([0, 0, 0], [s * 0.35, 0, 0.12], () => { m.ball(boot, [0, 0.07, 0], [0.12, 0.26, 0.1], [0, 0, 0], 10, 8, (_x, y) => (y > 0 ? 0.92 : 1)); m.box(sole, [-0.052, 0.07, 0], [0.02, 0.265, 0.092], [0, 0, 0], 0.008); m.box(sole, [-0.058, -0.03, 0], [0.028, 0.07, 0.085], [0, 0, 0], 0.006); m.rod(boot, [0.0, 0.0, 0], [0.16, 0.02, 0], 0.105, 0.12, 10); }));
  }),
  /** The clock of an office, 0.3 m, without its hands. The wall is at z 0, its face looks towards -z. */
  wallClock: thing('stand', [0.304, 0.304, 0.043], (m) => {
    const dial = look('paper', (x, y) => blend(0xe9e5d8, 0xb8ae90, 0.45 * clamp(-y * 6)), { edge: 0 }), ink = look('plastic', 0x1f2124, { edge: 0 });
    m.turn(black, [0, 0, 0], [[0.142, 0], [0.15, 0.006], [0.152, 0.028], [0.147, 0.04], [0.139, 0.043], [0.135, 0.036], [0.134, 0.026]], 32, [-HALF, 0, 0]);
    m.at([0, 0, -0.026], [0, Math.PI, 0], () => {
      m.sheet(dial, 28, 3, (u, t) => { const a = u * Math.PI * 2, r = 0.136 * (1 - t); return [r * Math.cos(a), r * Math.sin(a), 0]; }, 'u');
      for (let i = 0; i < 60; i += 1) { const a = (i / 60) * Math.PI * 2, big = i % 5 === 0; if (!big && i % 5 !== 0 && i % 1) continue; m.at([0, 0, 0.0006], [0, 0, -a], () => m.flat(ink, big ? [[-0.0032, 0.1], [0.0032, 0.1], [0.0032, 0.126], [-0.0032, 0.126]] : [[-0.0008, 0.119], [0.0008, 0.119], [0.0008, 0.126], [-0.0008, 0.126]], 0)); }
      m.turn(brass, [0, 0, 0], [[0.004, 0], [0.0035, 0.009], [0, 0.0095]], 8, [HALF, 0, 0]);
    });
  }),
  /** Its two hands, pointing up. The same place as the clock; turn them with `roll`: hours / 12 or minutes / 60 of a full turn. */
  clockHour: thing('hand', [0.019, 0.098, 0.003], hand(0.08, 0.012, -0.0295)),
  clockMinute: thing('hand', [0.014, 0.14, 0.003], hand(0.115, 0.009, -0.0325)),
  /** A sign at a door: a crossbow, and a red bar through it. The middle is the origin; front towards -z. */
  noBowSign: thing('hand', [0.3, 0.3, 0.007], (m) => {
    const tin = look('lacquer', 0xddd9cc, { under: 0x6b5a48, underMetal: 1, wear: near([0.13, 0.13, 0], 0.06, 0.6) }), stop = look('lacquer', 0xa2332a, { edge: 0, under: 0x6b4a3c, wear: 0.12 }), ink = look('lacquer', 0x24262a, { edge: 0, under: 0x8a877c, wear: 0.12 });
    m.at([0, 0, 0], [0, Math.PI, 0], () => {
      m.board(tin, Array.from({ length: 24 }, (_, i): P2 => { const a = (i / 24) * Math.PI * 2; return [0.15 * Math.cos(a), 0.15 * Math.sin(a)]; }), 0.004, { round: 0.0012 });
      m.stroke(ink, [[0, -0.075], [0, 0.07]], 0.013, 0.0006, 2); m.stroke(ink, [[-0.085, 0.022], [-0.05, 0.055], [0, 0.066], [0.05, 0.055], [0.085, 0.022]], 0.011, 0.0008, 14); m.stroke(ink, [[-0.085, 0.022], [0, -0.005], [0.085, 0.022]], 0.0035, 0.0006, 8); m.stroke(ink, [[0.004, -0.04], [0.026, -0.06]], 0.01, 0.0008, 2);
      m.stroke(stop, Array.from({ length: 13 }, (_, i): P2 => { const a = (i / 12) * Math.PI * 2; return [0.128 * Math.cos(a), 0.128 * Math.sin(a)]; }), 0.022, 0.0012, 32); m.stroke(stop, [[-0.09, 0.09], [0.09, -0.09]], 0.02, 0.0016, 1);
      for (const s of sides) m.turn(steel, [0, s * 0.141, 0], [[0.005, 0], [0.004, 0.002], [0, 0.003]], 7, [HALF, 0, 0]);
    });
  }),
  /** A white pail with water in it up to 0.25 m. The next thing goes round in it. */
  fishBucket: thing('stand', [0.332, 0.36, 0.327], bucketOf(true)),
  /** The same, tipped over and empty. */
  fishBucketEmpty: thing('stand', [0.332, 0.36, 0.327], bucketOf(false)),
  /** An ornamental carp as long as a hand, white with orange. Swims towards -z with its back at the surface: put it 0.02 under it. */
  smallCarp: thing('hand', [0.062, 0.052, 0.168], (m) => {
    const skin = look('leather', (x, y, z) => (Math.sin(z * 58 + 1 + x * 30) > 0.1 && y > -0.008 ? 0xd2622a : y < -0.006 ? 0xe4ded0 : 0xdcd3c0), { rough: 0.28, edge: 0 }), fin = look('leather', 0xd9bfa2, { rough: 0.4, edge: 0 });
    // It bends to the side it goes round.
    const bend = (z: number): number => -2.1 * (z + 0.02) ** 2;
    m.sheet(skin, 12, 12, (u, t) => { const a = -u * Math.PI * 2, z = 0.056 - 0.14 * t, k = t < 0.55 ? Math.sin(clamp(0.12 + t * 1.6) * HALF) : Math.sqrt(Math.max(0, 1 - ((t - 0.55) / 0.45) ** 2.4)), r = 0.0175 * k; return [bend(z) + r * 0.78 * Math.cos(a), r * 1.12 * Math.sin(a), z]; }, 'u');
    for (const f of sides) { m.sheet(fin, 3, 4, (u, t) => { const y = (0.5 - u) * f * 2, z = 0.05 + 0.034 * t * (0.6 + 0.4 * Math.abs(y)); return [bend(z) + 0.0004 * f, y * mix(0.0075, 0.024, t), z]; }); m.sheet(fin, 1, 5, (u, t) => { const z = 0.03 - 0.06 * t, h = u * 0.014 * Math.sin(t * 2.6 + 0.3); return [bend(z) + 0.0004 * f, 0.014 + h, z]; }); }
    for (const s of sides) { for (const f of sides) m.sheet(fin, 1, 3, (u, t) => { const q = (u - 0.5) * f * s; return [s * (0.011 + 0.02 * t) + bend(-0.035), -0.005 - 0.007 * t + 0.0004 * f, -0.036 + 0.018 * t + q * 0.016 * (0.6 + 0.6 * t)]; }); m.ball(look('glass', 0x14130f), [s * 0.0092 + bend(-0.066), 0.0045, -0.066], [0.004, 0.005, 0.005], [0, 0, 0], 6, 5); }
  }),
  /** An office stamp: a turned handle, black from thumbs, on a block with rubber under it. Its foot is the origin. */
  officeStamp: thing('hand', [0.058, 0.098, 0.037], (m) => {
    const wood = look('wood', (_x, y) => blend(0x7a4a28, 0x2f1d12, clamp((y - 0.045) * 26)), { rough: 0.4, under: 0xb98a58, wear: near([0, 0.09, 0], 0.03, 0.4) });
    m.turn(wood, [0, 0.022, 0], [[0.011, 0], [0.0095, 0.012], [0.008, 0.028], [0.014, 0.05], [0.0165, 0.062], [0.013, 0.073], [0, 0.076]], 14); m.turn(brass, [0, 0.02, 0], [[0.013, 0], [0.013, 0.006], [0.01, 0.008]], 12);
    m.box(wood, [0, 0.0135, 0], [0.058, 0.017, 0.036], [0, 0, 0], 0.003); m.box(look('rubber', 0x7a2a24, { under: 0x3a1512, wear: 0.3 }), [0, 0.0025, 0], [0.054, 0.005, 0.032], [0, 0, 0], 0.001); m.box(paper(0xd8cfae), [0, 0.0135, -0.0183], [0.036, 0.011, 0.0006], [0, 0, 0], 0);
  }),
  /** The tin with the red pad, its lid open behind it. */
  stampPad: thing('hand', [0.12, 0.083, 0.107], (m) => {
    const tin = look('lacquer', 0x2c3a4a, { under: 0x9da2a5, underMetal: 1, wear: near([0, 0.02, -0.04], 0.05, 0.5) });
    m.box(tin, [0, 0.0065, 0], [0.12, 0.013, 0.078], [0, 0, 0], 0.003); m.box(look('cloth', (x, _y, z) => (Math.hypot(x - 0.012, z) < 0.026 ? 0x5a1f1b : 0x8f2f28), { edge: 0 }), [0, 0.0135, 0], [0.108, 0.003, 0.066], [0, 0, 0], 0.001);
    m.at([0, 0.013, 0.039], [0.35, 0, 0], () => { m.box(tin, [0, 0.0375, 0.002], [0.12, 0.076, 0.004], [0, 0, 0], 0.0015); }); m.rod(steel, [-0.05, 0.013, 0.0395], [0.05, 0.013, 0.0395], 0.004, 0.004, 5);
  }),
  /** Five rings on paper, on a board with two legs, and not one hole in it. The origin is the middle, 0.62 m across; front towards -z. */
  targetSheet: thing('stand', [0.678, 0.678, 0.024], (m) => {
    const ply = look('wood', (x, y, z) => (noise(x, y, z) > 0.5 ? 0x77603f : 0x8a7048), { under: 0xb99565, wear: 0.2 }), card = paper(0xded8c6);
    m.box(ply, [0, 0, 0.006], [0.67, 0.67, 0.016], [0, 0, 0.012], 0.003);
    m.at([0, 0, -0.0026], [0, Math.PI, 0], () => {
      m.sheet(card, 6, 6, (u, t) => [(u - 0.5) * 0.62, (t - 0.5) * 0.62, 0.0006 + 0.012 * clamp((u + t - 1.75) * 3) ** 2]);
      for (const [r, c] of [[0.27, 0x2a2c2e], [0.215, 0xded8c6], [0.16, 0x2a2c2e], [0.105, 0xded8c6], [0.05, 0xa2332a]] as const) m.at([0, 0, 0.0008 + (0.27 - r) * 0.006], [0, 0, 0], () => m.disc(look('paper', c, { edge: 0, under: 0x9a927c, wear: 0.12 }), [0, 0, 0], r, 30, [HALF, 0, 0]));
      for (const x of sides) for (const y of sides) if (x + y < 2) m.turn(steel, [x * 0.295, y * 0.295, 0], [[0.006, 0], [0.005, 0.002], [0, 0.0025]], 7, [HALF, 0, 0]);
    });
  }),

  // ---- One 3D printer, taken apart. They lie; their origin is under them.
  /** The bed sheet they lie on, with a pencil line for each row. 3.5 m along x; put the parts at 0.012. */
  partCloth: thing('stand', [3.523, 0.016, 1.823], (m) => {
    const linen = look('cloth', (x, _y, z) => { for (const r of [-0.13, 0.21, 0.56]) if (Math.abs(z - r) < 0.018 && Math.abs(x) < 1.66) return 0x8d8a80; return noise(x, 0, z) > 0.75 ? 0xb9b29d : noise(x + 3, 0, z) > 0.4 ? 0xcdc7b5 : 0xd8d3c3; }, { edge: 0, under: 0x9a937f });
    const hem = (v: number): number => clamp((Math.abs(v) - 0.94) * 16);
    m.sheet(linen, 44, 34, (u, t) => { const x = (u - 0.5) * 2, z = (0.5 - t) * 2; return [x * 1.75 + 0.012 * Math.sin(z * 6) * hem(x), 0.007 + 0.0022 * Math.sin(x * 9 + z * 4) + 0.008 * hem(z) * (0.5 + 0.5 * Math.sin(x * 21)) + 0.008 * hem(x) * (0.5 + 0.5 * Math.sin(z * 13)), z * 0.9 + 0.012 * Math.sin(x * 8) * hem(z)]; });
  }),
  /** Frame below, with its feet and a rail for the bed. */
  partFrame: thing('stand', [0.54, 0.063, 0.5], (m) => {
    for (const s of sides) { m.box(black, [0, 0.04, s * 0.23], [0.54, 0.04, 0.04], [0, 0, 0], 0.004); m.box(black, [s * 0.25, 0.04, 0], [0.04, 0.04, 0.42], [0, 0, 0], 0.004); for (const z of sides) { m.turn(look('rubber', 0x3a3a3c, { under: 0x6f6f70, wear: 0.2 }), [s * 0.25, 0, z * 0.23], [[0.016, 0], [0.019, 0.004], [0.017, 0.021]], 10); m.disc(dark, [s * 0.25, 0.0605, z * 0.23], 0.007, 8); m.box(steel, [s * 0.2, 0.0615, z * 0.23], [0.055, 0.003, 0.03], [0, 0, 0], 0.001); } }
    for (const s of sides) m.rod(steel, [s * 0.09, 0.05, -0.215], [s * 0.09, 0.05, 0.215], 0.012, 0.012, 7);
  }),
  /** Its four posts side by side. */
  partPosts: thing('stand', [0.221, 0.041, 0.487], (m) => { for (let i = 0; i < 4; i++) m.at([-0.09 + 0.06 * i, 0, 0.008 * w(i * 3)], [0, 0.02 * w(i), 0], () => { m.box(black, [0, 0.02, 0], [0.04, 0.04, 0.48], [0, 0, 0], 0.004); m.box(dark, [0, 0.0402, 0], [0.007, 0.001, 0.47], [0, 0, 0], 0); for (const s of sides) m.disc(steel, [0, 0.02, s * 0.2405], 0.006, 8, [s * HALF, 0, 0]); }); }, ),
  /** The bed: a black plate with a silver one under it, four springs, the last thing it made still on it. */
  partBed: thing('stand', [0.38, 0.037, 0.398], (m) => {
    m.box(steel, [0, 0.026, 0], [0.38, 0.004, 0.36], [0, 0, 0], 0.0015); m.box(look('plastic', (x, _y, z) => (noise(x * 2, 0, z * 2) > 0.5 ? 0x2c2d31 : 0x1f2023), { rough: 0.75, under: 0x8a7a5a, wear: near([0, 0.03, 0], 0.13, 0.5) }), [0, 0.031, 0], [0.35, 0.005, 0.33], [0, 0, 0], 0.0015);
    for (const x of sides) for (const z of sides) { m.tube(brass, Array.from({ length: 13 }, (_, i): Vec3 => [x * 0.17 + 0.007 * Math.cos(i * 1.57), 0.002 + 0.0018 * i, z * 0.16 + 0.007 * Math.sin(i * 1.57)]), 0.002, 4, 26); }
    m.box(paper(0xcfc9bb), [0.02, 0.0355, 0.01], [0.13, 0.005, 0.03], [0, 0.2, 0], 0.001); m.tube(black, [[0.05, 0.022, 0.175], [0.06, 0.012, 0.2], [0.03, 0.005, 0.215], [-0.03, 0.005, 0.205]], 0.007, 5, 8);
  }),
  /** Two rods with the red head on them, its brass nozzle, a fan. */
  partHead: thing('stand', [0.124, 0.091, 0.46], (m) => {
    for (const s of sides) m.rod(steel, [s * 0.025, 0.045, -0.23], [s * 0.025, 0.045, 0.23], 0.01, 0.01, 8); for (const s of sides) m.box(red, [0, 0.03, s * 0.2], [0.08, 0.06, 0.03], [0, 0, 0], 0.004);
    m.box(red, [0, 0.047, 0.03], [0.075, 0.075, 0.075], [0, 0, 0], 0.008); m.rod(brass, [0.036, 0.05, 0.03], [0.064, 0.05, 0.03], 0.013, 0.004, 8); m.at([0, 0.086, 0.03], [0, 0, 0], () => fan(m, 0.04));
    m.tube(black, [[-0.03, 0.07, 0.03], [-0.055, 0.06, 0.06], [-0.05, 0.007, 0.1], [-0.02, 0.005, 0.15], [-0.055, 0.005, 0.18]], 0.006, 5, 14);
  }),
  /** The box that gives it power. */
  partPower: thing('stand', [0.208, 0.051, 0.11], (m) => { m.box(steel, [0, 0.025, 0], [0.2, 0.05, 0.11], [0, 0, 0], 0.002); for (let i = 0; i < 9; i++) for (const k of [0, 1]) m.box(dark, [-0.07 + 0.014 * i, 0.0503, -0.02 + 0.035 * k], [0.005, 0.0008, 0.025], [0, 0, 0], 0); m.box(paper(0xd6cf9e), [0.075, 0.0503, 0], [0.035, 0.0008, 0.07], [0, 0, 0], 0); m.box(black, [-0.102, 0.018, 0], [0.012, 0.02, 0.09], [0, 0, 0], 0.002); for (let i = 0; i < 7; i++) m.disc(brass, [-0.102, 0.0285, -0.036 + 0.012 * i], 0.0035, 6); }),
  /** Its brain: a green board, a small screen, a ribbon between them. */
  partBoard: thing('stand', [0.14, 0.019, 0.216], (m) => {
    const green = look('plastic', (x, _y, z) => (Math.sin(x * 420) * Math.sin(z * 260) > 0.55 ? 0x3c7a55 : 0x1f5236), { rough: 0.45, under: 0xa9853f, wear: 0.05 });
    m.box(green, [0, 0.006, 0.05], [0.14, 0.002, 0.11], [0, 0, 0], 0); for (const x of sides) for (const z of sides) m.rod(steel, [x * 0.063, 0, 0.05 + z * 0.048], [x * 0.063, 0.008, 0.05 + z * 0.048], 0.006, 0.006, 6);
    for (let i = 0; i < 5; i++) m.box(dark, [-0.05 + 0.024 * i, 0.012, 0.035], [0.014, 0.012, 0.014], [0, 0, 0], 0.001); m.box(black, [0.01, 0.0085, 0.066], [0.022, 0.003, 0.022], [0, 0, 0], 0.0005); for (const x of [-0.05, -0.02, 0.045]) m.box(paper(0xd9d5c8), [x, 0.0115, 0.096], [0.018, 0.009, 0.008], [0, 0, 0], 0.001);
    m.box(green, [0.01, 0.005, -0.07], [0.11, 0.002, 0.07], [0, 0.12, 0], 0); m.box(look('glass', 0x33506a, { edge: 0 }), [0.01, 0.0095, -0.07], [0.085, 0.007, 0.042], [0, 0.12, 0], 0.001); m.rod(black, [0.0, 0.006, -0.0375], [0.0, 0.0195, -0.0375], 0.013, 0.012, 9);
    strap(m, look('cloth', (x) => (x < -0.047 ? 0xa3362c : 0x9a9d9f), { edge: 0 }), 8, (t) => [-0.04 - 0.01 * Math.sin(t * 3), 0.009 + 0.008 * Math.sin(t * Math.PI), mix(0.0, -0.055, t)], () => [0.009, 0, 0], [0, 1, 0], 0.001);
  }),
  /** A spool of grey thread, a third left. Lies on its side. */
  partSpool: thing('stand', [0.2, 0.066, 0.231], (m) => {
    for (const y of [0.003, 0.063]) m.turn(black, [0, y, 0], [[0.028, -0.003], [0.098, -0.003], [0.1, 0], [0.098, 0.003], [0.028, 0.003]], 24); m.turn(look('plastic', (_x, y) => (Math.sin(y * 1500) > 0 ? 0xbdb8ab : 0x8f8b80), { edge: 0 }), [0, 0, 0], [[0.056, 0.005], [0.058, 0.02], [0.056, 0.061]], 22); m.sheet(black, 14, 1, (u, t) => [0.028 * Math.cos(u * Math.PI * 2), 0.066 * t, 0.028 * Math.sin(u * Math.PI * 2)], 'u');
    m.tube(look('plastic', (_x, _y, z) => (z > 0.1 ? 0xc9c4b7 : 0xaaa69a), { edge: 0 }), [[0.05, 0.04, 0.026], [0.03, 0.035, 0.08], [-0.03, 0.02, 0.12], [-0.06, 0.004, 0.13]], 0.003, 4, 10);
  }),
  /** One of its motors, 42 mm, with a pulley and its tail of wires. */
  partMotor: thing('hand', [0.042, 0.063, 0.114], (m) => {
    m.box(steel, [0, 0.005, 0], [0.042, 0.01, 0.042], [0, 0, 0], 0.003); m.box(black, [0, 0.02, 0], [0.041, 0.021, 0.041], [0, 0, 0], 0.005); m.box(steel, [0, 0.035, 0], [0.042, 0.01, 0.042], [0, 0, 0], 0.003); m.turn(steel, [0, 0.04, 0], [[0.011, 0], [0.011, 0.002], [0.003, 0.002]], 12); m.rod(steel, [0, 0.04, 0], [0, 0.063, 0], 0.005, 0.005, 6); m.turn(brass, [0, 0.047, 0], [[0.0025, 0], [0.008, 0], [0.008, 0.003], [0.006, 0.0035], [0.006, 0.011], [0.008, 0.0115], [0.008, 0.014], [0.0025, 0.014]], 12);
    for (const x of sides) for (const z of sides) m.disc(dark, [x * 0.0155, 0.0403, z * 0.0155], 0.0022, 6); const wire = (c: number) => look('rubber', c, { edge: 0 });
    for (const [i, c] of [0xa3362c, 0x2f4a7a, 0x2f6b42, 0x232427].entries()) m.tube(wire(c), [[-0.0045 + 0.003 * i, 0.004, 0.02], [-0.004 + 0.003 * i, 0.003, 0.045], [0.004 * w(i), 0.002 + 0.001 * i, 0.07], [-0.0045 + 0.003 * i + 0.006, 0.002, 0.092]], 0.0025, 4, 7);
  }),
  /** A fan, 40 mm. */
  partFan: thing('hand', [0.04, 0.011, 0.04], (m) => m.at([0, 0.0055, 0], [0, 0, 0], () => fan(m, 0.04))),
  /** A pulley with teeth for a belt. */
  partPulley: thing('hand', [0.06, 0.03, 0.06], (m) => {
    m.turn(steel, [0, 0, 0], [[0.006, 0], [0.028, 0], [0.03, 0.002], [0.03, 0.005], [0.025, 0.006]], 20); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; m.box(steel, [0.0235 * Math.cos(a), 0.012, 0.0235 * Math.sin(a)], [0.004, 0.0135, 0.005], [0, -a, 0], 0); } m.turn(steel, [0, 0, 0], [[0.0225, 0.005], [0.0225, 0.0185]], 16);
    m.turn(steel, [0, 0, 0], [[0.025, 0.018], [0.03, 0.019], [0.03, 0.021], [0.013, 0.022], [0.012, 0.029], [0.0055, 0.03]], 20); m.disc(dark, [0, 0.0295, 0], 0.0056, 10); m.rod(dark, [0.011, 0.0255, 0], [0.0135, 0.0255, 0], 0.004, 0.004, 6);
  }),
  /** Twenty-one bearings in a row, a metre of them, along x. */
  partBearings: thing('stand', [1.001, 0.009, 0.031], line(21, (m, i, k) => { m.turn(steel, [0, 0, 0], [[0.012 * k, 0], [0.012 * k, 0.009 * k], [0.0095 * k, 0.0095 * k], [0.0055 * k, 0.0085 * k]], 10); m.disc(i % 4 ? dark : brass, [0, 0.0084 * k, 0], 0.0058 * k, 8); })),
  /** Twenty-one springs. */
  partSprings: thing('stand', [0.991, 0.009, 0.038], line(21, (m, i, k) => { m.tube(i % 5 === 2 ? brass : steel, Array.from({ length: 13 }, (_, j): Vec3 => [0.0045 * Math.cos(j * 1.57), 0.0055 + 0.0045 * Math.sin(j * 1.57), (j - 6) * 0.0024 * k]), 0.0016, 3, 18); })),
  /** Twenty-one nuts and washers, one after the other. */
  partNuts: thing('stand', [0.993, 0.006, 0.024], line(21, (m, i, k) => { if (i % 2) { m.turn(steel, [0, 0, 0], [[0.0085 * k, 0], [0.0085 * k, 0.0018], [0.0035 * k, 0.0018]], 10); m.disc(dark, [0, 0.0011, 0], 0.0036 * k, 6); } else { m.turn(brass, [0, 0, 0], [[0.0075 * k, 0], [0.0075 * k, 0.006 * k], [0.0035 * k, 0.0062 * k]], 6); m.disc(dark, [0, 0.0061 * k, 0], 0.0036 * k, 6); } })),
  /** A screw, 45 mm, with a round head and a six-sided hole. The one that is missing is the same. Lies along x. */
  partScrew: thing('hand', [0.046, 0.013, 0.013], (m) => {
    m.at([0, 0.0065, 0], [0, 0, 0], () => { m.rod(dark, [0.012, 0, 0], [0.0225, 0, 0], 0.013, 0.013, 12); m.disc(look('metal', 0x101113, { edge: 0 }), [0.0228, 0, 0], 0.0035, 6, [0, 0, -HALF]); });
    m.at([0, 0.0045, 0], [0, 0, 0], () => { m.sheet(dark, 22, 7, (u, t) => { const x = 0.0125 - 0.036 * u, a = -t * Math.PI * 2, r = 0.0035 + 0.0008 * (Math.round(u * 22) % 2) - 0.002 * clamp(u * 20 - 19); return [x, r * Math.cos(a), -r * Math.sin(a)]; }, 'v'); m.disc(dark, [-0.0235, 0, 0], 0.0017, 6, [0, 0, HALF]); });
  }),
};

function fan(m: Make, size: number): void {
  const h = size / 2, f = black;
  for (const s of sides) { m.box(f, [0, 0, s * (h - 0.0015)], [size, 0.0105, 0.003], [0, 0, 0], 0.001); m.box(f, [s * (h - 0.0015), 0, 0], [0.003, 0.0105, size - 0.006], [0, 0, 0], 0.001); }
  for (const x of sides) for (const z of sides) m.box(f, [x * (h - 0.0045), 0, z * (h - 0.0045)], [0.006, 0.0105, 0.006], [0, 0, 0], 0); m.turn(f, [0, -0.005, 0], [[0.0085, 0], [0.0085, 0.0095], [0, 0.0098]], 12); m.disc(paper(0xc9c3a8), [0, 0.0049, 0], 0.0065, 12);
  for (let i = 0; i < 7; i++) m.at([0, 0, 0], [0, (i / 7) * Math.PI * 2, 0], () => m.box(look('plastic', 0x34373c, { under: 0x5f6165, wear: 0.1 }), [0.0125, 0, 0], [0.009, 0.0012, 0.009], [0.6, 0, 0], 0));
  for (const s of sides) m.box(f, [s * 0.0135, -0.0048, 0], [0.011, 0.001, 0.003], [0, 0, 0], 0);
}

