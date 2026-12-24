import type { Vec3 } from '../../../shared/types.ts';
import { chessman, chessTable, type Man } from './library.ts';
import { blend, clamp, look, mix, near, sides, thing, w, type Draw, type P2 } from './make.ts';
import { strap } from './newyear.ts';

// Mission 16, the small situations of the last day: shirts for eight o'clock, a pair of laces, a door that is a blackboard, a game
// with one move every night, a paper for every sword, and a tray with what everybody has lost.

const HALF = Math.PI / 2;
const noise = (x: number, y: number, z: number): number => Math.sin(x * 23 + y * 11) * Math.sin(z * 19 - x * 7) + 0.5 * Math.sin(y * 31 + z * 37);
const steel = look('metal', 0x8b8f90, { under: 0xc2c6c8, wear: 0.15 }), brass = look('metal', 0xa9853f, { under: 0xd4b56c, wear: 0.25 });
/** The sole of the old iron, point towards -y of the plane it is drawn in. */
const SOLE: P2[] = [[0, -0.095], [0.022, -0.066], [0.041, -0.022], [0.05, 0.03], [0.05, 0.066], [-0.05, 0.066], [-0.05, 0.03], [-0.041, -0.022], [-0.022, -0.066]];
const inside = (x: number, y: number, grow = 1): boolean => { let c = false; for (let i = 0, j = SOLE.length - 1; i < SOLE.length; j = i++) { const [ax, ay] = SOLE[i], [bx, by] = SOLE[j]; if (ay * grow > y !== by * grow > y && x < ((bx - ax) * grow * (y - ay * grow)) / ((by - ay) * grow) + ax * grow) c = !c; } return c; };

