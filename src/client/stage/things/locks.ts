import type { Vec3 } from '../../../shared/types.ts';
import { blend, look, mix, near, sides, thing, w, type Draw, type Look, type Make, type P2 } from './make.ts';
import { brass, iron, links, noise, nut, oak, paint, rope, rubber, rust, steel, tar } from './grips.ts';

// What a player has in hand for longer than ten seconds, second part: missions 1, 15 and 3. A phone by the door and the lockers it
// opens, leads on a dead battery; the winch of a ramp, saddles, a horn, the rope of a banner; a cold room, a chain, a cobbler's bench.

const HALF = Math.PI / 2, TURN = Math.PI * 2;
const ring = (r: number, at: Vec3, n = 8, flat = 0): Vec3[] => Array.from({ length: n }, (_, i): Vec3 => { const a = (i * TURN) / n; return flat ? [at[0] + r * Math.cos(a), at[1], at[2] + r * Math.sin(a)] : [at[0] + r * Math.cos(a), at[1] + r * Math.sin(a), at[2]]; });
const block = (m: Make, l: Look, at: Vec3, size: Vec3, turn: Vec3 = [0, 0, 0]): void => m.box(l, at, size, turn, 0);
const ink = look('lacquer', 0x23252a, { edge: 0 });

// ---- 1. The phone in the flat. Its back is at z = 0, it looks towards -z
const cream = look('plastic', (x, y, z) => (noise(x * 3, y * 3, z * 3) > 0.9 ? 0xc0b08a : 0xd8cfb4), { under: 0xa39470, wear: 0.1 });
const doorPhone: Draw = (m) => {
  m.box(cream, [0, 0, -0.016], [0.1, 0.225, 0.032], [0, 0, 0], 0.009); m.box(cream, [-0.012, 0, -0.034], [0.062, 0.212, 0.01], [0, 0, 0], 0.004);
  // The cradle: a cup for the ear, a cup for the mouth, and between them the hook that has let go.
  for (const s of sides) m.box(cream, [-0.015, s * 0.078, -0.045], [0.06, 0.012, 0.022], [s * 0.12, 0, 0], 0.004); m.box(look('plastic', 0x35322c), [-0.015, 0.05, -0.043], [0.012, 0.02, 0.014], [0.3, 0, 0], 0.003);
  for (let i = 0; i < 6; i++) block(m, look('plastic', 0x2c2a26), [-0.015, 0.068 - i * 0.0055 + 0.018, -0.0395], [0.032, 0.0022, 0.0012]);
  // The key with the door on it is worn through to the white by eleven years of thumbs. Under it one that nobody knows.
  m.box(look('plastic', 0x3f6a86, { under: 0xe6e2d6, wear: near([0.034, -0.02, -0.044], 0.016, 1) }), [0.034, -0.02, -0.037], [0.022, 0.034, 0.014], [0, 0, 0], 0.004); m.box(look('plastic', 0x8a8674), [0.034, -0.062, -0.036], [0.022, 0.018, 0.01], [0, 0, 0], 0.003);
  m.ball(look('plastic', 0x8a2a1c, { glow: 10 }), [0.034, 0.012, -0.0325], [0.007, 0.007, 0.006], [0, 0, 0], 7, 4); block(m, look('paper', (x, y) => (Math.abs(y) < 0.003 && Math.abs(x) < 0.013 ? 0x2a3a6a : 0xe8e2cc)), [0.032, 0.055, -0.0325], [0.036, 0.018, 0.0012]);
  // Two screws, one of them of another kind, and the paint of three tenants round the edge.
  for (const s of sides) m.disc(s > 0 ? brass : steel, [0, s * 0.1, -0.0324], 0.0035, 8, [-HALF, 0, 0]); m.box(look('scenic', 0xe2dccb, { edge: 0 }), [0, 0, -0.001], [0.112, 0.236, 0.002], [0, 0, 0.012], 0);
  m.tube(cream, [[-0.03, -0.108, -0.016], [-0.03, -0.122, -0.017], [-0.028, -0.13, -0.022]], 0.008, 5, 4);
};
/** Its back lies in the cradle. Hanging on its cord: `roll` and 0.42 m lower. */
const doorPhoneHandset: Draw = (m) => {
  m.tube(cream, [[0, 0.09, -0.012], [0, 0.055, -0.03], [0, 0, -0.035], [0, -0.055, -0.03], [0, -0.09, -0.012]], (t) => 0.026 + 0.008 * Math.abs(t - 0.5) * 2, 8, 12);
  for (const s of sides) { m.turn(cream, [0, s * 0.082, -0.022], [[0, -0.001], [0.02, 0], [0.025, 0.006], [0.025, 0.022], [0.021, 0.026], [0, 0.027]], 12, [HALF, 0, 0]); for (let i = 0; i < 6; i++) m.disc(tar, [0.01 * Math.cos(i * 1.047), s * 0.082 + 0.01 * Math.sin(i * 1.047), 0.0052], 0.0024, 5, [HALF, 0, 0]); }
  m.tube(look('plastic', 0xb8ae92), Array.from({ length: 42 }, (_, i): Vec3 => { const t = i / 41, a = i * 1.57; return [-0.014 + 0.0085 * Math.cos(a) - 0.014 * Math.sin(t * 3.1), -0.106 - 0.2 * t, -0.016 + 0.0085 * Math.sin(a)]; }), 0.0042, 3, 120);
};
/** Lockers beside the north door: two for parcels, eight for letters, a slot for what goes out. Front at -z. */
const LOCKER = 0x7c8076, metal = paint(LOCKER, 0.1);
const parcelLockers: Draw = (m) => {
  m.box(paint(0x4a4c48), [0, 0.06, 0.02], [0.86, 0.12, 0.38], [0, 0, 0], 0.006);
  // A carcass with a hole where the parcel lies: back, sides, shelves.
  for (const x of [-0.445, 0.02, 0.445]) block(m, metal, [x, 0.87, 0], [0.012, 1.5, 0.45]); for (const y of [0.126, 0.69, 1.25, 1.614]) block(m, metal, [-0.2125, y, 0], [0.46, 0.012, 0.45]); block(m, metal, [0.23, 1.614, 0], [0.44, 0.012, 0.45]); block(m, metal, [0.23, 0.126, 0], [0.44, 0.012, 0.45]); block(m, paint(0x5c605a), [0, 0.87, 0.222], [0.9, 1.5, 0.006]);
  m.box(metal, [0, 1.645, -0.02], [0.96, 0.05, 0.53], [0.03, 0, 0], 0.01);
  const door = (x: number, y: number, a: number, b: number): void => { m.box(metal, [x, y, -0.231], [a, b, 0.014], [0, 0, 0], 0.003); m.turn(steel, [x + a / 2 - 0.035, y, -0.238], [[0.011, 0], [0.011, 0.004], [0.004, 0.0045], [0, 0.002]], 9, [-HALF, 0, 0]); };
  door(-0.2125, 0.41, 0.448, 0.55);
  for (let i = 0; i < 8; i++) { const y = 0.22 + i * 0.176; door(0.2325, y, 0.41, 0.168); block(m, look('paper', (u, v) => (Math.abs(v) < 0.004 && Math.abs(u) < 0.03 + 0.004 * w(i) ? 0x33363e : 0xe2dcc6)), [0.12, y + 0.02, -0.2386], [0.1, 0.03, 0.0012], [0, 0, 0.02 * w(i, 3)]); }
  // Over it the slot for letters that go out, and the small window with the lamp of the lock.
  m.box(metal, [-0.2125, 1.435, -0.231], [0.448, 0.35, 0.014], [0, 0, 0], 0.003); m.box(tar, [-0.2125, 1.48, -0.239], [0.28, 0.024, 0.004], [0, 0, 0], 0.001); m.box(metal, [-0.2125, 1.502, -0.249], [0.3, 0.05, 0.004], [-0.45, 0, 0], 0.001);
  m.box(tar, [-0.05, 1.32, -0.24], [0.07, 0.034, 0.008], [0, 0, 0], 0.003); m.turn(look('glass', 0x39423a), [-0.05, 1.32, -0.244], [[0.009, 0], [0.007, 0.005], [0, 0.007]], 8, [-HALF, 0, 0]);
  // What the wind and the neighbours have left on it.
  block(m, look('paper', (x, y) => (y > 0.05 ? 0xa8342a : Math.sin(y * 340) > 0.3 && Math.abs(x) < 0.06 ? 0x55585e : 0xe6e0cc)), [-0.24, 0.45, -0.2386], [0.15, 0.2, 0.001], [0, 0, -0.03]); block(m, look('plastic', 0x4f7a4a), [0.34, 1.13, -0.2386], [0.035, 0.035, 0.001], [0, 0, 0.7]);
  m.box(look('wood', (x, y) => (Math.abs(x) < 0.02 ? 0xb8a27a : 0xa9824f), { rough: 0.95 }), [-0.24, 0.78, 0.02], [0.26, 0.17, 0.3], [0, 0.08, 0], 0.004); 
};
/** The door of the upper parcel locker. Its hinge at the origin, it covers x 0 to 0.448. Open: `yaw` of the locker plus 1.9. */
const parcelDoor: Draw = (m) => {
  m.box(metal, [0.224, 0, -0.007], [0.448, 0.55, 0.014], [0, 0, 0], 0.003); block(m, paint(0x5c605a), [0.224, 0, 0.002], [0.4, 0.5, 0.004]); for (const y of sides) m.rod(steel, [0.004, y * 0.2 - 0.03, -0.004], [0.004, y * 0.2 + 0.03, -0.004], 0.012, 0.012, 7);
  m.box(tar, [0.4, 0, -0.0165], [0.05, 0.1, 0.006], [0, 0, 0], 0.002); m.box(steel, [0.4, 0, -0.026], [0.014, 0.07, 0.01], [0, 0, 0], 0.003); for (const s of sides) m.box(steel, [0.4, s * 0.03, -0.019], [0.012, 0.01, 0.01], [0, 0, 0], 0.001); m.box(steel, [0.452, 0, 0.004], [0.014, 0.04, 0.01], [0, 0, 0], 0.002);
  block(m, look('paper', (x, y) => (Math.abs(x) < 0.018 && Math.abs(y) < 0.03 ? 0x2a3040 : 0xe2dcc6)), [0.08, 0.18, -0.0146], [0.08, 0.08, 0.001]);
};
/** A battery in its box on the ground and two leads up to an engine 0.65 m to -x, 1.05 m up, 0.6 m behind it. */
const jumpLeads: Draw = (m) => {
  m.box(look('plastic', 0x24282e, { under: 0x707478, wear: 0.2 }), [0, 0.1, 0], [0.3, 0.2, 0.18], [0, 0, 0], 0.01); m.box(look('plastic', 0x31363d), [0, 0.206, 0], [0.306, 0.022, 0.186], [0, 0, 0], 0.006); block(m, look('paper', (x, y) => (y > 0.03 ? 0xb83a2a : Math.sin(x * 130) > 0.6 ? 0x4a4e55 : 0xdcd6c4)), [0, 0.1, -0.0908], [0.2, 0.11, 0.001]);
  for (const s of sides) m.rod(look('metal', 0x7a7d80, { rough: 0.7 }), [s * 0.11, 0.21, -0.05], [s * 0.11, 0.236, -0.05], 0.019, 0.016, 8); for (let i = 0; i < 6; i++) m.turn(look('plastic', 0xb8952a), [-0.1 + i * 0.04, 0.216, 0.035], [[0.012, 0], [0.012, 0.005], [0, 0.006]], 7); m.tube(rope, [[-0.153, 0.18, 0.02], [-0.1, 0.27, 0.05], [0, 0.3, 0.055], [0.1, 0.27, 0.05], [0.153, 0.18, 0.02]], 0.011, 5, 12);
  const clamp = (c: number, at: Vec3, turn: Vec3): void => m.at(at, turn, () => { const jaw = look('metal', 0xa87a4a, { under: 0xd8b48a, wear: 0.4 }), grip = look('plastic', c, { under: 0x6a5a50, wear: 0.3 }); for (const s of sides) { m.box(jaw, [s * 0.008, 0, -0.026], [0.004, 0.018, 0.06], [0, s * -0.1, 0], 0.001); for (let i = 0; i < 3; i++) block(m, jaw, [s * 0.0045, 0, -0.05 + i * 0.012], [0.006, 0.016, 0.003]); m.box(grip, [s * 0.017, 0, 0.045], [0.013, 0.024, 0.09], [0, s * 0.12, 0], 0.004); } m.rod(steel, [0, -0.014, 0.004], [0, 0.014, 0.004], 0.024, 0.024, 7); m.rod(grip, [-0.026, 0, 0.08], [0.026, 0, 0.08], 0.014, 0.014, 6); });
  for (const s of sides) {
    const c = s > 0 ? 0xa8261c : 0x1e2022, cable = look('rubber', c, { under: s > 0 ? 0xc87a6a : 0x5c5e60, wear: 0.15 }), end: Vec3 = [-0.65 + s * 0.09, 1.05, 0.62];
    clamp(c, [s * 0.11, 0.232, -0.05], [-HALF + 0.35, 0, s * 0.2]); clamp(c, end, [0.5, Math.PI + 0.3 * s, 0]);
    m.tube(cable, [[s * 0.11, 0.306, -0.023], [s * 0.125, 0.38, 0.03], [s * 0.1 + 0.05, 0.22, 0.2], [s * 0.14, 0.02, 0.32], [-0.18 + s * 0.09, 0.012, 0.3], [-0.42 + s * 0.05, 0.16, 0.24], [-0.6 + s * 0.08, 0.7, 0.36], [end[0] - s * 0.024, 1.07, 0.47], [end[0] - s * 0.0236, end[1] + 0.037, end[2] - 0.067]], 0.014, 6, 32);
  }
};

