import type { Vec3 } from '../../../shared/types.ts';
import { blend, look, mix, near, sides, thing, w, type Draw, type Look, type Make, type P2 } from './make.ts';
import { brass, iron, links, noise, nut, oak, paint, rope, rubber, rust, steel, tar } from './grips.ts';

// What a player has in hand for longer than ten seconds, last part: missions 8, 16, 11 and 13. The desk of the lights, the ropes and the
// crank behind a stage; a gate with a bar, a basket of fire, powder and a rope that has to be held; an ice chest that is never put
// down, the hamper and the casks beside it; the bracket that pulls a bus, and the chairs that play one.

const HALF = Math.PI / 2, TURN = Math.PI * 2;
const round = (at: Vec3, r: number, axis: 'x' | 'y' | 'z', n = 8): Vec3[] => Array.from({ length: n }, (_, i): Vec3 => { const a = (i * TURN) / n, c = r * Math.cos(a), s = r * Math.sin(a); return axis === 'x' ? [at[0], at[1] + s, at[2] + c] : axis === 'y' ? [at[0] + c, at[1], at[2] + s] : [at[0] + c, at[1] + s, at[2]]; });
const ink = look('lacquer', 0x23252a, { edge: 0 }), hemp = look('cloth', (x, y, z) => (Math.sin((x + y * 1.3 + z) * 95) > 0 ? 0xb59c6e : 0x967e54), { rough: 1, edge: 0 });
const split = look('wood', (x, y, z) => (Math.sin(x * 55 + Math.sin(y * 3) * 2.5) > 0.4 ? 0x5a4632 : noise(x * 3, y, z * 3) > 0.7 ? 0x857256 : 0x6e573e), { rough: 0.95, under: 0xb8996c, wear: 0.12 });

