import type { Vec3 } from '../../../shared/types.ts';
import { blend, clamp, look, mix, near, sides, thing, w, type Draw, type Look, type Make, type P2 } from './make.ts';

// Mission 5, the acts under and over the lake: what lives in it, what grows in it, the birds, the boats, the sky ride.
// The one in the lake is built like the blind salamander that lives only under this town: wet skin without scales, a groove
// between every two ribs, a torn fin along the back, pale where light has never been. Its head is nowhere to be seen, as the
// mission wants it.

const HALF = Math.PI / 2;
const noise = (x: number, y: number, z: number): number => Math.sin(x * 1.9 + y * 1.1) * Math.sin(z * 2.3 - x * 0.7) + 0.6 * Math.sin(y * 4.1 + z * 5.3 + x * 3.7);
const steel = look('metal', (x, y, z) => (Math.sin(y * 19 + x * 11) * Math.sin(z * 15 + y * 5) > 0.45 ? 0x5f3a24 : 0x565a58), { rough: 0.6, under: 0x8a8d8a, wear: 0.15 }), rust = look('metal', (x, y, z) => (Math.sin(y * 33 + x * 21) * Math.sin(z * 27 + 1) > 0.3 ? 0x7a4426 : 0x4a2c1c), { rough: 0.85, under: 0x8a7a66 });
const old = look('wood', (x, y, z) => (y < 0.16 ? blend(0x2e3a28, 0x5d5140, y * 6) : noise(x * 9, y * 3, z * 9) > 0.5 ? 0x6a5c48 : 0x544836), { under: 0x8a7a60, wear: 0.12 });

/** A ribbon that is green on both sides: `way` gives its middle, `wide` its breadth across `side`. */
function blade(m: Make, l: Look, n: number, way: (t: number) => Vec3, wide: (t: number) => number, side: (t: number) => Vec3): void {
  // Two faces, a hair apart, so that light falls on either of them as it should.
  for (const f of sides) m.sheet(l, 1, n, (u, t) => { const p = way(t), q = side(t), b = Math.max(wide(t), 0.0015) * (u - 0.5) * f; return [p[0] + q[0] * b - q[2] * f * 0.001, p[1], p[2] + q[2] * b + q[0] * f * 0.001]; });
}

/** Ribs, fin, skin. Nine metres of it, along z. */
const back: Draw = (m) => {
  const L = 9, thick = (z: number): number => { const k = Math.abs(z) / (L / 2); return k > 0.999 ? 0 : k < 0.62 ? 1 - 0.06 * (k / 0.62) ** 2 : 0.94 * Math.sqrt(1 - ((k - 0.62) / 0.38) ** 2 * 0.98 - (k > 0.98 ? 0.02 * (k - 0.98) / 0.02 : 0)); };
  const groove = (z: number): number => 1 - 0.03 * Math.max(0, Math.cos((z / 1.286) * Math.PI * 2)) ** 5;
  const skin = look('leather', (x, y, z) => { const n = noise(x, y, z), up = clamp((y + 1.5) / 2.2), c = blend(0x8c8a78, n > 0.55 ? 0x333d33 : n < -0.7 ? 0x141a18 : 0x202823, up); return Math.cos((z / 1.286) * Math.PI * 2) > 0.8 ? blend(c, 0x0c100f, 0.55) : c; }, { rough: 0.6, edge: 0, under: 0x6d7466, wear: (x, y) => 0.12 * clamp(y) });
  m.sheet(skin, 26, 42, (u, t) => {
    const a = u * Math.PI * 2, z = (t - 0.5) * L, r = thick(z) * groove(z), s = Math.sin(a);
    // Flatter below than above, and never quite the same on both sides.
    return [3.0 * r * Math.cos(a) * (1 + 0.02 * Math.sin(z * 1.7)), -0.2 + r * s * (s > 0 ? 2.3 : 1.9), z];
  }, 'u');
  // The fin: low, soft, torn in two places.
  const fin = look('leather', (_x, y, z) => (y > 2.2 ? 0x6d6a58 : Math.sin(z * 9) > 0.7 ? 0x4a4c40 : 0x272e28), { rough: 0.7, edge: 0 });
  m.sheet(fin, 3, 44, (u, t) => { const z = mix(-3.9, 3.9, t), top = -0.2 + 2.3 * thick(z), k = Math.round(u * 3) % 3, torn = Math.exp(-(((z - 1.1) / 0.1) ** 2)) + Math.exp(-(((z + 2.2) / 0.16) ** 2)), h = (0.3 + 0.05 * Math.sin(z * 5.3)) * (1 - 0.8 * torn) * Math.sin(Math.PI * clamp(t * 0.94 + 0.03)); return k === 2 ? [0.07 * Math.sin(z * 2.1), top + h, z] : [k ? 0.11 : -0.11, top - 0.16, z]; }, 'u');
  // Pores in a row along its flank, one for each rib. They are pale, and each looks as if it were an eye.
  for (const s of sides) for (let i = 0; i < 6; i++) { const z = (i - 2.5) * 1.286, r = thick(z), a = 0.3; m.ball(look('leather', (_x, _y, zz) => (Math.abs(zz) < 0.1 ? 0x1a1d1a : 0x5f5d50), { rough: 0.5, edge: 0 }), [s * 3.0 * r * Math.cos(a), -0.2 + 2.3 * r * Math.sin(a), z], [0.16, 0.24, 0.36], [0, 0, s * 0.4], 8, 5); }
};