// ---- 15. The winch of the ramp, what they ride on, and the rope of the great banner
/** 1.95 m of chain hanging down from the origin, for every place that has `chain`: the same length, and no handle in the middle of it. */
const chainLength: Draw = (m) => { const l = look('metal', (x, y, z) => (noise(x * 6, y * 2.2, z * 6) > 0.3 ? 0x6e4c36 : 0x55585a), { rough: 0.6, under: 0xa8acae, wear: 0.2 }); for (let i = 0; i < 26; i++) m.at([0, -0.0375 - i * 0.075, 0], [0, 0.3 + (i % 2) * HALF + 0.12 * w(i), 0.02 * w(i, 3)], () => { const h = 0.0415, r = 0.019; m.tube(l, [[r, -h + r, 0], [r, h - r, 0], [0, h, 0], [-r, h - r, 0], [-r, -h + r, 0], [0, -h, 0]], 0.0095, 3, 9, true); }); };
/** Bolted to a post of railway oak. The drum lies along x, 1.02 m up; the chain leaves it towards -z. */
const zinc = look('metal', (x, y, z) => (noise(x * 2, y * 2, z * 2) > 0.5 ? 0x8a8f8c : 0x9ea3a2), { rough: 0.45, under: 0xc6cac9, wear: 0.2 });
const rampWinch: Draw = (m) => {
  m.box(oak, [0, 0.46, 0.14], [0.17, 0.92, 0.16], [0, 0, 0], 0.012); m.box(iron, [0, 0.012, 0.13], [0.34, 0.024, 0.32], [0, 0, 0], 0.004); for (const x of sides) for (const z of sides) nut(m, [x * 0.135, 0.022, 0.13 + z * 0.125], [0, x + z, 0], 0.026); for (const s of sides) m.box(iron, [s * 0.093, 0.09, 0.14], [0.012, 0.16, 0.1], [0, 0, 0], 0.002);
  for (const s of sides) m.at([s * 0.085 + 0.003, 0, 0], [0, HALF, 0], () => m.board(paint(0x33507a, 0.2), [[-0.2, 0.86], [-0.08, 0.86], [-0.06, 0.92], [0.06, 0.95], [0.075, 1.02], [0.05, 1.11], [-0.04, 1.14], [-0.2, 1.06]], 0.006)); m.box(paint(0x33507a, 0.2), [0, 0.923, 0.14], [0.166, 0.006, 0.12], [0, 0, 0], 0.001);
  m.rod(steel, [-0.13, 1.02, 0], [0.2, 1.02, 0], 0.022, 0.022, 9); m.rod(zinc, [-0.076, 1.02, 0], [0.076, 1.02, 0], 0.07, 0.07, 12); for (const s of sides) m.rod(zinc, [s * 0.07, 1.02, 0], [s * 0.076, 1.02, 0], 0.17, 0.17, 16);
  // Three turns of chain lie on it.
  for (let k = 0; k < 3; k++) for (let i = 0; i < 8; i++) { const a = (i * TURN) / 8 + k * 0.4, x = -0.045 + k * 0.045; m.at([x, 1.02 + 0.049 * Math.sin(a), 0.049 * Math.cos(a)], [-a, 0, 0], () => m.box(rust, [0, 0, 0], [i % 2 ? 0.028 : 0.011, 0.046, i % 2 ? 0.01 : 0.026], [0, 0, 0], 0.004)); }
  // The great wheel with its teeth, the small one that drives it, and the pawl that clicks.
  const wheel = (x: number, y: number, z: number, r: number, n: number): void => m.at([x, y, z], [0, HALF, 0], () => m.board(look('metal', 0x7e7a6e, { rough: 0.5, under: 0xbcb8a8, wear: 0.3 }), Array.from({ length: n * 4 }, (_, i): P2 => { const a = (i * TURN) / (n * 4), k = i % 4 < 2 ? r : r - 0.011; return [k * Math.cos(a), k * Math.sin(a)]; }), 0.01, { round: 0 })); wheel(-0.09, 1.02, 0, 0.1, 24); wheel(-0.09, 1.055, 0.112, 0.028, 7); m.rod(steel, [-0.12, 1.055, 0.112], [0.17, 1.055, 0.112], 0.018, 0.018, 7);
  m.box(steel, [0.104, 1.09, 0.02], [0.01, 0.018, 0.09], [0.5, 0, 0], 0.003); nut(m, [0.095, 1.071, 0.055], [0, 0, -HALF], 0.018); wheel(0.112, 1.02, 0, 0.045, 10);
  // A bucket hangs on the post, and the grease in it is for all three wheels.
  m.box(iron, [-0.1, 0.62, 0.14], [0.04, 0.012, 0.012], [0, 0, 0], 0.002); m.tube(steel, [[-0.13, 0.5, 0.075], [-0.13, 0.6, 0.11], [-0.118, 0.628, 0.14], [-0.13, 0.6, 0.17], [-0.13, 0.5, 0.205]], 0.005, 4, 10); m.turn(paint(0x7a3a2a), [-0.135, 0.38, 0.14], [[0, 0], [0.045, 0], [0.066, 0.13], [0.062, 0.128], [0.052, 0.06], [0, 0.058]], 12);
};
/** The crank, on the short shaft at (0.17, 1.055, 0.112) of the winch. It turns round x: put it with `pitch`. */
const winchCrank: Draw = (m) => {
  m.rod(steel, [-0.012, 0, 0], [0.022, 0, 0], 0.034, 0.034, 8); m.box(zinc, [0.012, 0.12, 0], [0.009, 0.27, 0.026], [0, 0, 0], 0.003); m.rod(steel, [0.01, 0.235, 0], [0.03, 0.235, 0], 0.016, 0.016, 7);
  m.turn(look('wood', 0x8a4a2c, { under: 0xc49a6a, wear: 0.4 }), [0.022, 0.235, 0], [[0.012, 0], [0.017, 0.01], [0.019, 0.05], [0.016, 0.09], [0.019, 0.108], [0, 0.112]], 11, [0, 0, -HALF]);
};
/** A sawhorse as long as four saddles: the beam runs along z, 0.95 m up. */
const saddleTrestle: Draw = (m) => {
  m.box(oak, [0, 0.9, 0], [0.12, 0.1, 2.72], [0, 0, 0], 0.014);
  for (const z of sides) { for (const x of sides) m.box(oak, [x * 0.2, 0.44, z * 1.12], [0.07, 0.93, 0.09], [0, 0, x * 0.33], 0.008); m.box(oak, [0, 0.42, z * 1.12 - z * 0.055], [0.46, 0.1, 0.03], [0, 0, 0.01], 0.005); for (const x of sides) for (const y of [0.4, 0.44]) m.ball(iron, [x * (y - 0.24), y, z * 1.12 - z * 0.071], [0.016, 0.016, 0.008], [0, 0, 0], 6, 3); }
  m.box(oak, [0, 0.4, 0], [0.09, 0.06, 2.2], [0, 0, 0], 0.008);
  // Sheepskin thrown over it where the last one lay, and the names of the horses in chalk.
  m.sheet(look('cloth', (x, y, z) => (noise(x * 5, y * 5, z * 5) > 0.1 ? 0xcfc4a8 : 0xb0a282), { edge: 0 }), 10, 8, (u, t) => { const a = (u - 0.5) * 2, z = -1.24 + 0.44 * t + 0.02 * Math.sin(a * 6); return Math.abs(a) < 0.2 ? [a * 0.35, 0.958 + 0.004 * Math.sin(t * 20), z] : [Math.sign(a) * (0.07 + 0.05 * (Math.abs(a) - 0.2)), 0.958 - 0.34 * (Math.abs(a) - 0.2), z]; });
  for (let i = 0; i < 4; i++) m.at([0.0605, 0.9, -0.93 + i * 0.62], [0, HALF, 0], () => { for (let k = 0; k < 4; k++) m.stroke(look('paper', 0xdad6c8, { edge: 0 }), [[-0.07 + k * 0.04, 0.02 * w(i + k)], [-0.055 + k * 0.04, -0.02], [-0.04 + k * 0.04, 0.018 * w(k * 3 + i, 2)]], 0.0045, 0.0006, 6); });
};
/** A fork cut in the woods, stuck in a pail of sand. The horn hangs by its strap in the fork, 1.4 m up. */
const hornStand: Draw = (m) => {
  const bark = look('wood', (x, y, z) => (noise(x * 9, y * 4, z * 9) > 0.35 ? 0x4a3a2a : 0x6a5640), { rough: 0.95, under: 0xb89a70, wear: 0.12 });
  m.turn(zinc, [0, 0, 0], [[0, 0], [0.115, 0], [0.12, 0.012], [0.15, 0.27], [0.157, 0.278], [0.152, 0.284], [0.144, 0.276], [0.14, 0.23]], 16); m.turn(look('earth', 0x8a7a5c), [0, 0.225, 0], [[0.142, 0], [0.1, 0.02], [0.03, 0.03], [0, 0.03]], 12); m.tube(steel, [[-0.152, 0.262, 0], [-0.165, 0.2, 0.05], [-0.1, 0.14, 0.125], [0, 0.12, 0.145], [0.1, 0.14, 0.125], [0.165, 0.2, 0.05], [0.152, 0.262, 0]], 0.006, 4, 14);
  m.tube(bark, [[0.01, 0.06, 0], [-0.012, 0.5, 0.01], [0.008, 0.95, 0], [0, 1.28, 0]], (t) => mix(0.05, 0.036, t), 7, 12); for (const s of sides) m.tube(bark, [[0, 1.24, 0], [s * 0.05, 1.33, -0.005], [s * 0.1, 1.45, 0.004], [s * 0.112, 1.56, 0.01]], (t) => mix(0.034, 0.018, t), 6, 8); m.rod(bark, [-0.01, 0.72, 0.01], [0.07, 0.8, -0.03], 0.02, 0.014, 5);
};
/** A bollard of oak in the lawn, with the rope of the banner on it: two round turns and a hitch. */
const flaxen = look('cloth', (x, y, z) => (Math.sin((x * 1.3 + y + z) * 90) > 0 ? 0xc0a878 : 0xa48c5e), { rough: 1, edge: 0 });
const halyardPost: Draw = (m) => {
  m.rod(look('wood', (x, y, z) => (noise(x * 4, y * 2, z * 4) > 0.5 ? 0x5c4630 : 0x7a5f44), { under: 0xbc9a6c, wear: near([0, 0.62, 0], 0.16, 0.7) }), [0, -0.12, 0], [0, 0.98, 0], 0.2, 0.185, 14); m.turn(iron, [0, 0.9, 0], [[0.094, 0], [0.1, 0.004], [0.1, 0.041], [0.092, 0.045]], 14); m.rod(iron, [-0.2, 0.74, 0], [0.2, 0.74, 0], 0.034, 0.034, 8); for (const s of sides) m.ball(iron, [s * 0.2, 0.74, 0], [0.045, 0.05, 0.05], [0, 0, 0], 8, 5);
  for (let k = 0; k < 3; k++) m.tube(flaxen, ring(0.112, [0, 0.58 + k * 0.036, 0], 9, 1).map((p, i): Vec3 => [p[0], p[1] + 0.028 * (i / 9), p[2]]), 0.032, 6, 20, true); m.tube(flaxen, [[0.105, 0.64, -0.02], [0.13, 0.72, -0.05], [0.1, 0.79, -0.075], [-0.02, 0.76, -0.12], [-0.12, 0.7, -0.07], [-0.15, 0.755, 0], [-0.11, 0.8, 0.05]], 0.031, 6, 16);
  // The rest of it, thrown down in a coil, and turf that has been trodden round the foot.
  m.tube(flaxen, Array.from({ length: 22 }, (_, i): Vec3 => { const a = i * 0.72, r = 0.2 + 0.03 * w(i); return [0.36 + r * Math.cos(a), 0.018 + i * 0.0045, 0.12 + r * Math.sin(a)]; }), 0.03, 5, 60); m.tube(flaxen, [[0.1, 0.59, 0.05], [0.19, 0.4, 0.1], [0.2, 0.12, 0.12], [0.3, 0.025, 0.3], [0.45, 0.02, 0.3]], 0.03, 5, 12);
  m.ball(look('earth', (x, y, z) => (noise(x * 6, y * 6, z * 6) > 0.3 ? 0x4e5a30 : 0x5a4a34)), [0, -0.01, 0], [0.62, 0.09, 0.56], [0, 0.4, 0], 12, 5);
};
/** The part of it that is cut: from the post up along the mast, 0.85 m towards -z and 5.5 m up. Half its strands have gone already. */
const halyardLine: Draw = (m) => {
  for (const s of sides) m.tube(flaxen, [[s * 0.1, 0.62, -0.05], [s * 0.09, 1.1, -0.13], [s * 0.07, 3.1, -0.45], [s * 0.04, 5.5, -0.85]], (t) => (Math.abs(t - 0.07) < 0.02 && s > 0 ? 0.018 : 0.031), 6, 44);
  for (let i = 0; i < 9; i++) { const a = i * 0.7, y = 0.98 + 0.012 * (i % 4), z = -0.105 - 0.01 * (i % 3); m.rod(flaxen, [0.093 - 0.016 * Math.cos(a), y, z - 0.016 * Math.sin(a)], [0.093 + 0.045 * Math.cos(a), y + 0.03 * w(i), z + 0.045 * Math.sin(a)], 0.006, 0.002, 3); }
};