// ---- 8. Whoever works the lights stands at -z and looks over it at the stage. Foot on the floor, 0.94 m high
const lightDesk: Draw = (m) => {
  const grey = paint(0x3a3e44, 0.12), side = look('wood', (x, y, z) => (Math.sin(y * 70 + Math.sin(z * 6) * 2) > 0.4 ? 0x5a3f2a : 0x6d4e35), { rough: 0.5, under: 0xa8825a, wear: 0.15 });
  // A table on two trestles of tube, a tangle of cable under it.
  m.box(side, [0, 0.755, 0], [1.24, 0.03, 0.66], [0, 0, 0], 0.006); for (const s of sides) { for (const z of sides) m.rod(steel, [s * 0.5, 0, z * 0.27], [s * 0.5, 0.74, z * 0.2], 0.03, 0.03, 8); m.rod(steel, [s * 0.5, 0.16, -0.26], [s * 0.5, 0.16, 0.26], 0.024, 0.024, 7); m.rod(steel, [s * 0.5, 0.73, -0.2], [s * 0.5, 0.73, 0.2], 0.024, 0.024, 7); } m.rod(steel, [-0.5, 0.16, 0.14], [0.5, 0.16, 0.14], 0.022, 0.022, 7);
  for (let i = 0; i < 4; i++) m.tube(rubber, [[-0.3 + i * 0.17, 0.8, 0.26], [-0.3 + i * 0.17, 0.7, 0.36], [-0.26 + i * 0.13, 0.4, 0.34 + 0.02 * w(i)], [-0.1 + i * 0.05, 0.16, 0.24], [0.1 + 0.1 * w(i), 0.013, 0.32], [0.5, 0.013, 0.4 + 0.03 * i]], 0.018, 5, 18);
  // The desk itself slopes towards the hand: twelve channels, two masters, a row of buttons that glow, a strip of tape with names.
  m.at([0, 0.845, -0.02], [-0.16, 0, 0], () => {
    m.box(grey, [0, -0.02, 0], [0.92, 0.11, 0.46], [0, 0, 0], 0.012); for (const s of sides) m.box(side, [s * 0.47, -0.012, 0], [0.024, 0.14, 0.5], [0, 0, 0], 0.006); m.box(look('lacquer', 0x24272c), [0, 0.036, 0], [0.89, 0.004, 0.43], [0, 0, 0], 0.001);
    for (let i = 0; i < 14; i++) { const x = -0.39 + i * 0.055 + (i > 11 ? 0.06 : 0), z = [0.02, -0.05, -0.09, 0.06, 0.06, -0.02, 0.09, -0.09, 0.03, 0.03, -0.06, 0.08, -0.02, -0.09][i], c = i > 11 ? 0xb8352a : i % 4 === 3 ? 0xd0a838 : 0xe2ddcc; m.box(tar, [x, 0.0385, 0], [0.006, 0.002, 0.24], [0, 0, 0], 0); m.box(look('plastic', c, { under: 0x9a9484, wear: 0.3 }), [x, 0.052, -z], [0.026, 0.02, 0.036], [0, 0, 0], 0.005); m.box(ink, [x, 0.0625, -z], [0.022, 0.001, 0.003], [0, 0, 0], 0); m.box(look('plastic', i % 5 === 2 ? 0x59493a : 0xffc060, { glow: i % 5 === 2 ? 0 : 12 }), [x, 0.043, -0.165], [0.018, 0.012, 0.018], [0, 0, 0], 0.003); }
    m.box(look('paper', (x) => (Math.sin(x * 114) > 0.2 && Math.sin(x * 700) > 0 ? 0x2c3340 : 0xe8e2cd), { edge: 0 }), [-0.09, 0.0387, -0.138], [0.68, 0.001, 0.018], [0, 0, 0.0], 0); for (let i = 0; i < 6; i++) m.turn(tar, [-0.36 + i * 0.09, 0.037, 0.175], [[0.014, 0], [0.013, 0.014], [0, 0.015]], 9); m.box(look('glass', 0x7ab0c8, { glow: 8 }), [0.29, 0.039, 0.178], [0.22, 0.004, 0.05], [0, 0, 0], 0.001);
  });
  // A small lamp on a neck, the book of cues, a cup that has stood on it more than once.
  m.turn(tar, [-0.55, 0.77, 0.2], [[0.045, 0], [0.045, 0.012], [0, 0.02]], 11); m.tube(steel, [[-0.55, 0.78, 0.2], [-0.56, 1.02, 0.2], [-0.5, 1.14, 0.12], [-0.392, 1.12, 0.022]], 0.012, 6, 16); m.turn(tar, [-0.392, 1.075, 0.022], [[0.034, 0], [0.036, 0.004], [0.022, 0.045], [0.008, 0.052], [0, 0.053]], 11); m.ball(look('glass', 0xffcf90, { glow: 30 }), [-0.392, 1.1, 0.022], [0.046, 0.046, 0.046], [0, 0, 0], 8, 5);
  m.box(look('paper', (x, y, z) => (Math.sin(z * 210) > 0.4 && x > 0.5 && x < 0.6 ? 0x3a4256 : Math.hypot(x - 0.575, z + 0.2) < 0.034 && Math.hypot(x - 0.575, z + 0.2) > 0.028 ? 0xa8906a : 0xe6e0ce), { edge: 0 }), [0.555, 0.776, -0.12], [0.12, 0.012, 0.28], [0, 0, 0], 0.002); m.turn(look('plastic', 0xd8d4c6), [0.55, 0.77, 0.2], [[0, 0], [0.028, 0], [0.036, 0.09], [0.033, 0.09], [0.026, 0.02], [0, 0.02]], 12);
};
/** One of the pins of the rail. Its foot is at the origin. */
const pin = (m: Make, at: Vec3, wear: number) => m.turn(look('wood', 0x8a6238, { under: 0xd4b07c, wear }), at, [[0, 0], [0.011, 0.003], [0.0145, 0.05], [0.0145, 0.25], [0.024, 0.262], [0.02, 0.3], [0.018, 0.36], [0.023, 0.41], [0.016, 0.432], [0, 0.435]], 9);
const railPin: Draw = (m) => pin(m, [0, 0, 0], 0.6);
/** A post with a rail of four pins. The line in use lies on the pin at x = 0 and goes straight up; its coil hangs at -z. That pin is a thing of its own, in its hole at (0, 0.8, 0). */
const pinRail: Draw = (m) => {
  const green = paint(0x3c4a42, 0.14);
  m.box(green, [0.2, 0.62, 0.09], [0.11, 1.24, 0.08], [0, 0, 0], 0.008); m.box(iron, [0.2, 0.01, 0.06], [0.26, 0.02, 0.26], [0, 0, 0], 0.003); for (const x of sides) for (const z of sides) nut(m, [0.2 + x * 0.1, 0.018, 0.06 + z * 0.1], [0, x, 0], 0.024); m.box(green, [0.2, 0.17, -0.02], [0.03, 0.3, 0.16], [-0.5, 0, 0], 0.004);
  m.rod(look('metal', 0x5a5e62, { under: 0xb0b4b6, wear: 0.25 }), [-0.32, 1.0, 0], [0.62, 1.0, 0], 0.089, 0.089, 13); for (const s of [-0.32, 0.62]) m.turn(tar, [s, 1.0, 0], [[0.046, -0.012], [0.046, 0.006], [0, 0.01]], 12, [0, 0, s < 0 ? HALF : -HALF]); m.box(iron, [0.2, 1.0, 0.05], [0.12, 0.12, 0.05], [0, 0, 0], 0.005);
  for (const x of [-0.2, 0.34, 0.5]) pin(m, [x, 0.8, 0], 0.25);
  // Under the rail, over the pin, four times; then the hitch.
  for (let k = 0; k < 3; k++) m.tube(hemp, [[0.034 + 0.005 * k, 1.075 + k * 0.022, -0.012], [0, 1.09 + k * 0.022, -0.036], [-0.035, 1.06 + k * 0.02, -0.03], [0.0, 1.0, -0.062 - k * 0.006], [0.036, 0.94 - k * 0.02, -0.03], [0, 0.915 - k * 0.022, 0.026], [-0.036, 0.94 - k * 0.02, -0.03], [0.005, 1.0, -0.066 - k * 0.006]], 0.022, 5, 20, true); m.tube(hemp, [[0.025, 0.93, 0.03], [0.012, 0.98, 0.062], [0.004, 1.08, 0.056], [0, 1.4, 0.02], [0, 2.4, 0], [0, 4.6, 0]], 0.024, 6, 20);
  for (let k = 0; k < 4; k++) m.tube(hemp, [[0.012, 1.12 + 0.012 * k, -0.03], [-0.07 - 0.012 * k, 0.86, -0.075 - 0.012 * k], [-0.06, 0.6 - 0.05 * k, -0.07], [0.02, 0.5 - 0.05 * k, -0.075], [0.1, 0.62 - 0.05 * k, -0.08], [0.085 + 0.012 * k, 0.88, -0.08 - 0.01 * k]], 0.021, 5, 20, true); m.tube(hemp, [[0.02, 1.13, -0.03], [0.03, 0.98, -0.09], [0.02, 0.84, -0.115], [0.015, 0.75, -0.11]], 0.021, 5, 8);
  // The other pins carry what the other lines were for, on tags.
  for (const [i, x] of [-0.2, 0.34, 0.5].entries()) { m.box(look('paper', (a, b) => (Math.abs(b - 0.875) < 0.008 ? 0x2c3448 : 0xddd2b4)), [x + 0.004, 0.875, -0.018], [0.05, 0.075, 0.002], [0, 0, 0.06 * w(i)], 0); } m.box(look('scenic', 0xe0dccd, { edge: 0 }), [0.2, 1.16, 0.0495], [0.06, 0.05, 0.001], [0, 0, 0], 0);
};
/** The gear that turns the floor of the stage: a cast housing on a foot, a shaft that goes down through the boards. The wheel's place is (0, 1.0, -0.24). */
const deckGear: Draw = (m) => {
  const blue = paint(0x2f4658, 0.18);
  m.box(iron, [0, 0.012, 0], [0.48, 0.024, 0.42], [0, 0, 0], 0.004); for (const x of sides) for (const z of sides) nut(m, [x * 0.19, 0.022, z * 0.16], [0, z, 0], 0.03); m.turn(blue, [0, 0.02, 0], [[0.18, 0], [0.18, 0.02], [0.11, 0.06], [0.085, 0.16], [0.08, 0.6], [0.1, 0.7], [0.1, 0.8]], 16);
  m.ball(blue, [0, 0.96, 0], [0.38, 0.42, 0.3], [0, 0, 0], 18, 12); m.turn(blue, [0, 0.96, 0], [[0.198, -0.012], [0.205, -0.008], [0.205, 0.008], [0.198, 0.012]], 18); for (let i = 0; i < 6; i++) nut(m, [0.198 * Math.cos(i * 1.047 + 0.3), 0.97, 0.198 * Math.sin(i * 1.047 + 0.3) * 0.98], [0, i, 0], 0.017); m.rod(blue, [0, 1.0, -0.1], [0, 1.0, -0.19], 0.11, 0.09, 13); m.rod(steel, [0, 1.0, -0.16], [0, 1.0, -0.262], 0.034, 0.034, 9);
  // An oil cup, a pointer with four marks, a pole for a lamp, a plate worn blank.
  m.turn(brass, [0.09, 1.11, -0.04], [[0.012, 0], [0.012, 0.03], [0.022, 0.036], [0.022, 0.066], [0.018, 0.072], [0, 0.074]], 9); m.rod(steel, [0, 1.12, 0.06], [0, 1.66, 0.06], 0.026, 0.026, 8); m.turn(tar, [0, 1.66, 0.06], [[0.016, 0], [0.016, 0.01], [0, 0.016]], 8); m.box(look('metal', 0xb09a5a, { under: 0xd8c48a, wear: 0.3 }), [0, 0.86, -0.137], [0.11, 0.05, 0.006], [0.45, 0, 0], 0.002);
  for (let i = 0; i < 5; i++) m.box(look('scenic', 0xd8c050, { edge: 0 }), [-0.17 + i * 0.03, 0.0245, -0.13 + 0.012 * w(i)], [0.02, 0.001, 0.06], [0, 0.3, 0], 0);
};
/** Its wheel with the handle. It turns in `roll`, the front is at -z. */
const deckWheel: Draw = (m) => {
  const red = look('lacquer', (x, y, z) => (noise(x * 4, y * 4, z * 4) > 0.75 ? 0x5a2a22 : 0x8e2e24), { under: 0x96999a, underMetal: 0.9, wear: near([0, 0.2, 0], 0.14, 0.8) });
  m.tube(red, round([0, 0, 0], 0.205, 'z', 16), 0.032, 8, 38, true); for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 0.31, c = Math.cos(a), s = Math.sin(a); m.tube(red, [[0.02 * c, 0.02 * s, 0.014], [0.11 * c, 0.11 * s, 0.018], [0.203 * c, 0.203 * s, 0]], 0.019, 6, 8); } m.rod(red, [0, 0, 0.034], [0, 0, -0.016], 0.066, 0.06, 12); nut(m, [0, 0, -0.014], [-HALF, 0, 0], 0.026);
  m.rod(steel, [0, 0.205, 0], [0, 0.205, -0.045], 0.016, 0.016, 7); m.turn(look('wood', 0x9c7444, { under: 0xd8b888, wear: 0.6 }), [0, 0.205, -0.02], [[0.012, 0], [0.018, 0.008], [0.021, 0.05], [0.017, 0.095], [0.02, 0.112], [0, 0.118]], 11, [-HALF, 0, 0]);
};

