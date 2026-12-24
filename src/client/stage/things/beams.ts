import type { Vec3 } from '../../../shared/types.ts';
import { blend, look, mix, near, sides, thing, w, type Draw, type Look, type Make, type P2 } from './make.ts';
import { brass, iron, noise, nut, oak, paint, rope, rubber, rust, steel, tar } from './grips.ts';

// What a player has in hand for longer than ten seconds, fourth part: missions 4, 12 and 7. A tower that is only tied together, the
// winch of a mast and the switch of a stadium; an alarm that is cut, a list on a desk and names on a bench; the drum that
// brings down a dam, the timber somebody carries up to it, and the armour its captain has laid on a table.

const HALF = Math.PI / 2, TURN = Math.PI * 2;
/** A closed ring round an axis: 'x', 'y' or 'z'. */
const hoop = (at: Vec3, r: number, axis: 'x' | 'y' | 'z', n = 10): Vec3[] => Array.from({ length: n }, (_, i): Vec3 => { const a = (i * TURN) / n, c = r * Math.cos(a), s = r * Math.sin(a); return axis === 'x' ? [at[0], at[1] + s, at[2] + c] : axis === 'y' ? [at[0] + c, at[1], at[2] + s] : [at[0] + c, at[1] + s, at[2]]; });
const bark = look('wood', (x, y, z) => (noise(x * 7, y * 2, z * 7) > 0.3 ? 0x3c3026 : 0x57483a), { rough: 1, under: 0xa98a60, wear: 0.12 });
const wet = look('wood', (x, y, z) => (Math.sin((x - z) * 48 + Math.sin(y * 3) * 2) > 0.35 ? 0x4a3a2a : 0x5e4a36), { rough: 0.6, under: 0x9c7d56, wear: 0.15 });
const pale = look('wood', (x, y, z) => (Math.sin(Math.hypot(x, z) * 260) > 0.3 ? 0xc09c68 : 0xd6b98a), { rough: 0.9, edge: 0.2 });
const rag = look('cloth', (x, y, z) => (noise(x * 6, y * 6, z * 6) > 0.4 ? 0x7a2c24 : 0x93382c), { rough: 1, edge: 0 });
const ink = look('lacquer', 0x23252a, { edge: 0 });