// ---- 3. A cold room of white panels with a door in it, and the bolt that somebody has bent
const panel = look('lacquer', (x, y, z) => (noise(x * 2, y * 2, z * 2) > 0.8 ? 0xa9aba4 : y < 0.14 ? 0xaaa89a : 0xc9ccc8), { rough: 0.5, under: 0x9aa0a0, underMetal: 0.8, wear: 0.06, edge: 0.4 });
const coolerFront: Draw = (m) => {
  // 2.28 m from wall to wall, the opening from x -0.45 to 0.45. Panels with joints, a strip of steel along the foot, a flap of plastic behind.
  for (const [x, a] of [[-0.8, 0.68], [0.8, 0.68]]) { m.box(panel, [x, 1.2, 0.05], [a, 2.4, 0.1], [0, 0, 0], 0.004); block(m, tar, [x + Math.sign(x) * 0.02, 1.2, -0.0006], [0.006, 2.38, 0.002]); m.box(zinc, [x, 0.075, -0.004], [a, 0.15, 0.008], [0, 0, 0], 0.002); }
  m.box(panel, [0, 2.2, 0.05], [0.93, 0.4, 0.1], [0, 0, 0], 0.004); m.box(zinc, [0, 2.42, 0.045], [2.3, 0.04, 0.13], [0, 0, 0], 0.003);
  for (const s of sides) m.box(zinc, [s * 0.467, 1, -0.008], [0.04, 2, 0.02], [0, 0, 0], 0.003); m.box(zinc, [0, 2.01, -0.008], [0.97, 0.04, 0.02], [0, 0, 0], 0.003); m.box(zinc, [0, 0.012, 0.05], [0.94, 0.024, 0.14], [0, 0, 0], 0.004);
  for (let i = 0; i < 7; i++) m.sheet(look('glass', 0x9fb4b4, { rough: 0.3 }), 1, 6, (u, t) => [-0.4 + i * 0.133 + (u - 0.5) * 0.15, 1.98 - 1.93 * t, 0.085 + 0.008 * (i % 2) + 0.01 * Math.sin(t * 5 + i)]); m.rod(steel, [-0.46, 1.985, 0.089], [0.46, 1.985, 0.089], 0.016, 0.016, 6);
  // Outside on the right: a dial, the switch of the light, a list of what is in there, signed until the 19th.
  m.turn(steel, [0.8, 1.75, -0.001], [[0.055, 0], [0.055, 0.02], [0.048, 0.024]], 16, [-HALF, 0, 0]); m.at([0.8, 1.75, -0.02], [0, Math.PI, 0], () => { m.disc(look('paper', (x, y, z) => (Math.hypot(x, z) > 0.036 && Math.sin(Math.atan2(z, x) * 20) > 0.5 ? 0x22242a : z > 0.012 && x < 0 ? 0x7fa8c8 : 0xe6e3d6)), [0, 0, 0], 0.048, 18, [HALF, 0, 0]); m.stroke(look('lacquer', 0xb02a20, { edge: 0 }), [[0, 0], [0.012, 0.018], [0.024, 0.036]], 0.004, 0.0015, 3); });
  m.box(tar, [0.62, 1.32, -0.012], [0.07, 0.11, 0.026], [0, 0, 0], 0.005); m.box(look('plastic', 0xc8402a, { glow: 16 }), [0.62, 1.335, -0.026], [0.024, 0.03, 0.01], [0.25, 0, 0], 0.003);
  block(m, look('paper', (x, y) => (Math.abs(x + 0.03) < 0.0015 || (Math.sin(y * 210) > 0.75 && y > -0.05) ? 0x5a6a86 : 0xe9e4d2)), [0.86, 1.36, -0.0022], [0.2, 0.28, 0.002], [0, 0, 0.02]); m.box(look('plastic', 0x2f6a8a), [0.86, 1.495, -0.006], [0.05, 0.016, 0.008], [0, 0, 0], 0.002);
  // A trickle that has frozen under the door and thawed again.
  m.sheet(look('glass', 0xb8c4c4, { rough: 0.15 }), 12, 2, (u, t) => { const a = Math.PI + u * Math.PI, r = t * (0.26 + 0.07 * Math.sin(u * 9)); return [0.12 + r * 1.3 * Math.cos(a), 0.003 + 0.004 * (1 - t), -0.02 + r * Math.sin(a)]; });
};
/** The door: hinge at the origin, it reaches 0.92 m to +x and 1.96 m up, its face at z = -0.09. Open: `yaw` + 1.7. */
const coolerLeaf: Draw = (m) => {
  m.box(panel, [0.46, 1, -0.05], [0.92, 1.95, 0.08], [0, 0, 0], 0.012); m.box(rubber, [0.46, 1, -0.006], [0.9, 1.93, 0.014], [0, 0, 0], 0.004); m.box(zinc, [0.46, 0.3, -0.0925], [0.84, 0.5, 0.004], [0, 0, 0], 0.001);
  for (const y of [0.3, 1.66]) { m.box(zinc, [0.13, y, -0.096], [0.3, 0.06, 0.012], [0, 0, 0], 0.004); m.rod(steel, [-0.012, y - 0.055, -0.07], [-0.012, y + 0.055, -0.07], 0.03, 0.03, 9); m.box(zinc, [0.0, y, -0.086], [0.04, 0.06, 0.024], [0, 0, 0], 0.003); for (const x of [0.08, 0.16, 0.25]) m.ball(steel, [x, y, -0.103], [0.016, 0.016, 0.008], [0, 0, 0], 7, 3); }
  // She has hit it from inside for hours: it bulges, and frost has gone from round the bulge.
  m.ball(panel, [0.5, 1.22, -0.088], [0.34, 0.3, 0.035], [0, 0, 0.2], 14, 6); for (const [x, y] of [[0.34, 1.05], [0.62, 1.34], [0.28, 1.4]]) m.ball(panel, [x, y, -0.088], [0.13, 0.12, 0.02], [0, 0, 0], 9, 4);
  // The long handle, and the hasp for the bolt under it.
  for (const y of [1.02, 1.3]) m.box(zinc, [0.84, y - 0.02, -0.105], [0.05, 0.04, 0.035], [0, 0, 0], 0.005); m.rod(look('metal', 0xa6aaab, { under: 0xd8dcdc, wear: near([0.84, 1.14, -0.13], 0.1, 0.9) }), [0.84, 0.96, -0.135], [0.84, 1.32, -0.135], 0.028, 0.024, 9); m.box(steel, [0.86, 0.8, -0.098], [0.12, 0.09, 0.012], [0, 0, 0], 0.003); for (const y of sides) m.box(steel, [0.88, 0.8 + y * 0.03, -0.118], [0.05, 0.012, 0.034], [0, 0, 0], 0.003);
  block(m, look('paper', (x, y) => (Math.abs(Math.hypot(x, y) - 0.035) < 0.006 || (Math.abs(x - y) < 0.005 && Math.hypot(x, y) < 0.035) ? 0xb02a20 : 0xe6e0cc)), [0.3, 1.72 + 0.1, -0.0912], [0.12, 0.12, 0.002], [0, 0, -0.06]);
};
/** What holds it shut: a bent bolt from the workshop, driven through the hasp, with rope round it. Origin in the middle of the hasp; it moves in `roll` when she knocks. */
const coolerBolt: Draw = (m) => {
  m.tube(look('metal', (x, y, z) => (noise(x * 5, y * 5, z * 5) > 0.4 ? 0x7a4a2c : 0x5c5e60), { rough: 0.6, under: 0xb8bcbe, wear: near([0, 0.09, 0], 0.05, 0.9) }), [[0.006, -0.11, 0], [0, -0.05, 0], [0, 0.05, 0], [0.008, 0.1, 0], [0.034, 0.142, 0]], 0.021, 8, 14); m.rod(steel, [0.032, 0.137, 0], [0.043, 0.153, 0], 0.044, 0.042, 6);
  m.rod(steel, [0.0045, -0.092, 0], [0.0025, -0.075, 0], 0.036, 0.036, 6); m.rod(zinc, [0.002, -0.074, 0], [0.001, -0.07, 0], 0.046, 0.046, 12);
  for (let k = 0; k < 4; k++) m.tube(rope, ring(0.0145, [0.001, 0.055 + k * 0.008, 0], 7, 1), 0.0085, 5, 11, true); m.tube(rope, [[0.012, 0.06, -0.008], [0.05, 0.03, -0.022], [0.07, -0.03, -0.02], [0.062, -0.1, -0.018], [0.07, -0.16, -0.02]], 0.0085, 5, 12); m.ball(rope, [0.014, 0.068, -0.012], [0.024, 0.026, 0.02], [0, 0, 0.4], 8, 5);
  // Five blows of a hammer on its head, and a card: who may open. Nobody.
  block(m, look('paper', (x, y) => (Math.abs(y) < 0.004 || Math.abs(x) < 0.0025 ? 0x8a2a20 : 0xd9d0b8)), [0.071, -0.185, -0.021], [0.055, 0.045, 0.0015], [0, 0.2, 0.15]);
};
const pullHandle: Draw = (m) => {
  m.tube(steel, ring(0.024, [0, -0.02, 0], 8), 0.007, 5, 14, true); m.tube(steel, [[0, -0.042, 0.003], [0, -0.06, 0], [0, -0.085, 0]], 0.009, 5, 5);
  m.turn(look('wood', (x, y, z) => (Math.sin(y * 9 + z * 60) > 0.4 ? 0x8a3226 : 0x9c3c2c), { under: 0xc8a070, wear: near([0, 0, 0], 0.075, 0.8) }), [-0.09, -0.098, 0], [[0, 0], [0.013, 0.002], [0.019, 0.02], [0.017, 0.06], [0.02, 0.09], [0.017, 0.12], [0.019, 0.16], [0.013, 0.178], [0, 0.18]], 11, [0, 0, -HALF]);
  // Tape round it, and a rag so that a tall one does not hit it with their head.
  m.sheet(look('cloth', (x, y) => (Math.sin(y * 170) > 0.3 ? 0xb8b0a0 : 0xa83a30), { edge: 0 }), 5, 5, (u, t) => [0.03 + (u - 0.5) * 0.045 * (1 - 0.3 * t), -0.112 - 0.17 * t, 0.012 * Math.sin(u * 7 + t * 2) - 0.012]); m.rod(look('cloth', 0xa83a30), [0.012, -0.098, 0], [0.048, -0.098, 0], 0.046, 0.046, 9);
};
/** Holds the rack up under the ceiling: a hook on a hinge with a weight, and a ring in it. One shot, or one pull at the chain, and it tips. */
const rackCatch: Draw = (m) => {
  m.box(paint(0x8a2f24), [0, 0.05, 0.012], [0.12, 0.3, 0.012], [0, 0, 0], 0.004); for (const y of [0.17, -0.07]) for (const x of sides) nut(m, [x * 0.04, y, 0.007], [-HALF, 0, 0], 0.02);
  for (const s of sides) m.box(steel, [s * 0.022, 0.06, -0.022], [0.007, 0.07, 0.06], [0, 0, 0], 0.003); m.rod(steel, [-0.036, 0.055, -0.032], [0.036, 0.055, -0.032], 0.018, 0.018, 8);
  m.tube(look('metal', 0x8e9294, { under: 0xd0d4d6, wear: 0.4 }), [[0, 0.12, -0.034], [0, 0.055, -0.03], [0, -0.01, -0.04], [0, -0.06, -0.075], [0, -0.055, -0.115], [0, -0.015, -0.125]], (t) => mix(0.03, 0.02, t), 7, 16); m.ball(iron, [0, 0.142, -0.035], [0.085, 0.075, 0.075], [0, 0, 0], 11, 7);
  m.tube(iron, ring(0.045, [0, -0.095, 0], 9).map(([x, y]): Vec3 => [x, y, -0.088]), 0.014, 6, 16, true); links(m, iron, [0, -0.135, -0.088], [0, -0.33, -0.088], 5, 0.009, 0.034);
  for (let i = 0; i < 4; i++) m.at([-0.045 + i * 0.03, 0.05, 0.0055], [0, Math.PI, 0], () => m.flat(look('scenic', 0xd8b030, { edge: 0 }), [[-0.008, -0.13], [0.004, -0.13], [0.012, 0.13], [0, 0.13]], 0));
};
/** He works at it standing: 0.8 m high, a shoe upside down on the iron foot, and everything where the hand knows it. He is at +z. */
const cobblerBench: Draw = (m) => {
  const top = look('wood', (x, y, z) => (Math.sin(z * 70 + Math.sin(x * 4) * 2) > 0.4 ? 0x5f4630 : 0x7a5c40), { under: 0xa88a62, wear: near([0, 0.8, 0.12], 0.36, 0.7) }), hide = look('leather', 0x6a3f24, { under: 0xb08458, wear: 0.2 });
  m.box(top, [0, 0.775, 0], [1.16, 0.05, 0.56], [0, 0, 0], 0.008); for (const x of sides) { for (const z of sides) m.box(oak, [x * 0.5, 0.375, z * 0.22], [0.065, 0.75, 0.065], [0, 0, 0], 0.006); m.box(oak, [x * 0.5, 0.2, 0], [0.04, 0.06, 0.42], [0, 0, 0], 0.005); } m.box(oak, [0, 0.215, 0], [0.98, 0.02, 0.4], [0, 0, 0], 0.004);
  for (const [z, a] of [[-0.272, 1.16]]) m.box(oak, [0, 0.815, z], [a, 0.04, 0.016], [0, 0, 0], 0.003); for (const x of [-0.22, 0.05, 0.3]) block(m, oak, [x, 0.812, -0.2], [0.012, 0.03, 0.13]); block(m, oak, [0.04, 0.812, -0.134], [0.54, 0.03, 0.01]);
  // The iron foot, and on it the boot of whoever is waiting in socks.
  m.turn(iron, [-0.09, 0.8, 0.04], [[0, 0], [0.075, 0], [0.078, 0.012], [0.03, 0.03], [0.018, 0.06], [0.016, 0.2], [0, 0.2]], 12); m.box(iron, [-0.09, 0.995, 0.03], [0.06, 0.02, 0.2], [0.05, 0, 0], 0.008);
  m.at([-0.09, 1.0, 0.04], [0, 0.12, 0], () => {
    const boot = look('leather', (x, y, z) => (z > 0.05 && y < 0 ? 0x3a261a : noise(x * 8, y * 8, z * 8) > 0.5 ? 0x4a3020 : 0x5a3a26), { under: 0x9a7450, wear: 0.25 });
    m.sheet(boot, 12, 8, (u, t) => { const a = -u * TURN, z = 0.14 - 0.3 * t, k = [0.02, 0.034, 0.037, 0.034, 0.031, 0.037, 0.044, 0.038, 0.012][Math.round(t * 8)], h = [0.03, 0.05, 0.056, 0.05, 0.044, 0.04, 0.034, 0.028, 0.008][Math.round(t * 8)], y = -h * 0.6; return [k * Math.cos(a), Math.min(0.026, y + h * 1.15 * Math.sin(a)) + 0.005, z]; }, 'u');
    m.tube(boot, [[0, -0.01, 0.09], [0, -0.07, 0.1], [0, -0.13, 0.108], [0, -0.16, 0.108]], (t) => 0.086 + 0.012 * t, 11, 6); m.box(look('rubber', 0x2a2622, { under: 0x7a6a58, wear: 0.4 }), [0, 0.034, -0.05], [0.072, 0.007, 0.19], [0, 0, 0], 0.003); m.box(look('leather', 0xb08a58), [0, 0.034, 0.1], [0.064, 0.012, 0.07], [0, 0, 0], 0.003); for (let i = 0; i < 8; i++) m.ball(brass, [0.024 * (i % 2 ? 1 : -1), 0.0415, 0.075 + 0.007 * i], [0.005, 0.004, 0.005], [0, 0, 0], 4, 2);
  });
  // Hammer with its round face, knife, tacks in their boxes, thread and wax, a pile of soles, heels, a lamp black tin.
  m.rod(look('wood', 0xa07c4c, { under: 0xd0b080, wear: 0.4 }), [0.16, 0.812, 0.2], [0.35, 0.812, 0.1], 0.018, 0.022, 7); m.rod(steel, [0.335, 0.823, 0.045], [0.375, 0.823, 0.145], 0.036, 0.018, 9); m.box(steel, [-0.36, 0.803, 0.16], [0.16, 0.0025, 0.022], [0, 0.4, 0], 0.001); m.rod(tar, [-0.29, 0.807, 0.13], [-0.2, 0.807, 0.092], 0.016, 0.018, 6);
  for (let i = 0; i < 26; i++) block(m, i % 3 ? brass : steel, [-0.17 + 0.07 * (i % 8) * 0.9 + 0.01 * w(i), 0.8012, -0.2 + 0.05 * w(i, 3)], [0.012, 0.003, 0.003], [0, i, 0]);
  m.turn(look('cloth', 0xc8bc9a), [0.42, 0.8, -0.05], [[0.026, 0], [0.024, 0.004], [0.017, 0.012], [0.017, 0.05], [0.024, 0.058], [0.026, 0.062], [0, 0.062]], 11); m.ball(look('plastic', 0x4a3418), [0.44, 0.818, 0.06], [0.055, 0.036, 0.05], [0, 0, 0], 9, 5); for (let i = 0; i < 4; i++) m.at([0.42, 0.803 + i * 0.006, 0.19], [0, 0.4 + 0.3 * w(i), 0], () => m.at([0, 0, 0], [-HALF, 0, 0], () => m.board(hide, [[-0.03, -0.12], [0.03, -0.12], [0.034, -0.03], [0.045, 0.06], [0.02, 0.13], [-0.03, 0.12], [-0.044, 0.05], [-0.032, -0.04]], 0.005, { round: 0.001 })));
  // Under it, in pairs, what is done, with a number each. One pair is very small.
  for (let i = 0; i < 6; i++) { const small = i > 3 ? 0.62 : 1, x = -0.38 + i * 0.13, c = [0x2a2624, 0x5a3a26, 0x7a5a34, 0x33333a, 0xa8342a, 0xa8342a][i]; m.at([x, 0.225, 0.02 * w(i)], [0, 0.1 * w(i, 2), 0], () => { m.box(look('rubber', 0x1f1d1c), [0, 0.008, 0], [0.085, 0.018, 0.27], [0, 0, 0], 0.006); m.ball(look('leather', c, { under: 0xa88a68, wear: 0.15 }), [0, 0.03, -0.055], [0.085, 0.09, 0.17], [0, 0, 0], 9, 6); m.tube(look('leather', c, { under: 0xa88a68, wear: 0.15 }), [[0, 0.02, 0.075], [0, 0.08, 0.075], [0, 0.17, 0.085]], (t) => 0.082 + 0.01 * t, 8, 4); }, small); }
  m.rod(iron, [0.5, 0.645, -0.24], [0.5, 0.645, -0.3], 0.008, 0.008, 5); m.sheet(hide, 5, 5, (u, t) => [0.4 + 0.2 * u, 0.655 - 0.34 * t - 0.03 * Math.abs(u - 0.5), -0.27 - 0.012 * Math.sin(u * 8 + t)]);
};
const awl: Draw = (m) => { m.turn(look('wood', 0x8a5a30, { under: 0xd0a870, wear: 0.4 }), [0, 0, 0], [[0, 0], [0.012, 0.002], [0.016, 0.014], [0.015, 0.035], [0.01, 0.055], [0.009, 0.062], [0, 0.063]], 11, [-HALF, 0, 0]); m.rod(brass, [0, 0, -0.06], [0, 0, -0.07], 0.016, 0.015, 9); m.rod(steel, [0, 0, -0.068], [0, 0, -0.138], 0.0045, 0.0012, 5); };