const slate = look('cloth', (x, y, z) => { const n = Math.sin(z * 60 + y * 25) * Math.sin(x * 70 + z * 9); return n > 0.45 ? 0x8693a0 : n < -0.5 ? 0x505c69 : 0x6b7885; }, { edge: 0, rough: 0.85 }), pale = look('cloth', (_x, y, z) => (Math.sin(y * 90) * Math.sin(z * 70) > 0.4 ? 0x9aa0a4 : 0xc9c8c0), { edge: 0, rough: 0.85 }), black = look('cloth', 0x20262c, { edge: 0 });
const shank = look('leather', 0x4d4436, { edge: 0, rough: 0.6 }), horn = look('plastic', (_x, y) => (y > 0.1 ? 0x8a7a3a : 0xc9a544), { edge: 0 });
/** Head, bill, eye and plume of a heron that looks towards -z. */
function heronHead(m: Make, at: Vec3, tip = 0): void {
  m.at(at, [tip, 0, 0], () => {
    m.ball(pale, [0, 0, 0], [0.056, 0.062, 0.13], [0, 0, 0], 10, 7); m.rod(horn, [0, -0.004, -0.045], [0, -0.012, -0.2], 0.03, 0.004, 7);
    for (const s of sides) { m.ball(black, [s * 0.02, 0.022, 0.02], [0.022, 0.014, 0.13], [-0.06, s * 0.08, 0], 7, 4); m.ball(look('glass', 0xd8b030, { rough: 0.1 }), [s * 0.0255, 0.008, -0.03], [0.008, 0.014, 0.014], [0, 0, 0], 6, 4); m.tube(black, [[s * 0.012, 0.022, 0.06], [s * 0.014, 0.012, 0.13], [s * 0.01, -0.012, 0.19]], (t) => 0.009 - 0.007 * t, 4, 5); }
  });
}
/** One wing, spread: `span` from the shoulder outwards, `lift` how far its hand is up. Ragged behind, dark at the tips. */
function wing(m: Make, s: number, root: Vec3, span: number, chord: number, lift: number, body: Look, tips: number, cover: number): void {
  const l = { ...body, c: (_x: number, _y: number, z: number): number => { const u = clamp((Math.abs(_x) - Math.abs(root[0])) / span), k = (z - root[2]) / chord; return k > 0.25 - 0.3 * u ? tips : k < -0.32 ? cover : (body.c as (a: number, b: number, c: number) => number)(_x, _y, z); } };
  const f = (u: number, t: number, below: number): Vec3 => { const bend = Math.sin(u * Math.PI * 0.55), c = chord * (1 - 0.45 * u ** 3), fingers = u > 0.6 ? 0.22 * chord * Math.abs(Math.sin(u * 34)) : 0.05 * chord * Math.abs(Math.sin(u * 40)); return [root[0] + s * span * u, root[1] + lift * bend * u + 0.1 * chord * Math.sin(Math.PI * t) * (1 - u) - below, root[2] - c * 0.42 - 0.12 * chord * Math.sin(Math.PI * u) + (c - fingers) * t]; };
  const n = 16;
  // From above and from below, with a hand of feathers between them.
  m.sheet(l, n, 4, (u, t) => f(s > 0 ? 1 - u : u, t, 0)); m.sheet({ ...l, c: blend(tips, 0xb8bcbc, 0.35) }, n, 4, (u, t) => f(s > 0 ? u : 1 - u, t, 0.012 * (1 - u) + 0.003));
}
const heronAir = (lift: number): Draw => (m) => {
  m.ball(slate, [0, 0, 0.02], [0.17, 0.17, 0.52], [0.05, 0, 0], 14, 9); m.sheet(slate, 6, 3, (u, t) => [mix(-1, 1, u) * mix(0.05, 0.09, t), 0.01 + 0.02 * Math.sin(u * Math.PI), mix(0.2, 0.42, t)]); m.sheet(black, 6, 3, (u, t) => [mix(1, -1, u) * mix(0.05, 0.09, t), 0.004 + 0.02 * Math.sin(u * Math.PI), mix(0.2, 0.42, t)]);
  // It flies with its neck drawn in and its legs behind it: that is how one tells it from a crane.
  m.tube(pale, [[0, 0.01, -0.18], [0, -0.05, -0.27], [0, -0.055, -0.36], [0, 0.01, -0.395], [0, 0.065, -0.36]], (t) => 0.075 - 0.032 * t, 8, 12); heronHead(m, [0, 0.065, -0.36], 0.05);
  for (const s of sides) { m.tube(shank, [[s * 0.03, -0.03, 0.2], [s * 0.028, -0.035, 0.45], [s * 0.026, -0.05, 0.72]], 0.013, 5, 6); for (const a of [-0.25, 0, 0.25]) m.rod(shank, [s * 0.026, -0.05, 0.71], [s * 0.026 + 0.09 * Math.sin(a), -0.058, 0.71 + 0.09 * Math.cos(a)], 0.008, 0.004, 4); wing(m, s, [s * 0.05, 0.04, -0.04], 0.87, 0.36, lift, slate, 0x262d35, 0x8d98a2); }
};

const soot = look('cloth', (x, y, z) => { const n = Math.sin(z * 90 + y * 40) * Math.sin(x * 80); return y > 0.27 ? 0x17191b : n > 0.4 ? 0x4b4f52 : 0x34383b; }, { edge: 0, rough: 0.8 }), ivory = look('plastic', (_x, y) => (y > 0.115 && y < 0.132 ? 0x5a2a26 : 0xe2dcc8), { edge: 0 });
function cootHead(m: Make, at: Vec3): void {
  m.at(at, [0, 0, 0], () => { m.ball({ ...soot, c: 0x17191b }, [0, 0, 0], [0.052, 0.056, 0.064], [0, 0, 0], 10, 7); m.ball(ivory, [0, 0.014, -0.028], [0.017, 0.03, 0.014], [0.4, 0, 0], 6, 4); m.rod({ ...ivory, c: (_x, y) => (y > 0.026 && y < 0.034 ? 0x5a2a26 : 0xe2dcc8) }, [0, 0.002, -0.026], [0, -0.008, -0.063], 0.02, 0.006, 6); for (const s of sides) m.ball(look('glass', 0x8a1c18), [s * 0.0245, 0.008, -0.013], [0.006, 0.009, 0.009], [0, 0, 0], 6, 4); });
}
const cootAir = (lift: number): Draw => (m) => {
  m.ball(soot, [0, 0, 0], [0.13, 0.12, 0.27], [0, 0, 0], 12, 8); m.tube(soot, [[0, 0.01, -0.1], [0, 0.03, -0.17], [0, 0.04, -0.21]], (t) => 0.075 - 0.03 * t, 7, 6); cootHead(m, [0, 0.045, -0.225]);
  for (const s of sides) { wing(m, s, [s * 0.04, 0.03, -0.02], 0.28, 0.16, lift, soot, 0x191b1d, 0x53585b); m.tube(look('leather', 0x8a8c4a, { edge: 0 }), [[s * 0.025, -0.035, 0.08], [s * 0.027, -0.05, 0.15], [s * 0.03, -0.05, 0.22]], 0.009, 5, 4); m.ball(look('leather', 0x6f7a48, { edge: 0 }), [s * 0.03, -0.052, 0.24], [0.035, 0.008, 0.075], [0, 0, 0], 6, 4); }
};

const pine = look('wood', (x, y, z) => (y < 0.02 ? 0x33402f : noise(x * 5, y * 8, z * 2) > 0.7 ? 0x9a9a88 : 0x5b7468), { under: 0x8a7552, wear: (x, y) => (y > 0.27 ? 0.75 : 0.18) });
const hull = look('lacquer', (x, y, z) => (y < -0.12 ? 0x2f3d31 : y < 0.12 ? 0x2b6076 : noise(x * 2, y * 6, z * 2) > 0.8 ? 0x9a8f74 : 0xc9c7bb), { under: 0x6a4a34, wear: 0.12, rough: 0.55 });
/** Half the breadth of the boat at z, from bow (-1) to stern (1). */
const beam = (k: number, wide: number, bow: number): number => wide * (k < 0 ? mix(1, bow, (-k) ** 2.4) : 1 - 0.06 * k * k);
/** Two skins and what lies on top of them: the side of a boat with a flat floor. */
function sideOf(m: Make, l: Look, s: number, long: number, wide: number, bow: number, low: number, high: (k: number) => number, flare: number): void {
  const p = (t: number, u: number, inn: number): Vec3 => { const k = mix(-1, 1, t), b = beam(k, wide, bow); return [s * (b * mix(flare, 1, u) - inn), mix(low + 0.12 * clamp(-k - 0.55), high(k), u), (k * long) / 2]; };
  m.sheet(l, 14, 3, (u, t) => p(s > 0 ? 1 - u : u, t, 0)); m.sheet(l, 14, 3, (u, t) => p(s > 0 ? u : 1 - u, t, 0.03));
  m.tube({ ...l, c: 0x6b5338, of: 'wood', wear: 0.5, under: 0xa08a64 }, Array.from({ length: 9 }, (_, i) => p(i / 8, 1, 0.015)), 0.055, 6, 16);
}

const fibre = (a: number, b: number): Look => look('lacquer', (x, y, z) => { const wave = 0.56 + 0.07 * Math.sin(z * 4.4 + x); return noise(x * 6, y * 5, z * 6) > 0.95 ? 0x5f6b58 : y > wave ? a : b; }, { rough: 0.38, under: 0xcfcaba, wear: 0.1 });