/** A white shirt. Its shoulders are at the origin, it hangs down; front towards -z. */
const shirt = (how: 'held' | 'hung' | 'burnt'): Draw => (m) => {
  const burnt = how === 'burnt', HOLE: P2 = [0.045, -0.46];
  const linen = look('cloth', (x, y, z) => {
    if (burnt && z < 0.006) { const dx = x - HOLE[0], dy = y - HOLE[1]; if (inside(dx, dy, 1.25)) return inside(dx, dy, 1.1) ? 0x2a1c14 : 0x7a4f2c; if (inside(dx, dy, 1.5)) return 0xbf9a68; }
    // Pressed: two creases that run down, and nothing else.
    return Math.abs(Math.abs(x) - 0.13) < 0.006 ? 0xb9bab4 : y < -0.7 ? 0xc6c5bb : noise(x * 0.6, y * 0.6, 1) > 0.8 ? 0xcfd0c8 : 0xdedfd8;
  }, { edge: 0, rough: 0.75, under: 0xf0f0ea, wear: 0.05 }), seam = look('cloth', 0xc2c3bb, { edge: 0 }), button = look('plastic', 0x8f8a7e, { edge: 0 });
  const wide = (y: number) => (y > -0.12 ? mix(0.19, 0.235, -y / 0.12) : 0.235 + 0.012 * clamp((-y - 0.4) * 2));
  m.sheet(linen, 26, burnt ? 20 : 11, (u, t) => { const a = -u * Math.PI * 2, y = -0.01 - 0.73 * t, c = Math.cos(a), s = Math.sin(a), x = wide(y) * Math.sign(c) * Math.abs(c) ** 0.7; return [x, y - 0.045 * clamp(1 - t * 7) * clamp(1 - Math.abs(x) * 9) - 0.035 * clamp(t * 9 - 8) * (1 - (x / 0.24) ** 2), s * (0.007 + 0.014 * Math.min(1, t * 3)) + 0.008 * t * Math.sin(x * 26 + 1)]; }, 'u');
  for (const s of sides) {
    m.tube(linen, [[s * 0.165, -0.032, 0], [s * 0.222, -0.09, 0.003], [s * 0.247, -0.25, 0.008 * s], [s * 0.25, -0.42, 0.002], [s * 0.245, -0.56, -0.004]], (t) => 0.078 - 0.026 * t, 8, 9); m.tube(seam, [[s * 0.2455, -0.54, -0.003], [s * 0.244, -0.605, -0.006]], 0.06, 8, 2);
    // Collar: two points, turned down.
    m.at([s * 0.047, -0.052, -0.02], [0.25, s * 0.25, s * 0.62], () => m.box(seam, [0, 0, 0], [0.088, 0.036, 0.005], [0, 0, 0], 0.002));
  }
  m.tube(seam, [[-0.075, -0.02, 0.006], [-0.03, -0.004, 0.016], [0.03, -0.004, 0.016], [0.075, -0.02, 0.006]], 0.022, 6, 8); strap(m, seam, 8, (t) => [0, -0.075 - 0.62 * t, -0.0235 - 0.002 * Math.sin(t * 5)], () => [0.014, 0, 0], [0, 0, 1], 0.004);
  for (let i = 0; i < 6; i++) m.disc(button, [0, -0.1 - 0.105 * i, -0.0285], 0.0052, 7, [-HALF, 0, 0]);
  if (how !== 'held') { const peg = look('wood', 0x9a7a4e, { under: 0xc4a372 }); for (const s of sides) m.at([s * 0.14, 0.006, 0], [0, 0, s * 0.06], () => { for (const z of sides) m.box(peg, [0, -0.008, z * 0.012], [0.013, 0.085, 0.009], [z * 0.09, 0, 0], 0.003); m.rod(steel, [-0.008, 0.004, 0], [0.008, 0.004, 0], 0.016, 0.016, 6); }); }
};
const man = (kind: Man, white: boolean): Draw => (m) => chessman(m, white, kind);
const cell = (ringing: boolean): Draw => (m) => {
  const shell = look('plastic', (x, y, z) => (noise(x * 9, y * 9, z * 9) > 0.7 ? 0x3a4a5a : 0x2a3743), { rough: 0.45, under: 0x8d979f, wear: near([0.035, 0.01, -0.07], 0.03, 0.7) });
  // Up to its waist in the snow for two weeks: there is a crack from one corner, like a tree.
  const crack: P2[][] = [[[0.034, -0.07], [0.016, -0.045], [0.02, -0.02], [0.002, 0.004], [-0.008, 0.034]], [[0.016, -0.045], [-0.008, -0.052], [-0.03, -0.04]], [[0.02, -0.02], [0.034, -0.004]], [[0.002, 0.004], [-0.02, 0.008], [-0.033, 0.024]]];
  m.box(shell, [0, 0.0065, 0], [0.078, 0.013, 0.16], [0, 0, 0], 0.005); m.box(look('glass', ringing ? (_x, _y, z) => (z < -0.02 ? 0x9cc8e8 : 0x5a90b8) : 0x11161a, ringing ? { glow: 0x8fc4ee, edge: 0 } : { edge: 0 }), [0, 0.0135, 0], [0.071, 0.0016, 0.15], [0, 0, 0], 0.0005);
  m.at([0, 0.0145, 0], [-HALF, 0, 0], () => { for (const line of crack) m.stroke(look('glass', ringing ? 0x24486a : 0x8f9da6, { edge: 0 }), line.map(([x, z]): P2 => [x, -z]), 0.0011, 0.0002, (line.length - 1) * 2);
    if (ringing) { m.flat(look('plastic', 0x3f9a58, { glow: 0x2f8a48, edge: 0 }), Array.from({ length: 10 }, (_, i): P2 => [0.017 + 0.008 * Math.cos(i * 0.628), -0.05 + 0.008 * Math.sin(i * 0.628)]), 0.0003); m.flat(look('plastic', 0xb5402f, { glow: 0x9a3022, edge: 0 }), Array.from({ length: 10 }, (_, i): P2 => [-0.017 + 0.008 * Math.cos(i * 0.628), -0.05 + 0.008 * Math.sin(i * 0.628)]), 0.0003); } });
  // A strip of tape over one end: where it was found, in strokes, since he cannot write the names.
  m.box(look('paper', 0xd6c79a, { edge: 0 }), [0.002, 0.0148, 0.064], [0.084, 0.0009, 0.024], [0, 0.07, 0], 0); for (let i = 0; i < 5; i++) m.box(look('paper', 0x3b3428, { edge: 0 }), [-0.026 + 0.012 * i, 0.0155, 0.064], [0.0018, 0.0006, 0.013], [0, 0.2 * w(i * 3), 0], 0);
  m.disc(look('glass', 0x0f1418, { edge: 0 }), [0.024, 0.0001, -0.062], 0.006, 10, [Math.PI, 0, 0]); for (const z of [-0.02, 0.01]) m.box(shell, [0.0395, 0.0075, z], [0.002, 0.004, 0.02], [0, 0, 0], 0);
};