// ---- 4. One leg of the watch tower with its brace, 1.3 m of them: fourteen turns of rope, and a storm lamp that the crew has left
const towerLashing: Draw = (m) => {
  m.rod(bark, [0, -0.02, 0], [0.02, 1.3, 0], 0.17, 0.155, 11); m.rod(bark, [-0.6, 0.12, -0.13], [0.55, 1.2, -0.14], 0.115, 0.1, 9); m.disc(pale, [0.02, 1.3005, 0], 0.074, 11); m.at([0.55, 1.2, -0.14], [0, 0, 0], () => m.rod(pale, [-0.002, -0.002, 0], [0.004, 0.004, 0], 0.095, 0.095, 9));
  // Square lashing: six turns above the brace, six below, two between the poles that pull all of it tight.
  for (const s of sides) for (let k = 0; k < 5; k++) { const y = 0.685 + s * (0.085 + k * 0.024) + 0.003 * w(k, 3); m.tube(rope, [[0.095, y, 0], [0.06, y + 0.005, 0.075], [-0.05, y - 0.004, 0.078], [-0.09, y, 0], [-0.07, y - s * 0.03, -0.13], [-0.02, y - s * 0.05, -0.2], [0.05, y - s * 0.03, -0.19], [0.1, y, -0.1]], 0.024, 5, 18, true); }
  for (const x of [-0.105, 0.125]) m.tube(rope, [[x, 0.86, -0.05], [x + 0.01, 0.7, -0.03], [x, 0.53, -0.05], [x - 0.01, 0.55, -0.14], [x, 0.7, -0.2], [x + 0.01, 0.83, -0.16]], 0.024, 5, 16, true); m.ball(rope, [0.12, 0.82, -0.17], [0.075, 0.07, 0.065], [0.3, 0, 0.5], 9, 6);
  m.tube(rope, [[0.13, 0.8, -0.19], [0.17, 0.68, -0.22], [0.15, 0.5, -0.2], [0.19, 0.34, -0.21]], 0.022, 5, 12); for (let i = 0; i < 5; i++) m.rod(rope, [0.19, 0.345, -0.21], [0.19 + 0.02 * Math.cos(i * 1.3), 0.28, -0.21 + 0.02 * Math.sin(i * 1.3)], 0.007, 0.003, 3);
  // The lamp on its nail, on the other side.
  m.rod(iron, [-0.03, 1.12, 0.06], [-0.05, 1.135, 0.16], 0.01, 0.008, 5); m.tube(steel, [[-0.115, 0.99, 0.15], [-0.1, 1.08, 0.15], [-0.047, 1.128, 0.15], [0.005, 1.08, 0.15], [0.02, 0.99, 0.15]], 0.005, 4, 10); m.turn(paint(0x7a2a22, 0.3), [-0.048, 0.8, 0.15], [[0, 0], [0.05, 0], [0.056, 0.012], [0.05, 0.05], [0.03, 0.06]], 12); m.turn(look('glass', 0xffa850, { glow: 40, rough: 0.2 }), [-0.048, 0.86, 0.15], [[0.03, 0], [0.043, 0.04], [0.036, 0.085], [0.026, 0.1]], 11); m.turn(paint(0x7a2a22, 0.3), [-0.048, 0.957, 0.15], [[0.045, 0], [0.044, 0.008], [0.026, 0.03], [0.026, 0.045], [0, 0.05]], 11); for (const s of sides) m.rod(steel, [-0.048 + s * 0.05, 0.83, 0.15], [-0.048 + s * 0.067, 1.0, 0.15], 0.007, 0.007, 4); for (const s of sides) m.rod(steel, [-0.048 + s * 0.04, 0.965, 0.15], [-0.048 + s * 0.068, 0.995, 0.15], 0.006, 0.006, 4);
};
/** The same rope when it is through: it lies round the foot of the pole, both ends like brushes. */
const cutLashing: Draw = (m) => {
  m.tube(rope, Array.from({ length: 20 }, (_, i): Vec3 => { const a = i * 0.9, r = 0.24 + 0.09 * w(i, 2); return [r * Math.cos(a) + 0.04 * w(i, 3), 0.014 + 0.006 * (i % 4), r * Math.sin(a) * 0.8]; }), 0.024, 5, 62); m.tube(rope, [[-0.2, 0.013, 0.12], [-0.42, 0.013, 0.2], [-0.5, 0.013, 0.02], [-0.72, 0.013, -0.05]], 0.024, 5, 14);
  for (let i = 0; i < 7; i++) m.rod(rope, [-0.715, 0.013, -0.048], [-0.78 + 0.01 * w(i), 0.008 + 0.008 * (i % 3), -0.07 + 0.03 * w(i, 3)], 0.008, 0.003, 3);
};
/** The winch that keeps the mast up. Drum along x, 0.72 m up, the crank at +x; its cable goes up to (-0.6, 7.6, 0.6). */
const mastWinch: Draw = (m) => {
  const frame = paint(0xa8762a, 0.22);
  m.box(look('earth', (x, y, z) => (noise(x * 4, y * 4, z * 4) > 0.6 ? 0x77746c : 0x8d8a82)), [0, 0.09, 0], [0.92, 0.18, 0.74], [0, 0, 0], 0.02); for (const x of sides) for (const z of sides) nut(m, [x * 0.3, 0.2, z * 0.24], [0, x, 0], 0.034); m.box(frame, [0, 0.19, 0], [0.76, 0.02, 0.6], [0, 0, 0], 0.003);
  for (const s of sides) { m.at([s * 0.33 + 0.006, 0, 0], [0, HALF, 0], () => m.board(frame, [[-0.27, 0.195], [0.27, 0.195], [0.1, 0.8], [0.05, 0.84], [-0.05, 0.84], [-0.1, 0.8]], 0.012)); m.rod(iron, [s * 0.3, 0.72, 0], [s * 0.37, 0.72, 0], 0.1, 0.1, 12); }
  for (const z of sides) m.rod(frame, [-0.33, 0.36, z * 0.18], [0.33, 0.36, z * 0.18], 0.03, 0.03, 7); m.rod(steel, [-0.4, 0.72, 0], [0.52, 0.72, 0], 0.04, 0.04, 9); m.rod(iron, [-0.29, 0.72, 0], [0.29, 0.72, 0], 0.18, 0.18, 14); for (const s of sides) m.rod(paint(0x4a4d50), [s * 0.265, 0.72, 0], [s * 0.285, 0.72, 0], 0.38, 0.38, 18);
  const wire = look('metal', (x, y, z) => (Math.sin((x * 3 + y + z) * 190) > 0 ? 0x74777a : 0x5a5450), { rough: 0.5, under: 0xa8acae, wear: 0.1 });
  for (let i = 0; i < 9; i++) m.tube(wire, hoop([-0.21 + i * 0.052, 0.72, 0], 0.103, 'x', 9), 0.028, 4, 12, true); m.tube(wire, [[0, 0.82, 0.03], [-0.02, 0.95, 0.05], [-0.4, 3, 0.4], [-0.6, 7.6, 0.6]], 0.026, 5, 16);
  // Gear and pinion under a guard, pawl, a brake with a wooden shoe and the pin that somebody will pull.
  const wheel = (x: number, y: number, z: number, r: number, n: number): void => m.at([x, y, z], [0, HALF, 0], () => m.board(look('metal', 0x6e6c64, { rough: 0.5, under: 0xb4b0a4, wear: 0.3 }), Array.from({ length: n * 2 }, (_, i): P2 => { const a = (i * TURN) / (n * 2), k = i % 2 ? r : r - 0.016; return [k * Math.cos(a), k * Math.sin(a)]; }), 0.018, { round: 0 })); wheel(0.375, 0.72, 0, 0.15, 24); wheel(0.375, 0.56, 0.12, 0.054, 9); m.rod(steel, [0.32, 0.56, 0.12], [0.5, 0.56, 0.12], 0.026, 0.026, 8);
  m.box(steel, [0.366, 0.872, 0.055], [0.016, 0.024, 0.13], [0.35, 0, 0], 0.004); m.rod(steel, [0.32, 0.894, 0.112], [0.385, 0.894, 0.112], 0.016, 0.016, 7); m.box(frame, [0.33, 0.85, 0.1], [0.014, 0.12, 0.05], [0, 0, 0], 0.003); m.rod(look('metal', 0xb23a28, { under: 0xb0b2b2, wear: 0.3 }), [0.27, 0.8, -0.05], [0.44, 0.8, -0.05], 0.02, 0.02, 7); m.tube(steel, hoop([0.45, 0.8, -0.05], 0.02, 'z', 8), 0.005, 4, 12, true);
  m.box(steel, [0.49, 0.71, 0.12], [0.014, 0.34, 0.03], [0, 0, 0], 0.004); m.rod(steel, [0.48, 0.86, 0.12], [0.52, 0.86, 0.12], 0.018, 0.018, 7); m.turn(look('wood', 0x7a4a2c, { under: 0xc49a6a, wear: 0.5 }), [0.502, 0.86, 0.12], [[0.014, 0], [0.02, 0.01], [0.022, 0.06], [0.018, 0.12], [0.021, 0.14], [0, 0.146]], 10, [0, 0, -HALF]);
  m.box(look('metal', (x, y) => (Math.abs(y) < 0.012 || Math.sin(y * 140) > 0.7 ? 0x1f2022 : 0xc9a030), { under: 0x8f9292, wear: 0.15 }), [0, 0.36, -0.198], [0.3, 0.14, 0.004], [0, 0, 0.02], 0.001);
};
/** The switch of the floodlights, against its wall: foot on the floor, front at -z, the lever turns at (0, 1.18, -0.2). */
const switchGear: Draw = (m) => {
  const grey = paint(0x5e6c74), dark = paint(0x2f363b);
  m.box(grey, [0, 1.18, 0.02], [0.58, 0.84, 0.28], [0, 0, 0], 0.014); m.box(grey, [0, 1.18, -0.127], [0.53, 0.78, 0.016], [0, 0, 0], 0.006); for (const y of sides) { m.rod(steel, [0.268, 1.18 + y * 0.3 - 0.04, -0.13], [0.268, 1.18 + y * 0.3 + 0.04, -0.13], 0.018, 0.018, 7); m.box(steel, [-0.235, 1.18 + y * 0.3, -0.14], [0.04, 0.05, 0.02], [0, 0, 0], 0.004); }
  // Slot, three marks and two words that are worn off; a lamp under a cage; a plate with a flash.
  m.box(dark, [0, 1.18, -0.145], [0.13, 0.36, 0.03], [0, 0, 0], 0.006); m.box(tar, [0, 1.18, -0.161], [0.03, 0.31, 0.003], [0, 0, 0], 0); for (const s of sides) m.box(steel, [s * 0.04, 1.18, -0.176], [0.012, 0.07, 0.05], [0, 0, 0], 0.004); m.rod(steel, [-0.052, 1.18, -0.186], [0.052, 1.18, -0.186], 0.018, 0.018, 8); for (const [y, c] of [[1.33, 0xb8352a], [1.03, 0x3a8a4a]]) m.box(look('lacquer', c), [-0.12, y, -0.137], [0.06, 0.03, 0.004], [0, 0, 0], 0.001);
  m.turn(look('glass', 0xffb040, { glow: 24, rough: 0.2 }), [0.16, 1.46, -0.135], [[0.026, 0], [0.025, 0.02], [0.014, 0.035], [0, 0.038]], 10, [-HALF, 0, 0]); m.turn(steel, [0.16, 1.46, -0.134], [[0.036, 0], [0.036, 0.006], [0.028, 0.008]], 12, [-HALF, 0, 0]);
  m.at([-0.17, 1.44, -0.1365], [0, Math.PI, 0], () => { m.flat(look('metal', 0xd0a828, { under: 0x8c8f8f, wear: 0.15 }), [[-0.055, -0.045], [0.055, -0.045], [0, 0.055]], 0); m.flat(ink, [[0.004, 0.026], [-0.016, -0.008], [-0.002, -0.008], [-0.008, -0.034], [0.016, 0.002], [0.002, 0.002]], 0.001); }); m.box(look('paper', (x, y) => (Math.sin(y * 260) > 0.55 && x < 0.06 ? 0x3a4256 : 0xe2dcc8)), [0.17, 1.0, -0.1365], [0.13, 0.18, 0.002], [0, 0, 0.03], 0);
  // Three pipes go down into the floor and one up, held by clamps on a rail. Somebody's padlock hangs open.
  for (const x of [-0.17, 0, 0.17]) { m.rod(steel, [x, 0.0, 0.06], [x, 0.78, 0.06], 0.05, 0.05, 9); m.turn(steel, [x, 0.73, 0.06], [[0.036, 0], [0.038, 0.01], [0.038, 0.03], [0.026, 0.036]], 6); m.turn(dark, [x, 0, 0.06], [[0.05, 0], [0.05, 0.012], [0.026, 0.016]], 10); } m.box(dark, [0, 0.42, 0.1], [0.52, 0.04, 0.03], [0, 0, 0], 0.003); for (const x of [-0.17, 0, 0.17]) m.box(steel, [x, 0.42, 0.055], [0.07, 0.03, 0.064], [0, 0, 0], 0.01); m.rod(steel, [0.12, 1.59, 0.04], [0.12, 2.3, 0.04], 0.05, 0.05, 9); m.turn(steel, [0.12, 1.6, 0.04], [[0.038, 0], [0.038, 0.024], [0.026, 0.03]], 6);
  m.box(brass, [-0.236, 1.135, -0.168], [0.04, 0.038, 0.018], [0, 0, 0.2], 0.004); m.tube(steel, [[-0.247, 1.15, -0.168], [-0.25, 1.19, -0.165], [-0.236, 1.206, -0.16], [-0.222, 1.194, -0.163]], 0.006, 5, 9); m.box(steel, [-0.236, 1.2, -0.147], [0.03, 0.03, 0.026], [0, 0, 0], 0.003);
};
/** Its lever. Origin at the axle; `pitch` 0.9 is on, -0.9 is off. */
const switchLever: Draw = (m) => {
  m.rod(steel, [-0.03, 0, 0], [0.03, 0, 0], 0.034, 0.034, 9); m.box(steel, [0, 0, -0.12], [0.018, 0.026, 0.24], [0, 0, 0], 0.004); m.rod(steel, [-0.075, 0, -0.235], [0.075, 0, -0.235], 0.018, 0.018, 7);
  m.turn(look('plastic', 0xa82e22, { under: 0x5a1a14, wear: near([0, 0, -0.25], 0.05, 0.8) }), [-0.07, 0, -0.235], [[0, 0], [0.014, 0], [0.019, 0.012], [0.017, 0.045], [0.019, 0.07], [0.017, 0.095], [0.019, 0.128], [0.014, 0.14], [0, 0.14]], 12, [0, 0, -HALF]); for (const x of [-0.03, 0, 0.03]) m.tube(rubber, hoop([x, 0, -0.235], 0.0185, 'x', 8), 0.004, 3, 10, true);
};

