import * as T from 'three/webgpu';
import { Part } from '../kit.ts';
import { surface, surfaceNoise } from '../../render/api.ts';
import { tsl, type Node } from '../../render/tsl.ts';
import type { Kind } from '../../../../content/missions/04-new-year/camp.ts';
import type { Vec3 } from '../../../shared/types.ts';

// What the camp is made of. Local metres, foot at the origin, front towards -z. Few colours: wood, iron, dirty linen, and
// the one dark red of the king's household.
const plank = 0x4a3524, dark = 0x2e2219, raw = 0x6b5036, iron = 0x26272a, linen = 0x7d6e55, wine = 0x3f1116, rope = 0x6d5a3c, hay = 0x8a7038, ash = 0x3a3633, hide = 0x4b3526, tin = 0x74777a;
const sides = [-1, 1];
/** A steady wobble, so that nothing made by hand is straight. */
const w = (i: number, k = 1) => Math.sin(i * 12.9898 * k + 4.1) * 0.5 + Math.sin(i * 4.1 * k) * 0.5;

type Draw = (p: Part) => void;
const hang = (p: Part, color: number, a: Vec3, b: Vec3, drop: number, sag: number, seed: number) => {
  // Cloth between two points, in strips that follow its folds.
  const n = 9;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, s = 4 * t * (1 - t) * sag, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t - s, z = a[2] + (b[2] - a[2]) * t, wide = Math.hypot(b[0] - a[0], b[2] - a[2]) / n;
    const long = drop * (1 + 0.1 * w(i + seed)), turn = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
    p.box(color, [x, y - long / 2, z], [wide * 1.12, long, 0.022], [0.05 * w(i + seed, 2), turn + 0.42 * Math.sin(i * 1.7 + seed), 0.02 * w(i)]);
  }
};
export const looks: Record<Exclude<Kind, 'box'>, Draw[]> = {
  hurdle: [0, 1, 2].map((v) => (p: Part) => {
    for (let i = 0; i < 7; i++) p.rod(i % 2 ? plank : dark, [i * 0.48 - 1.44, -0.2, 0], [i * 0.48 - 1.44 + 0.05 * w(i + v), 1.12 + 0.18 * w(i * 3 + v), 0.05 * w(i + v)], 0.075);
    for (let r = 0; r < 9; r++) if ((r + v * 5) % 11 !== 3) for (let i = 0; i < 6; i++) p.rod([raw, plank, hide][(r + i) % 3], [i * 0.48 - 1.46, 0.12 + r * 0.108 + 0.02 * w(r * i), i % 2 === r % 2 ? 0.055 : -0.055], [i * 0.48 - 0.94, 0.13 + r * 0.108, i % 2 === r % 2 ? -0.055 : 0.055], 0.044);
    if (v === 1) hang(p, wine, [-1.2, 1.1, -0.08], [0.7, 1.06, -0.08], 0.72, 0.06, 3);
    if (v === 2) { p.egg(hay, [0.8, 0.12, 0.35], [0.9, 0.35, 0.6]); p.rod(rope, [-1.4, 1, 0.1], [1.3, 0.9, 0.1], 0.03); }
  }),
  stakes: [0, 1].map((v) => (p: Part) => {
    p.rod(dark, [-1.5, 0.42, 0.1], [1.5, 0.46, 0.1], 0.15);
    for (let i = 0; i < 9; i++) { const x = i * 0.36 - 1.44, top = 1.35 + 0.14 * w(i + v); p.rod(i % 3 ? raw : plank, [x, -0.1, 0.62], [x + 0.06 * w(i), top, -0.62], 0.11); p.rod(0x9b8059, [x + 0.055 * w(i), top - 0.1, -0.56], [x + 0.06 * w(i), top + 0.14, -0.74], 0.045); }
    if (v) p.rod(rope, [-1.3, 0.56, 0.05], [1.3, 0.6, 0.05], 0.07);
  }),
  wagon: [(p) => {
    // Turned on its side, bed towards the ring.
    for (let i = 0; i < 6; i++) p.box(i % 2 ? plank : dark, [0, 0.16 + i * 0.27, 0.02 * w(i)], [4.1 + 0.12 * w(i), 0.25, 0.055]);
    for (const x of [-1.8, -0.6, 0.6, 1.8]) p.box(dark, [x, 0.84, 0.09], [0.1, 1.66, 0.1]);
    for (const x of [-1.25, 1.25]) for (const y of [0.24, 1.5]) { p.ring(hide, [x, y, 0.52], 1.12, 1.12); p.rod(dark, [x, y, 0.36], [x, y, 0.72], 0.2); for (let k = 0; k < 8; k++) p.rod(plank, [x, y, 0.52], [x + 0.52 * Math.cos(k * 0.785), y + 0.52 * Math.sin(k * 0.785), 0.52], 0.05); }
    p.rod(plank, [1.9, 0.5, 0.3], [3.4, 0.05, 0.9], 0.11);
    p.egg(linen, [-1.2, 0.18, -0.5], [0.8, 0.42, 0.6]); p.egg(hide, [-0.4, 0.15, -0.46], [0.6, 0.34, 0.5]);
  }],
  bales: [(p) => {
    for (const [x, y, z, t] of [[-1.05, 0.24, 0, 0], [0.05, 0.24, 0.04, 0.05], [1.1, 0.24, -0.03, -0.08], [-0.5, 0.71, 0.02, 0.1], [0.62, 0.7, 0, -0.06]]) { p.box(hay, [x, y, z], [1.02, 0.46, 0.5], [0, t, 0.02], 0.05); for (const s of sides) p.box(rope, [x + s * 0.26, y, z], [0.03, 0.475, 0.515], [0, t, 0.02]); }
    for (let i = 0; i < 40; i++) p.rod(i % 2 ? hay : 0x6e5a2e, [w(i) * 1.7, 0.02 + (i % 4) * 0.25, w(i, 3) * 0.34], [w(i) * 1.7 + 0.2 * w(i, 5), 0.03 + (i % 4) * 0.25, w(i, 3) * 0.4 + 0.12], 0.014);
  }],
  crowdFence: [(p) => {
    for (const y of [0.18, 1.06]) p.rod(tin, [-1.26, y, 0], [1.26, y, 0], 0.045);
    for (const s of sides) { p.rod(tin, [s * 1.26, 0, 0], [s * 1.26, 1.06, 0], 0.045); p.rod(tin, [s * 0.9, 0.02, -0.3], [s * 0.9, 0.02, 0.3], 0.04); }
    for (let i = 0; i < 15; i++) p.rod(tin, [i * 0.165 - 1.155, 0.18, 0], [i * 0.165 - 1.155, 1.06, 0], 0.018);
    hang(p, linen, [-0.9, 1.08, -0.05], [0.3, 1.06, -0.05], 0.66, 0.03, 8);
  }],
  bench: [(p) => {
    for (const z of [-0.12, 0.12]) p.box(tin, [0, 0.46, z], [3.3, 0.04, 0.2]);
    for (const z of [0.3, 0.32]) p.box(tin, [0, z === 0.3 ? 0.72 : 0.92, 0.3], [3.3, 0.14, 0.035]);
    for (const x of [-1.4, 0, 1.4]) { p.rod(iron, [x, 0, -0.18], [x, 0.44, -0.12], 0.05); p.rod(iron, [x, 0, 0.32], [x, 0.98, 0.3], 0.05); }
    p.egg(wine, [-0.8, 0.55, 0], [0.7, 0.16, 0.42]); p.egg(linen, [0.9, 0.53, 0.02], [0.5, 0.12, 0.4]);
  }],
  tent: [0, 1, 2].map((v) => (p: Part) => {
    // A soldier's wedge or a captain's bell, patched, sooty at the top, one flap open.
    const cloth = [linen, 0x6a5d48, wine][v];
    if (v < 2) {
      const h = 2.35, half = 1.75, long = 2.1;
      for (const s of sides) for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) {
        const t = (j + 0.5) / 4, z = (i + 0.5) * (long * 2 / 8) - long, sag = 0.12 * Math.sin(t * 3.14) + 0.03 * w(i + j * 3 + v);
        p.box((i * 5 + j) % 13 === 4 ? 0x8d7c5d : cloth, [s * (half * (1 - t) - sag), h * t, z], [0.035, (Math.hypot(h, half) / 4) * 1.08, (long * 2 / 8) * 1.06], [0, 0, s * Math.atan2(half, h)]);
      }
      p.rod(dark, [0, h, -long - 0.25], [0, h, long + 0.25], 0.09);
      for (const s of sides) p.rod(dark, [0, 0, s * long], [0, h + 0.2, s * long], 0.1);
      for (const s of sides) for (const z of [-long, 0, long]) p.rod(rope, [s * half * 0.8, 0.5, z], [s * (half + 0.9), 0, z * 1.15], 0.022);
      for (const s of sides) p.box(cloth, [s * 0.78, 0.85, long + 0.02], [0.75, 1.7, 0.03], [0, s * 0.35, -s * 0.36]);
    } else {
      const r = 2.3;
      for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; if (i === 12) continue; p.box(i % 4 === 1 ? 0x5a1a1e : cloth, [Math.cos(a) * r, 0.85, Math.sin(a) * r], [0.94, 1.7, 0.035], [0, -a + Math.PI / 2, 0]); }
      for (let i = 0; i < 16; i++) for (let j = 0; j < 3; j++) { const a = (i / 16) * 6.283, t = (j + 0.5) / 3; p.box(i % 4 === 1 ? 0x5a1a1e : cloth, [Math.cos(a) * r * (1 - t) * 1.03, 1.66 + 1.7 * t - 0.12 * Math.sin(t * 3.1), Math.sin(a) * r * (1 - t) * 1.03], [(1 - t) * 1.0 + 0.1, 1.02, 0.03], [Math.atan2(r, 1.7), -a + Math.PI / 2, 0]); }
      p.rod(dark, [0, 0, 0], [0, 3.75, 0], 0.12);
    }
  }),
  lean: [(p) => {
    for (const s of sides) { p.rod(plank, [s * 1.7, 0, -1], [s * 1.7, 2.1, -1], 0.1); p.rod(plank, [s * 1.7, 0, 1.1], [s * 1.7, 1.1, 1.1], 0.1); }
    for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { const t = (j + 0.5) / 4; p.box(i % 5 === 2 ? 0x8d7c5d : 0x66583f, [i * 0.46 - 1.61, 2.08 - t - 0.1 * Math.sin(t * 3.1), -1.05 + 2.2 * t], [0.49, 0.03, 0.64], [-0.43, 0, 0.03 * w(i + j)]); }
    p.box(plank, [0, 0.66, -0.2], [2.4, 0.06, 0.7]); for (const s of sides) p.box(dark, [s * 1, 0.32, -0.2], [0.09, 0.64, 0.6]);
    for (let i = 0; i < 6; i++) p.rod(i % 2 ? iron : tin, [i * 0.33 - 0.9, 0.7, -0.2], [i * 0.33 - 0.9, 0.78 + 0.16 * (i % 3), -0.2], 0.16);
    p.egg(hide, [0.9, 0.2, 0.5], [1.1, 0.42, 0.7]);
  }],
  brazier: [(p) => {
    for (let i = 0; i < 3; i++) { const a = i * 2.094; p.rod(iron, [0.38 * Math.cos(a), 0, 0.38 * Math.sin(a)], [0.2 * Math.cos(a), 0.86, 0.2 * Math.sin(a)], 0.045); }
    for (const [y, r] of [[0.72, 0.3], [0.86, 0.37], [1, 0.42]]) p.ring(iron, [0, y, 0], r * 2, r * 2, [1.571, 0, 0]);
    for (let i = 0; i < 10; i++) { const a = i * 0.628; p.rod(iron, [0.27 * Math.cos(a), 0.7, 0.27 * Math.sin(a)], [0.42 * Math.cos(a), 1.04, 0.42 * Math.sin(a)], 0.028); }
    p.egg(0x1a1512, [0, 0.84, 0], [0.66, 0.24, 0.66]);
    for (let i = 0; i < 9; i++) p.fragment(i % 2 ? 0x1c1613 : 0x2d1c12, [0.2 * w(i), 0.92, 0.2 * w(i, 3)], [0.17, 0.12, 0.2], [i, i * 2, 0]);
    for (let i = 0; i < 6; i++) p.egg(0xff5a14, [0.19 * w(i, 7), 0.93, 0.19 * w(i, 5)], [0.12, 0.05, 0.12], undefined, 70);
  }],
  campfire: [(p) => {
    for (let i = 0; i < 9; i++) p.fragment(ash, [0.62 * Math.cos(i * 0.7), 0.05, 0.62 * Math.sin(i * 0.7)], [0.26, 0.2, 0.24], [i, i, i]);
    p.egg(0x15110f, [0, 0.01, 0], [1.1, 0.07, 1.1]);
    for (let i = 0; i < 6; i++) p.rod(0x231711, [0.55 * Math.cos(i * 1.05), 0.05, 0.55 * Math.sin(i * 1.05)], [-0.08 * Math.cos(i), 0.34, 0.08 * Math.sin(i)], 0.1);
    for (let i = 0; i < 5; i++) p.egg(0xff5a14, [0.2 * w(i, 7), 0.07, 0.2 * w(i, 5)], [0.18, 0.05, 0.15], undefined, 60);
    for (const s of sides) p.rod(dark, [s * 0.95, 0, 0], [s * 0.9, 1.15, 0], 0.05); p.rod(iron, [-1, 1.13, 0], [1, 1.13, 0], 0.035); p.egg(iron, [0.1, 0.8, 0], [0.42, 0.36, 0.42]);
    for (const [x, z, t] of [[-1.5, 0.6, 0.4], [1.3, 1.1, 2]]) p.rod(plank, [x - 0.6 * Math.cos(t), 0.16, z - 0.6 * Math.sin(t)], [x + 0.6 * Math.cos(t), 0.16, z + 0.6 * Math.sin(t)], 0.32);
  }],
  banner: [0, 1].map((v) => (p: Part) => {
    p.rod(plank, [0, -0.3, 0], [0, 5.3, 0], 0.09); p.rod(plank, [-0.72, 4.95, 0], [0.72, 5, 0], 0.05);
    for (let i = 0; i < 7; i++) for (let j = 0; j < 6; j++) { const long = 0.5 * (j < 5 || (i * 7 + v) % 3 ? 1 : 0.4); p.box(v ? (j === 2 ? 0x6b1f22 : wine) : i > 2 && i < 5 ? 0x8a7146 : 0x32251d, [i * 0.2 - 0.6, 4.72 - j * 0.47, 0.05 * Math.sin(i * 1.3 + j * 0.6)], [0.21, long, 0.016], [0.1 * Math.sin(j + i), 0.3 * Math.cos(i * 1.3 + j * 0.6), 0]); }
  }),
  rack: [(p) => {
    for (const s of sides) { p.rod(plank, [s * 1.3, 0, 0.25], [s * 1.3, 1.24, 0], 0.09); p.rod(plank, [s * 1.3, 0, -0.25], [s * 1.3, 1.24, 0], 0.09); }
    for (const y of [0.5, 1.2]) p.rod(plank, [-1.45, y, 0], [1.45, y, 0], 0.08);
    for (let i = 0; i < 8; i++) { const x = i * 0.33 - 1.15, lean = 0.12 * w(i); p.rod(raw, [x, 0.02, 0.24], [x + lean, 2.6 + 0.2 * w(i, 2), -0.2], 0.036); p.box(tin, [x + lean * 1.05, 2.72 + 0.2 * w(i, 2), -0.225], [0.07, 0.3, 0.018]); }
    for (const x of [-0.8, 0.45]) { p.egg(x < 0 ? wine : 0x4a3d2c, [x, 0.45, -0.3], [0.62, 0.78, 0.1], [-0.2, 0, 0]); p.egg(iron, [x, 0.46, -0.36], [0.16, 0.16, 0.09]); }
  }],
  pen: [(p) => {
    for (const s of sides) {
      for (let i = 0; i < 12; i++) p.rod(i % 3 ? raw : plank, [i * 0.47 - 2.6, -0.1, s * 2.2], [i * 0.47 - 2.6 + 0.05 * w(i), 2.5 + 0.18 * w(i, 3), s * 2.2], 0.085);
      for (const y of [0.55, 1.5, 2.25]) p.rod(dark, [-2.7, y, s * 2.26], [2.7, y + 0.05, s * 2.26], 0.075);
      for (let i = 0; i < 9; i++) if (i < 3 || i > 5) p.rod(raw, [s * 2.65, -0.1, i * 0.5 - 2], [s * 2.65, 2.4 + 0.1 * w(i), i * 0.5 - 2], 0.08);
      p.rod(dark, [s * 2.7, 2.2, -2.2], [s * 2.7, 2.2, 2.2], 0.08);
    }
    for (let i = 0; i < 6; i++) p.rod(plank, [i * 0.95 - 2.4, 2.42, -2.3], [i * 0.95 - 2.4, 2.42, 2.3], 0.07);
    hang(p, linen, [-2.6, 2.44, -1.2], [0.4, 2.44, -1.2], 0.9, 0.05, 2);
  }],
  barrels: [(p) => {
    for (const [x, z, y, lie] of [[-0.3, 0.1, 0.44, 0], [0.42, -0.24, 0.44, 0], [0.24, 0.62, 0.3, 1]]) {
      const at: Vec3 = [x, y, z], turn: Vec3 = lie ? [1.571, 0.4, 0] : [0, x, 0];
      p.egg(plank, at, [0.66, 1.0, 0.66], turn);
      if (!lie) { for (const k of [-0.26, 0, 0.26]) p.ring(iron, [x, y + k, z], 0.67 - Math.abs(k) * 0.16, 0.67 - Math.abs(k) * 0.16, [1.571, 0, 0]); p.rod(dark, [x, y + 0.4, z], [x, y + 0.45, z], 0.5); }
    }
  }],
  drums: [(p) => {
    for (let i = 0; i < 7; i++) p.box(i % 2 ? plank : dark, [i * 0.44 - 1.32, 0.5, 0], [0.42, 0.08, 1.6]);
    for (const s of sides) for (const z of [-0.6, 0.6]) p.rod(dark, [s * 1.3, 0, z], [s * 1.3, 0.48, z], 0.14);
    for (const x of [-0.85, 0.75]) { p.rod(hide, [x, 0.56, 0], [x, 1.42, 0], 1.02); p.rod(0x9c8767, [x, 1.42, 0], [x, 1.46, 0], 0.98); p.ring(rope, [x, 1.38, 0], 1.05, 1.05, [1.571, 0, 0]); for (let i = 0; i < 9; i++) p.rod(rope, [x + 0.52 * Math.cos(i * 0.7), 0.62, 0.52 * Math.sin(i * 0.7)], [x + 0.52 * Math.cos(i * 0.7 + 0.35), 1.36, 0.52 * Math.sin(i * 0.7 + 0.35)], 0.02); }
  }],
  gatepost: [(p) => {
    p.rod(dark, [0, -0.3, 0], [0, 3.5, 0], 0.26); for (const y of [0.5, 2.6]) p.rod(rope, [0, y, 0], [0, y + 0.18, 0], 0.31);
    for (const [i, a] of [[0, 0.3], [1, 2.2], [2, 4.4]]) p.rod(raw, [0, 3.3, 0], [0.22 * Math.cos(a), 4.1 + i * 0.13, 0.22 * Math.sin(a)], 0.05); p.box(plank, [0, 3.24, 0], [0.95, 0.09, 0.09], [0, 0, 0.05]); hang(p, wine, [-0.32, 3.2, -0.16], [0.32, 3.2, -0.16], 1.5, 0.04, 5);
  }],
  crates: [(p) => {
    for (const y of [0.3, 0.9]) { p.box(raw, [0.03 * y, y, 0], [1.04, 0.56, 1], [0, y * 0.16, 0]); for (const s of sides) for (const k of [-0.2, 0.2]) p.box(plank, [0.03 * y, y + k, s * 0.51], [1.08, 0.1, 0.03], [0, y * 0.16, 0]); }
    for (let i = 0; i < 7; i++) { const x = i * 0.13 - 0.4; p.rod(i % 2 ? wine : 0x6d5a3c, [x, 1.18, 0.1 * w(i)], [x, 1.55, 0.1 * w(i)], 0.085); p.rod(raw, [x + 0.05, 0.9, 0.1 * w(i)], [x + 0.05, 1.8, 0.1 * w(i)], 0.014); }
  }],
  // A cart that went over with everything on it. Something to put between yourself and a horse.
  wreck: [(p) => {
    for (let i = 0; i < 6; i++) if (i !== 2) p.box(i % 2 ? plank : dark, [0.1 * w(i), 0.34 + i * 0.13, i * 0.24 - 0.6], [2.5 + 0.3 * w(i, 3), 0.06, 0.23], [0.5, 0.03 * w(i), 0.09]);
    for (const [x, y, z, t] of [[-0.9, 0.52, 0.75, 0.3], [1.4, 0.1, -0.9, 1.45]]) { p.ring(hide, [x, y, z], 1.1, 1.1, [t, 0.2, 0]); for (let k = 0; k < 7; k++) p.rod(plank, [x, y, z], [x + 0.5 * Math.cos(k * 0.9), y + 0.5 * Math.sin(k * 0.9) * Math.cos(t), z + 0.5 * Math.sin(k * 0.9) * Math.sin(t)], 0.05); }
    p.rod(plank, [1.1, 0.5, 0], [2.7, 0.06, 0.5], 0.1); p.rod(raw, [-1.2, 0.2, -0.5], [-1.5, 1.5, -0.3], 0.08);
    for (let i = 0; i < 12; i++) p.box(i % 2 ? plank : raw, [w(i) * 1.9, 0.03, w(i, 3) * 1.4], [0.5 + 0.3 * w(i, 5), 0.03, 0.09], [0, i, 0.05]);
  }],
  lances: [(p) => {
    for (let i = 0; i < 7; i++) { const a = i * 1.7, x = w(i) * 1.6, z = w(i, 3) * 1.4, l = 0.5 + 0.6 * Math.abs(w(i, 5)); p.rod(i % 3 ? raw : wine, [x - Math.cos(a) * l, 0.05, z - Math.sin(a) * l], [x + Math.cos(a) * l, 0.05 + 0.1 * (i % 2), z + Math.sin(a) * l], 0.05); }
    p.rod(raw, [0.7, -0.2, 0.3], [0.95, 1.5, 0.1], 0.045); p.rod(0x9b8059, [0.95, 1.5, 0.1], [0.99, 1.64, 0.05], 0.03);
  }],
  shields: [(p) => {
    for (const [x, z, t, c] of [[-0.6, 0.2, 0.12, wine], [0.7, -0.5, -0.2, 0x4a3d2c], [0.2, 0.9, 1.1, 0x5a4a30]]) { p.egg(c, [x, 0.08 + Math.abs(Math.sin(t)) * 0.3, z], [0.78, 0.09, 0.78], [t, x, 0]); p.egg(iron, [x, 0.14 + Math.abs(Math.sin(t)) * 0.3, z], [0.17, 0.1, 0.17], [t, x, 0]); }
    p.egg(iron, [-0.1, 0.12, -0.7], [0.27, 0.24, 0.3]); p.rod(tin, [0.5, 0.05, 0.4], [1.3, 0.05, 0.6], 0.035); p.box(hide, [1, 0.03, 0.2], [0.7, 0.05, 0.5], [0, 0.6, 0]);
  }],
  arrows: [(p) => {
    for (let i = 0; i < 16; i++) { const x = w(i) * 1.9, z = w(i, 3) * 1.9, lean = 0.3 + 0.1 * w(i, 5); p.rod(raw, [x, -0.05, z], [x - lean, 0.62, z + 0.08 * w(i, 7)], 0.013); p.box(0x5a5142, [x - lean * 0.92, 0.56, z + 0.07 * w(i, 7)], [0.034, 0.13, 0.034], [0, 0, 0.45]); }
  }],
  // The bags off the sled, on their own iron foot, with straps to hold them by.
  pad: [(p) => {
    for (const x of [-0.62, 0, 0.62]) { p.box(wine, [x, 0.72, 0], [0.58, 1.24, 0.3], [-0.1, 0, 0.02 * x], 0.08); p.box(0x1c0a0c, [x, 0.95, -0.16], [0.4, 0.1, 0.02], [-0.1, 0, 0]); p.rod(iron, [x, 0.1, 0.05], [x, 0.9, 0.42], 0.05); }
    for (const z of [-0.2, 0.55]) p.rod(iron, [-1, 0.06, z], [1, 0.06, z], 0.07); for (const s of sides) p.line(rope, [[s * 0.4, 1.1, 0.18], [s * 0.5, 0.95, 0.36], [s * 0.4, 0.7, 0.22]], 0.04);
  }],
  trough: [(p) => {
    for (const s of sides) p.box(plank, [0, 0.32, s * 0.27], [2.2, 0.46, 0.06], [s * 0.2, 0, 0]); p.box(dark, [0, 0.12, 0], [2.2, 0.07, 0.46]);
    for (const s of sides) { p.box(plank, [s * 1.1, 0.32, 0], [0.07, 0.5, 0.6]); p.rod(dark, [s * 0.8, 0, -0.3], [s * 0.8, 0.2, 0.3], 0.1); }
    p.box(0x0b0c0d, [0, 0.43, 0], [2.1, 0.02, 0.46]);
  }],
};
/** The king's box: rough timber under good cloth. Origin at the middle of its deck, 5 m up on the seats. */
export const box = (p: Part) => {
  for (let i = 0; i < 22; i++) p.box(i % 2 ? plank : dark, [0, 5.03, i * 0.5 - 5.25], [6.1, 0.12, 0.48]);
  for (const s of sides) for (const t of sides) { p.rod(dark, [s * 2.7, 0, t * 5.1], [s * 2.7, 9.1, t * 5.1], 0.26); p.rod(dark, [s * 2.7, 4.9, t * 5.1], [s * 2.7, 2.6, t * 3], 0.16); }
  for (const t of [-1.7, 1.7]) p.rod(dark, [2.7, 0, t], [2.7, 5, t], 0.24);
  for (let i = 0; i < 24; i++) p.box(i % 6 === 2 ? 0x5e1a1d : wine, [2.98, 4.75 - 0.18 * Math.abs(Math.sin(i * 0.52)), i * 0.46 - 5.3], [0.04, 0.95, 0.48], [0, 0.34 * Math.sin(i * 1.9), 0]);
  p.box(plank, [2.92, 5.98, 0], [0.12, 0.1, 10.6]); for (let i = 0; i < 12; i++) p.rod(plank, [2.92, 5.1, i * 0.95 - 5.2], [2.92, 5.96, i * 0.95 - 5.2], 0.06);
  for (let i = 0; i < 11; i++) for (let j = 0; j < 5; j++) { const t = (j + 0.5) / 5; p.box(i % 4 === 1 ? 0x5e1a1d : wine, [t * 6.2 - 3.1, 9.05 + 0.5 * Math.sin(t * 3.14) - 0.12 * Math.sin(i * 1.4), i - 5], [1.3, 0.035, 1.03], [0.03 * w(i), 0, 0.3 * Math.cos(t * 3.14)]); }
  for (let i = 0; i < 24; i++) p.box(i % 2 ? 0x7d6237 : wine, [3.1, 8.72, i * 0.46 - 5.3], [0.03, 0.5, 0.4], [0, 0.2 * Math.sin(i), 0]);
  for (const t of sides) hang(p, wine, [-2.7, 9, t * 5.2], [2.6, 9, t * 5.2], 3.6, 0.1, t + 4);
  // The side curtains turn back on themselves. The two exits lie behind the folds.
  for (const t of sides) hang(p, wine, [-1.1, 9, t * 5.2], [-1.1, 9, t * 2.6], 4.15, 0.1, t + 8);
  // The chair is a real one, from the chapter house of somebody who does not have it any more.
  p.box(dark, [-1, 5.5, 0], [1.05, 0.12, 1.15]); p.box(dark, [-1.5, 6.4, 0], [0.12, 2.1, 1.15]); for (const s of sides) { p.box(dark, [-0.95, 5.85, s * 0.54], [1, 0.1, 0.12]); p.rod(0x8a6d3a, [-1.5, 7.4, s * 0.52], [-1.5, 7.75, s * 0.52], 0.1); p.rod(dark, [-0.52, 5.1, s * 0.52], [-0.52, 5.86, s * 0.52], 0.1); }
  p.box(hide, [-0.2, 5.12, 0], [3.4, 0.03, 2.6]);
};