// ---- 16. A gate in the last stockade: 2.5 m wide, 2.5 high, its back at z = 0.1; hooks for a bar at 0.98
const stockadeGate: Draw = (m) => {
  for (const s of sides) {
    for (let i = 0; i < 6; i++) { const x = s * (0.105 + i * 0.2), high = 2.3 + 0.16 * w(i * 3 + s, 2); m.box(split, [x, high / 2 + 0.03, 0.03 + 0.008 * w(i)], [0.19, high, 0.07], [0, 0, 0.006 * w(i, 2)], 0.012); m.box(split, [x, high + 0.03, 0.03], [0.126, 0.126, 0.066], [0, 0, 0.785], 0.006); }
    for (const y of [0.42, 1.72]) { m.box(split, [s * 0.6, y, -0.025], [1.12, 0.15, 0.05], [0, 0, 0.01 * s], 0.008); m.box(iron, [s * 0.86, y, -0.055], [0.7, 0.055, 0.012], [0, 0, 0.01 * s], 0.003); for (let i = 0; i < 4; i++) m.ball(iron, [s * (0.58 + i * 0.17), y - 0.003 + 0.0017 * i, -0.062], [0.026, 0.026, 0.014], [0, 0, 0], 6, 3); m.rod(iron, [s * 1.23, y - 0.07, -0.05], [s * 1.23, y + 0.07, -0.05], 0.045, 0.045, 8); }
    m.box(split, [s * 0.6, 1.07, -0.022], [0.13, 1.42, 0.045], [0, 0, s * -0.68], 0.006); m.rod(split, [s * 1.3, 0, 0], [s * 1.3, 2.62, 0], 0.17, 0.15, 10); m.rod(split, [s * 1.3, 2.6, 0], [s * 1.3, 2.76, 0], 0.15, 0.03, 10);
    // The hook: flat iron bent under the bar and up again in front of it.
    m.tube(iron, [[s * 0.72, 1.16, -0.045], [s * 0.72, 0.95, -0.05], [s * 0.72, 0.885, -0.08], [s * 0.72, 0.88, -0.17], [s * 0.72, 0.93, -0.21], [s * 0.72, 1.03, -0.215]], 0.034, 6, 14); for (const y of [1.0, 1.13]) m.ball(rust, [s * 0.72, y, -0.066], [0.03, 0.03, 0.016], [0, 0, 0], 6, 3);
  }
  // Tar on the joints, straw in the gaps, and at the foot what boots have carried.
  m.ball(look('earth', (x, y, z) => (noise(x * 4, y * 4, z * 4) > 0.3 ? 0x4a3d2c : 0x5e4e38)), [0, 0.0, -0.05], [2.7, 0.1, 0.42], [0, 0, 0], 18, 5); for (let i = 0; i < 8; i++) m.rod(look('cloth', 0xb09a58, { edge: 0 }), [-1 + i * 0.27, 0.03, -0.06], [-0.94 + i * 0.27 + 0.05 * w(i), 0.036, -0.17 + 0.03 * w(i, 3)], 0.006, 0.004, 3);
};
/** Iron basket on three legs, 0.95 m high, with split oak, pitch pine and paper in it. The flames are not in it. */
const watchBasket: Draw = (m) => {
  const l = look('metal', (x, y, z) => (y > 0.5 && noise(x * 5, y * 5, z * 5) > 0 ? 0x6a4030 : 0x2e2e30), { rough: 0.8, under: 0x8a8682, wear: 0.12 });
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4, c = Math.cos(a), s = Math.sin(a); m.tube(l, [[0.36 * c, 0.01, 0.36 * s], [0.25 * c, 0.2, 0.25 * s], [0.15 * c, 0.42, 0.15 * s], [0.17 * c, 0.52, 0.17 * s]], 0.032, 6, 9); m.ball(l, [0.36 * c, 0.012, 0.36 * s], [0.08, 0.024, 0.08], [0, 0, 0], 8, 3); } m.tube(l, round([0, 0.23, 0], 0.236, 'y', 12), 0.018, 5, 22, true);
  for (const [y, r] of [[0.52, 0.175], [0.72, 0.235], [0.93, 0.29]]) m.tube(l, round([0, y, 0], r, 'y', 12), 0.026, 5, 26, true); for (let i = 0; i < 10; i++) { const a = i * 0.628, c = Math.cos(a), s = Math.sin(a); m.tube(l, [[0.03 * c, 0.5, 0.03 * s], [0.14 * c, 0.5, 0.14 * s], [0.185 * c, 0.54, 0.185 * s], [0.235 * c, 0.72, 0.235 * s], [0.29 * c, 0.93, 0.29 * s], [0.33 * c, 0.99, 0.33 * s]], 0.017, 4, 10); }
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.03 + 0.012 * i, lean = 0.13; m.rod(i % 3 ? look('wood', i % 2 ? 0x8a6a42 : 0x6e4e30, { under: 0xc8a06a }) : look('wood', 0xa06a34), [r * Math.cos(a), 0.52, r * Math.sin(a)], [(r + lean) * Math.cos(a + 0.4), 0.98 + 0.05 * w(i), (r + lean) * Math.sin(a + 0.4)], 0.075, 0.06, 5); } for (let i = 0; i < 4; i++) m.ball(look('paper', 0xd8d0b8), [0.09 * w(i), 0.6 + 0.07 * i, 0.09 * w(i, 3)], [0.14, 0.12, 0.13], [i, i, 0], 6, 4);
  m.ball(look('earth', 0x55504a), [0, 0.505, 0], [0.24, 0.05, 0.24], [0, 0, 0], 10, 4);
};
/** 0.6 m high, 0.42 thick: hoops of hazel instead of iron, a bung in a rag, and a brush mark that says what is in it. */
const powderKeg: Draw = (m) => {
  const stave = look('wood', (x, y, z) => (Math.abs(Math.sin(Math.atan2(z, x) * 7)) < 0.09 ? 0x3e2e1e : Math.sin(Math.atan2(z, x) * 40 + y * 3) > 0.5 ? 0x8a6a44 : 0x9a7a52), { rough: 0.85, under: 0xc8a878, wear: 0.12 });
  m.turn(stave, [0, 0, 0], [[0.165, 0.028], [0.168, 0], [0.178, 0], [0.198, 0.13], [0.208, 0.3], [0.198, 0.47], [0.178, 0.6], [0.168, 0.6], [0.165, 0.572]], 26); for (const y of [0.03, 0.572]) m.disc(look('wood', (x) => (Math.abs(Math.sin(x * 26)) < 0.12 ? 0x4a3826 : 0xa08058)), [0, y, 0], 0.167, 20, y < 0.1 ? [Math.PI, 0, 0] : [0, 0, 0]);
  for (const [y, r] of [[0.035, 0.186], [0.066, 0.191], [0.15, 0.203], [0.45, 0.203], [0.534, 0.191], [0.565, 0.186]]) m.tube(look('wood', (x, a, z) => (Math.sin(Math.atan2(z, x) * 3) > 0.96 ? 0x4a3a28 : 0xb08a50), { under: 0xd8b880, wear: 0.15 }), round([0, y, 0], r, 'y', 12), 0.02, 5, 26, true);
  m.rod(look('wood', 0x7a5a38), [0.05, 0.568, -0.06], [0.05, 0.596, -0.06], 0.05, 0.056, 9); m.ball(look('cloth', 0x8a3a2c, { edge: 0 }), [0.05, 0.578, -0.06], [0.08, 0.022, 0.08], [0, 0, 0], 9, 4); m.tube(look('cloth', 0x55504a, { edge: 0 }), [[0.05, 0.595, -0.06], [0.03, 0.615, -0.02], [-0.03, 0.59, 0.03], [-0.07, 0.578, 0.06]], 0.007, 4, 10);
  // A flame, painted by somebody who wanted to be understood by everybody.
  const wall = (u: number, v: number): Vec3 => { const a = -HALF + u / 0.206, y = 0.3 + v, r = 0.2095 - 0.33 * v * v; return [r * Math.cos(a), y, r * Math.sin(a)]; }; const flame: P2[] = [[0, -0.07], [0.045, -0.045], [0.05, 0], [0.028, 0.03], [0.022, 0.085], [-0.004, 0.045], [-0.02, 0.06], [-0.03, 0.02], [-0.05, 0], [-0.045, -0.045]]; m.sheet(look('scenic', 0x9c2a1e, { edge: 0 }), 10, 1, (u, t) => { const p = flame[(10 - Math.round(u * 10)) % 10]; return wall(p[0] * (1 - t), p[1] * (1 - t) - 0.02 * t); }, 'u');
};
/** A post on a roof: a foot of plate with sandbags, a pin across, three turns of the line. */
const linePost: Draw = (m) => {
  m.box(iron, [0, 0.012, 0], [0.52, 0.024, 0.52], [0, 0, 0], 0.004); m.rod(split, [0, 0.02, 0], [0, 1.34, 0], 0.15, 0.13, 12); m.rod(iron, [0, 1.26, 0], [0, 1.31, 0], 0.142, 0.14, 14); m.disc(look('wood', (x, y, z) => (Math.sin(Math.hypot(x, z) * 230) > 0.2 ? 0xb8986a : 0xcaac7e)), [0, 1.341, 0], 0.062, 12); for (let i = 0; i < 4; i++) { const a = i * HALF + 0.785; m.at([0, 0, 0], [0, a, 0], () => m.at([0.125, 0.14, 0], [0, 0, 0], () => m.board(iron, [[-0.06, -0.12], [0.1, -0.12], [-0.06, 0.12]], 0.012))); }
  m.rod(steel, [-0.19, 1.13, 0], [0.19, 1.13, 0], 0.03, 0.03, 8); for (let k = 0; k < 3; k++) m.tube(hemp, round([0, 1.0 + k * 0.034, 0], 0.084, 'y', 10).map((p, i): Vec3 => [p[0], p[1] + 0.0028 * i, p[2]]), 0.03, 6, 20, true); m.tube(hemp, [[0.08, 1.07, -0.03], [0.13, 1.12, -0.03], [0.14, 1.165, 0.005], [0.1, 1.16, 0.045], [0.06, 1.1, 0.075], [-0.04, 1.09, 0.085]], 0.03, 6, 12);
  for (let i = 0; i < 3; i++) m.ball(look('cloth', (x, y, z) => (noise(x * 5, y * 5, z * 5) > 0.45 ? 0x7e7050 : 0x958564), { rough: 1, edge: 0 }), [0.25 * Math.cos(i * 2.1 + 0.3), 0.075, 0.25 * Math.sin(i * 2.1 + 0.3)], [0.42, 0.14, 0.24], [0, -(i * 2.1 + 0.3) + HALF, 0], 12, 7);
};
/** The end of it that is held. Origin at the foot of the post; it runs 4.3 m to -x at the height of four pairs of hands, with a knot for each. */
const heldLine: Draw = (m) => {
  const way: Vec3[] = [[-0.02, 1.05, -0.085], [-0.6, 1.0, -0.21], [-1.7, 1.0, -0.36], [-3.0, 0.98, -0.19], [-4.3, 0.95, -0.02], [-4.75, 0.55, 0.08], [-4.95, 0.06, 0.16], [-5.2, 0.017, 0.26], [-5.5, 0.017, 0.12], [-5.3, 0.017, -0.12], [-4.95, 0.017, -0.04]]; m.tube(look('cloth', (x, y, z) => (Math.sin((x * 1.2 + y + z) * 95) > 0 ? (y > 0.9 && Math.abs(Math.sin(x * 2.4)) > 0.8 ? 0x8a7450 : 0xb59c6e) : 0x907850), { rough: 1, edge: 0 }), way, 0.031, 7, 70);
  for (const [x, y, z] of [[-1.05, 1.0, -0.29], [-2.35, 0.995, -0.29], [-3.65, 0.968, -0.1]]) { m.ball(hemp, [x, y, z], [0.085, 0.068, 0.07], [0.3, 0.2, 0.4], 9, 6); m.tube(hemp, [[x - 0.02, y + 0.02, z - 0.02], [x, y + 0.04, z], [x + 0.03, y, z + 0.035], [x, y - 0.036, z + 0.01], [x - 0.03, y, z - 0.03]], 0.024, 5, 14, true); }
  for (let i = 0; i < 6; i++) m.rod(hemp, [-4.95, 0.017, -0.04], [-4.89, 0.012 + 0.004 * i, -0.05 + 0.02 * w(i)], 0.01, 0.004, 3);
};