// ---- 12. What the scaffolders have put up in the well of the stacks: a post with the box of the alarm, and the cable in it
const alarmPost = (cut: boolean): Draw => (m) => {
  const grey = look('plastic', 0xb8b9b2, { under: 0x8a8b86, wear: 0.12 }), armour = look('rubber', (x, y, z) => (Math.sin(y * 90 + x * 40) > 0.75 ? 0x8a2a22 : 0xa83a2c), { under: 0x6a3a30, wear: 0.15 });
  m.box(look('earth', (x, y, z) => (noise(x * 5, y * 5, z * 5) > 0.5 ? 0x6e6c66 : 0x86847c)), [0, 0.06, 0.02], [0.4, 0.12, 0.4], [0, 0, 0], 0.02); m.rod(paint(0xc79a2a), [0, 0.1, 0.04], [0, 1.24, 0.04], 0.05, 0.05, 10); m.turn(tar, [0, 1.234, 0.04], [[0.028, 0], [0.028, 0.012], [0, 0.018]], 9); for (const y of [0.5, 0.93]) m.box(steel, [0, y, 0.02], [0.08, 0.03, 0.07], [0, 0, 0], 0.004);
  // The box, its lid hanging open on one screw, terminals, a green eye.
  m.box(grey, [0, 0.95, -0.02], [0.24, 0.3, 0.05], [0, 0, 0], 0.006); for (const s of sides) { m.box(grey, [s * 0.113, 0.95, -0.065], [0.012, 0.3, 0.05], [0, 0, 0], 0.002); m.box(grey, [0, 0.95 + s * 0.144, -0.065], [0.24, 0.012, 0.05], [0, 0, 0], 0.002); } m.at([0.112, 0.81, -0.092], [0, 0, 0], () => m.box(grey, [0.045, -0.13, 0], [0.24, 0.3, 0.012], [0.05, 0, 0.35], 0.004)); m.rod(brass, [0.108, 0.81, -0.08], [0.108, 0.81, -0.104], 0.01, 0.01, 6);
  m.box(look('plastic', 0x2f6a4a), [-0.01, 0.99, -0.049], [0.17, 0.12, 0.004], [0, 0, 0], 0); m.box(look('plastic', 0x2a5a9a), [0, 0.9, -0.054], [0.17, 0.03, 0.022], [0, 0, 0], 0.003); for (let i = 0; i < 6; i++) { const x = -0.07 + i * 0.028; m.disc(steel, [x, 0.905, -0.0655], 0.006, 7, [-HALF, 0, 0]); m.tube(look('rubber', [0xb8352a, 0x23252a, 0xd0b040, 0x3a7a4a, 0xe0dcd0, 0x2a5a9a][i], { edge: 0 }), [[x, 0.888, -0.06], [x * 0.9, 0.862, -0.07], [x * 0.5, 0.835, -0.068], [x * 0.25, 0.806, -0.06]], 0.005, 4, 7); } for (let i = 0; i < 4; i++) m.box(tar, [-0.06 + i * 0.035, 0.99 + 0.02 * w(i), -0.055], [0.018, 0.026, 0.01], [0, 0, 0], 0.001); m.ball(look('glass', cut ? 0x33403a : 0x5cff9a, { glow: cut ? 0 : 40 }), [0.06, 1.03, -0.055], [0.013, 0.013, 0.012], [0, 0, 0], 8, 5);
  // The cable as thick as a thumb: out of the floor, up the post, into the box. Four seconds of a blunt saw, and it is two.
  const at = (y: number): Vec3 => [0.006 * Math.sin(y * 9), y, -0.03 - 0.035 * Math.sin(Math.min(1, y / 0.8) * Math.PI)];
  if (cut) { m.tube(armour, [[-0.3, 0.014, 0.24], [-0.14, 0.02, 0.2], [-0.05, 0.13, -0.05], at(0.3), at(0.45), [-0.02, 0.52, -0.1], [-0.07, 0.57, -0.16]], 0.028, 8, 22); m.tube(armour, [[0.05, 0.545, -0.14], [0.02, 0.6, -0.09], at(0.68), [0, 0.81, -0.055]], 0.028, 8, 12); for (const [p, d] of [[[-0.07, 0.57, -0.16], [-0.03, 0.03, -0.04]], [[0.05, 0.545, -0.14], [0.02, -0.03, -0.03]]] as const) for (let i = 0; i < 5; i++) m.rod(i % 2 ? brass : look('rubber', [0xb8352a, 0x2a5a9a, 0xe0dcd0][i >> 1]), [p[0], p[1], p[2]], [p[0] + d[0] + 0.012 * w(i), p[1] + d[1] + 0.012 * w(i, 3), p[2] + d[2]], 0.005, 0.004, 4); }
  else m.tube(armour, [[-0.3, 0.014, 0.24], [-0.14, 0.02, 0.2], [-0.05, 0.13, -0.05], at(0.3), at(0.5), at(0.68), [0, 0.81, -0.055]], 0.028, 8, 30);
  m.turn(brass, [0, 0.782, -0.055], [[0.022, 0], [0.024, 0.004], [0.024, 0.022], [0.017, 0.03]], 6); for (const y of [0.28, 0.72]) m.box(tar, [at(y)[0], y, -0.01], [0.05, 0.016, 0.1], [0, 0, 0], 0.004); m.box(look('metal', 0xb8352a, { under: 0x9a9c9c, wear: 0.15 }), [0, 1.16, 0.012], [0.16, 0.08, 0.003], [0, 0, 0], 0.001); m.box(look('paper', 0xe8e4d8, { edge: 0 }), [0, 1.16, 0.0098], [0.12, 0.012, 0.001], [0, 0, 0], 0);
};
/** Foot on the floor, the reader at -z. The slope is 0.3; its middle is 0.93 m up. */
const readingDesk: Draw = (m) => {
  const dark = look('wood', (x, y, z) => (Math.sin(x * 60 + Math.sin(y * 5 + z * 5) * 2) > 0.4 ? 0x4a3020 : 0x5c3d28), { rough: 0.45, under: 0xa67c50, wear: 0.18 });
  for (const s of sides) { m.box(dark, [s * 0.3, 0.04, 0], [0.08, 0.08, 0.5], [0, 0, 0], 0.014); m.at([s * 0.3 + 0.016, 0, 0], [0, HALF, 0], () => m.board(dark, [[-0.12, 0.07], [0.12, 0.07], [0.08, 0.2], [0.075, 0.6], [0.17, 0.82], [0.16, 0.86], [-0.17, 0.94], [-0.18, 0.86], [-0.08, 0.6], [-0.08, 0.2]], 0.032)); } m.box(dark, [0, 0.34, 0], [0.6, 0.14, 0.024], [0, 0, 0], 0.005); m.box(dark, [0, 0.12, 0], [0.6, 0.05, 0.05], [0, 0, 0], 0.006);
  m.at([0, 0.915, 0], [-0.3, 0, 0], () => {
    m.box(look('wood', (x, y, z) => (Math.sin(z * 60 + Math.sin(x * 5) * 2) > 0.4 ? 0x553824 : 0x68462e), { rough: 0.45, under: 0xb08858, wear: near([0, 0, -0.24], 0.3, 0.7) }), [0, 0, 0], [0.86, 0.028, 0.56], [0, 0, 0], 0.008); m.box(dark, [0, 0.022, -0.268], [0.86, 0.036, 0.024], [0, 0, 0], 0.006);
    // Wax of forty nights, a pen in a groove, a chain that once held a book.
    for (const x of sides) { m.turn(look('plastic', 0xe4d6b0, { edge: 0 }), [x * 0.36, 0.013, 0.2], [[0.045 + 0.008 * x, 0], [0.03, 0.006], [0.017, 0.012], [0.015, 0.05 + 0.02 * x], [0.006, 0.053 + 0.02 * x], [0, 0.05 + 0.02 * x]], 11); m.rod(tar, [x * 0.36, 0.055 + 0.02 * x, 0.2], [x * 0.36 + 0.002, 0.072 + 0.02 * x, 0.2], 0.0025, 0.0015, 4); } m.rod(look('wood', 0x2a4a7a), [0.24, 0.018, -0.235], [0.38, 0.018, -0.24], 0.008, 0.008, 6);
    for (let i = 0; i < 9; i++) m.tube(brass, hoop([-0.43 - 0.001 * i, -0.012 - i * 0.021, -0.1], 0.011, i % 2 ? 'x' : 'z', 6), 0.0035, 3, 8, true);
  });
};
/** The list: a ledger that lies open, 0.66 m wide. Everyone who was taken, in two columns a page. The reader at -z. */
const nameBook: Draw = (m) => {
  const hide = look('leather', 0x5a2a20, { under: 0x9a6a48, wear: 0.25 }), page = look('paper', (x, y, z) => blend(0xe8dec2, 0xc9b48a, Math.max(0, Math.abs(z) - 0.15) * 6 + 0.12 * noise(x * 3, 1, z * 3)), { rough: 1, edge: 0 }), high = (k: number): number => 0.012 + 0.03 * Math.sin(Math.min(1, k * 3.2) * HALF) * (1 - 0.35 * k);
  m.box(hide, [0, 0.005, 0], [0.68, 0.01, 0.44], [0, 0, 0], 0.003); for (const x of sides) for (const z of sides) m.box(brass, [x * 0.322, 0.006, z * 0.202], [0.045, 0.014, 0.045], [0, 0, 0], 0.003);
  for (const s of sides) { m.sheet(page, 14, 6, (u, t) => { const k = s > 0 ? u : 1 - u; return [s * 0.328 * k, high(k), 0.208 - 0.416 * t]; });
    // Two columns a page. Some lines are longer, some are struck out: those have come home.
    for (let c = 0; c < 2; c++) for (let i = 0; i < 21; i++) { const from = (s > 0 ? 0.045 : 0.33 - 0.045) + (s > 0 ? 1 : -1) * c * 0.14, long = 0.07 + 0.035 * w(i * 3 + c * 5 + s), z = 0.175 - i * 0.0172, line = (l: Look, a: number, b: number, up: number, thick: number): void => m.sheet(l, 2, 1, (u, t) => { const x = s > 0 ? mix(from + a, from + b, u) : -mix(from - a, from - b, u); return [x, high(Math.abs(x) / 0.328) + up, z + thick / 2 - thick * t]; }); line(ink, 0, long, 0.0012, 0.005); if ((i * 7 + c * 3) % 9 === 0) line(look('lacquer', 0xa8392c, { edge: 0 }), -0.004, long + 0.006, 0.002, 0.0022); }
    m.box(look('paper', (x, y) => (Math.sin(y * 2600) > 0 ? 0xcabd9c : 0xe0d6ba), { edge: 0 }), [s * 0.2, 0.0175, 0], [0.262, 0.02, 0.41], [0, 0, 0], 0.002); }
  m.sheet(rag, 1, 9, (u, t) => [0.004 + 0.016 * u, t < 0.85 ? 0.016 + 0.002 * Math.sin(t * 20) : 0.016 - (t - 0.85) * 0.1, 0.2 - 0.47 * t]);
};
/** Iron ends, five boards, 2.4 m along z, no back. It stands on y = 0; the seat is 0.49 up. */
const lawnBench: Draw = (m) => {
  const slat = look('wood', (x, y, z) => (noise(x * 4, y, z * 1.5) > 0.7 ? 0x6a6a58 : Math.sin(x * 120 + Math.sin(z * 3) * 2) > 0.3 ? 0x7a634a : 0x8c7558), { rough: 0.85, under: 0xb8a07a, wear: (x, y, z) => (Math.abs(Math.abs(z) - 0.5) < 0.25 ? 0.5 : 0.12) });
  for (let i = 0; i < 5; i++) m.box(slat, [-0.2 + i * 0.1, 0.47, 0.004 * w(i)], [0.086, 0.04, 2.4], [0, 0, 0.012 * w(i, 3)], 0.008);
  for (const s of sides) { const z = s * 0.85; m.box(iron, [0, 0.437, z], [0.48, 0.026, 0.06], [0, 0, 0], 0.004); for (const x of sides) { m.tube(iron, [[x * 0.21, 0.43, z], [x * 0.17, 0.3, z], [x * 0.19, 0.14, z], [x * 0.25, 0.02, z]], (t) => mix(0.042, 0.034, t), 7, 10); m.ball(iron, [x * 0.255, 0.014, z], [0.09, 0.03, 0.07], [0, 0, 0], 9, 4); } m.tube(iron, [[-0.18, 0.25, z], [-0.08, 0.17, z], [0, 0.15, z], [0.08, 0.17, z], [0.18, 0.25, z]], 0.026, 6, 10); m.tube(iron, hoop([0, 0.23, z], 0.07, 'z', 9), 0.018, 5, 16, true); for (let i = 0; i < 5; i++) m.turn(steel, [-0.2 + i * 0.1, 0.489, z], [[0.012, 0], [0.01, 0.004], [0, 0.005]], 7); }
  m.rod(iron, [0, 0.15, -0.85], [0, 0.15, 0.85], 0.022, 0.022, 6); m.box(brass, [0.246, 0.47, 0], [0.004, 0.026, 0.14], [0, 0, 0], 0.001);
  // Snow that nobody has sat on, at one end, and a heart with two letters.
  m.ball(look('snow', 0xe6ebf0), [-0.02, 0.488, 1.02], [0.42, 0.06, 0.3], [0, 0.1, 0], 14, 5); m.at([0.1, 0.4905, -0.7], [-HALF, 0, 0], () => m.stroke(look('wood', 0xc0a47a, { edge: 0 }), [[0, -0.025], [0.024, 0.004], [0.012, 0.022], [0, 0.01], [-0.012, 0.022], [-0.024, 0.004], [0, -0.025]], 0.004, 0.001, 18));
};
/** Paper from a till, 0.3 wide, 1.3 long along z, and both of its ends still rolled up. */
const sheet = look('paper', (x, y, z) => blend(0xebe4cf, 0xcdbd98, 0.25 + 0.25 * noise(x * 4, 1, z * 2)), { rough: 1, edge: 0 });
/** Lines of names on a sheet whose height is `high`, from z to -z, `n` of them. */
const written = (m: Make, x: number, z: number, n: number, high: (z: number, x: number) => number): void => { for (let i = 0; i < n; i++) { const at = z - i * 0.034, long = 0.13 + 0.05 * w(i * 5, 2), y = high(at, x) + 0.0014; m.sheet(ink, 1, 1, (u, t) => [x + long * u, y, at + 0.005 - 0.01 * t]); if (i % 4 === 1) m.sheet(look('lacquer', 0x8a8478, { edge: 0 }), 1, 1, (u, t) => [x + 0.19 + 0.035 * u, y, at + 0.004 - 0.008 * t]); } };
const nameRoll: Draw = (m) => {
  const high = (z: number, x: number): number => 0.004 + 0.006 * Math.max(0, Math.sin(((0.62 - z) / 1.24) * 9 + (x + 0.15) / 0.3));
  m.sheet(sheet, 3, 30, (u, t) => { const x = -0.15 + 0.3 * u, z = 0.62 - 1.24 * t; return [x, high(z, x), z]; }); m.sheet(sheet, 3, 30, (u, t) => { const x = 0.15 - 0.3 * u, z = 0.62 - 1.24 * t; return [x, high(z, x) - 0.0015, z]; }); written(m, -0.115, 0.55, 33, (z, x) => high(z, x + 0.1) + 0.001);
  for (const s of sides) { const r = s > 0 ? 0.034 : 0.022; m.rod(look('paper', 0xe0d8c0, { edge: 0 }), [-0.151, r, s * 0.625], [0.151, r, s * 0.625], r * 2, r * 2, 14); for (const x of sides) m.rod(look('paper', 0x9a8a6c), [x * 0.1515, r, s * 0.625], [x * 0.1525, r, s * 0.625], r * 0.7, r * 0.7, 9); }
  for (const [x, z] of [[-0.1, 0.42], [0.11, -0.4]]) m.ball(look('earth', (a, b, c) => (noise(a * 9, b * 9, c * 9) > 0.3 ? 0x7a766c : 0x938f84)), [x, 0.02, z], [0.08, 0.045, 0.06], [0, x * 9, 0], 9, 6);
};
/** A single page on it. Its edge is the origin and it reaches 0.28 to +x: `roll` turns it over. */
const nameLeaf: Draw = (m) => { const high = (x: number): number => 0.0035 + 0.006 * Math.sin((x / 0.28) * 3); m.sheet(sheet, 8, 1, (u, t) => [0.28 * u, high(0.28 * u), 0.2 - 0.4 * t]); m.sheet(sheet, 8, 1, (u, t) => [0.28 * (1 - u), high(0.28 * (1 - u)) - 0.001, 0.2 - 0.4 * t]); written(m, 0.03, 0.16, 10, () => 0.0085); };

