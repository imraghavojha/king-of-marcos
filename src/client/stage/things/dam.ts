import type { Vec3 } from '../../../shared/types.ts';
import { blend, clamp, look, mix, near, sides, thing, w, type Look, type Make, type P2 } from './make.ts';

// Mission 7. Oak that has been beaten for four days, a post out of somebody's porch, and the same dam once more, small,
// out of what lay about beside the table.

const oak = look('wood', (x, y, z) => (Math.sin(z * 9 + y * 60 + x * 40) > 0.75 ? 0x4c3420 : 0x74522f), { under: 0xb08a58, wear: 0.12 }), end = look('wood', (x, y) => (Math.sin(Math.hypot(x - 0.03, y + 0.05) * 230) > 0.4 ? 0x8a6a40 : 0xa98a5a), { under: 0xc9ab78, wear: 0.4, edge: 1 });
const iron = look('metal', (x, y, z) => (Math.sin(x * 50 + z * 30) * Math.sin(y * 40) > 0.5 ? 0x5a3420 : 0x35322f), { rough: 0.68, under: 0x8a857d, wear: 0.15 }), rag = look('cloth', (x, y, z) => (Math.sin(y * 40 + z * 60) > 0.6 ? 0x8a2f22 : 0xb0402c), { edge: 0, under: 0xc98a70, wear: 0.15 });
const HALFTURN = Math.PI;
const ash = look('wood', 0x8f6d42, { under: 0xc4a372 });
const mud = (wet: number): Look => look('earth', (x, _, z) => { const n = Math.sin(x * 31 + z * 7) * Math.sin(z * 37 + x * 11); return n > 0.55 ? blend(0x4a3d2c, 0x6d5c42, 1 - wet) : n < -0.6 ? 0x2f281d : blend(0x3a3024, 0x57492f, 1 - wet); }, { rough: mix(0.97, 0.5, wet) });
/** An oak wedge seen from the side, thick end at +z, and its beaten head. */
function wedgeOf(m: Make, long: number, wide: number, high: number, seed: number): void {
  const side: P2[] = [[-long / 2, -high / 2], [long / 2, -high * 0.1], [long / 2, high * 0.1], [-long / 2, high / 2]];
  m.at([wide / 2, 0, 0], [0, Math.PI / 2, 0], () => m.board({ ...oak, wear: near([0, 0, 0], long * 0.3, 0.25) }, side, wide, { round: high * 0.05 }));
  // Fibres that have spread over the rim under the hammer.
  m.box(end, [0, 0, long / 2 + 0.004], [wide * 0.96, high * 0.96, 0.02], [0, 0, 0], 0.007); const n = 14;
  m.sheet(end, n, 2, (u, t) => { const a = -u * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = 1 / Math.max(Math.abs(c), Math.abs(s)), out = 1 + [0.02, 0.11, 0.03][Math.round(t * 2)] * (1 + 0.6 * w(Math.round(u * n) % n + seed)); return [wide / 2 * out * Math.min(1, k * Math.abs(c)) * Math.sign(c), high / 2 * out * Math.min(1, k * Math.abs(s)) * Math.sign(s), long / 2 + mix(-0.045, 0.012, t)] as Vec3; }, 'u');
}
/** Foam sewn into orange cloth between the angles a and b round a chest; thin at its rim, with a seam across every hand's breadth. */
function foam(m: Make, l: Look, a: number, b: number, low: number, high: (u: number) => number, cells: number, n: number): void {
  const at = (u: number, t: number, thick: number): Vec3 => { const k = mix(a, b, u), y = mix(low, high(u), t), rim = Math.min(1, Math.sin(u * Math.PI) * 3) * Math.min(1, Math.sin(t * Math.PI) * 4), puff = 0.35 + 0.65 * Math.sqrt(Math.abs(Math.sin(t * cells * Math.PI))), r = thick * Math.max(0, rim) * puff; return [(0.185 + 0.01 * (1 - t) + r) * Math.sin(k), y, -(0.125 + r) * Math.cos(k)]; };
  m.sheet(l, n, cells * 4, (u, t) => at(b > a ? 1 - u : u, t, 0.06)); m.sheet(look('cloth', 0x2c3440, { edge: 0 }), n, cells * 2, (u, t) => at(b > a ? u : 1 - u, t, -0.006));
}