// ---- 11. It is never put down: 0.67 wide, 0.42 high, 0.44 deep. Front at +z, as the old one
const iceChest: Draw = (m) => {
  const blue = look('plastic', (x, y, z) => (noise(x * 3, y * 3, z * 3) > 0.8 ? 0x4a7a9a : 0x2f6a94), { under: 0x7a9cb0, wear: 0.16 }), white = look('plastic', (x, y, z) => (noise(x * 4, y * 4, z * 4) > 0.7 ? 0xcdc4a8 : 0xe4dfcf), { under: 0xb4a888, wear: 0.15 });
  m.box(blue, [0, 0.182, 0], [0.63, 0.346, 0.4], [0, 0, 0], 0.03); m.box(white, [0, 0.352, 0], [0.655, 0.024, 0.425], [0, 0, 0], 0.01); m.box(white, [0, 0.386, 0], [0.672, 0.05, 0.436], [0, 0, 0], 0.018); m.box(white, [0, 0.412, 0], [0.54, 0.01, 0.31], [0, 0, 0], 0.004); for (const s of sides) m.box(blue, [0, 0.12 + 0.1 * (s + 1), 0.2], [0.5, 0.012, 0.012], [0, 0, 0], 0.004);
  // Latch, hinges, tap; and tape over the latch, because what is in it must stay cold until midnight.
  m.box(tar, [0, 0.33, 0.216], [0.075, 0.1, 0.018], [0, 0, 0], 0.005); m.box(look('cloth', (x) => (Math.sin(x * 300) > 0.4 ? 0x8a8c8a : 0xa2a4a2)), [0.012, 0.35, 0.2275], [0.048, 0.2, 0.002], [0, 0, 0.05], 0); for (const s of sides) m.box(tar, [s * 0.2, 0.352, -0.216], [0.06, 0.05, 0.012], [0, 0, 0], 0.003); m.turn(white, [0.25, 0.055, 0.198], [[0.017, 0], [0.017, 0.014], [0.011, 0.02], [0, 0.021]], 9, [HALF, 0, 0]);
  // Handles that swing, wrapped in cloth where her fingers go through.
  for (const s of sides) { for (const z of sides) m.box(white, [s * 0.32, 0.25, z * 0.11], [0.026, 0.04, 0.03], [0, 0, 0], 0.004); m.tube(white, [[s * 0.328, 0.25, -0.11], [s * 0.35, 0.205, -0.1], [s * 0.356, 0.19, 0], [s * 0.35, 0.205, 0.1], [s * 0.328, 0.25, 0.11]], 0.016, 6, 14); m.tube(look('cloth', 0xa84a3c, { edge: 0 }), [[s * 0.354, 0.194, -0.045], [s * 0.357, 0.19, 0], [s * 0.354, 0.194, 0.045]], 0.027, 7, 5); }
  // A label written with care, a sticker of a fish half scratched off, a dent.
  m.box(look('paper', (x, y) => (y > 0.255 ? 0xb8352a : Math.sin(y * 230) > 0.4 && Math.abs(x + 0.17) < 0.07 ? 0x2c3448 : 0xf0ead8), { edge: 0 }), [-0.17, 0.215, 0.202], [0.18, 0.12, 0.006], [0, 0, -0.015], 0); m.at([0.19, 0.2, 0.2015], [0, 0, 0], () => m.flat(look('scenic', 0xd0a83c, { edge: 0 }), [[-0.05, 0.004], [-0.02, 0.026], [0.02, 0.02], [0.036, 0.004], [0.056, 0.022], [0.052, -0.02], [0.034, -0.002], [0.01, -0.02], [-0.025, -0.02]], 0)); for (let i = 0; i < 3; i++) m.box(look('plastic', 0x9ab4c2), [0.1 + 0.05 * i, 0.09 + 0.02 * w(i), 0.2015], [0.08, 0.002, 0.001], [0, 0, 0.4 * w(i, 2)], 0);
};
const osier = look('wood', (x, y, z) => { const k = Math.floor(y * 42), a = (Math.abs(x) > 0.49 ? z : x) * 21; return Math.sin(a * Math.PI + (k % 2) * Math.PI) > 0 ? (k % 5 ? 0xb08a4e : 0x8e6a38) : 0x73542c; }, { rough: 0.9, under: 0xd4b47c, wear: 0.15 }), withe = look('wood', 0x8a6636, { under: 0xc8a468, wear: 0.2 });
const belt = look('leather', 0x4c3220, { under: 0x9a7450, wear: 0.25 });
/** Wicker, 1.02 by 0.64, 0.62 high, straps in front at +z. The lid is a thing of its own. */
const wickerHamper: Draw = (m) => {
  for (const [ax, s] of [['x', 1], ['x', -1], ['z', 1], ['z', -1]] as const) m.sheet(osier, 20, 9, (u, t) => { const wide = ax === 'z' ? 0.5 : 0.31, deep = ax === 'z' ? 0.31 : 0.5, a = mix(-wide, wide, u), bulge = 0.012 * Math.sin(u * Math.PI) + (u > 0 && u < 1 ? 0.0045 * Math.sin(u * 20 * Math.PI + 0.5) * (Math.round(t * 9) % 2 ? 1 : -1) : 0), y = 0.03 + 0.57 * t, d = deep + bulge; return ax === 'z' ? [s * a, y, s * d] : [s * d, y, -s * a]; });
  m.box(withe, [0, 0.03, 0], [1.0, 0.03, 0.62], [0, 0, 0], 0.006); for (const [y, d] of [[0.035, 0.036], [0.6, 0.044], [0.57, 0.026]]) m.tube(withe, [[-0.48, y, -0.315], [0.48, y, -0.315], [0.505, y, -0.29], [0.505, y, 0.29], [0.48, y, 0.315], [-0.48, y, 0.315], [-0.505, y, 0.29], [-0.505, y, -0.29]], d, 6, 40, true); for (const x of sides) for (const z of sides) m.rod(withe, [x * 0.495, 0, z * 0.305], [x * 0.495, 0.61, z * 0.305], 0.036, 0.036, 7);
  for (const x of [-0.27, 0.27]) { m.box(belt, [x, 0.33, 0.33], [0.05, 0.54, 0.008], [0, 0, 0], 0.002); m.box(brass, [x, 0.42, 0.337], [0.064, 0.05, 0.008], [0, 0, 0], 0.003); m.box(belt, [x, 0.4, 0.342], [0.03, 0.1, 0.006], [0, 0, 0.03], 0.002); } for (const s of sides) m.tube(withe, [[s * 0.51, 0.4, -0.12], [s * 0.555, 0.43, -0.08], [s * 0.565, 0.44, 0], [s * 0.555, 0.43, 0.08], [s * 0.51, 0.4, 0.12]], 0.028, 6, 12);
  m.box(look('paper', (x, y) => (Math.abs(y - 0.3) < 0.006 || Math.abs(y - 0.33) < 0.005 ? 0x2c3448 : 0xddd0ae)), [0, 0.32, 0.331], [0.17, 0.11, 0.002], [0, 0, 0.05], 0); for (const x of sides) m.rod(steel, [x * 0.07, 0.36, 0.318], [x * 0.07, 0.36, 0.334], 0.008, 0.01, 5);
};
/** Its hinge is the origin, it reaches 0.66 to +z. */
const wickerLid: Draw = (m) => {
  const weave = look('wood', (x, y, z) => { const k = Math.floor(z * 42), a = x * 21; return Math.sin(a * Math.PI + (k % 2) * Math.PI) > 0 ? (k % 5 ? 0xb08a4e : 0x8e6a38) : 0x73542c; }, { rough: 0.9, under: 0xd4b47c, wear: 0.15 }), high = (u: number, t: number): number => 0.034 + 0.03 * Math.sin(u * Math.PI) * Math.sin(t * Math.PI); m.sheet(weave, 30, 16, (u, t) => [mix(-0.5, 0.5, u), high(u, t) + (u > 0 && u < 1 ? 0.004 * Math.sin(u * 30 * Math.PI + 0.5) * (Math.round(t * 16) % 2 ? 1 : -1) : 0), 0.65 - 0.64 * t]); m.sheet(look('wood', 0x73542c), 4, 4, (u, t) => [mix(0.5, -0.5, u), high(u, t) - 0.012, 0.65 - 0.64 * t]);
  m.tube(withe, [[-0.48, 0.028, 0.005], [0.48, 0.028, 0.005], [0.505, 0.028, 0.03], [0.505, 0.028, 0.63], [0.48, 0.028, 0.655], [-0.48, 0.028, 0.655], [-0.505, 0.028, 0.63], [-0.505, 0.028, 0.03]], 0.042, 6, 40, true);
  for (const x of [-0.27, 0.27]) { m.sheet(belt, 1, 10, (u, t) => [x + 0.025 - 0.05 * u + 0, high(0.5 + x, t) + 0.012, 0.67 - 0.66 * t].map((v, i) => (i === 0 ? 2 * x - v : v)) as Vec3); m.tube(belt, [[x, 0.018, -0.012], [x, 0.04, -0.03], [x, 0.058, -0.014], [x, 0.054, 0.016]], 0.016, 5, 9); } m.tube(brass, [[-0.05, 0.03, 0.675], [-0.04, 0.03, 0.7], [0.04, 0.03, 0.7], [0.05, 0.03, 0.675]], 0.01, 5, 10);
};
/** 0.72 high, 0.56 thick. It stands, it is lifted over a head, it flies. */
const oakCask: Draw = (m) => {
  const stave = look('wood', (x, y, z) => { const a = Math.atan2(z, x); return Math.abs(Math.sin(a * 8)) < 0.08 ? 0x3c2c1c : Math.sin(a * 53 + y * 4) > 0.45 ? 0x74532f : y > 0.3 && y < 0.42 && Math.abs(a + 1.2) < 0.25 ? 0x4e3324 : 0x8a6640; }, { rough: 0.75, under: 0xc09a64, wear: 0.14 });
  m.turn(stave, [0, 0, 0], [[0.205, 0.035], [0.208, 0], [0.22, 0], [0.252, 0.12], [0.272, 0.24], [0.28, 0.36], [0.272, 0.48], [0.252, 0.6], [0.22, 0.72], [0.208, 0.72], [0.205, 0.685]], 30); for (const y of [0.036, 0.684]) m.disc(look('wood', (x, a, z) => (Math.abs(Math.sin(x * 24)) < 0.1 ? 0x4a3622 : Math.hypot(x - 0.05, z) < 0.05 ? 0x5a3a28 : 0x96734a)), [0, y, 0], 0.207, 22, y < 0.1 ? [Math.PI, 0, 0] : [0, 0, 0]);
  const band = look('metal', (x, y, z) => (noise(x * 4, y * 4, z * 4) > 0.2 ? 0x5c4234 : 0x46484a), { rough: 0.65, under: 0x9a9c9a, wear: 0.25 }); for (const [y, r, q] of [[0.05, 0.236, 0.246], [0.2, 0.267, 0.274], [0.49, 0.274, 0.267], [0.64, 0.246, 0.236]]) { m.turn(band, [0, y, 0], [[r - 0.006, 0], [r, 0.001], [q, 0.037], [q - 0.006, 0.038]], 30); m.ball(band, [r * Math.cos(y * 9), y + 0.019, r * Math.sin(y * 9)], [0.018, 0.018, 0.018], [0, 0, 0], 6, 4); }
  // Bung, a tap that has been knocked off, a brand: three waves.
  m.rod(look('wood', 0x5e4026), [0.27, 0.35, 0], [0.293, 0.35, 0], 0.056, 0.05, 9); m.rod(brass, [0, 0.12, -0.24], [0, 0.12, -0.272], 0.036, 0.034, 9); m.disc(tar, [0, 0.12, -0.2722], 0.01, 7, [-HALF, 0, 0]); for (let k = 0; k < 3; k++) m.sheet(look('scenic', 0x33231a, { edge: 0 }), 10, 1, (u, t) => { const a = -1.2 + (0.5 - u) * -0.5, y = 0.33 + k * 0.035 + 0.008 * Math.sin(u * 12) + (t - 0.5) * -0.01; return [0.2815 * Math.cos(a), y, 0.2815 * Math.sin(a)]; });
};