export const locks = {
  doorPhone: thing('hand', [0.115, 0.251, 0.056], doorPhone),
  doorPhoneHandset: thing('hand', [0.063, 0.415, 0.054], doorPhoneHandset),
  parcelLockers: thing('stand', [0.96, 1.678, 0.531], parcelLockers),
  parcelDoor: thing('stand', [0.46, 0.55, 0.04], parcelDoor),
  jumpLeads: thing('stand', [0.937, 1.114, 0.767], jumpLeads),
  chainLength: thing('hand', [0.052, 1.961, 0.051], chainLength),
  rampWinch: thing('stand', [0.401, 1.14, 0.39], rampWinch),
  winchCrank: thing('hand', [0.146, 0.272, 0.038], winchCrank),
  saddleTrestle: thing('stand', [0.762, 0.97, 2.72], saddleTrestle),
  hornStand: thing('stand', [0.333, 1.561, 0.314], hornStand),
  halyardPost: thing('stand', [0.885, 1.1, 0.623], halyardPost),
  halyardLine: thing('stand', [0.254, 4.885, 0.828], halyardLine),
  coolerFront: thing('stand', [2.3, 2.44, 0.374], coolerFront),
  coolerLeaf: thing('stand', [0.946, 1.95, 0.15], coolerLeaf),
  coolerBolt: thing('hand', [0.123, 0.373, 0.051], coolerBolt),
  pullHandle: thing('hand', [0.18, 0.288, 0.047], pullHandle),
  rackCatch: thing('hand', [0.12, 0.539, 0.152], rackCatch),
  cobblerBench: thing('stand', [1.18, 1.044, 0.614], cobblerBench),
  awl: thing('hand', [0.031, 0.032, 0.138], awl),
};
