import type { Vec3 } from '../../../shared/types.ts';
import { blend, clamp, look, mix, near, sides, thing, w, type Draw, type P2 } from './make.ts';
import { ring, strap } from './newyear.ts';

// Mission 15, the small situations of people who live between horses: a groom who sweeps, a mare that must not lie down, a boot
// beside a treadmill, a goal that somebody guards, a broken leg, a banner that was boiled, a lantern that asks a question.

const HALF = Math.PI / 2;
const noise = (x: number, y: number, z: number): number => Math.sin(x * 23 + y * 11) * Math.sin(z * 19 - x * 7) + 0.5 * Math.sin(y * 31 + z * 37);
const steel = look('metal', 0x8b8f90, { under: 0xc2c6c8, wear: 0.15 }), brass = look('metal', 0xa9853f, { under: 0xd4b56c, wear: 0.25 });
const cotton = look('cloth', (x, y, z) => (Math.sin(z * 210 + Math.atan2(y, x) * 2) > 0.1 ? 0xb9aa86 : 0x7f2f28), { edge: 0, under: 0xd8ceb2, wear: 0.05 });

/** What the bulls' banner has become: the top edge is the origin, it hangs down. `torn`: the half that was left in his hands. */
const banner = (torn: boolean, fine = false): Draw => (m) => {
  const wide = 0.62, long = torn ? 1.02 : 1.2;
  const c = (x: number, y: number): number => {
    if (noise(x * 0.7, y * 0.6, 0.4) > 0.9) return 0x4a3830;
    if (y > -0.035) return 0x6b5a45;
    // It was red and dark, with an ochre cross as wide as a man. Now it is all one pink and brown, and the cross can still be guessed.
    const cross = Math.abs(x + (torn ? -0.12 : 0)) < 0.055 || Math.abs(y + 0.36) < 0.07, stripe = Math.sin(y * 15) > 0 ? 0x8f5148 : 0x744840;
    return blend(cross ? 0xb5925c : stripe, 0xb39a86, 0.3 * clamp(noise(x * 0.4, y * 0.5, 0)) + 0.35 * clamp((-y - long * 0.7) * 2));
  };
  const front = look('cloth', (x, y) => c(x, y), { edge: 0, under: 0xc9b5a0, wear: 0.06 }), back = look('cloth', (x, y) => blend(c(x, y), 0x5f4b42, 0.35), { edge: 0 });
  const at = (u: number, t: number): Vec3 => {
    const x = (u - 0.5) * wide, fray = 0.05 * Math.sin(u * 31) + 0.035 * Math.sin(u * 73 + 1), rip = torn ? clamp((u - 0.72) / 0.28) * (0.06 + 0.05 * Math.sin(t * 27) + 0.03 * Math.sin(t * 61)) : 0;
    return [x * (1 - 0.1 * t) - rip, -t * long + fray * clamp(t * 6 - 5), 0.02 * Math.sin(u * 17 + t * 2) * (0.35 + t) + 0.018 * Math.sin(t * 7)];
  };
  // The colours lie on the corners. On the wall of the arena it hangs at twice its size, and with the few corners it needs in a hand the cross is a smear.
  const N = fine ? 36 : 18, M = fine ? 48 : 14; m.sheet(front, N, M, (u, t) => at(u, 1 - t)); m.sheet(back, N, M, (u, t) => { const p = at(1 - u, 1 - t); return [p[0], p[1], p[2] - 0.0022]; });
  // The loops it hung from, and the one place where somebody has sewn it before.
  for (const k of [-1, 0, 1]) { if (torn && k === 1) continue; m.tube(look('leather', 0x6a5136, { under: 0xa98d64, wear: 0.3 }), [[k * 0.25 - 0.012, -0.02, 0.004], [k * 0.25 - 0.014, 0.05, 0], [k * 0.25, 0.07, 0], [k * 0.25 + 0.014, 0.05, 0], [k * 0.25 + 0.012, -0.02, 0.004]], 0.009, 5, 8); }
  for (let i = 0; i < 9; i++) { const u = 0.24 + 0.012 * (i % 2), t = 0.5 + i * 0.022, p = at(u, t); m.box(look('cloth', 0xd9cfb4, { edge: 0 }), [p[0], p[1], p[2] + 0.003], [0.026, 0.0035, 0.003], [0, 0, 0.35 * w(i)], 0); }
};
export const wallBanner = (torn: boolean): Draw => banner(torn, true);
const lamp = (open: boolean): Draw => (m) => {
  const tin = look('metal', (x, y, z) => (noise(x * 2, y * 2, z * 2) > 0.75 ? 0x5a3f2e : 0x2c2f31), { rough: 0.55, under: 0x7f8486, wear: near([0, 0.13, -0.09], 0.13, 0.4) }), soot = look('metal', 0x17181a, { rough: 0.8, edge: 0 });
  m.box(tin, [0, 0.012, 0], [0.19, 0.024, 0.19], [0, 0, 0], 0.006); m.box(tin, [0, 0.13, 0.005], [0.165, 0.215, 0.155], [0, 0, 0], 0.012); m.box(tin, [0, 0.245, 0.002], [0.18, 0.018, 0.17], [0, 0, 0], 0.006);
  // The chimney with its cap, black where the smoke comes out.
  m.turn(look('metal', (_x, y) => blend(0x33363a, 0x131415, clamp((y - 0.27) * 16)), { rough: 0.65, under: 0x7f8486, wear: 0.1 }), [0, 0.253, 0], [[0.052, 0], [0.034, 0.02], [0.034, 0.055], [0.05, 0.06], [0.05, 0.066], [0, 0.088]], 14);
  m.tube(steel, [[-0.083, 0.2, 0], [-0.105, 0.3, 0], [-0.06, 0.39, 0], [0, 0.405, 0], [0.06, 0.39, 0], [0.105, 0.3, 0], [0.083, 0.2, 0]], 0.0055, 5, 18); m.rod(look('wood', 0x7c5a36, { under: 0xb98f5c, wear: 0.4 }), [-0.04, 0.4025, 0], [0.04, 0.4025, 0], 0.017, 0.017, 8);
  // The round window in front, its brass ring, and behind it four slats that turn all at once.
  m.turn(brass, [0, 0.135, -0.072], [[0.072, 0], [0.072, 0.012], [0.067, 0.018], [0.057, 0.018], [0.056, 0.004]], 20, [-HALF, 0, 0]);
  m.disc(open ? look('glass', (x, y) => blend(0xfff0c0, 0xf0a040, clamp(Math.hypot(x, y - 0.135) * 20)), { glow: 90, edge: 0 }) : soot, [0, 0.135, -0.0745], 0.057, 18, [-HALF, 0, 0]);
  for (let i = 0; i < 4; i++) { const y = 0.135 + (i - 1.5) * 0.0265, half = Math.sqrt(0.055 ** 2 - (Math.abs(y - 0.135) + 0.009) ** 2); m.box(tin, [0, y, -0.081], [half * 2, 0.0275, 0.0018], [open ? 1.45 : 0.12, 0, 0], 0.0004); }
  // The key at the side with which it is done. The paint is off where the thumb lies.
  m.rod(brass, [0.08, 0.135, -0.05], [0.11, 0.135, -0.05], 0.009, 0.009, 7); m.at([0.108, 0.135, -0.05], [open ? 1.4 : 0, 0, 0], () => m.box(brass, [0, 0.02, 0], [0.005, 0.05, 0.016], [0, 0, 0], 0.002));
};