// ---- 7. The drum that brings the dam down, the timber somebody carries up to it, and what its captain has taken off
/** Its skin looks to -z: 1.6 m across, the middle 0.98 up, on a cradle that has been a wagon. */
const bigDrum: Draw = (m) => {
  const c = 0.98, stave = look('lacquer', (x, y, z) => { const a = Math.atan2(y - c, x), k = Math.abs(z) < 0.13 ? Math.abs(((a * 14) / Math.PI) % 1) : 1; return k < 0.5 && Math.abs(z) < 0.13 * (1 - 1.6 * k) ? 0xc9a04a : noise(x * 3, y * 3, z * 3) > 0.7 ? 0x5e2a20 : 0x7a3227; }, { under: 0x9a7650, underMetal: 0, wear: 0.12 });
  m.sheet(stave, 40, 6, (u, t) => { const a = u * TURN, r = 0.79 + 0.025 * Math.sin(t * Math.PI); return [r * Math.cos(a), c + r * Math.sin(a), 0.42 - 0.84 * t]; }, 'u');
  // Cow's hide: hair left at the rim, dark and shining in the middle where two people have been beating it since the autumn.
  const hide = look('leather', (x, y) => { const r = Math.hypot(x, y - c), n = noise(x * 2.2, y * 2.2, 1.3); return r > 0.66 + 0.05 * n ? (n > 0.25 ? 0x6e4a30 : 0xd8ccb4) : r < 0.27 + 0.05 * n ? 0xa17d50 : r < 0.36 + 0.05 * n ? 0xbd9d70 : 0xd6c39c; }, { rough: 0.7, under: 0x8c6a42, wear: near([0, c, -0.45], 0.3, 0.45) });
  m.sheet(hide, 34, 8, (u, t) => { const a = -u * TURN, r = 0.8 * (1 - t); return [r * Math.cos(a), c + r * Math.sin(a), -0.452 - 0.004 * t]; }, 'u'); m.sheet(hide, 34, 1, (u, t) => { const a = u * TURN, r = 0.8 + 0.012 * t; return [r * Math.cos(a), c + r * Math.sin(a), -0.452 + 0.05 * t]; }, 'u'); m.sheet(look('leather', 0x8a6a4c), 34, 1, (u, t) => { const a = u * TURN, r = 0.8 * (1 - t); return [r * Math.cos(a), c + r * Math.sin(a), 0.4215]; }, 'u');
  for (const z of [-0.41, 0.4]) { m.tube(look('wood', 0x7d5a38, { under: 0xc4a274, wear: 0.25 }), hoop([0, c, z], 0.835, 'z', 24), 0.075, 6, 40, true); }
  // Rope from hoop to hoop, a leather ear on every second pair to pull it tight.
  for (let i = 0; i < 14; i++) { const a = i * 0.4488, b = a + 0.2244, p = (k: number, z: number): Vec3 => [0.862 * Math.cos(k), c + 0.862 * Math.sin(k), z]; m.rod(rope, p(a, -0.4), p(b, 0.4), 0.024, 0.024, 4); m.rod(rope, p(b, 0.4), p(a + 0.4488, -0.4), 0.024, 0.024, 4); m.at(p(a, -0.27), [0, 0, a - HALF], () => m.box(look('leather', 0x5a3a26), [0, 0, 0], [0.1, 0.034, 0.06], [0, 0, 0], 0)); }
  for (const s of sides) { for (const z of sides) m.box(oak, [s * 0.72, 0.32, z * 0.36], [0.11, 0.78, 0.1], [0, 0, s * 0.45], 0.01); m.box(oak, [s * 0.86, 0.055, 0], [0.13, 0.11, 1.06], [0, 0, 0], 0.012); } for (const z of sides) m.box(oak, [0, 0.1, z * 0.36], [1.6, 0.1, 0.09], [0, 0, 0], 0.01); m.box(rust, [0.02, 0.16, -0.41], [0.24, 0.09, 0.012], [0, 0, 0.03], 0.002);
};
/** Grip at the origin, the head of felt 0.68 m to -z. */
const drumBeater: Draw = (m) => {
  m.turn(look('wood', (x, y, z) => (Math.sin(z * 50) > 0.8 ? 0x6e4c2c : 0x87643c), { under: 0xc8a878, wear: near([0, 0, -0.04], 0.14, 0.9) }), [0, 0, 0.08], [[0, 0], [0.024, 0.002], [0.027, 0.012], [0.019, 0.03], [0.018, 0.12], [0.021, 0.16], [0.02, 0.66], [0, 0.665]], 10, [-HALF, 0, 0]);
  m.ball(look('cloth', (x, y, z) => (noise(x * 9, y * 9, z * 9) > 0.35 ? 0x9a8c6e : 0xb5a98c), { rough: 1, under: 0x7a6c50, wear: near([0, -0.09, -0.7], 0.08, 0.8) }), [0, 0, -0.68], [0.17, 0.17, 0.2], [0, 0, 0], 14, 9); for (let i = 0; i < 3; i++) m.tube(rope, hoop([0, 0, -0.575 - i * 0.012], 0.027 + 0.012 * i, 'z', 8), 0.013, 4, 12, true); m.tube(look('leather', 0x5a3a26), [[0, -0.018, 0.05], [-0.03, -0.09, 0.075], [0, -0.14, 0.085], [0.03, -0.09, 0.075], [0, -0.018, 0.05]], 0.008, 4, 14);
};
/** Breastplate, helmet, two greaves and two pauldrons, as somebody lays them down who is tired. Origin: the top of the table. */
const laidArmour: Draw = (m) => {
  const plate = look('metal', (x, y, z) => (noise(x * 4, y * 4, z * 4) > 0.6 ? 0x5a5048 : 0x74787c), { rough: 0.38, under: 0xc8ccd0, wear: 0.25 }), strap = look('leather', 0x4a2e1e, { under: 0x94704c, wear: 0.2 });
  // The breast on its back: a ridge in the middle, a dent on the left where a mace has been, the neck at -z.
  m.sheet(plate, 18, 12, (u, t) => { const a = (u - 0.5) * 2, z = -0.26 + 0.52 * (1 - t), wide = 0.23 - 0.05 * (1 - t) ** 3 - (t > 0.8 ? (t - 0.8) * 0.45 : 0), dent = 0.03 * Math.exp(-(((a + 0.4) / 0.2) ** 2) - ((t - 0.55) / 0.12) ** 2); return [wide * Math.sin(a * 1.45), -0.01 + 0.22 * Math.cos(a * 1.45) * (0.75 + 0.25 * Math.sin(t * Math.PI)) + 0.018 * Math.max(0, 1 - Math.abs(a) * 7) - dent, z]; });
  m.sheet(look('cloth', 0x3a2a24), 18, 2, (u, t) => { const a = (0.5 - u) * 2, z = -0.255 + 0.51 * (1 - t); return [0.212 * Math.sin(a * 1.45), 0.008 + 0.18 * Math.cos(a * 1.45) * 0.78, z]; }); for (const z of [-0.25, 0.25]) m.tube(plate, Array.from({ length: 7 }, (_, i): Vec3 => { const a = (i / 6 - 0.5) * 2.7; return [(z < 0 ? 0.15 : 0.19) * Math.sin(a), 0.02 + 0.155 * Math.cos(a), z]; }), 0.014, 5, 16);
  for (const s of sides) { m.tube(strap, [[s * 0.165, 0.078, -0.2], [s * 0.2, 0.06, -0.3], [s * 0.17, 0.015, -0.36], [s * 0.1, 0.012, -0.33]], 0.018, 4, 9); m.box(brass, [s * 0.199, 0.056, -0.305], [0.03, 0.012, 0.03], [0.5, 0, 0], 0.003); }
  // The helmet stands beside it and looks away, its visor half up.
  m.turn(plate, [0.02, 0, -0.52], [[0.125, 0], [0.142, 0.004], [0.146, 0.07], [0.14, 0.15], [0.112, 0.22], [0.06, 0.258], [0, 0.268]], 18); m.sheet(plate, 9, 4, (u, t) => { const a = (u - 0.5) * 2.2, y = 0.09 + 0.12 * t, r = 0.149 + 0.03 * Math.sin(t * Math.PI) * Math.cos(a * 1.4); return [0.02 - r * Math.sin(a) , y, -0.52 - r * Math.cos(a)]; }); for (const s of sides) m.ball(brass, [0.02 + s * 0.147, 0.15, -0.545], [0.018, 0.03, 0.03], [0, 0, 0], 8, 5); m.box(tar, [0.02, 0.162, -0.7], [0.17, 0.008, 0.012], [0, 0, 0], 0.002); m.tube(plate, [[0.02, 0.24, -0.6], [0.02, 0.282, -0.52], [0.02, 0.23, -0.43], [0.02, 0.12, -0.375]], 0.016, 5, 10);
  // Greaves next to each other, a shoulder on each side, one glove of mail that has fallen open.
  for (const s of sides) { m.sheet(plate, 9, 6, (u, t) => { const a = (u - 0.5) * 2.7, r = 0.062 + 0.012 * Math.sin(t * 2.6); return [s * (0.14 + 0.02 * t) + r * Math.sin(a), 0.002 + r * (Math.cos(a) - 0.21) * 1.2, 0.42 + 0.4 * (1 - t)]; }); m.box(strap, [s * 0.15, 0.024, 0.55], [0.11, 0.008, 0.022], [0, 0, 0], 0.002); m.box(strap, [s * 0.145, 0.024, 0.74], [0.115, 0.008, 0.022], [0, 0, 0], 0.002); for (let i = 0; i < 3; i++) m.sheet(plate, 7, 2, (u, t) => { const a = (u - 0.5) * 2.6, r = 0.1 - i * 0.003; return [s * 0.36 + r * Math.sin(a), 0.002 + r * (Math.cos(a) - 0.26) * 1.1 + 0.001 * (3 - i), -0.14 - i * 0.055 - 0.08 * t]; }); m.box(strap, [s * 0.36, 0.022, -0.2], [0.16, 0.008, 0.02], [0, 0, 0], 0.002); }
  m.ball(look('metal', (x, y, z) => (Math.sin(x * 400) * Math.sin(z * 400) > 0 ? 0x5c6064 : 0x8a8e92), { rough: 0.5 }), [-0.33, 0.022, 0.16], [0.11, 0.05, 0.15], [0, 0.5, 0], 10, 6); for (let i = 0; i < 4; i++) m.rod(plate, [-0.355 + i * 0.022, 0.018, 0.1], [-0.385 + i * 0.026, 0.014, 0.02 + 0.012 * Math.abs(i - 1.5)], 0.022, 0.018, 6);
};
/** 2.4 m of somebody's porch along z, with an iron foot at -z. It rides on a shoulder, so there is a sack tied round its middle. */
const propBeam: Draw = (m) => {
  m.box(look('wood', (x, y, z) => (Math.sin((x + y) * 70 + Math.sin(z * 4) * 2.5) > 0.35 ? 0x6e5438 : x > 0.066 ? 0xb9b7aa : 0x826545), { under: 0xc0a072, wear: 0.15 }), [0, 0, 0.02], [0.15, 0.15, 2.34], [0, 0, 0], 0.012);
  m.box(iron, [0, 0, -1.13], [0.17, 0.17, 0.17], [0, 0, 0], 0.008); m.box(iron, [0, 0, -1.24], [0.07, 0.12, 0.08], [0, 0, 0], 0.012); for (const x of sides) for (const z of [-1.08, -1.17]) m.ball(rust, [x * 0.086, 0.02 * Math.sign(z + 1.1), z], [0.014, 0.03, 0.03], [0, 0, 0], 7, 3);
  // A mortise where the railing was, two hooks for flower pots, a nail, three figures in chalk: how long it is.
  m.box(tar, [0.074, 0, 0.62], [0.005, 0.05, 0.13], [0, 0, 0], 0); for (const z of [0.36, 0.92]) m.tube(steel, [[0, -0.07, z], [0, -0.11, z], [0.02, -0.135, z], [0.04, -0.12, z], [0.038, -0.1, z]], 0.008, 4, 9); m.rod(rust, [-0.07, 0.03, -0.62], [-0.115, 0.036, -0.62], 0.007, 0.007, 4); for (let i = 0; i < 3; i++) m.box(look('scenic', 0xe0dccd, { edge: 0 }), [0, 0.0752, -0.72 + i * 0.05], [0.06, 0.001, 0.008], [0, 0.2 * w(i), 0], 0);
  m.sheet(look('cloth', (x, y, z) => (Math.sin(z * 130) > 0.85 ? 0x6a5a3a : noise(x * 5, y * 5, z * 5) > 0.5 ? 0x8a7650 : 0xa08c62), { rough: 1, edge: 0 }), 14, 7, (u, t) => { const a = u * TURN, k = 0.094 + 0.012 * Math.sin(a * 3 + t * 5) + 0.012 * Math.sin(t * Math.PI), q = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); return [(k * Math.cos(a)) / Math.max(q, 0.8), (k * Math.sin(a)) / Math.max(q, 0.8), 0.2 - 0.4 * t]; }, 'u'); for (const z of sides) m.tube(rope, hoop([0, 0, z * 0.14], 0.118, 'z', 8), 0.013, 4, 16, true);
};