export const dam = {
  /** An oak wedge a metre long with a rag for finding it in the dark, and the hammer that belongs to it. Origin in its middle, beaten end towards +z. */
  oakWedge: thing('stand', [0.668, 1.303, 1.023], (m) => {
    m.at([0, 0, 0], [0.09, 0, 0], () => {
      wedgeOf(m, 1, 0.27, 0.27, 1);
      m.at([0, 0, 0.23], [0, 0, 0], () => { m.sheet(rag, 20, 3, (u, t) => { const a = -u * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = 1 / Math.max(Math.abs(c), Math.abs(s)), z = mix(-0.055, 0.055, t), h = 0.105 + 0.12 * (z / 1); return [Math.sign(c) * Math.min(1, k * Math.abs(c)) * (0.141 + 0.005 * Math.sin(t * 9 + u * 30)), Math.sign(s) * Math.min(1, k * Math.abs(s)) * (h + 0.006 * Math.sin(t * 7 + u * 23)), z]; }, 'u'); m.ball(rag, [0.15, -0.06, 0], [0.05, 0.07, 0.07], [0, 0, 0], 7, 5); for (const s of sides) m.sheet(rag, 3, 5, (u, t) => [0.15 + 0.03 * Math.sin((1 - t) * 3) + 0.02 * (1 - t), -0.06 - (0.3 + 0.05 * s) * (1 - t), s * 0.022 + (u - 0.5) * 0.055 + 0.03 * s * (1 - t)]); });
    });
    // Eight pounds of iron on ash, black where hands slide.
    const a: Vec3 = [-0.46, -0.6, -0.06], b: Vec3 = [-0.24, 0.66, 0.06]; m.rod({ ...ash, wear: near(a, 0.45, 0.6), under: 0x4a3825 }, a, b, 0.036, 0.034, 8);
    m.at([-0.244, 0.64, 0.056], [0.09, 0, -0.17], () => { m.box({ ...iron, wear: (x) => 0.1 + 8 * Math.max(0, Math.abs(x) - 0.08) }, [0, 0, 0], [0.19, 0.075, 0.075], [0, 0, 0], 0.012); for (const s of sides) m.box({ ...iron, wear: 0.8 }, [s * 0.092, 0, 0], [0.018, 0.084, 0.084], [0, 0, 0], 0.007); });
  }),
  /** A post from a porch, 1.4 m, beaten through the foot of the dam, with a ring for a rope. Origin in its middle, the end one sees towards +z. */
  dropPin: thing('stand', [0.324, 0.605, 1.418], (m) => {
    // White paint of that porch, gone where it was driven.
    const post = look('lacquer', (_, y) => (Math.sin(y * 43) > 0.93 ? 0x77756a : 0xb4b1a2), { under: 0x7a5a36, rough: 0.6, wear: (x, y, z) => clamp(0.28 + (y > 0.45 ? 0.6 : 0) + (y < -0.2 ? 0.55 : 0) + 0.35 * Math.sin(Math.atan2(z, x) * 5 + y * 8)) });
    m.at([0, 0, 0], [Math.PI / 2, 0, 0], () => {
      m.turn(post, [0, 0, 0], [[0, -0.71], [0.055, -0.7], [0.105, -0.6], [0.125, -0.42], [0.126, -0.26], [0.142, -0.245], [0.142, -0.225], [0.118, -0.205], [0.112, -0.17], [0.137, -0.15], [0.137, -0.125], [0.128, -0.1], [0.135, 0.1], [0.132, 0.3], [0.129, 0.52], [0.13, 0.665]], 20);
      m.turn(end, [0, 0, 0], [[0.128, 0.63], [0.138, 0.655], [0.145, 0.68], [0.132, 0.7], [0.1, 0.708], [0, 0.703]], 20);
      for (const y of [0.13, 0.56]) { m.turn(iron, [0, 0, 0], [[0.13, y - 0.036], [0.143, y - 0.034], [0.144, y], [0.143, y + 0.034], [0.13, y + 0.036]], 20); for (let i = 0; i < 4; i++) m.ball(iron, [0.143 * Math.cos(i * 1.571 + 0.4), y, 0.143 * Math.sin(i * 1.571 + 0.4)], [0.026, 0.026, 0.026], [0, 0, 0], 6, 4); }
      m.turn(rag, [0, 0, 0], [[0.13, 0.27], [0.15, 0.285], [0.146, 0.33], [0.155, 0.37], [0.13, 0.4]], 18);
    });
    // Eye and ring, the ring polished by a rope.
    m.tube(iron, [[-0.03, -0.13, 0.56], [-0.03, -0.18, 0.56], [0, -0.2, 0.56], [0.03, -0.18, 0.56], [0.03, -0.13, 0.56]], 0.024, 6, 10);
    m.tube({ ...iron, wear: (_, y) => clamp((-y - 0.36) * 7) }, Array.from({ length: 16 }, (_, i): Vec3 => [0.004 * w(i), -0.31 - 0.128 * Math.cos(i * 0.3927), 0.56 + 0.128 * Math.sin(i * 0.3927)]), 0.028, 7, 28, true);
    m.ball(rag, [0.14, 0.05, 0.33], [0.06, 0.07, 0.07], [0, 0, 0], 7, 5); for (const s of sides) m.sheet(rag, 3, 5, (u, t) => [0.15 + 0.016 * Math.sin((1 - t) * 4 + s), 0.04 - (0.25 + 0.05 * s) * (1 - t), 0.33 + s * 0.02 + (u - 0.5) * 0.055 + 0.03 * s * (1 - t)]);
  }),
  /** Orange cloth over foam in three rolls, straps, a whistle. Origin in the middle of the chest, front towards -z. */
  lifeJacket: thing('stand', [0.504, 0.585, 0.415], (m) => {
    const orange = look('cloth', (x, y, z) => { const n = Math.sin(x * 37 + y * 11) * Math.sin(y * 29 + z * 31); return y < -0.2 || n > 0.7 ? 0x8f4a1f : n < -0.75 ? 0xc06a34 : 0xb8541c; }, { edge: 0, under: 0xc9906a, wear: 0.12 }), web = look('cloth', 0x1f2124, { edge: 0, under: 0x5a5a56, wear: 0.2 }), clip = look('plastic', 0x15171a, { wear: 0.4 });
    for (const s of sides) foam(m, orange, s * 0.06, s * 1.42, -0.27, (u) => 0.23 - 0.1 * (s > 0 ? u : u) ** 2, 3, 12); foam(m, orange, 1.75, Math.PI * 2 - 1.75, -0.24, (u) => 0.13 + 0.12 * Math.sin(u * Math.PI), 3, 18);
    // Over the shoulders, flat and padded.
    for (const s of sides) m.sheet(orange, 9, 9, (u, t) => { const a = -u * Math.PI * 2, k = mix(-0.5, 0.5, t), c = Math.sqrt(Math.max(0, 1 - 4 * k * k * 0.92)); return [s * (0.108 + 0.012 * Math.sin(t * 3.14)) + 0.046 * Math.cos(a), 0.165 + 0.13 * c + 0.016 * Math.sin(a) * (0.3 + c), 0.29 * k - 0.012 + 0.016 * Math.sin(a) * Math.sign(k) * (1 - c)]; }, 'u');
    for (const y of [-0.02, -0.18]) {
      const ring = (a: number, up: number): Vec3 => [0.252 * Math.sin(a), y + up, -0.19 * Math.cos(a)];
      m.sheet(web, 28, 1, (u, t) => ring(-u * Math.PI * 2, mix(-0.019, 0.019, t)).map((x, i) => (i === 1 ? x : x)) as Vec3, 'u'); m.box(clip, [0, y, -0.196], [0.062, 0.044, 0.02], [0, 0, 0], 0.005); m.box(look('plastic', 0x2c3034), [0, y, -0.207], [0.03, 0.02, 0.006], [0, 0, 0], 0.002);
      m.tube(web, [[0.03, y, -0.2], [0.055, y - 0.03, -0.207], [0.06, y - 0.09, -0.205]], 0.01, 4, 6);
    }
    // Two strips that throw light back, one coming off, and the whistle on its string.
    for (const s of sides) m.at([s * 0.12, 0.145, -0.173], [0, Math.PI - s * 0.5, s * 0.02], () => m.board(look('paper', 0xaeb4b2, { rough: 0.35, wear: s > 0 ? 0.35 : 0.1, under: 0x6a655a }), [[-0.04, -0.013], [0.04, -0.013], [0.04, 0.013], [-0.04, 0.013]], 0.016, { round: 0.002 }));
    m.tube(look('cloth', 0xa8a08a, { edge: 0 }), [[-0.1, 0.13, -0.165], [-0.105, 0.07, -0.195], [-0.095, 0.0, -0.213]], 0.005, 4, 8); m.rod(look('plastic', 0xa8882c, { wear: 0.3 }), [-0.092, 0.002, -0.216], [-0.08, -0.042, -0.217], 0.018, 0.014, 8);
  }),

  /** A board with the river on it: clay banks, wet sand, moss for woods. Origin in the middle of the board; the bed is 0.5 m wide and 0.04 m up, the water comes from -z. */
  tableRiver: thing('stand', [1.2, 0.255, 0.72], (m) => {
    m.box(look('wood', 0x5a3f27, { under: 0x96754a }), [0, 0, 0], [1.2, 0.05, 0.72], [0, 0, 0], 0.008); for (const s of sides) m.box(look('wood', 0x6d4e30, { under: 0x96754a }), [s * 0.52, -0.03, 0], [0.06, 0.03, 0.7], [0, 0, 0], 0.004);
    const bank = (x: number, z: number): number => { const k = clamp((Math.abs(x - 0.02 * Math.sin(z * 9)) - 0.235) / 0.12), e = Math.min(1, (0.585 - Math.abs(x)) / 0.05, (0.345 - Math.abs(z)) / 0.03); return 0.0245 + Math.max(0, Math.min(1, e)) * (0.014 + 0.085 * k * k * (3 - 2 * k) + 0.012 * k * Math.sin(x * 23 + z * 9) * Math.sin(z * 19) + 0.003 * Math.sin(x * 60 + z * 40)); };
    m.sheet(look('earth', (x, y, z) => { const n = Math.sin(x * 41 + z * 13) * Math.sin(z * 47 + x * 9); return y < 0.046 ? (z > 0 ? (n > 0.4 ? 0x8a7a58 : 0x6f6044) : 0x4a3f2e) : y > 0.105 && n > -0.2 ? (n > 0.4 ? 0x46502a : 0x5a5a34) : n > 0.5 ? 0x7a6444 : 0x5d4a32; }, { rough: 0.9 }), 40, 22, (u, t) => { const x = mix(-0.59, 0.59, u), z = mix(0.35, -0.35, t); return [x, bank(x, z), z]; });
    // Pebbles in the bed, trees of moss on pins, a matchstick bridge downstream, a ring where somebody put a mug.
    for (let i = 0; i < 16; i++) { const x = 0.2 * w(i), z = 0.32 * w(i, 5); m.ball(look('earth', [0x8a867c, 0x6a665e, 0x9a8a70][i % 3], { rough: 0.6 }), [x, bank(x, z) + 0.003, z], [0.022 + 0.008 * w(i, 2), 0.014, 0.018], [0, i, 0], 6, 4); }
    for (let i = 0; i < 13; i++) { const x = (i % 2 ? 1 : -1) * (0.4 + 0.13 * Math.abs(w(i))), z = -0.3 + 0.05 * i, y = bank(x, z), h = 0.045 + 0.018 * w(i, 3); m.rod(oak, [x, y - 0.003, z], [x, y + h * 0.6, z], 0.005, 0.004, 4); m.ball(look('cloth', i % 3 ? 0x3c4a22 : 0x5a5c2c, { edge: 0 }), [x, y + h, z], [0.046, h, 0.044], [0, i, 0], 7, 5, (a, b, c) => 1 + 0.12 * Math.sin(a * 9 + b * 7 + c * 5)); }
    for (const s of [0.2, 0.232]) m.rod(ash, [-0.375, 0.114, s], [0.375, 0.119, s], 0.007, 0.007, 4); for (let i = 0; i < 12; i++) m.box(ash, [-0.27 + i * 0.049, 0.1188 + 0.0003 * i, 0.216], [0.012, 0.004, 0.05], [0, 0.1 * w(i), 0], 0);
  }),
  /** The dam on it: sticks as long as a finger, bark and mud. Origin at its foot; it falls over towards +z by `pitch`. */
  stickDam: thing('hand', [0.541, 0.132, 0.077], (m) => {
    for (let i = 0; i < 19; i++) { const x = -0.255 + i * 0.0283, h = 0.115 + 0.016 * w(i), c = [0x6d4c2c, 0x8a6a42, 0x4f3a26, 0x9a8258][i % 4]; m.rod(look('wood', c, { under: 0xc4a878, wear: 0.1 }), [x + 0.004 * w(i, 2), 0, 0.004 * w(i, 3)], [x + 0.012 * w(i, 5), h, 0.006 * w(i, 7)], 0.018 + 0.004 * w(i), 0.013, 6); }
    // Two withies in and out, mud on the side of the water, thumbprints in it.
    for (const y of [0.045, 0.092]) m.tube(look('wood', 0x7a5c34, { under: 0xc4a878 }), Array.from({ length: 21 }, (_, i): Vec3 => [-0.268 + i * 0.0268, y + 0.004 * w(i), (i % 2 ? 1 : -1) * 0.0125]), 0.008, 4, 32);
    m.sheet(mud(0.8), 26, 5, (u, t) => { const x = mix(0.27, -0.27, u), y = 0.088 * t, prints = Math.max(0, Math.sin(x * 74) * Math.sin(y * 70 + 0.6)); return [x, y + 0.006 * Math.sin(x * 33) * t, -0.034 * (1 - t) - 0.008 * Math.sin(t * Math.PI) - 0.006 + 0.007 * prints * Math.sin(t * Math.PI)]; });
    for (let i = 0; i < 5; i++) m.ball(mud(0.6), [-0.24 + i * 0.12, 0.006, 0.014], [0.05, 0.022, 0.03], [0, i, 0], 6, 4);
  }),
  /** Brown water between its banks, 0.5 by 0.3 m. Origin at its surface. */
  tableWater: thing('hand', [0.5, 0.019, 0.3], (m) => {
    const h = (x: number, z: number): number => 0.0025 * Math.sin(x * 40 + z * 18) * Math.sin(z * 33) + 0.002;
    m.sheet(look('glass', (x, _, z) => (Math.sin(x * 22 + z * 9) * Math.sin(z * 26) > 0.5 ? 0x6f6a50 : 0x534c36), { rough: 0.08 }), 16, 10, (u, t) => { const x = mix(-0.25, 0.25, u), z = mix(0.15, -0.15, t); return [x, h(x, z), z]; }); m.sheet(look('glass', 0x453f2c), 24, 1, (u, t) => { const a = -u * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = 1 / Math.max(Math.abs(c), Math.abs(s)), x = 0.25 * c * k, z = 0.15 * s * k; return [x, t ? h(x, z) : -0.014, z]; }, 'u');
    for (let i = 0; i < 9; i++) { const x = 0.21 * w(i, 3), z = 0.12 * w(i, 7); m.ball(look('snow', 0xa39c84, { rough: 0.6 }), [x, h(x, z) + 0.001, z], [0.034 + 0.012 * w(i), 0.004, 0.018], [0, i, 0], 7, 4); }
  }),
  /** A whittled peg with a thread of red. Origin at its foot; `roll` when it is pulled. */
  stickPeg: thing('hand', [0.027, 0.1, 0.034], (m) => m.at([0, 0, 0], [0.22, 0, 0], () => {
    m.rod(look('wood', 0xa98a5a, { under: 0xd6bd8c, wear: 0.3 }), [0, 0, 0], [0, 0.085, 0], 0.012, 0.022, 6); m.rod(end, [0, 0.084, 0], [0, 0.1, 0], 0.024, 0.019, 6); for (const y of [0.062, 0.067, 0.072]) m.tube(rag, Array.from({ length: 6 }, (_, i): Vec3 => [0.0105 * Math.cos(i * 1.047), y, 0.0105 * Math.sin(i * 1.047)]), 0.005, 4, 10, true); m.rod(rag, [0.01, 0.066, 0.004], [0.013, 0.03, 0.012], 0.004, 0.003, 3);
  })),
  /** Six more wedges in a crate, which burn well. Origin on the ground. */
  wedgeCrate: thing('stand', [0.891, 0.323, 0.568], (m) => {
    const plank = look('wood', (x, y) => (Math.sin(x * 7 + y * 50) > 0.8 ? 0x4a3826 : 0x6d5538), { under: 0xa98a60 });
    for (const z of sides) for (const y of [0.06, 0.17, 0.28]) m.box(plank, [0.006 * w(y * 90), y, z * 0.27], [0.88, 0.094, 0.02], [0, 0, 0.01 * w(y * 50)], 0.004); for (const x of sides) for (const y of [0.06, 0.17, 0.28]) m.box(plank, [x * 0.42, y, 0], [0.02, 0.094, 0.53], [0.01 * w(y * 70), 0, 0], 0.004); m.box(plank, [0, 0.02, 0], [0.83, 0.02, 0.53], [0, 0, 0], 0.003);
    for (const x of sides) for (const z of sides) { m.box(plank, [x * 0.4, 0.165, z * 0.25], [0.045, 0.32, 0.035], [0, 0, 0], 0.004); for (const y of [0.06, 0.17, 0.28]) m.rod(iron, [x * 0.4, y, z * 0.279], [x * 0.4, y, z * 0.284], 0.012, 0.011, 6); }
    m.box(plank, [0, 0.19, 0], [0.832, 0.02, 0.06], [0, 0, 0], 0.003);
    for (let i = 0; i < 6; i++) m.at([-0.33 + i * 0.132, 0.262 + 0.012 * w(i), 0.012 * w(i, 3)], [0.05 + 0.04 * w(i, 5), 0.05 * w(i), 0.1 * w(i, 7)], () => { wedgeOf(m, 0.5, 0.115, 0.13, i); if (i % 2) m.sheet(rag, 12, 1, (u, t) => { const a = -u * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = 1 / Math.max(Math.abs(c), Math.abs(s)); return [Math.sign(c) * Math.min(1, k * Math.abs(c)) * 0.0605, Math.sign(s) * Math.min(1, k * Math.abs(s)) * 0.054, mix(0.1, 0.15, t)]; }, 'u'); });
  }),
  /** The brace in the east: a squared beam that leans on the wall, shod with iron at both ends, with a ring for a chain at its side.
   * It stands and leans like the one in `river.ts`, so what hangs on it need not move. */
  damBrace: thing('stand', [0.436, 2.48, 1.384], (m) => {
    const beam = look('wood', (x, y, z) => (y < -0.7 ? blend(0x2e2a20, 0x5a4630, clamp((y + 1.3) * 1.6)) : Math.sin(y * 7 + x * 50 + z * 31) > 0.72 ? 0x4c3420 : 0x72522f), { under: 0xb08a58, wear: near([0.17, 0.75, 0.1], 0.5, 0.45) });
    m.at([0, -0.75, 0.25], [-0.42, 0, 0], () => {
      m.box(beam, [0, 0, 0], [0.33, 2.5, 0.34], [0, 0, 0], 0.026);
      // Where the axe went in too deep, and a crack that has opened since.
      for (let i = 0; i < 7; i++) m.box({ ...beam, c: 0x8f6c40 }, [0.166 * (i % 2 ? 1 : -1), -0.55 + i * 0.21, 0.09 * w(i)], [0.007, 0.075 + 0.02 * w(i + 3), 0.15], [0.05 * w(i), 0, 0], 0.003);
      m.sheet(look('wood', 0x1c140c, { edge: 0 }), 1, 7, (u, t) => [0.04 * w(Math.round(t * 7)) + (u - 0.5) * 0.02 * Math.sin(t * Math.PI), -0.62 + t * 1.15, 0.1712]);
      for (const s of sides) {
        // Shoes of iron plate, bent round and nailed.
        m.box(iron, [0, s * 1.14, 0], [0.352, 0.24, 0.362], [0, 0, 0], 0.012); m.box({ ...iron, wear: 0.4 }, [0, s * 1.262, 0], [0.372, 0.03, 0.384], [0, 0, 0], 0.01);
        for (const x of [-0.11, 0.11]) for (const y of [-0.07, 0.07]) for (const f of sides) m.ball(iron, [x, s * 1.14 + y, f * 0.182], [0.034, 0.034, 0.02], [0, 0, 0], 6, 4);
      }
      for (const y of [0.42, -0.2]) for (let k = 0; k < 3; k++) m.turn(look('cloth', (x, _, z) => (Math.sin(Math.atan2(z, x) * 30 + k) > 0 ? 0x8a7a58 : 0x6a5c40), { edge: 0 }), [0, y + k * 0.034, 0], [[0.236, -0.014], [0.252, 0], [0.236, 0.014]], 4, [0, Math.PI / 4, 0]);
    });
    // Eye and ring, turned to whoever comes with a chain.
    m.box(iron, [0.172, 0.24, -0.16], [0.018, 0.2, 0.12], [-0.42, 0, 0], 0.005);
    m.tube(iron, [[0.17, 0.24, -0.13], [0.215, 0.245, -0.13], [0.235, 0.27, -0.13], [0.215, 0.295, -0.13], [0.17, 0.3, -0.13]], 0.026, 6, 10);
    m.tube({ ...iron, wear: (_, y) => clamp((0.09 - y) * 9) }, Array.from({ length: 16 }, (_, i): Vec3 => [0.232 + 0.004 * w(i), 0.125 + 0.135 * Math.cos(i * 0.3927), -0.12 + 0.135 * Math.sin(i * 0.3927)]), 0.03, 7, 28, true);
  }),
  /** The king post in the middle: a trunk with its bark on, two collars, two struts, and the mallet that made it fast. Like the one in `river.ts`. */
  damPost: thing('stand', [1.608, 3.258, 0.602], (m) => {
    const bark = look('wood', (x, y, z) => { const a = Math.atan2(z, x), n = Math.sin(a * 9 + 1.6 * Math.sin(y * 5)) * Math.sin(y * 13 + a * 4); return y < -1.2 ? 0x2c2a20 : n > 0.35 ? 0x5e4c39 : n < -0.45 ? 0x33281d : 0x483a2b; }, { under: 0x9a7a4e, wear: near([0, 0.4, 0.17], 0.35, 0.8), edge: 0 });
    m.sheet(bark, 20, 17, (u, t) => { const a = -u * Math.PI * 2, y = -2.3 + 3.24 * t, r = 0.182 + 0.012 * Math.sin(a * 9 + 1.6 * Math.sin(y * 5)) + 0.01 * Math.sin(y * 3 + a) - 0.014 * t; return [0.02 * t + 0.012 * Math.sin(y * 1.8) + r * Math.cos(a), y, 0.05 * (1 - t) + r * Math.sin(a)]; }, 'u');
    m.turn(end, [0.022, 0.93, 0], [[0.176, 0], [0.182, 0.012], [0.14, 0.028], [0, 0.024]], 20); m.disc(bark, [0, -2.295, 0.05], 0.18, 14, [Math.PI, 0, 0]);
    // Stubs of three branches.
    for (const [y, a, r] of [[-0.42, 2.4, 0.075], [0.22, 5.1, 0.06], [-1.1, 0.6, 0.085]]) m.rod({ ...bark, c: 0x4a3b2c }, [0.14 * Math.cos(a), y, 0.14 * Math.sin(a) + 0.02], [0.27 * Math.cos(a), y + 0.07, 0.27 * Math.sin(a) + 0.02], r, r * 0.86, 8);
    for (const y of [-0.1, 0.62]) { m.turn(iron, [0.01, y, 0.01], [[0.17, -0.05], [0.203, -0.048], [0.208, 0], [0.203, 0.048], [0.17, 0.05]], 22); for (let i = 0; i < 5; i++) m.ball(iron, [0.01 + 0.206 * Math.cos(i * 1.257), y, 0.01 + 0.206 * Math.sin(i * 1.257)], [0.034, 0.034, 0.034], [0, 0, 0], 6, 4); }
    for (const s of sides) { m.rod(oak, [s * 0.76, -0.22, -0.3], [s * 0.07, 0.72, 0], 0.13, 0.115, 10); m.tube(look('cloth', (x) => (Math.sin(x * 190) > 0 ? 0x8a7a58 : 0x6a5c40), { edge: 0 }), Array.from({ length: 10 }, (_, i): Vec3 => [s * (0.19 + 0.02 * Math.cos(i * 0.628)) + 0.08 * Math.cos(i * 0.628), 0.545 + 0.02 * s + 0.075 * Math.sin(i * 0.628), -0.055 + 0.075 * Math.cos(i * 0.628 + 1)]), 0.02, 5, 18, true); }
    // A red rag, so that nobody takes this one away by mistake.
    m.sheet(rag, 16, 3, (u, t) => { const a = -u * Math.PI * 2, y = 0.22 + 0.13 * t; return [0.012 + (0.204 + 0.006 * Math.sin(a * 6 + t * 8)) * Math.cos(a), y + 0.01 * Math.sin(a * 3), 0.014 + (0.204 + 0.006 * Math.sin(a * 6 + t * 8)) * Math.sin(a)]; }, 'u');
    for (const f of sides) m.sheet(rag, 3, 6, (u, t) => { const k = f > 0 ? 1 - t : t; return [-0.07 + (u - 0.5) * 0.08 + 0.02 * Math.sin(k * 6), 0.3 - 0.3 * k, 0.212 + 0.018 * k + 0.012 * Math.sin(k * 7 + u * 3) + f * 0.0012]; });
    // The mallet leans on it. Its head is a piece of the same tree.
    m.rod({ ...ash, wear: near([0.38, 0, 0.2], 0.4, 0.6), under: 0x4a3825 }, [0.42, -0.22, 0.22], [0.255, 0.66, 0.14], 0.036, 0.034, 8);
    m.at([0.25, 0.68, 0.138], [0.09, 0, 0.18], () => { m.at([0, 0, 0], [0, 0, HALFTURN / 2], () => m.turn(oak, [0, 0, 0], [[0, -0.146], [0.066, -0.146], [0.076, -0.13], [0.078, 0], [0.076, 0.13], [0.066, 0.146], [0, 0.146]], 14)); for (const s of sides) m.at([s * 0.1, 0, 0], [0, 0, HALFTURN / 2], () => m.turn(iron, [0, 0, 0], [[0.074, -0.014], [0.083, -0.012], [0.083, 0.012], [0.074, 0.014]], 14)); });
  }),
  /** A paddle with two blades, one yellow and one that is not from the same paddle. Origin in its middle, along z. */
  kayakPaddle: thing('hand', [0.191, 0.165, 2.16], (m) => {
    const shaft = look('metal', 0x3a3d40, { under: 0x9a9d9e, wear: (_, __, z) => 0.9 * clamp(1 - Math.abs(Math.abs(z) - 0.32) * 7) }), grip = look('rubber', 0x1c1e20);
    m.rod(shaft, [0, 0, -0.72], [0, 0, 0.72], 0.03, 0.03, 8); m.rod(iron, [0, 0, -0.045], [0, 0, 0.045], 0.036, 0.036, 8);
    for (const s of sides) { m.at([0, 0, s * 0.68], [HALFTURN / 2, 0, 0], () => m.turn(grip, [0, 0, 0], [[0.015, -0.014], [0.033, -0.004], [0.033, 0.004], [0.015, 0.014]], 10));
      m.at([0, 0, s * 0.62], [0, s > 0 ? 0 : HALFTURN, s > 0 ? 0 : 1], () => { const c = s > 0 ? 0xc79a26 : 0xa8432c;
        for (const f of sides) m.sheet(look('plastic', (x, _, z) => (Math.sin(x * 70 + z * 9) * Math.sin(z * 33) > 0.55 ? blend(c, 0x3a3428, 0.45) : c), { under: 0xd8d2c0, edge: 0, wear: (_, __, z) => clamp((z - 0.36) * 7) }), 6, 8, (u, t) => { const z = 0.46 * t, wide = 0.016 + 0.08 * Math.sin(Math.min(1, t * 1.35) * 1.571) ** 1.4 * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.72) / 0.28) ** 2 * 0.93)), x = (u * 2 - 1) * wide * -f; return [x + 0.008 * t, 0.02 * (x / 0.1) ** 2 + f * (0.0035 + 0.011 * (1 - t) * (1 - Math.abs(u * 2 - 1))) + 0.02 * t * t, z]; }); }); }
  }),
};