export const lastday = {
  /** A flat iron that gets its heat from a fire: a block of iron with a handle, a rag round it. Its sole is the origin, its point towards -z. */
  soleIron: thing('hand', [0.1, 0.123, 0.161], (m) => {
    const iron = look('metal', (x, y, z) => (noise(x * 3, y * 3, z * 3) > 0.7 ? 0x5a3c2c : 0x33353a), { rough: 0.5, under: 0x8d9296, wear: (_x, y) => 0.7 * clamp(1 - y * 120) }), rag = look('cloth', (x, _y, z) => (Math.sin((x + z) * 330) > 0.4 ? 0x7f3a32 : 0xa99e84), { edge: 0 });
    m.at([0, 0.034, 0], [-HALF, 0, 0], () => m.board(iron, SOLE.map(([x, y]): P2 => [x, -y]).reverse(), 0.034, { round: 0.004 })); m.at([0, 0.041, 0.005], [-HALF, 0, 0], () => m.board(iron, SOLE.map(([x, y]): P2 => [x * 0.72, -y * 0.72]).reverse(), 0.008, { round: 0.002 }));
    for (const z of [-0.036, 0.044]) m.tube(iron, [[0, 0.036, z], [0, 0.07, z * 1.12], [0, 0.104, z]], 0.012, 7, 5); m.rod(rag, [0, 0.108, -0.05], [0, 0.108, 0.058], 0.03, 0.032, 10); m.box(rag, [0.013, 0.09, 0.05], [0.004, 0.05, 0.022], [0.1, 0, 0.25], 0.001);
  }),
  /** An ironing board on crossed legs, 1.4 m along x, its nose at -x. Its top is at 0.81. */
  ironBoard: thing('stand', [1.398, 0.817, 0.45], (m) => {
    const cover = look('cloth', (x, y, z) => { if (inside(z - 0.02, -(x - 0.34), 1.15) && y > 0.8) return 0x9a6f40; if (Math.hypot(x + 0.2, z - 0.05) < 0.05 && y > 0.8) return 0xb09a72; return Math.sin(x * 110) > 0.86 || Math.sin(z * 110) > 0.86 ? 0x8a9aa8 : 0xc9c8ba; }, { edge: 0, under: 0xe0dfd2, wear: 0.04 });
    const half = (x: number) => 0.178 * Math.sqrt(clamp((x + 0.7) / 0.42) * (2 - clamp((x + 0.7) / 0.42))) * (x > 0.67 ? Math.sqrt(1 - ((x - 0.67) / 0.034) ** 2 * 0.3) : 1);
    m.sheet(cover, 34, 8, (u, t) => { const x = -0.699 + 1.398 * u, z = (0.5 - t) * 2 * half(x); return [x, 0.8135 - 0.006 * (Math.abs(t - 0.5) * 2) ** 6, z]; }); m.sheet(cover, 34, 1, (u, t) => { const a = u * 2, back = a > 1, x = -0.699 + 1.398 * (back ? 2 - a : a); return [x, 0.783 + 0.0245 * t, half(x) * (back ? -1 : 1)]; }, 'u');
    m.sheet(look('metal', 0x7d8182, { edge: 0 }), 24, 1, (u, t) => { const x = -0.695 + 1.39 * u; return [x, 0.785, (t - 0.5) * 2 * half(x) * 0.99]; });
    const pipe = look('lacquer', 0xb9bcb8, { under: 0x6b5a4a, underMetal: 1, wear: (_x, y) => 0.12 + 0.5 * clamp(1 - y * 8) });
    for (const [a, b] of [[-0.42, 0.44], [0.46, -0.36]] as const) { const wide = a < 0 ? 0.1 : 0.12; for (const s of sides) m.rod(pipe, [a, 0.01, s * wide * 1.5], [b, 0.783, s * wide * 0.8], 0.022, 0.022, 8); m.rod(pipe, [a, 0.011, -0.2], [a, 0.011, 0.2], 0.022, 0.022, 8); for (const s of sides) m.rod(look('rubber', 0x2a2b2d, { under: 0x66666a, wear: 0.3 }), [a, 0.0125, s * 0.185], [a, 0.0125, s * 0.225], 0.025, 0.025, 8); m.rod(pipe, [b, 0.78, -wide * 0.85], [b, 0.78, wide * 0.85], 0.02, 0.02, 7); }
    m.rod(steel, [0.03, 0.4, -0.155], [0.03, 0.4, 0.155], 0.012, 0.012, 7);
    // Tin at the thick end, for the iron to stand on.
    m.box(look('metal', (x, _y, z) => (inside(z, -(x - 0.55) * 1.1, 1.2) ? 0x5a4636 : 0x8f9395), { under: 0xc2c6c8, wear: 0.15 }), [0.555, 0.8155, 0], [0.2, 0.003, 0.2], [0, 0, 0], 0.001);
  }),
  /** A white shirt in two hands, just ironed. The shoulders are the origin; front towards -z. */
  whiteShirt: thing('stand', [0.564, 0.781, 0.083], shirt('held')),
  /** The same on a line, with two pegs. The line is the origin. */
  whiteShirtHung: thing('stand', [0.564, 0.814, 0.083], shirt('hung')),
  /** The one with a burnt place, exactly as large as the iron. */
  whiteShirtBurnt: thing('stand', [0.564, 0.814, 0.083], shirt('burnt')),
  /** On the board, half of it over the edge, sleeves out to both sides. The top of the board is the origin, collar towards -x. */
  whiteShirtLaid: thing('stand', [0.755, 0.297, 0.497], (m) => {
    const linen = look('cloth', (x, _y, z) => { const n = noise(x * 0.9, 0.3, z * 0.9); return x > 0.05 ? (n > 0.3 ? 0xb4b5ad : n < -0.3 ? 0xc3c4bc : 0xd0d1c9) : Math.abs(Math.abs(z) - 0.13) < 0.006 ? 0xb9bab4 : 0xdfe0d9; }, { edge: 0, under: 0xf0f0ea, wear: 0.05 }), under = look('cloth', 0xb2b3ab, { edge: 0 }), seam = look('cloth', 0xc2c3bb, { edge: 0 });
    // Smooth where the iron has been, and still a field of furrows where it has not.
    const y = (x: number, z: number) => { const e = clamp((Math.abs(z) - 0.175) / 0.06); return 0.004 + clamp((x + 0.02) * 5) * 0.007 * (1 + Math.sin(x * 60 + z * 25)) * (1 - e) - 0.2 * e; };
    const at = (u: number, t: number): Vec3 => { const x = -0.32 + 0.72 * u, z = (0.5 - t) * 2 * 0.255 * (u < 0.12 ? mix(0.72, 1, u / 0.12) : 1), e = clamp((Math.abs(z) - 0.175) / 0.08); return [x, y(x, z) + 0.012 * Math.sin(x * 23) * e, Math.sign(z) * Math.min(Math.abs(z), 0.178 + 0.02 * e + 0.008 * e * Math.sin(x * 17))]; };
    m.sheet(linen, 26, 16, at); m.sheet(under, 26, 16, (u, t) => { const p = at(1 - u, t); return [p[0], p[1] - 0.0018, p[2]]; });
    for (const s of sides) m.tube(linen, [[-0.24, 0.003, s * 0.15], [-0.2, -0.0, s * 0.2], [-0.15, -0.1, s * 0.222], [-0.12, -0.2, s * 0.225], [-0.125, -0.262, s * 0.22]], (t) => 0.06 - 0.012 * t, 7, 10);
    m.tube(seam, [[-0.27, 0.012, -0.08], [-0.33, 0.016, -0.05], [-0.345, 0.018, 0], [-0.33, 0.016, 0.05], [-0.27, 0.012, 0.08]], 0.022, 6, 12); for (let i = 0; i < 5; i++) m.disc(look('plastic', 0x8f8a7e, { edge: 0 }), [-0.22 + 0.12 * i, y(-0.22 + 0.12 * i, 0) + 0.0022, 0], 0.0052, 7);
  }),
  /** One lace that has come undone: two ends in the gravel. The eyelet is the origin, they trail towards +z. */
  looseLace: thing('hand', [0.113, 0.052, 0.211], (m) => {
    const cord = look('cloth', (x, _y, z) => (Math.hypot(x, z) > 0.17 ? 0x8f8a7c : Math.sin(z * 700) > 0 ? 0xe2dfd2 : 0xc9c5b6), { edge: 0 }), tip = look('plastic', 0x9fb3bd, { edge: 0 });
    for (const [s, way] of [[-1, [[0, 0.05, 0], [-0.02, 0.03, 0.025], [-0.045, 0.006, 0.06], [-0.03, 0.004, 0.11], [-0.055, 0.004, 0.16]]], [1, [[0, 0.05, 0], [0.018, 0.028, 0.03], [0.05, 0.005, 0.05], [0.03, 0.004, 0.09], [0.012, 0.004, 0.13], [0.04, 0.004, 0.19]]]] as [number, Vec3[]][]) { m.tube(cord, way, 0.006, 5, 18); const e = way[way.length - 1]; m.rod(tip, [e[0] - s * 0.002, e[1], e[2] - 0.004], [e[0] + s * 0.004, e[1], e[2] + 0.018], 0.0055, 0.005, 5); }
  }),
  /** A bench out of a changing room, 1.35 m along x, seat at 0.46. */
  slatBench: thing('stand', [1.35, 0.46, 0.362], (m) => {
    const slat = look('wood', (x, y, z) => blend(noise(x * 0.7, y, z * 3) > 0.45 ? 0x8a6238 : 0xa67a48, 0x4a3a2a, 0.25 * clamp((Math.abs(x) - 0.5) * 5)), { rough: 0.42, under: 0xd4b483, wear: near([0.15, 0.46, 0], 0.4, 0.35) }), iron = look('lacquer', 0x3a4148, { under: 0x7a6250, underMetal: 1, wear: 0.15 });
    for (const z of [-0.115, 0, 0.115]) m.box(slat, [0, 0.443, z], [1.35, 0.032, 0.1], [0, 0, 0], 0.007);
    for (const s of sides) { m.box(iron, [s * 0.5, 0.42, 0], [0.045, 0.012, 0.31], [0, 0, 0], 0.003); for (const z of sides) { m.rod(iron, [s * 0.5, 0.415, z * 0.12], [s * 0.53, 0.006, z * 0.16], 0.03, 0.028, 8); m.turn(look('rubber', 0x26272a, { under: 0x66666a, wear: 0.3 }), [s * 0.53, 0, z * 0.16], [[0.02, 0], [0.021, 0.004], [0.018, 0.03]], 8); } m.rod(iron, [s * 0.513, 0.2, -0.145], [s * 0.513, 0.2, 0.145], 0.018, 0.018, 7); for (const z of [-0.115, 0, 0.115]) m.disc(steel, [s * 0.5, 0.4595, z], 0.009, 8); }
    m.rod(iron, [-0.513, 0.2, 0], [0.513, 0.2, 0], 0.018, 0.018, 7);
  }),
  /** A door that has become a blackboard, 0.96 × 2.07. The foot of its hinge side is the origin and it lies along +x, as the kit's door does. The black side looks towards +z. */
  doorSlate: thing('stand', [0.982, 2.07, 0.174], (m) => {
    const oak = look('wood', (x, y, z) => (noise(x * 2, y * 0.3, z) > 0.45 ? 0x6b4a30 : 0x835d3c), { under: 0xb98f60, wear: near([0.9, 1, 0], 0.3, 0.3) }), black = look('lacquer', (x, y) => blend(0x23282a, 0x8d9390, 0.32 * clamp(0.4 + noise(x * 0.7, y * 0.5, 0.3)) * clamp(1.6 - Math.abs(y - 1.3) * 1.7) + (Math.sin(y * 9 + x * 3) > 0.6 ? 0.07 : 0)), { rough: 0.85, under: 0x835d3c, wear: (x, y) => 0.7 * clamp(1 - Math.min(x, 0.96 - x) * 45) + 0.5 * clamp(1 - y * 9) });
    m.box(oak, [0.48, 1.035, 0], [0.96, 2.07, 0.046], [0, 0, 0], 0.006);
    // The panels: filled up with boards and painted, brush across.
    m.sheet(black, 12, 20, (u, t) => [0.02 + 0.92 * u, 0.16 + 1.85 * t, 0.0242 + 0.0008 * Math.sin(t * 90)]); for (const h of [0.5, 1.5]) for (const s of sides) m.box(oak, [0.48 + s * 0.2, h, -0.027], [0.33, 0.76, 0.01], [0, 0, 0], 0.004);
    for (const y of [0.25, 1.03, 1.82]) { m.box(brass, [0.0, y, 0.012], [0.012, 0.1, 0.028], [0, 0, 0], 0.002); m.rod(brass, [-0.008, y - 0.052, 0.024], [-0.008, y + 0.052, 0.024], 0.013, 0.013, 7); }
    m.turn(brass, [0.89, 1, -0.024], [[0.028, 0], [0.026, 0.004], [0.011, 0.007], [0.011, 0.03], [0.026, 0.042], [0.029, 0.055], [0.02, 0.068], [0, 0.07]], 12, [-HALF, 0, 0]); m.box(steel, [0.96, 1, 0], [0.006, 0.12, 0.024], [0, 0, 0], 0.001); m.disc(look('wood', 0x1a1410, { edge: 0 }), [0.89, 1, 0.0252], 0.014, 10, [HALF, 0, 0]);
    // A ledge with chalk, and a rag on a string.
    m.box(oak, [0.48, 0.38, 0.05], [0.7, 0.014, 0.06], [0, 0, 0], 0.003); m.box(oak, [0.48, 0.36, 0.03], [0.7, 0.03, 0.014], [0, 0, 0], 0.003); const chalk = look('paper', (x) => (x > 0.5 ? 0xd9b84a : 0xe9e7de), { edge: 0 }); for (const [x, l] of [[0.24, 0.06], [0.36, 0.035], [0.62, 0.05]] as const) m.rod(chalk, [x, 0.3925, 0.05], [x + l, 0.3925, 0.054], 0.012, 0.011, 6);
    m.tube(look('cloth', 0xa3977c, { edge: 0 }), [[0.93, 1.35, 0.026], [0.935, 1.1, 0.032], [0.93, 0.92, 0.036]], 0.0045, 4, 5); m.ball(look('cloth', (x, y, z) => (noise(x * 4, y * 4, z * 4) > 0.1 ? 0xb9b8ae : 0x7f7a86), { edge: 0 }), [0.925, 0.86, 0.045], [0.09, 0.15, 0.04], [0, 0, 0.1], 9, 7, (x, y, z) => 1 + 0.12 * Math.sin(x * 9 + y * 13 + z * 5));
  }),
  /** The board of the game between the lines, without its men. Squares are 55 mm; the middle is the origin, the men stand at 0.0187. */
  chessBoard: thing('stand', [0.484, 0.019, 0.483], (m) => chessTable(m)),
  /** Eight men. Foot is the origin. */
  paleKing: thing('hand', [0.037, 0.086, 0.035], man('king', true)), palePawn: thing('hand', [0.027, 0.043, 0.027], man('pawn', true)), paleRook: thing('hand', [0.033, 0.05, 0.033], man('rook', true)), paleBishop: thing('hand', [0.031, 0.064, 0.031], man('bishop', true)),
  darkKing: thing('hand', [0.037, 0.086, 0.035], man('king', false)), darkQueen: thing('hand', [0.035, 0.077, 0.035], man('queen', false)), darkRook: thing('hand', [0.033, 0.05, 0.033], man('rook', false)),
  /** A paper for a sword: a number in strokes, half a stamp, the string with which it is tied. Lies flat; the string runs towards -z to the hilt. */
  swordSlip: thing('hand', [0.085, 0.029, 0.238], (m) => {
    const card = look('paper', (x, _y, z) => (Math.abs(z - 0.1) < 0.002 ? 0x8f8468 : 0xe0d8bf), { edge: 0 }), ink = look('paper', 0x33302a, { edge: 0 });
    const lift = (x: number, z: number) => 0.004 + 0.012 * clamp((z - 0.07) * 14) ** 2 + 0.002 * Math.sin(x * 40);
    const at = (u: number, t: number): Vec3 => { const x = (u - 0.5) * 0.085, z = 0.125 - 0.125 * t, c = Math.max(0, Math.abs(x) - 0.0425 + 0.02 * clamp((0.02 - z) * 50)); return [x - Math.sign(x) * c, lift(x, z), z]; };
    m.sheet(card, 6, 8, at); m.sheet(card, 6, 8, (u, t) => { const p = at(1 - u, t); return [p[0], p[1] - 0.0009, p[2]]; });
    for (let i = 0; i < 7; i++) { const five = i === 4, x = five ? -0.012 : -0.026 + 0.0085 * (i > 4 ? i : i), z = 0.05; m.box(ink, [x, lift(x, z) + 0.0007, z], [0.0018, 0.0006, five ? 0.05 : 0.026], [0, five ? 0.9 : 0.1 * w(i), 0], 0); } m.at([0.02, 0.0125, 0.105], [-HALF + 0.35, 0, 0], () => m.stroke(look('paper', 0xa8433a, { edge: 0 }), Array.from({ length: 8 }, (_, i): P2 => [0.013 * Math.cos(i * 0.5), 0.013 * Math.sin(i * 0.5)]), 0.0025, 0.002, 9));
    m.turn(brass, [0, 0.0045, 0.012], [[0.005, 0], [0.005, 0.0016], [0.0025, 0.0018]], 8); m.tube(look('cloth', (_x, _y, z) => (Math.sin(z * 500) > 0 ? 0xa3362c : 0xd6cfb8), { edge: 0 }), [[0.001, 0.006, 0.014], [0.004, 0.012, -0.01], [-0.012, 0.01, -0.045], [0.0, 0.016, -0.08], [0.02, 0.026, -0.098], [0.0, 0.028, -0.112], [-0.018, 0.018, -0.095], [0.004, 0.012, -0.078]], 0.0028, 4, 26);
  }),
  /** A steel bowl with water, for a dog that is not his. */
  waterBowl: thing('hand', [0.268, 0.073, 0.268], (m) => {
    const rim = look('metal', 0x969a9b, { under: 0xd0d3d4, wear: near([0.12, 0.07, 0], 0.09, 0.5) });
    m.turn(look('rubber', 0x2a2c2f, { under: 0x66686a, wear: 0.2 }), [0, 0, 0], [[0.126, 0], [0.134, 0.003], [0.134, 0.011], [0.128, 0.014]], 24); m.turn(rim, [0, 0, 0], [[0.128, 0.012], [0.112, 0.06], [0.118, 0.066], [0.118, 0.071], [0.108, 0.073]], 24);
    m.sheet(rim, 24, 2, (u, t) => { const a = u * Math.PI * 2, [r, y] = [[0.108, 0.073], [0.1, 0.05], [0.085, 0.015]][Math.round(t * 2)]; return [r * Math.cos(a), y, r * Math.sin(a)]; }, 'u'); m.sheet(look('glass', (x, _y, z) => blend(0x3d5458, 0x9fb8bb, 0.5 + 0.5 * Math.sin(Math.hypot(x + 0.03, z) * 170)), { edge: 0 }), 20, 3, (u, t) => { const a = -u * Math.PI * 2, r = 0.1005 * (1 - t); return [r * Math.cos(a), 0.052 + 0.001 * Math.sin(r * 170), r * Math.sin(a)]; }, 'u');
  }),
  /** A leash somebody has dropped, its snap open. Lies on the floor. */
  leashDown: thing('hand', [0.618, 0.019, 0.322], (m) => {
    const web = look('cloth', (x, _y, z) => (Math.sin((x * 1.3 + z) * 120) > 0.3 ? 0x7a2f2a : 0x963d35), { edge: 0, under: 0xc99a8a, wear: 0.1 });
    const way: Vec3[] = [[-0.28, 0.004, 0.1], [-0.18, 0.004, 0.17], [-0.04, 0.005, 0.12], [0.06, 0.006, -0.02], [-0.03, 0.007, -0.14], [-0.17, 0.008, -0.1], [-0.14, 0.012, 0.04], [0.02, 0.014, 0.09], [0.19, 0.008, 0.06], [0.27, 0.005, -0.06]];
    m.tube(web, way, 0.009, 5, 48); m.tube(web, [[-0.28, 0.004, 0.1], [-0.31, 0.005, 0.06], [-0.27, 0.007, 0.0], [-0.22, 0.007, 0.05], [-0.2, 0.006, 0.12], [-0.17, 0.005, 0.17]], 0.009, 5, 16); m.rod(brass, [0.264, 0.007, -0.052], [0.279, 0.007, -0.085], 0.013, 0.011, 8); m.tube(brass, [[0.279, 0.007, -0.082], [0.297, 0.007, -0.1], [0.302, 0.007, -0.123], [0.287, 0.007, -0.136], [0.274, 0.007, -0.122]], 0.0055, 5, 10);
  }),
  /** A telephone that lay in the snow, a strip of tape on it. Lies flat, its screen up. */
  foundPhone: thing('hand', [0.085, 0.016, 0.16], cell(false)),
  /** The same while it rings. */
  foundPhoneRings: thing('hand', [0.085, 0.016, 0.16], cell(true)),
};