// ---- 10. One of the eight pieces of the iron ring with the candles, 2.4 m along z, so that it takes the place of a beam
const ringIron: Draw = (m) => {
  const black = look('metal', (x, y, z) => (noise(x * 3, y * 3, z * 3) > 0.45 ? 0x4a3a30 : 0x2c2d30), { rough: 0.7, under: 0x83807a, wear: 0.15 });
  m.box(black, [0.035, 0, 0], [0.02, 0.13, 2.42], [0, 0, 0], 0.005); m.box(black, [-0.03, -0.055, 0], [0.13, 0.016, 2.4], [0, 0, 0], 0.004); for (const s of sides) { m.box(iron, [0.05, 0, s * 1.14], [0.016, 0.15, 0.2], [0, 0, 0], 0.004); for (const y of sides) for (const z of [-0.055, 0.055]) m.ball(rust, [0.06, y * 0.04, s * 1.14 + z], [0.018, 0.028, 0.028], [0, 0, 0], 7, 3); }
  // Letters cut out with a chisel are too dear, so there are leaves, forged flat, and wax that has run over all of it.
  for (let i = 0; i < 6; i++) { const z = -0.9 + i * 0.36; m.at([0.03, 0.06, z], [0, HALF, 0], () => m.board(black, [[-0.045, 0], [-0.05, 0.04], [-0.02, 0.05], [0, 0.11], [0.02, 0.05], [0.05, 0.04], [0.045, 0]], 0.01, { round: 0.002 })); m.ball(look('plastic', 0xe4d9b8, { edge: 0 }), [-0.03 + 0.02 * w(i), -0.043, z + 0.12], [0.09, 0.03, 0.12], [0, i, 0], 8, 4); m.rod(look('plastic', 0xe4d9b8, { edge: 0 }), [-0.092, -0.045, z + 0.12 + 0.02 * w(i)], [-0.094, -0.11 - 0.03 * Math.abs(w(i, 3)), z + 0.12 + 0.02 * w(i)], 0.014, 0.007, 5); }
};