// ---- 13. Welded to the nose of the bus, the pull goes to -z: the cable begins at (0, 0, -0.16)
const towBracket: Draw = (m) => {
  m.box(paint(0x8a2f24, 0.2), [0, 0, 0.03], [0.56, 0.24, 0.03], [0, 0, 0], 0.006); for (const x of sides) for (const y of sides) nut(m, [x * 0.23, y * 0.08, 0.016], [-HALF, 0, 0], 0.034); for (const s of sides) m.at([s * 0.045 + 0.012, 0, 0], [0, HALF, 0], () => m.board(iron, [[-0.02, -0.1], [0.02, -0.09], [0.13, -0.05], [0.16, 0], [0.13, 0.05], [0.02, 0.09], [-0.02, 0.1]], 0.024)); for (let i = 0; i < 6; i++) m.ball(look('metal', 0x6a6470, { rough: 0.5 }), [(i % 2 ? 1 : -1) * 0.066, -0.07 + 0.028 * i, 0.01], [0.018, 0.03, 0.02], [0, 0, 0], 6, 4);
  m.rod(steel, [-0.095, 0, -0.115], [0.1, 0, -0.115], 0.034, 0.034, 9); m.turn(steel, [-0.088, 0, -0.115], [[0, -0.004], [0.028, 0], [0.028, 0.014], [0.02, 0.018], [0, 0.018]], 8, [0, 0, HALF]); m.tube(steel, round([0.09, 0, -0.115], 0.02, 'x', 8), 0.006, 4, 12, true); m.tube(rust, round([0, 0, -0.143], 0.034, 'y', 10), 0.017, 6, 16, true);
  m.box(look('metal', (x) => (Math.sin(x * 90) > 0 ? 0xd0b030 : 0x26272a), { under: 0x8c8f8f, wear: 0.2 }), [0, 0.105, 0.012], [0.5, 0.02, 0.008], [0, 0, 0], 0.001);
};
/** Out of a seminar room. Front at -z, seat 0.45 up. */
const stackChair: Draw = (m) => {
  const shell = look('plastic', (x, y, z) => (noise(x * 3, y * 3, z * 3) > 0.8 ? 0x9a4a38 : 0x854334), { under: 0xb88a78, wear: 0.12 });
  for (const s of sides) { m.tube(steel, [[s * 0.235, 0.012, -0.215], [s * 0.215, 0.25, -0.2], [s * 0.2, 0.425, -0.18], [s * 0.2, 0.43, -0.1], [s * 0.2, 0.43, 0.13], [s * 0.2, 0.425, 0.18], [s * 0.215, 0.25, 0.215], [s * 0.235, 0.012, 0.24]], 0.02, 6, 24); for (const z of [-0.216, 0.241]) m.rod(tar, [s * 0.235, 0, z], [s * 0.2325, 0.03, z], 0.03, 0.028, 8); } for (const z of [-0.13, 0.13]) m.rod(steel, [-0.2, 0.44, z], [0.2, 0.44, z], 0.016, 0.016, 6);
  // One sheet of plastic: seat, bend and back, with a slot to carry it by.
  const line: [number, number, number][] = [[-0.225, 0.436, 0.2], [-0.2, 0.452, 0.222], [-0.1, 0.449, 0.228], [0.03, 0.443, 0.228], [0.13, 0.452, 0.224], [0.182, 0.5, 0.21], [0.205, 0.6, 0.2], [0.222, 0.72, 0.205], [0.24, 0.83, 0.2], [0.25, 0.885, 0.165]], at = (t: number, u: number, lift: number): Vec3 => { const [z, y, wide] = line[Math.round(t * 9)], a = (u - 0.5) * 2, seat = z < 0.14; return [wide * a, y + (seat ? 0.022 * a * a : 0) + (seat ? lift : 0), z - (seat ? 0 : 0.03 * a * a + lift)]; };
  m.sheet(shell, 9, 10, (u, t) => at(1 - Math.round(t * 9) / 9, u, 0.004)); m.sheet(look('plastic', 0x6e382c), 9, 10, (u, t) => at(1 - Math.round(t * 9) / 9, 1 - u, -0.004)); m.box(tar, [0, 0.8, 0.228], [0.11, 0.024, 0.014], [-0.15, 0, 0], 0.005);
  m.box(look('paper', (x, y) => (Math.abs(y - 0.68) < 0.006 ? 0x3a4256 : 0xe0d8c2), { edge: 0 }), [0.0, 0.68, 0.206], [0.09, 0.04, 0.02], [-0.15, 0, 0.03], 0); for (const x of sides) for (const z of [-0.13, 0.12]) m.ball(steel, [x * 0.13, 0.4525, z], [0.014, 0.008, 0.014], [0, 0, 0], 6, 3);
};