export const depths = {
  /** A piece of the one in the lake, 9 m, without beginning or end. Several in a row, 5.4 m apart, are one body. Its back is 2.1 m above the origin, its belly 2.1 m below. */
  deepBack: thing('stand', [6.087, 4.526, 9], back),
  /** The one in the lake, as much of it as comes out of the water: one smooth back, 12 m, highest a third behind its front (-z), and under water at both ends. The water stands 0.6 m below its top, which is at the origin's height plus 0.75. */
  longBack: thing('stand', [2.178, 3.326, 12], (m) => {
    // Slate, in long stripes, with pale old scars across it.
    const slate = look('leather', (x, y, z) => { const n = noise(x * 5, y * 5, z * 0.5), c = blend(0x262f2c, 0x0b0f0e, clamp(n * 0.9 + 0.5)); return blend(c, 0x6a6f5e, clamp((noise(x * 2.2 + z * 0.7, y * 2, z * 3.1) - 0.62) * 4) * 0.7 + clamp((noise(x * 9, y * 9, z * 9) - 0.7) * 5) * 0.4); }, { rough: 0.46, edge: 0 });
    const top = (t: number): number => { const z = (t - 0.36) / (t < 0.36 ? 0.36 : 0.64); return 0.75 - 2.1 * Math.abs(z) ** (t < 0.36 ? 2.2 : 1.7); }, thick = (t: number): number => 0.98 * Math.sin(Math.PI * clamp(t * 0.86 + 0.11)) ** 0.6;
    m.sheet(slate, 20, 96, (u, t) => { const a = u * Math.PI * 2, s = Math.sin(a), r = thick(t); return [r * 1.05 * Math.cos(a) + 0.32 * Math.sin(t * 5.2 - 0.8), top(t) - r + r * s + (s > 0.86 ? (s - 0.86) * (0.7 + (t > 0.4 ? 1.1 * Math.max(0, Math.cos((t - 0.4) * 88)) * Math.max(0, 1 - (t - 0.4) / 0.42) : 0)) : 0) + 0.035 * Math.sin(t * 31 + a * 2) * Math.max(0, s), (t - 0.36) * 12]; }, 'u');
  }),
  /** Five roof tiles that lie loose over the place where somebody knocks from below. */
  knockedTiles: thing('stand', [0.642, 0.066, 0.554], (m) => {
    for (const [x, z, yaw, tip, c] of [[-0.12, -0.1, 0.2, 0.1, 0x7d5a4e], [0.04, -0.15, 1.4, -0.12, 0x6a4b42], [0.15, 0.03, 0.5, 0.05, 0x8c6a5c], [-0.03, 0.1, 2.2, 0.16, 0x54423c], [-0.17, 0.12, 0.9, -0.06, 0x7d5a4e]] as const) m.at([x, 0.03, z], [tip, yaw, 0], () => m.box(look('earth', c, { rough: 0.85 }), [0, 0, 0], [0.2, 0.016, 0.28]));
  }),
  /** Real iron, from the mermaid show: three barbs, and gold paint that is nearly gone. Stands on its foot. */
  trident: thing('hand', [0.366, 1.8, 0.068], (m) => {
    const gold = look('metal', (x, y, z) => (Math.sin(y * 31 + x * 40) * Math.sin(y * 13 + z * 50 + 2) > 0.1 ? 0x6b4a2c : 0x9c7a34), { rough: 0.6, under: 0x7d5a38, wear: 0.25 });
    m.rod(gold, [0, 0.01, 0], [0, 1.32, 0], 0.036, 0.032, 10); m.ball(gold, [0, 0.025, 0], [0.055, 0.05, 0.055], [0, 0, 0], 10, 6); for (const y of [0.42, 0.47, 0.98, 1.03]) m.turn(gold, [0, y, 0], [[0.016, -0.012], [0.025, -0.005], [0.025, 0.005], [0.016, 0.012]], 12);
    // Twine where she held it, green now.
    m.turn(look('cloth', (_x, y) => (Math.sin(y * 420) > 0 ? 0x5a6248 : 0x3a4232), { edge: 0 }), [0, 0.72, 0], [[0.019, -0.13], [0.023, -0.12], [0.022, 0], [0.024, 0.12], [0.019, 0.13]], 10);
    m.turn(gold, [0, 1.3, 0], [[0.016, 0], [0.034, 0.02], [0.03, 0.045], [0.018, 0.06]], 12); m.tube(gold, [[-0.155, 1.62, 0], [-0.165, 1.48, 0], [-0.12, 1.385, 0], [0, 1.36, 0], [0.12, 1.385, 0], [0.165, 1.48, 0], [0.155, 1.62, 0]], 0.028, 8, 24); m.rod(gold, [0, 1.35, 0], [0, 1.68, 0], 0.028, 0.022, 8);
    for (const [x, y] of [[-0.155, 1.6], [0, 1.655], [0.155, 1.6]] as const) m.board({ ...gold, wear: 0.4 }, [[x - 0.028, y], [x - 0.01, y + 0.012], [x + 0.01, y + 0.012], [x + 0.028, y], [x, y + 0.145]], 0.014, { round: 0.005 });
  }),
  /** Grey heron of this country, 1.2 m, standing as it stands all day. */
  heron: thing('stand', [0.22, 1.206, 0.656], (m) => {
    for (const s of sides) { m.tube(shank, [[s * 0.035, 0.66, 0.07], [s * 0.035, 0.36, 0.1], [s * 0.04, 0.02, 0.05]], (t) => 0.016 - 0.004 * t, 6, 8); m.ball(shank, [s * 0.035, 0.36, 0.1], [0.022, 0.03, 0.024], [0, 0, 0], 6, 5); for (const a of [-0.45, 0, 0.45, 3.1]) m.rod(shank, [s * 0.04, 0.012, 0.05], [s * 0.04 + 0.095 * Math.sin(a), 0.005, 0.05 - 0.095 * Math.cos(a)], 0.01, 0.005, 4); m.ball(look('cloth', 0x8a5f42, { edge: 0 }), [s * 0.035, 0.63, 0.065], [0.055, 0.15, 0.07], [0, 0, 0], 8, 6); }
    m.ball(slate, [0, 0.735, 0.08], [0.17, 0.2, 0.46], [0.5, 0, 0], 14, 9);
    // Folded wings, long grey feathers over them, black at the shoulder.
    for (const s of sides) { m.ball({ ...slate, c: (x, y, z) => (z < -0.16 ? 0x20262c : z > 0.13 ? 0x39434d : (slate.c as (a: number, b: number, c: number) => number)(x, y, z)) }, [s * 0.07, 0.74, 0.1], [0.07, 0.17, 0.5], [0.52, 0, 0], 12, 9); for (let i = 0; i < 3; i++) m.tube(look('cloth', 0xa4adb4, { edge: 0 }), [[s * (0.05 + 0.02 * i), 0.81 - 0.02 * i, 0.06], [s * (0.07 + 0.018 * i), 0.7 - 0.02 * i, 0.24], [s * (0.06 + 0.018 * i), 0.61 - 0.02 * i, 0.32]], (t) => 0.018 * (1 - 0.8 * t), 4, 6); }
    m.tube({ ...pale, c: (x, _y, z) => (z < -0.13 && Math.abs(x) < 0.012 ? 0x3a4148 : 0xb4b4ae) }, [[0, 0.8, -0.06], [0, 0.82, -0.15], [0, 0.92, -0.18], [0, 1.02, -0.11], [0, 1.1, -0.085], [0, 1.16, -0.11]], (t) => mix(0.1, 0.044, clamp(t * 1.5)), 9, 20); heronHead(m, [0, 1.176, -0.135], -0.05);
    for (const x of [-0.02, 0, 0.02]) m.tube(pale, [[x, 0.82, -0.13], [x * 1.4, 0.74, -0.16], [x * 1.6, 0.67, -0.13]], (t) => 0.014 * (1 - 0.8 * t), 4, 5);
  }),
  /** The same in the air, wings up. Change with `heronFliesDown` as it beats. */
  heronFlies: thing('stand', [1.84, 0.427, 1.361], heronAir(0.3)),
  heronFliesDown: thing('stand', [1.84, 0.288, 1.361], heronAir(-0.22)),
  /** A coot, as they walk about on every lawn beside this lake: soot, a white bill, feet too large. */
  coot: thing('hand', [0.159, 0.309, 0.375], (m) => {
    m.ball(soot, [0, 0.15, 0.03], [0.15, 0.14, 0.27], [0.12, 0, 0], 14, 9); m.ball(look('cloth', 0xd8d4c8, { edge: 0 }), [0, 0.148, 0.155], [0.05, 0.03, 0.05], [0, 0, 0], 7, 5); m.ball(soot, [0, 0.162, 0.16], [0.07, 0.03, 0.09], [0.35, 0, 0], 8, 5); m.tube(soot, [[0, 0.17, -0.06], [0, 0.225, -0.1], [0, 0.272, -0.1]], (t) => 0.09 - 0.042 * t, 8, 7); cootHead(m, [0, 0.282, -0.11]);
    for (const s of sides) { m.ball({ ...soot, c: (_x, _y, z) => (z > 0.05 ? 0x1c1f21 : 0x43474a) }, [s * 0.062, 0.16, 0.045], [0.035, 0.1, 0.23], [0.15, 0, 0], 9, 6); const leg = look('leather', 0x93954c, { edge: 0 }); m.tube(leg, [[s * 0.035, 0.1, 0.04], [s * 0.037, 0.055, 0.055], [s * 0.04, 0.008, 0.03]], 0.013, 5, 5); for (const a of [-0.5, 0, 0.5]) for (const k of [0.3, 0.75]) m.ball({ ...leg, c: 0x6f7a48 }, [s * 0.04 + 0.075 * k * Math.sin(a), 0.005, 0.03 - 0.075 * k * Math.cos(a)], [0.022, 0.009, 0.044], [0, -a, 0], 6, 3); }
  }),
  cootFlies: thing('hand', [0.64, 0.248, 0.561], cootAir(0.16)),
  cootFliesDown: thing('hand', [0.64, 0.177, 0.561], cootAir(-0.12)),
  /** Cattails in winter: dry leaves, some of them broken, two brown spikes that lose their wool. Foot in the water. */
  reedClump: thing('hand', [1.38, 2.33, 0.984], (m) => {
    const dry = look('paper', (x, y, z) => (y < 0.5 ? blend(0x3d3a24, 0x8d7d4c, y * 2) : Math.sin(y * 9 + x * 20 + z * 13) > 0.6 ? 0x6f5f38 : 0xa8965c), { edge: 0, rough: 0.9 });
    m.ball(look('earth', (x, _y, z) => (Math.sin(x * 50 + z * 40) > 0 ? 0x2e2a1c : 0x4a4228)), [0, 0.02, 0], [0.36, 0.2, 0.34], [0, 0, 0], 9, 5);
    for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.03 + 0.01 * i, high = 1.35 + 0.35 * w(i) + 0.3 * (i % 3), lean = 0.16 + 0.1 * (i % 4), broken = i % 4 === 1 ? 0.62 : 2, d: Vec3 = [Math.cos(a), 0, Math.sin(a)]; blade(m, dry, 7, (t) => { const o = r + lean * t * t + (t > broken ? (t - broken) * 1.1 : 0), y = t > broken ? high * (broken - (t - broken) * 0.55) : high * t; return [d[0] * o, y, d[2] * o]; }, (t) => 0.026 * (1 - t ** 3), () => [d[2], 0, -d[0]]); }
    for (const [i, x] of [-0.05, 0.06].entries()) { const top = 1.95 + 0.3 * i, z = 0.03 - 0.07 * i, l = (y: number) => x + x * 1.3 * (y / top) ** 2; m.tube(dry, [0, 0.5, 1, 1.5, top].map((y): Vec3 => [l(y), y, z]), 0.012, 5, 10); m.turn(look('cloth', (_x, y, zz) => (Math.sin(y * 40 + zz * 200) > 0.8 ? 0xb8a684 : 0x5a3820), { edge: 0 }), [l(top - 0.25), top - 0.36, z], [[0.004, 0], [0.014, 0.012], [0.0165, 0.1], [0.015, 0.2], [0.004, 0.215]], 9, [0, 0, -x * 1.6]); }
  }),
  /** What grows on the ground of this lake and reaches for the light: ribbons, 2 m. Lean it by `roll` and `pitch`. */
  waterWeed: thing('hand', [0.543, 1.834, 0.563], (m) => {
    const wet = look('leather', (x, y, z) => blend(0x24381f, Math.sin(y * 5 + x * 9) > 0.3 ? 0x6d8a3e : 0x4c6e34, y / 1.6), { edge: 0, rough: 0.35 });
    for (let i = 0; i < 12; i++) { const a = i * 2.4 + 0.3, high = 1.3 + 0.38 * w(i, 2) + 0.03 * i, d: Vec3 = [Math.cos(a), 0, Math.sin(a)]; blade(m, wet, 12, (t) => { const o = 0.05 + 0.2 * t + 0.07 * t * Math.sin(t * 7 + i), s = 0.06 * Math.sin(t * 9 + i * 1.7) * t; return [d[0] * o - d[2] * s, high * t, d[2] * o + d[0] * s]; }, (t) => 0.045 * Math.sin(Math.PI * clamp(0.18 + 0.8 * t)), (t) => { const b = a + 1.57 + 0.8 * Math.sin(t * 5 + i); return [Math.cos(b), 0, Math.sin(b)]; }); }
    m.ball(look('earth', (x, _y, z) => (Math.sin(x * 60 + z * 40) > 0.2 ? 0x3a3226 : 0x554a36)), [0, 0.01, 0], [0.24, 0.11, 0.22], [0, 0, 0], 10, 6, (x, y, z) => 1 + 0.12 * Math.sin(x * 7 + z * 5 + y * 3));
  }),
  /** A cut reed, hollow, through which somebody breathes. Origin where it is cut, above the water; it goes down 0.75 m. */
  breathReed: thing('hand', [0.033, 0.754, 0.031], (m) => {
    const cane = look('wood', (x, y, z) => (Math.sin(y * 24 + x * 90) > 0.75 ? 0x6b6a3a : y < -0.35 ? 0x5b5c38 : 0xa39a5c), { under: 0xc8bd86, wear: near([0, 0, 0], 0.07, 0.8), rough: 0.6 });
    m.turn(cane, [0, 0, 0], [[0.0105, -0.75], [0.0125, -0.62], [0.0165, -0.612], [0.0125, -0.6], [0.0125, -0.36], [0.0165, -0.352], [0.0125, -0.34], [0.0122, -0.12], [0.016, -0.112], [0.0122, -0.1], [0.012, 0.004]], 10); m.turn({ ...cane, c: 0xcfc596 }, [0, 0, 0], [[0.012, 0.004], [0.0072, 0.002]], 10); m.turn({ ...cane, c: 0x14140c, wear: 0 }, [0, 0, 0], [[0.0072, 0.002], [0.0066, -0.05], [0, -0.05]], 10);
  }),
  /** The skipper's flat boat, 4.6 by 1.4 m, painted green once a year until somebody stopped. Origin at the waterline; one stands 0.1 m above it. */
  skiff: thing('stand', [1.418, 0.547, 4.617], (m) => {
    const L = 4.6, outline: P2[] = [...Array.from({ length: 9 }, (_, i): P2 => { const k = mix(-1, 1, i / 8); return [beam(k, 0.7, 0.62) * 0.8, (k * L) / 2]; }), ...Array.from({ length: 9 }, (_, i): P2 => { const k = mix(1, -1, i / 8); return [-beam(k, 0.7, 0.62) * 0.8, (k * L) / 2]; })];
    m.at([0, -0.07, 0], [HALF, 0, 0], () => m.board({ ...pine, c: (x, y) => (noise(x * 6, 0, y * 3) > 0.2 ? 0x5d5a48 : 0x6c6a54) }, outline, 0.1)); for (const s of sides) sideOf(m, pine, s, L, 0.7, 0.62, -0.07, (k) => 0.3 + 0.14 * clamp(-k) ** 2, 0.8);
    m.box(pine, [0, 0.12, 2.27], [1.28, 0.4, 0.05]); m.box(pine, [0, 0.22, -2.27], [0.87, 0.44, 0.05]);
    // Two seats and the ribs under them, a bow deck with a ring and a wet rope.
    for (const z of [1.62, -2.02]) m.box({ ...pine, wear: near([0, 0, 0], 0.4, 0.8) }, [0, 0.3, z], [z > 0 ? 1.3 : 0.98, 0.035, 0.34], [0, 0, 0], 0.006); for (const z of [-1.3, -0.35, 0.6]) for (const s of sides) m.box(pine, [s * 0.6, 0.16, z], [0.04, 0.27, 0.05], [0, 0, -s * 0.33]); for (const z of [-1.3, -0.35, 0.6]) m.box(pine, [0, 0.04, z], [1.1, 0.03, 0.06]);
    m.tube(rust, Array.from({ length: 8 }, (_, i): Vec3 => [0.05 * Math.cos(i * 0.785), 0.36 + 0.05 * Math.sin(i * 0.785), -2.31]), 0.012, 5, 16, true); m.tube(look('cloth', (_x, y, z) => (Math.sin(z * 80 + y * 60) > 0 ? 0x8a7c5c : 0x5f563e), { edge: 0 }), [[0.05, 0.36, -2.31], [0.12, 0.33, -2.1], [0.2, 0.335, -1.95], [0.02, 0.335, -1.98], [0.12, 0.34, -2.12], [0.25, 0.33, -2.02], [0.33, 0.12, -1.8], [0.3, 0.05, -1.5]], 0.022, 6, 36);
    // A tin to bail with, water it did not get, and a patch of tin on the side.
    m.turn(look('metal', 0x8a8c86, { rough: 0.5, under: 0x5f4632, wear: 0.3 }), [-0.35, 0.03, 1.2], [[0, 0], [0.05, 0], [0.052, 0.002], [0.052, 0.12], [0.049, 0.12], [0.048, 0.006], [0, 0.006]], 14); m.at([0.1, 0.0315, 0.95], [-HALF, 0, 0], () => m.flat(look('glass', 0x2a332c, { rough: 0.08 }), Array.from({ length: 12 }, (_, i): P2 => [(0.3 + 0.06 * w(i)) * Math.cos(i * 0.5236), (0.22 + 0.04 * w(i, 2)) * Math.sin(i * 0.5236)]), 0));
    m.box(look('metal', 0x7d807a, { rough: 0.5, wear: 0.3, under: 0x6a4428 }), [-0.65, 0.17, 0.4], [0.012, 0.18, 0.26], [0, 0, 0.36], 0.003);
  }),
  /** Our boat when it comes down: 9.4 m, roof on six posts, two wells of glass, planks stove in. The same measures and colours as the real one. Origin 0.45 m above its floor. */
  glassWreck: thing('stand', [3.423, 2.895, 9.409], (m) => {
    const L = 9.4, W = 1.44, outline: P2[] = [...Array.from({ length: 11 }, (_, i): P2 => { const k = mix(-1, 1, i / 10); return [beam(k, W, 0.5) * 0.9, (k * L) / 2]; }), ...Array.from({ length: 11 }, (_, i): P2 => { const k = mix(1, -1, i / 10); return [-beam(k, W, 0.5) * 0.9, (k * L) / 2]; })];
    const well = (z: number): P2[] => [[-0.42, z - 0.9], [-0.42, z + 0.9], [0.42, z + 0.9], [0.42, z - 0.9]];
    m.at([0, -0.42, 0], [HALF, 0, 0], () => m.board({ ...hull, c: (x, y) => (noise(x * 3, 0, y * 2) > 0.4 ? 0x5d5a48 : 0x77725c) }, outline, 0.12, { holes: [well(-0.6), well(1.7)] })); for (const s of sides) sideOf(m, hull, s, L, W, 0.5, -0.42, (k) => 0.5 + 0.22 * clamp(-k) ** 2, 0.9);
    m.box(hull, [0, 0.04, 4.67], [2.6, 0.92, 0.06]); m.box(hull, [0, 0.17, -4.67], [1.42, 1.06, 0.06]);
    // The glass one looked down through, and the box round it. One pane is broken.
    for (const z of [-0.6, 1.7]) { for (const s of sides) { m.box(old, [s * 0.46, -0.13, z], [0.05, 0.4, 1.9]); m.box(old, [0, -0.13, z + s * 0.93], [0.92, 0.4, 0.05]); } m.box(look('glass', 0x5d8a86, { rough: 0.05 }), [z > 0 ? -0.2 : 0, -0.36, z], [z > 0 ? 0.44 : 0.86, 0.02, 1.84], [0, 0, 0], 0); }
    for (const s of sides) { m.box({ ...old, wear: 0.4 }, [s * 1.0, 0.02, 0.5], [0.42, 0.05, 4.6]); for (const z of [-1.5, 0.5, 2.5]) m.box(old, [s * 1.0, -0.15, z], [0.36, 0.32, 0.06]); }
    // Its roof hangs on one side: a post has gone.
    for (const s of sides) for (const z of [-3.4, 0.1, 3.6]) if (s < 0 || z !== 0.1) m.rod({ ...steel, c: 0xbab8ac }, [s * 1.27 * (z < -3 ? 0.88 : 1), 0.45, z], [s * 1.3, 2.42 + (s > 0 ? -0.09 : 0), z], 0.055, 0.055, 7);
    m.sheet(hull, 8, 12, (u, t) => { const x = mix(-1, 1, u), z = mix(4.1, -4.0, t); return [1.48 * x, 2.46 - 0.09 * x * x - (x > 0 ? 0.09 * x : 0) - 0.06 * clamp(x) * Math.cos(z * 0.6), z]; }); m.sheet({ ...hull, c: 0x8d8b80 }, 8, 12, (u, t) => { const x = mix(1, -1, u), z = mix(4.1, -4.0, t); return [1.48 * x, 2.41 - 0.09 * x * x - (x > 0 ? 0.09 * x : 0) - 0.06 * clamp(x) * Math.cos(z * 0.6), z]; });
    m.tube(hull, [[-1.45, 2.36, 4.05], [-1.47, 2.36, 0], [-1.45, 2.36, -3.95], [0, 2.44, -4.0], [1.45, 2.26, -3.95], [1.47, 2.2, 0], [1.45, 2.26, 4.05], [0, 2.44, 4.1]], 0.07, 6, 44, true);
    m.box(steel, [-0.55, 0.17, -3.2], [0.62, 1.0, 0.3], [0, 0, 0], 0.03); m.tube({ ...steel, c: 0x2a2a28 }, Array.from({ length: 12 }, (_, i): Vec3 => [-0.55 + 0.2 * Math.cos(i * 0.5236), 0.72 + 0.17 * Math.sin(i * 0.5236), -2.98 + 0.08 * Math.sin(i * 0.5236)]), 0.03, 6, 24, true); m.rod(steel, [-0.55, 0.6, -3.1], [-0.55, 0.72, -2.98], 0.05, 0.04, 7); m.box(steel, [0, -0.02, 4.1], [0.8, 0.56, 0.9], [0, 0, 0], 0.04);
    // Where it was hit.
    m.at([1.312, 0.02, -1.6], [0, HALF, 0], () => m.at([0, 0, 0], [0.146, 0, 0], () => { m.flat(look('earth', 0x0b0d0c), [[-0.55, -0.2], [-0.3, -0.32], [0.1, -0.22], [0.5, -0.3], [0.62, 0.02], [0.3, 0.16], [0.34, 0.3], [-0.1, 0.2], [-0.42, 0.28], [-0.36, 0.05]], 0.012); for (let i = 0; i < 7; i++) m.box(look('wood', 0x8a7552, { under: 0xb8a078, wear: 0.4 }), [-0.5 + 0.17 * i, 0.12 * Math.sin(i * 2.6), 0.024], [0.05, 0.36, 0.02], [0.1 * w(i), 0, 0.5 * w(i, 2)], 0.003); }));
  }),
  /** What the boardwalk stands on: two piles and the beam across them, 2.6 m high. The lake has eaten at them where it rises and falls. */
  walkPile: thing('hand', [2.0, 2.6, 0.16], (m) => {
    const pile = { ...old, c: (_x: number, y: number) => (y < 0.35 ? 0x33402c : 0x5a4c38) };
    for (const s of sides) m.rod(pile, [s * 0.84, 0, 0], [s * 0.8, 2.5, 0], 0.075, 0.085, 8);
    m.box(old, [0, 2.53, 0], [2.0, 0.14, 0.16]); m.rod(old, [-0.8, 1.5, 0.05], [0.8, 2.36, 0.05], 0.03, 0.03, 6);
  }),
  /** A stake in the lake with a nail in it, 2.85 m. The nail points to +x at 2.62 m. */
  stringStake: thing('hand', [0.192, 2.85, 0.128], (m) => {
    m.at([0, 1, 0], [0, 0, 0], () => {
    m.tube({ ...old, c: (x, y, z) => (y < 0.45 ? 0x33402c : Math.sin(y * 17 + x * 30 + z * 20) > 0.5 ? 0x7a6a50 : 0x5a4c38) }, [[0.02, -1, 0.01], [0.012, 0.5, 0.006], [-0.008, 1.2, -0.004], [0, 1.82, 0]], (t) => 0.1 - 0.022 * t, 9, 14); m.turn({ ...old, c: 0xa08a64 }, [0, 1.82, 0], [[0.039, -0.01], [0.034, 0.024], [0, 0.03]], 9, [0, 0, 0.1]);
    m.tube(rust, [[-0.02, 1.62, 0], [0.09, 1.618, 0], [0.12, 1.622, 0], [0.13, 1.64, 0]], 0.009, 5, 8); m.tube(look('cloth', (_x, y) => (Math.sin(y * 300) > 0 ? 0xb8a888 : 0x82745a), { edge: 0 }), Array.from({ length: 22 }, (_, i): Vec3 => [0.045 * Math.cos(i * 0.9), 0.98 + 0.0024 * i, 0.045 * Math.sin(i * 0.9)]), 0.01, 4, 50); m.ball(look('cloth', 0x8a7a5c, { edge: 0 }), [0.05, 1.01, 0], [0.03, 0.03, 0.03], [0, 0, 0], 6, 5);
    m.ball(look('earth', (x, _y, z) => (Math.sin(x * 90 + z * 70) > 0 ? 0x3d5030 : 0x5a6a3c)), [0.004, 0.42, 0], [0.12, 0.09, 0.12], [0, 0, 0], 9, 6, (x, y, z) => 1 + 0.1 * Math.sin(x * 9 + z * 7 + y * 5));
    });
  }),
  /** A bell off some goat's neck, on a loop of wire. Origin where it hangs; swings by `roll`. */
  goatBell: thing('hand', [0.1, 0.177, 0.076], (m) => {
    const tin = look('metal', (x, y, z) => (Math.sin(x * 70 + y * 50) * Math.sin(z * 60 + y * 20) > 0.35 ? 0x6b4426 : 0x9a7a3c), { rough: 0.45, under: 0xcaa860, wear: (_x, y) => clamp(0.9 - Math.abs(y + 0.14) * 22) });
    // Folded out of sheet: four sides, wider at the mouth, a seam with rivets.
    const at = (u: number, t: number, inn: number): Vec3 => { const a = u * Math.PI * 2, y = mix(-0.148, -0.05, t), k = mix(1, 0.62, t), c = Math.cos(a), s = Math.sin(a), q = 1 / Math.max(Math.abs(c), Math.abs(s)) ** 0.7; return [(0.05 * k - inn) * c * q, y, -(0.038 * k - inn) * s * q]; };
    m.sheet(tin, 16, 4, (u, t) => at(u, t, 0), 'u'); m.sheet({ ...tin, c: 0x2c2418 }, 16, 3, (u, t) => at(1 - u, t, 0.0025), 'u'); m.box(tin, [0, -0.049, 0], [0.062, 0.006, 0.05], [0, 0, 0], 0.002); for (const y of [-0.075, -0.115]) for (const s of sides) m.ball(tin, [0, y, s * mix(0.038, 0.026, (y + 0.148) / 0.098)], [0.009, 0.009, 0.006], [0, 0, 0], 6, 4);
    m.tube(rust, [[-0.02, -0.05, 0], [-0.016, -0.018, 0], [0, 0.002, 0], [0.016, -0.018, 0], [0.02, -0.05, 0]], 0.005, 5, 12); m.rod(rust, [0, -0.05, 0], [0.004, -0.15, 0.002], 0.006, 0.006, 5); m.ball({ ...rust, wear: 0.5 }, [0.004, -0.16, 0.002], [0.026, 0.026, 0.026], [0, 0, 0], 8, 6);
  }),
  /** The string itself, 2.2 m from the origin to +x, with rags on it that somebody forgot to take off. */
  tripString: thing('hand', [2.201, 0.139, 0.027], (m) => {
    const sag = (x: number): number => -0.045 * (1 - ((x - 1.1) / 1.1) ** 2); m.tube(look('cloth', (x) => (Math.sin(x * 260) > 0 ? 0xcabd9c : 0x948568), { edge: 0 }), Array.from({ length: 9 }, (_, i): Vec3 => [i * 0.275, sag(i * 0.275), 0]), 0.009, 5, 24);
    for (const [i, x] of [0.38, 0.95, 1.7].entries()) { m.ball(look('cloth', 0x8d7f60, { edge: 0 }), [x, sag(x), 0], [0.022, 0.02, 0.02], [0, 0, 0], 6, 5); const c = [0x6b2a24, 0x5a6470, 0x8a8068][i], l = look('cloth', (_x, y) => (Math.sin(y * 150) > 0.5 ? blend(c, 0x1a1a18, 0.4) : c), { edge: 0 }); for (const s of sides) m.sheet(l, 2, 4, (u, t) => { const uu = s > 0 ? u : 1 - u; return [x + (uu - 0.5) * mix(0.016, 0.04, t), sag(x) - 0.09 * t, 0.008 * Math.sin(t * 5 + i) + 0.01 * (uu - 0.5) + s * 0.0008]; }); }
  }),
  /** A cypress that came down in a flood and stayed: 4.2 m along z, bark, a stump of root. Its top is 0.19 m above the origin. */
  driftLog: thing('stand', [0.808, 0.527, 4.301], (m) => {
    const bark = look('wood', (x, y, z) => (y < -0.06 ? 0x2c3524 : Math.sin(Math.atan2(y, x) * 9 + z * 1.5) > 0.4 ? 0x5e5344 : Math.sin(z * 7 + x * 20) > 0.7 ? 0x8b8471 : 0x7a7060), { under: 0xa39a84, wear: (_x, y) => (y > 0.14 ? 0.5 : 0.1), edge: 0 });
    m.sheet(bark, 16, 22, (u, t) => { const a = u * Math.PI * 2, z = mix(-2.1, 2.1, t), r = (t === 0 ? 0.15 : 0.19 + 0.05 * clamp((t - 0.82) * 5.5)) * (1 + 0.045 * Math.sin(a * 9 + z)), droop = 0.02 * Math.sin(z * 1.4); return [r * Math.cos(a) + 0.05 * Math.sin(z * 0.9), Math.min(0.19, r * Math.sin(a)) + (t > 0.82 ? 0 : droop * 0.3), z]; }, 'u');
    const cut = look('wood', (x, y) => (Math.sin(Math.hypot(x, y) * 160) > 0 ? 0x9a8a68 : 0x6e6048), { edge: 0 }); m.sheet(cut, 16, 2, (u, t) => { const a = -u * Math.PI * 2, r = 0.152 * (1 - t); return [r * Math.cos(a) + 0.05 * Math.sin(-1.89), r * Math.sin(a), -2.1 - 0.02 * t]; }, 'u');
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3, r = 0.3 + 0.1 * w(i); m.tube(bark, [[0.03 + 0.08 * Math.cos(a), 0.05 * Math.sin(a), 1.95], [0.05 + r * 0.8 * Math.cos(a), r * 0.75 * Math.sin(a), 2.12], [0.05 + r * 1.3 * Math.cos(a), r * 1.0 * Math.sin(a) - 0.04, 2.16 + 0.03 * w(i)]], (t) => 0.13 - 0.09 * t, 6, 7); }
    m.tube(bark, [[0.08, 0.06, -0.9], [0.3, 0.17, -1.05], [0.46, 0.24, -1.25]], (t) => 0.075 - 0.04 * t, 7, 8); for (let i = 0; i < 9; i++) m.ball(look('earth', (x, _y, z) => (Math.sin(x * 80 + z * 60) > 0 ? 0x44602f : 0x6a7d40)), [0.165 * (i % 2 ? 1 : -1) + 0.05 * Math.sin((-1.8 + i * 0.42) * 0.9), 0.03, -1.8 + i * 0.42], [0.09, 0.07, 0.24], [0, 0.2 * w(i), (i % 2 ? -1 : 1) * 0.9], 8, 5);
  }),
  /** Ash pole, 3.2 m, iron hook and spike at the foot end. For pushing, for fishing people out, for feeling about. */
  boatHook: thing('hand', [0.137, 3.2, 0.05], (m) => {
    m.rod(look('wood', (_x, y) => (y < 0.9 ? 0x5a4c36 : Math.sin(y * 6) > 0.6 ? 0x7d6a48 : 0x94805a), { under: 0xc0aa7c, wear: (_x, y) => 0.7 * Math.exp(-(((y - 2.2) / 0.3) ** 2)) + 0.6 * Math.exp(-(((y - 1.3) / 0.2) ** 2)) }), [0, 0.18, 0], [0, 3.2, 0], 0.04, 0.036, 10);
    m.turn({ ...rust, wear: 0.4 }, [0, 0, 0], [[0, 0], [0.008, 0.05], [0.013, 0.11], [0.022, 0.13], [0.0225, 0.33], [0.02, 0.335]], 12); m.tube({ ...rust, wear: 0.5 }, [[0.01, 0.17, 0], [0.05, 0.145, 0], [0.095, 0.16, 0], [0.108, 0.21, 0], [0.085, 0.255, 0], [0.068, 0.262, 0]], (t) => 0.019 - 0.01 * t, 7, 16); for (const y of [0.22, 0.3]) for (const s of sides) m.ball(rust, [0, y, s * 0.022], [0.012, 0.012, 0.007], [0, 0, 0], 6, 4);
  }),
  /** Tin that goes over a lamp, open below, sooty inside, with a bail. Origin at its lower rim. */
  lampHood: thing('hand', [0.38, 0.734, 0.38], (m) => {
    const tin = look('lacquer', (x, y, z) => (Math.sin(Math.atan2(z, x) * 5 + y * 17) > 0.7 ? 0x5a4632 : 0x26302e), { under: 0x8a8d88, wear: 0.16, rough: 0.6 }), prof: P2[] = [[0.185, 0], [0.19, 0.012], [0.182, 0.02], [0.176, 0.4], [0.08, 0.53], [0.072, 0.56]];
    m.turn(tin, [0, 0, 0], prof, 24); m.turn(look('lacquer', (_x, y) => (y > 0.25 ? 0x0d0c0b : 0x2a2622), { rough: 0.95, edge: 0 }), [0, 0, 0], [[0, 0.52], [0.076, 0.515], [0.171, 0.396], [0.177, 0.02], [0.185, 0]], 24); m.turn(tin, [0, 0, 0], [[0.115, 0.553], [0.118, 0.556], [0.06, 0.6], [0, 0.61]], 20); m.turn(tin, [0, 0, 0], [[0, 0.552], [0.115, 0.553]], 20);
    for (const s of sides) m.box(tin, [s * 0.066, 0.558, 0], [0.012, 0.04, 0.02], [0, 0, 0], 0.002); m.tube({ ...rust, wear: 0.6 }, [[-0.15, 0.435, 0], [-0.16, 0.58, 0], [-0.09, 0.7, 0], [0, 0.728, 0], [0.09, 0.7, 0], [0.16, 0.58, 0], [0.15, 0.435, 0]], 0.01, 6, 24); m.rod(look('wood', 0x8a7048, { wear: 0.6 }), [-0.05, 0.722, 0], [0.05, 0.722, 0], 0.024, 0.024, 8);
  }),
  /** What the last lamp stands on: a pipe with a plate, 1.5 m up, and over it an arm whose hook holds the hood at 2.8 m. Foot at the origin, the plate over it. */
  lampStand: thing('stand', [0.626, 2.988, 0.5], (m) => {
    m.box(look('earth', (x, _y, z) => (Math.sin(x * 40 + z * 33) > 0.3 ? 0x8a8478 : 0x716c62)), [0, 0.03, 0], [0.46, 0.14, 0.46], [0, 0.1, 0], 0.02); m.rod(steel, [0, 0.05, 0], [0, 1.47, 0], 0.07, 0.07, 12); m.turn(steel, [0, 1.47, 0], [[0.03, -0.09], [0.05, -0.07], [0.17, -0.015], [0.19, -0.012], [0.19, 0.012], [0, 0.012]], 24); m.turn(look('leather', 0x8a7a50, { edge: 0, rough: 0.5 }), [0.05, 1.482, -0.03], [[0.06, 0], [0.05, 0.005], [0, 0.006]], 12);
    m.tube(steel, [[0.0, 0.5, 0], [0.2, 0.62, 0], [0.33, 0.9, 0], [0.35, 1.6, 0], [0.34, 2.5, 0], [0.24, 2.86, 0], [0.06, 2.93, 0], [0, 2.9, 0], [0, 2.84, 0]], 0.036, 8, 40); m.tube({ ...steel, wear: 0.6 }, [[0, 2.87, 0], [0, 2.8, 0.004], [0.018, 2.775, 0.004], [0.036, 2.795, 0], [0.034, 2.82, 0]], 0.012, 6, 12); for (const y of [0.52]) m.turn(steel, [0, y, 0], [[0.036, -0.03], [0.045, -0.025], [0.045, 0.025], [0.036, 0.03]], 12);
  }),
  /** The shell of a cabin of the old sky ride, round its floor, roof and posts: glass fibre in two colours, a bench, a dome, the arm, and four wheels on the rope at 2.95 m. Origin on the floor; one gets in at +z. */
  skyCabin: thing('stand', [2.17, 3.31, 3], (m) => {
    const shell = fibre(0xd9d2bd, 0x9c3b2c), R = 0.14;
    // Round three sides, waist high, rounded below and at the two corners in front.
    const plan = (u: number, o: number): [number, number] => { const s = u * 7.7, x = 1.02 + o, z = 1.43 + o; if (s < 2.72) return [x, mix(1.4, -z + R, s / 2.72)]; if (s < 2.94) { const a = ((s - 2.72) / 0.22) * HALF; return [x - R + R * Math.cos(a), -z + R - R * Math.sin(a)]; } if (s < 4.76) return [mix(x - R, -x + R, (s - 2.94) / 1.82), -z]; if (s < 4.98) { const a = ((s - 4.76) / 0.22) * HALF; return [-x + R - R * Math.sin(a), -z + R - R * Math.cos(a)]; } return [-x, mix(-z + R, 1.4, clamp((s - 4.98) / 2.72))]; };
    const skin = (inn: number) => (u: number, t: number): Vec3 => { const low = clamp(1 - t * 5), [x, z] = plan(u, 0.03 - inn - 0.02 * low * low); return [x, mix(-0.17, 1.06, t), z]; };
    m.sheet(shell, 42, 8, (u, t) => skin(0)(u, t)); m.tube(look('rubber', 0x20211f, { under: 0x55564e, wear: 0.25 }), Array.from({ length: 28 }, (_, i): Vec3 => { const [x, z] = plan(i / 27, 0.01); return [x, 1.065, z]; }), 0.05, 6, 54);
    // On both sides somebody has painted a fish and a wave.
    for (const s of sides) m.at([s * 1.053, 0.76, 0], [0, s * HALF, 0], () => { const blue = look('lacquer', 0x2f6a78, { rough: 0.5, wear: 0.2, under: 0xd9d2bd }); m.flat(blue, [[-0.26, 0], [-0.16, 0.075], [0, 0.095], [0.14, 0.04], [0.25, 0.1], [0.22, 0], [0.25, -0.1], [0.14, -0.04], [0, -0.095], [-0.16, -0.075]], 0.001); m.flat(look('lacquer', 0xe6e0cc), [[-0.17, 0.02], [-0.155, 0.035], [-0.14, 0.02], [-0.155, 0.005]], 0.002); });
    // Mullions and the rail of the windows, with round corners and nothing in them.
    for (const s of sides) { for (const z of [-0.45, 0.45]) m.box(shell, [s * 1.0, 1.7, z], [0.05, 1.26, 0.07], [0, 0, 0], 0.01); m.box(shell, [s * 1.0, 2.3, 0], [0.06, 0.1, 2.76], [0, 0, 0], 0.012); } m.box(shell, [0, 2.3, -1.4], [2.0, 0.1, 0.06], [0, 0, 0], 0.012); m.box(shell, [0, 1.7, -1.4], [0.07, 1.26, 0.05], [0, 0, 0], 0.01);
    for (const x of sides) for (const z of sides) m.box(shell, [x * 0.99, 1.73, z * 1.39], [0.12, 1.36, 0.12], [0, 0, 0], 0.02);
    m.box({ ...old, wear: near([0, 0, 0], 0.7, 0.8) }, [0, 0.45, -1.21], [2.02, 0.05, 0.4], [0, 0, 0], 0.012); for (const s of sides) m.box(steel, [s * 0.7, 0.22, -1.16], [0.05, 0.44, 0.32]);
    // The dome: over the flat roof, weathered on top.
    m.sheet(look('lacquer', (x, y, z) => (noise(x * 4, y, z * 4) > 0.5 ? 0x8b8a72 : y > 2.5 ? 0xc6bfa8 : 0x9c3b2c), { rough: 0.6, under: 0xd9d2bd, wear: 0.1, edge: 0 }), 32, 6, (u, t) => { const a = -u * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = Math.max(Math.abs(c), Math.abs(s)) ** -0.97, k = Math.cos(t * HALF); return t === 1 ? [0, 2.62, 0] : [Math.max(-1, Math.min(1, c * q)) * 1.085 * k, 2.34 + 0.28 * Math.sin(t * HALF), Math.max(-1, Math.min(1, s * q)) * 1.5 * k]; }, 'u');
    // The arm, and what runs on the rope.
    for (const s of sides) m.tube(steel, [[s * 0.09, 2.56, 0.16], [s * 0.09, 2.7, 0.12], [s * 0.09, 2.88, 0.05], [s * 0.09, 3.0, 0.02]], 0.045, 7, 10); m.rod(steel, [-0.13, 2.62, 0.15], [0.13, 2.62, 0.15], 0.05, 0.05, 8); for (const s of sides) m.box(steel, [s * 0.06, 3.02, 0], [0.016, 0.1, 1.0], [0, 0, 0], 0.005);
    for (const z of [-0.42, -0.15, 0.15, 0.42]) { m.at([0, 3.055, z], [0, 0, HALF], () => m.turn({ ...steel, wear: 0.5 }, [0, 0, 0], [[0, -0.03], [0.085, -0.03], [0.085, -0.02], [0.072, 0], [0.085, 0.02], [0.085, 0.03], [0, 0.03]], 14)); m.rod(rust, [-0.075, 3.055, z], [0.075, 3.055, z], 0.03, 0.03, 7); }
    for (const s of sides) m.rod(steel, [s * 0.09, 2.99, 0.02], [s * 0.05, 3.0, 0.02], 0.05, 0.05, 7);
  }),
  /** The big wheel the rope goes round, lying: 3.9 m, eight spokes, grease. Origin in its middle. */
  ropeWheel: thing('stand', [3.92, 0.5, 3.92], (m) => {
    m.turn({ ...steel, wear: 0.3 }, [0, 0, 0], [[1.8, -0.13], [1.93, -0.13], [1.96, -0.1], [1.955, -0.05], [1.88, 0], [1.955, 0.05], [1.96, 0.1], [1.93, 0.13], [1.8, 0.13], [1.8, -0.13]], 56);
    for (let i = 0; i < 8; i++) m.at([0, 0, 0], [0, (i * Math.PI) / 4, 0], () => { m.box(steel, [1.02, 0, 0], [1.62, 0.2, 0.05], [0, 0, 0], 0.006); m.box(steel, [1.02, 0.1, 0], [1.62, 0.02, 0.14], [0, 0, 0], 0.005); m.box(steel, [1.02, -0.1, 0], [1.62, 0.02, 0.14], [0, 0, 0], 0.005); });
    m.turn(steel, [0, 0, 0], [[0, -0.25], [0.24, -0.25], [0.26, -0.23], [0.26, -0.14], [0.36, -0.12], [0.36, 0.12], [0.26, 0.14], [0.26, 0.2], [0.18, 0.24], [0, 0.25]], 28); for (let i = 0; i < 8; i++) m.rod(rust, [0.31 * Math.cos(i * 0.785 + 0.39), 0.11, 0.31 * Math.sin(i * 0.785 + 0.39)], [0.31 * Math.cos(i * 0.785 + 0.39), 0.15, 0.31 * Math.sin(i * 0.785 + 0.39)], 0.05, 0.05, 6);
    m.turn(look('rubber', 0x17140f, { rough: 0.3, edge: 0 }), [0, 0.2, 0], [[0.262, -0.05], [0.29, -0.04], [0.27, 0.0], [0.2, 0.03]], 20);
  }),
};