/** One material for all of it: grain along the wood, weave and stains in the cloth, mud creeping up from the ground. */
export function material() {
  const { attribute, positionLocal, positionWorld, normalLocal, vec2, vec3, mix, smoothstep, float } = tsl;
  const m = new T.MeshStandardNodeMaterial(), finish: Node = attribute('finish', 'vec3'), own: Node = attribute('color', 'vec3');
  const p: Node = positionLocal, n: Node = normalLocal.abs(), plane: Node = mix(mix(p.xy, p.zy, smoothstep(0.4, 0.6, n.x)), p.xz, smoothstep(0.4, 0.6, n.y));
  const grain: Node = surfaceNoise(plane.mul(vec2(0.55, 2.9))), stain: Node = surfaceNoise(positionWorld.xz.add(positionWorld.y.mul(0.7)).mul(0.31)), fine: Node = surfaceNoise(plane.mul(3.1));
  const metal: Node = finish.y;
  const tone: Node = grain.g.mul(0.75).add(fine.b.mul(0.55)).add(0.28).mul(stain.r.mul(0.7).add(0.62));
  const mud: Node = smoothstep(0.95, 0.05, p.y.add(stain.g.sub(0.5).mul(0.9))).mul(finish.z.greaterThan(1).select(0, 0.82));
  m.colorNode = mix(own.mul(tone), vec3(0.055, 0.039, 0.026).mul(fine.r.mul(0.5).add(0.75)), mud);
  m.roughnessNode = mix(finish.x.add(fine.b.sub(0.5).mul(0.3)), float(0.85), mud).clamp(0.25, 1);
  m.metalnessNode = metal.mul(mud.oneMinus());
  m.emissiveNode = own.mul(finish.z);
  m.side = T.DoubleSide;
  return surface(m as never, { porosity: 0.7, puddles: 0, sheltered: true }) as unknown as T.MeshStandardNodeMaterial;
}