export const rigging = {
  lightDesk: thing('stand', [1.24, 1.167, 0.828], lightDesk),
  pinRail: thing('stand', [0.96, 4.6, 0.35], pinRail),
  railPin: thing('hand', [0.048, 0.435, 0.048], railPin),
  deckGear: thing('stand', [0.48, 1.676, 0.472], deckGear),
  deckWheel: thing('hand', [0.442, 0.446, 0.172], deckWheel),
  stockadeGate: thing('stand', [2.77, 2.81, 0.393], stockadeGate),
  watchBasket: thing('stand', [0.703, 1.02, 0.713], watchBasket),
  powderKeg: thing('stand', [0.425, 0.618, 0.422], powderKeg),
  linePost: thing('stand', [0.713, 1.341, 0.704], linePost),
  heldLine: thing('stand', [5.499, 1.066, 0.646], heldLine),
  iceChest: thing('hand', [0.739, 0.442, 0.451], iceChest),
  wickerHamper: thing('stand', [1.157, 0.622, 0.723], wickerHamper),
  wickerLid: thing('stand', [1.088, 0.059, 0.752], wickerLid),
  oakCask: thing('stand', [0.573, 0.72, 0.558], oakCask),
  towBracket: thing('stand', [0.56, 0.24, 0.229], towBracket),
  stackChair: thing('stand', [0.499, 0.886, 0.487], stackChair),
};