export const gym = {
  /** One length of the walls round the lances on the field, 2.6 m: rough boards on two rails and three posts, a hand's breadth into the ground. The boards look towards -z. */
  boardWall: thing('stand', [2.6, 2.698, 0.227], (m) => {
    const wood = (i: number) => { const c = [0x8a6b45, 0x7a5c3a, 0x967650, 0x6d5133, 0x84673f][i % 5]; return look('wood', (x, y, z) => blend(noise(x * 5 + i, y * 0.6, z * 5) > 0.95 ? 0x4c3823 : c, 0x43362a, 0.65 * clamp(1 - (y + 0.05) * 2.4)), { under: 0xb8996a, wear: 0.06 }); };
    for (let i = 0; i < 10; i++) { const top = 2.4 - 0.07 * Math.abs(w(i * 3)), low = -0.3, x = -1.17 + i * 0.26; m.box(wood(i), [x, (top + low) / 2, -0.085 + 0.006 * w(i)], [i === 0 || i === 9 ? 0.26 : 0.246, top - low, 0.036], [0, 0, i === 0 || i === 9 ? 0 : 0.006 * w(i, 3)], 0.006); }
    for (const [k, y] of [0.5, 1.85].entries()) m.box(wood(k + 3), [0, y, -0.03], [2.56, 0.14, 0.085], [0, 0, 0.01 * w(k)], 0.008);
    for (const [k, x] of [-1.1, 0.05, 1.1].entries()) m.box(wood(k + 1), [x, 0.98, 0.055], [0.11, 2.56, 0.11], [0, 0.04 * w(k), 0], 0.012);
    // Two nails in each board on each rail, and rust under them.
    for (let i = 0; i < 10; i++) for (const y of [0.47, 1.88]) m.box(steel, [-1.17 + i * 0.26 + 0.03 * w(i), y, -0.105 + 0.006 * w(i)], [0.014, 0.014, 0.01], [0, 0, i], 0.002);
  }),
  /** Six lances, upright between two bars. Their points are above the wall they stand behind, so one sees from the saddle what is in there. */
  lanceRack: thing('stand', [1.94, 3.51, 0.16], (m) => {
    const oak = look('wood', (x, y, z) => (noise(x * 4, y, z * 4) > 0.7 ? 0x59432c : 0x755a3b), { under: 0xa98b60, wear: 0.15 }), ash = (i: number) => look('wood', i % 3 ? 0xa88a5c : 0x5e1c20, { under: 0xc7ab7c, wear: 0.12 });
    for (const s of sides) m.box(oak, [s * 0.92, 0.6, 0], [0.09, 1.7, 0.09], [0, 0, 0], 0.01);
    for (const y of [0.32, 1.3]) for (const s of sides) m.box(oak, [0, y, s * 0.048], [1.94, 0.09, 0.05], [0, 0, 0], 0.007);
    m.box(oak, [0, 0.0, 0], [1.9, 0.07, 0.16], [0, 0, 0], 0.008);
    for (let i = 0; i < 6; i++) {
      const x = -0.7 + i * 0.28, top = x + 0.03 * w(i), lean = 0.012 * w(i, 3);
      m.rod(ash(i), [x, -0.04, 0], [top, 2.82, lean], 0.05, 0.034, 8);
      m.rod(steel, [top, 2.8, lean], [top, 2.95, lean], 0.044, 0.05, 8); m.rod(steel, [top, 2.94, lean], [top, 3.26 - 0.02 * i, lean], 0.05, 0.004, 6);
      if (i % 2) m.box(cotton, [top + 0.09, 2.66, lean], [0.2, 0.13, 0.012], [0, 0.2 * w(i), 0.12 * w(i)], 0.003);
    }
  }),
  /** The broom of the hall, 0.62 m wide. It leans as the kit's does: head at the origin, the end of its handle at 1.42 m and 0.42 m behind it (+z). */
  hallBroom: thing('stand', [0.635, 1.432, 0.468], (m) => {
    const stick = look('wood', (x, y, z) => blend(noise(x * 4, y, z * 4) > 0.4 ? 0xa07c4c : 0xb89160, 0x4f3a25, 0.5 * clamp(1 - Math.abs(y - 1.12) * 5) + 0.35 * clamp(1 - Math.abs(y - 0.78) * 6)), { rough: 0.45, under: 0xd8b98a, wear: 0.05 }), block = look('wood', (x, y, z) => (noise(x, y, z) > 0.4 ? 0x7a5733 : 0x8f6a42), { under: 0xc7a374, wear: (x, _y, z) => 0.5 * clamp((Math.abs(x) - 0.27) * 25) + 0.3 * clamp((-z - 0.02) * 40) });
    m.box(block, [0, 0.092, 0], [0.62, 0.036, 0.068], [0, 0, 0], 0.01); m.rod(stick, [0, 0.1, 0.0], [0, 1.42, 0.42], 0.03, 0.028, 10); m.ball(look('plastic', 0x9a2f28, { under: 0xc9a08a, wear: 0.3 }), [0, 1.415, 0.418], [0.032, 0.032, 0.032], [0, 0, 0], 8, 6);
    m.rod(steel, [0, 0.13, 0.009], [0, 0.2, 0.031], 0.036, 0.034, 10); for (const s of sides) m.tube(steel, [[s * 0.2, 0.112, 0.004], [s * 0.12, 0.17, 0.03], [s * 0.016, 0.33, 0.074]], 0.0065, 5, 6); for (const s of sides) m.disc(steel, [s * 0.2, 0.113, 0.004], 0.009, 7);
    // Bundles in three rows, bent where he pushes, and worn shorter at the end he leans on.
    const hair = (i: number) => look('bristle', (_x, y) => blend(0x3a2e22, i % 3 ? 0x9a7f55 : 0x6f5838, clamp(1 - y * 11)), { edge: 0 });
    for (let r = 0; r < 3; r++) for (let i = 0; i < 24; i++) {
      const x = -0.297 + (i + 0.5 * (r % 2)) * 0.0252, z = (r - 1) * 0.021, low = 0.002 + 0.012 * clamp((x - 0.15) * 5), lean = 0.018 + 0.008 * w(i * 5 + r), out = 0.011 * Math.sign(x) * clamp((Math.abs(x) - 0.2) * 9);
      m.rod(hair(i + r), [x, 0.08, z], [x + out + 0.004 * w(i * 3 + r), low, z + lean], 0.014, 0.024, 4);
    }
  }),
  /** A piece of a halter rope along z, 0.16 m. Put as many as the way needs, `size` = length / 0.155. */
  leadRope: thing('hand', [0.016, 0.016, 0.16], (m) => { m.sheet(cotton, 7, 6, (u, t) => { const a = u * Math.PI * 2, r = 0.0075 + 0.0008 * Math.cos(2 * a - t * 33); return [r * Math.cos(a), r * Math.sin(a), (t - 0.5) * 0.16]; }, 'u'); for (const s of sides) m.disc(cotton, [0, 0, s * 0.08], 0.0078, 7, [s * HALF, 0, 0]); }),
  /** What hangs from the hand that holds it: a loop, a knot, an end that has come undone. The hand is the origin. */
  leadEnd: thing('hand', [0.102, 0.624, 0.08], (m) => {
    m.tube(cotton, [[0.0, 0.03, -0.03], [0.02, -0.03, -0.01], [0.05, -0.18, 0.0], [0.015, -0.3, 0.01], [-0.035, -0.2, 0.01], [-0.02, -0.04, 0.012], [-0.005, 0.03, 0.015]], 0.016, 7, 26); m.tube(cotton, [[0.0, 0.03, 0.01], [0.002, -0.1, 0.025], [-0.015, -0.32, 0.03], [-0.005, -0.5, 0.02]], 0.016, 7, 14); m.ball(cotton, [-0.005, -0.51, 0.02], [0.034, 0.038, 0.034], [0.3, 0, 0], 8, 6);
    for (let i = 0; i < 7; i++) { const a = i * 0.9; m.rod(look('cloth', i % 2 ? 0xc9bb95 : 0x8a3a30, { edge: 0 }), [-0.005 + 0.007 * Math.cos(a), -0.52, 0.02 + 0.007 * Math.sin(a)], [-0.005 + 0.022 * Math.cos(a), -0.585 - 0.01 * w(i), 0.02 + 0.022 * Math.sin(a)], 0.006, 0.003, 4); }
  }),
  /** The snap that hooks into the ring under her chin. The ring is the origin; the rope goes away towards +z. */
  leadSnap: thing('hand', [0.039, 0.024, 0.117], (m) => {
    ring(m, brass, [0, 0, 0], 0.017, 0.005, [HALF, 0, 0], 14, 5); m.tube(brass, [[0, -0.004, 0.036], [0, -0.008, 0.024], [0, -0.006, 0.014], [0, 0.001, 0.0115], [0, 0.008, 0.016], [0, 0.009, 0.03], [0, 0.002, 0.048]], 0.005, 5, 18); m.rod(brass, [0, 0.001, 0.045], [0, 0, 0.066], 0.011, 0.014, 8); m.rod(cotton, [0, 0, 0.062], [0, 0, 0.098], 0.024, 0.02, 8);
  }),
  /** A rider's boot of this army, its shaft sunk to one side, mud up to the ankle. Stands on its sole, toe towards -z. */
  riderBoot: thing('hand', [0.143, 0.36, 0.313], (m) => {
    const hide = look('leather', (x, y, z) => blend(noise(x * 2, y * 2, z * 2) > 0.55 ? 0x4a3020 : 0x5f4029, 0x8b7a5e, 0.75 * clamp(1 - y * 11 + 0.5 * noise(x * 3, 0, z * 3))), { rough: 0.5, under: 0x9c7a54, wear: (x, y, z) => 0.5 * clamp(1 - Math.hypot(x, y - 0.05, z + 0.17) / 0.06) + 0.3 * clamp(1 - Math.hypot(x - 0.04, y - 0.2, z - 0.02) / 0.05) }), inner = look('leather', 0x8a6e4c, { edge: 0 }), sole = look('leather', 0x2b211a, { under: 0x7a6a52, wear: 0.4 });
    // From the toe backwards and up through the ankle: rings along a bent line.
    const line: [number, number, number, number, number][] = [[-0.185, 0.03, 0.01, 0.01, 0], [-0.178, 0.036, 0.03, 0.022, 0], [-0.15, 0.044, 0.046, 0.032, 0], [-0.1, 0.055, 0.05, 0.042, 0.1], [-0.04, 0.074, 0.044, 0.056, 0.4], [0.02, 0.1, 0.043, 0.068, 0.9], [0.042, 0.15, 0.045, 0.058, 1.4], [0.046, 0.215, 0.054, 0.06, HALF], [0.05, 0.29, 0.06, 0.062, 1.64], [0.062, 0.345, 0.062, 0.06, 1.72]];
    const at = (u: number, t: number, k = 1): Vec3 => { const q = t * (line.length - 1), i = Math.min(line.length - 2, Math.floor(q)), f = q - i, [z, y, a, b, lean] = line[i].map((v, j) => mix(v, line[i + 1][j], f)), ang = -u * Math.PI * 2, r = b * Math.sin(ang) * k, sag = 0.02 * clamp((y - 0.2) * 7); return [a * Math.cos(ang) * k + sag + 0.0035 * Math.sin(y * 95) * clamp((y - 0.1) * 12) * clamp((0.24 - y) * 12), Math.max(0.018, y + r * Math.cos(lean)), z - r * Math.sin(lean)]; };
    m.sheet(hide, 16, 18, (u, t) => at(1 - u, t), 'u'); m.sheet(inner, 14, 3, (u, t) => at(u, 0.78 + 0.22 * t, 0.93), 'u');
    m.at([0, 0.012, 0], [HALF, 0, 0], () => m.board(sole, [[-0.03, -0.075], [0.03, -0.075], [0.034, -0.02], [0.03, 0.04], [0.045, 0.1], [0.036, 0.165], [0.012, 0.192], [-0.012, 0.192], [-0.036, 0.165], [-0.045, 0.1], [-0.03, 0.04], [-0.034, -0.02]].map(([x, y]): P2 => [x, -y]).reverse(), 0.012, { round: 0.002 })); m.box(sole, [0, 0.009, 0.045], [0.064, 0.018, 0.062], [0, 0, 0], 0.004);
    strap(m, look('leather', 0x3c281b, { under: 0x9c7a54, wear: 0.3 }), 14, (t) => { const a = t * Math.PI * 2; return [0.053 * Math.cos(a), 0.118 + 0.02 * Math.sin(a), 0.026 + 0.066 * Math.sin(a)]; }, () => [0, 0.018, 0.004], [1, 0, 0], 0.004); m.box(brass, [0.055, 0.12, 0.02], [0.006, 0.024, 0.02], [0, 0, 0], 0.002);
    for (const s of sides) m.box(inner, [0.02 + s * 0.064, 0.335, 0.06], [0.004, 0.05, 0.018], [0, 0, s * -0.1], 0.0015);
  }),
  /** The goal of a school team, 5.2 m between the posts, 2.18 m under the bar, a net that nobody has mended. Middle of the line is the origin; the net is behind it (+z). */
  fieldGoal: thing('stand', [5.4, 2.369, 1.758], (m) => {
    const white = look('lacquer', (x, y, z) => blend(noise(x, y, z) > 0.8 ? 0xb3afa2 : 0xd9d7cd, 0x6b7a4c, 0.45 * clamp(1 - y * 7)), { under: 0x7f6a55, wear: (x, y) => 0.5 * clamp(1 - Math.abs(y - 1.15) * 4) * clamp((Math.abs(x) - 2.4) * 9) + 0.04 }), net = look('cloth', (x, y, z) => (noise(x * 2, y * 2, z * 2) > 0.4 ? 0xa9ab9a : 0xc6c7b8), { edge: 0 });
    for (const s of sides) { m.rod(white, [s * 2.65, -0.06, 0], [s * 2.65, 2.28, 0], 0.1, 0.1, 12); m.tube(white, [[s * 2.65, 2.24, 0.02], [s * 2.65, 2.27, 0.55], [s * 2.65, 2.0, 0.8], [s * 2.65, 0.4, 1.6], [s * 2.65, 0.03, 1.68]], 0.042, 7, 14); m.rod(white, [s * 2.65, 0.03, 0.02], [s * 2.65, 0.03, 1.68], 0.042, 0.042, 7); m.box(steel, [s * 2.65, 0.05, 1.2], [0.03, 0.05, 0.03], [0, 0, 0], 0.004); }
    m.rod(white, [-2.7, 2.24, 0], [2.7, 2.24, 0], 0.1, 0.1, 12); m.rod(white, [-2.65, 0.03, 1.68], [2.65, 0.03, 1.68], 0.042, 0.042, 7);
    // The net: from the bar back and down. It sags between the lines, and low on the right there is a hole that a horse has made.
    const at = (x: number, t: number): Vec3 => { const hang = 0.07 * Math.sin(x * 2.6 + 1) + 0.03 * Math.sin(x * 7), y = t < 0.25 ? mix(2.22, 2.08, t * 4) - 0.1 * Math.sin(t * 4 * Math.PI) : mix(2.08, 0.03, (t - 0.25) / 0.75), z = t < 0.25 ? 0.72 * t * 4 : mix(0.72, 1.66, (t - 0.25) / 0.75) + (0.12 + hang) * Math.sin(((t - 0.25) / 0.75) * Math.PI); return [x, y, z]; };
    const hole = (x: number, t: number) => Math.hypot((x - 1.45) / 0.42, (t - 0.8) / 0.12) < 1, line3 = (a: Vec3, b: Vec3) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; m.sheet(net, 3, 1, (u, t) => { const g = -u * Math.PI * 2, c = 0.0035 * Math.cos(g), s = 0.0035 * Math.sin(g); return Math.abs(dx) > Math.abs(dy) + Math.abs(dz) ? [a[0] + dx * t, a[1] + dy * t + c, a[2] + dz * t + s] : [a[0] + dx * t + c, a[1] + dy * t, a[2] + dz * t - s]; }, 'u'); };
    const X = 21, T = 12; for (let i = 0; i <= X; i++) for (let k = 0; k < T; k++) { const x = -2.6 + (5.2 * i) / X; if (!hole(x, (k + 0.5) / T)) line3(at(x, k / T), at(x, (k + 1) / T)); }
    for (let k = 1; k < T; k++) for (let i = 0; i < 7; i++) { const a = -2.6 + (5.2 * i) / 7, b = -2.6 + (5.2 * (i + 1)) / 7; if (!hole((a + b) / 2, k / T)) line3(at(a, k / T), at(b, k / T)); }
    for (let i = 0; i < 9; i++) ring(m, look('plastic', 0xb5402f, { edge: 0 }), [-2.4 + i * 0.6, 2.24, 0], 0.054, 0.008, [0, HALF, 0], 8, 3);
  }),
  /** The ball that nobody has shot at it: leather in panels, 0.22 m, grass on it. Its middle is the origin. */
  fieldBall: thing('hand', [0.22, 0.22, 0.219], (m) => {
    // Twelve dark patches where the corners of a twenty-sided body are.
    const g = 1.618, spots: Vec3[] = []; for (const a of sides) for (const b of sides) spots.push([0, a, b * g], [a, b * g, 0], [b * g, 0, a]);
    m.ball(look('leather', (x, y, z) => { const r = Math.hypot(x, y, z) || 1, near1 = Math.max(...spots.map((s) => (x * s[0] + y * s[1] + z * s[2]) / r / 1.902)); return near1 > 0.93 ? 0x2a2b2d : near1 > 0.915 ? 0x5d5a50 : noise(x * 4, y * 4, z * 4) > 0.7 ? 0x9a9c78 : 0xd3cfc0; }, { rough: 0.5, under: 0xa59a80, wear: 0.06 }), [0, 0, 0], [0.22, 0.22, 0.22], [0, 0, 0], 30, 20);
  }),
  /** Two slats and three rags round a leg, 0.62 m along z. The leg goes through the middle; the origin is under it. */
  legSplint: thing('hand', [0.2, 0.164, 0.616], (m) => {
    const slat = look('wood', (x, y, z) => (noise(x * 2, y, z) > 0.4 ? 0x8a6a42 : 0xa88659), { under: 0xd1b182, wear: 0.15 }), rag = look('cloth', (x, y, z) => (noise(x, y * 2, z * 2) > 0.85 ? 0x8f4438 : noise(x, y, z) > 0.2 ? 0xcac2ab : 0xb4ab92), { edge: 0 });
    for (const s of sides) m.box(slat, [s * 0.088, 0.08, 0.008 * s], [0.012, 0.06, 0.6], [0, 0.02 * s, 0], 0.003);
    for (const [i, z] of [-0.22, 0.01, 0.23].entries()) { strap(m, rag, 18, (t) => { const a = t * Math.PI * 2; return [(0.097 + 0.003 * Math.sin(a * 5)) * Math.cos(a), 0.08 + 0.076 * Math.sin(a), z + 0.008 * Math.sin(a * 2 + i)]; }, () => [0, 0, 0.05], [0, 1, 0], 0.004); m.ball(rag, [0.03 - 0.03 * i, 0.156, z], [0.034, 0.022, 0.03], [0, 0.4, 0], 7, 5); for (const s of sides) strap(m, rag, 3, (t) => [0.03 - 0.03 * i + s * (0.01 + 0.055 * t), 0.156 - 0.018 * t * t, z + 0.02 * t], () => [0.003, 0, 0.018], [0, 1, 0], 0.002); }
  }),
  /** The war banner after the dryer: as long as a child is tall. The top edge is the origin, it hangs; `pitch` 1.5 lays it down. */
  oldBanner: thing('hand', [0.62, 1.347, 0.079], banner(false)),
  /** The half that is left when two have pulled. */
  oldBannerHalf: thing('hand', [0.569, 1.167, 0.079], banner(true)),
  /** What he sews with: three reels, scissors, a cushion with needles, a thread that leads nowhere. On a table, 0.42 m. */
  sewingKit: thing('stand', [0.452, 0.064, 0.26], (m) => {
    const wood = look('wood', 0x9a7a4c, { under: 0xcfb083, wear: 0.3 });
    m.sheet(look('cloth', (x, _y, z) => (Math.sin(x * 260) > 0.75 || Math.sin(z * 260) > 0.75 ? 0x8f958e : 0xbab7a6), { edge: 0 }), 12, 8, (u, t) => [(u - 0.5) * 0.44 + 0.006 * Math.sin(t * 9), 0.0015 + 0.0012 * Math.sin(u * 13 + t * 5), (0.5 - t) * 0.25 + 0.005 * Math.sin(u * 11)]);
    for (const [i, [x, z, c]] of ([[-0.17, 0.02, 0x8b2f28], [-0.1, -0.05, 0xb5925c], [-0.09, 0.05, 0x2f2c2a]] as const).entries()) { const lies = i === 1; m.at([x, lies ? 0.018 : 0, z], lies ? [HALF, 0, 0.4] : [0, 0, 0], () => { m.turn(wood, [0, 0, 0], [[0.018, 0], [0.018, 0.005], [0.008, 0.009], [0.008, 0.041], [0.018, 0.045], [0.018, 0.05], [0.004, 0.05]], 12); m.disc(wood, [0, 0.0005, 0], 0.018, 10, [Math.PI, 0, 0]); m.turn(look('cloth', (_x, y) => (Math.sin(y * 2600) > 0 ? c : blend(c, 0, 0.35)), { edge: 0 }), [0, 0, 0], [[0.009, 0.0085], [0.0155 - 0.002 * i, 0.011], [0.0155 - 0.002 * i, 0.039], [0.009, 0.0415]], 12); }); }
    // Tailor's scissors, open a little.
    for (const s of sides) m.at([0.08, 0.006 + 0.004 * (s + 1) / 2, 0.0], [0, 0.25 + s * 0.16, 0], () => { m.at([0, 0, 0], [-HALF, 0, 0], () => m.board(steel, s > 0 ? [[-0.004, -0.01], [0.011, -0.006], [0.002, 0.125], [-0.003, 0.125]] : [[-0.011, -0.006], [0.004, -0.01], [0.003, 0.125], [-0.002, 0.125]], 0.003, { round: 0.0006 })); m.tube(look('lacquer', 0x26282b, { under: 0xa9adaf, underMetal: 1, wear: 0.3 }), [[0, 0, 0.006], [s * -0.012, 0, 0.034], [s * -0.03, 0, 0.055], [s * -0.034, 0, 0.082], [s * -0.016, 0, 0.098], [s * -0.004, 0, 0.082], [s * -0.008, 0, 0.05]], 0.007, 5, 14); }); m.turn(brass, [0.08, 0.011, 0.0], [[0.005, 0], [0.004, 0.003], [0, 0.0035]], 7);
    m.ball(look('cloth', (x, y, z) => (Math.abs(Math.sin(Math.atan2(z, x - 0.19) * 3)) < 0.12 && y > 0.008 ? 0x5f221d : 0x9a3a30), { edge: 0 }), [0.19, 0.02, -0.03], [0.066, 0.042, 0.066], [0, 0, 0], 14, 8); for (let i = 0; i < 6; i++) { const a = i * 1.1; m.rod(steel, [0.19 + 0.014 * Math.cos(a), 0.034, -0.03 + 0.014 * Math.sin(a)], [0.19 + 0.028 * Math.cos(a), 0.062 + 0.006 * w(i), -0.03 + 0.028 * Math.sin(a)], 0.0016, 0.0012, 4); }
    m.tube(look('cloth', 0xb5925c, { edge: 0 }), [[-0.085, 0.006, -0.055], [-0.03, 0.002, -0.08], [0.03, 0.002, -0.07], [0.02, 0.002, -0.1], [0.1, 0.002, -0.09], [0.16, 0.002, -0.1]], 0.002, 3, 20);
  }),
  /** A signal lantern, its slats shut. Foot is the origin, its window looks towards -z. */
  shutterLamp: thing('stand', [0.219, 0.411, 0.19], lamp(false)),
  /** The same with the slats turned: light. */
  shutterLampOpen: thing('stand', [0.219, 0.411, 0.19], lamp(true)),
};