export const beams = {
  towerLashing: thing('stand', [1.219, 1.322, 0.437], towerLashing),
  cutLashing: thing('stand', [1.046, 0.043, 0.443], cutLashing),
  mastWinch: thing('stand', [1.261, 7.601, 0.982], mastWinch),
  switchGear: thing('stand', [0.58, 2.3, 0.361], switchGear),
  switchLever: thing('hand', [0.15, 0.038, 0.272], switchLever),
  alarmPost: thing('stand', [0.623, 1.253, 0.434], alarmPost(false)),
  alarmPostCut: thing('stand', [0.623, 1.253, 0.455], alarmPost(true)),
  readingDesk: thing('stand', [0.881, 1.062, 0.547], readingDesk),
  nameBook: thing('stand', [0.689, 0.042, 0.494], nameBook),
  lawnBench: thing('stand', [0.597, 0.519, 2.404], lawnBench),
  nameRoll: thing('stand', [0.31, 0.071, 1.305], nameRoll),
  nameLeaf: thing('hand', [0.28, 0.007, 0.4], nameLeaf),
  bigDrum: thing('stand', [1.87, 1.904, 1.06], bigDrum),
  drumBeater: thing('hand', [0.167, 0.229, 0.865], drumBeater),
  laidArmour: thing('stand', [0.913, 0.292, 1.526], laidArmour),
  propBeam: thing('hand', [0.249, 0.262, 2.47], propBeam),
  ringIron: thing('stand', [0.168, 0.302, 2.48], ringIron),
};
