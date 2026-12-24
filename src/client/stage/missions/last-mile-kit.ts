import { brass, oak, paper, red, tar, wood, type Part } from '../kit.ts';
import { wagonsKit } from './11-wagons-kit.ts';

const wicker = 0xb08a52, dark = 0x7a5a34, hay = 0xc9a24c, sides = [-1, 1];
const w = (i: number, k = 1) => Math.sin(i * 12.9898 * k + k * 78.233);
/** One of theirs, standing across the street with everything still on it. 4.6 m, seen from the side. */
function haywain(p: Part, load: 'hay' | 'house') {
  for (let i = 0; i < 4; i++) p.box(i % 2 ? oak : wood, [0, 0.72 + i * 0.2, 0.8 + 0.02 * w(i)], [4.55, 0.18, 0.06]), p.box(i % 2 ? wood : oak, [0, 0.72 + i * 0.2, -0.8 + 0.02 * w(i, 2)], [4.55, 0.18, 0.06]);
  p.box(dark, [0, 0.64, 0], [4.6, 0.1, 1.6]);
  for (const x of [-2.1, -0.7, 0.7, 2.1]) for (const z of sides) p.box(dark, [x, 1.05, z * 0.85], [0.09, 1, 0.07]);
  for (const x of [-1.45, 1.45]) {
    p.rod(tar, [x, 0.56, -1.02], [x, 0.56, 1.02], 0.11);
    for (const z of sides) {
      p.ring(dark, [x, 0.56, z * 0.98], 1.1, 1.1);
      for (let k = 0; k < 10; k++) p.rod(oak, [x, 0.56, z * 0.98], [x + 0.52 * Math.cos(k * 0.628), 0.56 + 0.52 * Math.sin(k * 0.628), z * 0.98], 0.045);
      p.rod(tar, [x, 0.56, z * 0.9], [x, 0.56, z * 1.08], 0.17);
    }
  }
  p.rod(oak, [2.3, 0.6, 0.35], [4.2, 0.12, 0.42], 0.09);
  p.rod(oak, [2.3, 0.6, -0.35], [4.2, 0.12, -0.42], 0.09);
  if (load === 'hay') {
    for (let i = 0; i < 9; i++) p.egg(i % 3 ? hay : 0xb18a3c, [-1.8 + (i % 5) * 0.9, 1.55 + 0.26 * Math.floor(i / 5) + 0.05 * w(i), 0.22 * w(i, 3)], [1.25, 0.72, 1.5]);
    for (let i = 0; i < 46; i++) p.rod(i % 2 ? hay : 0x8d6c2c, [w(i) * 2.1, 1.5 + 0.3 * Math.abs(w(i, 5)), w(i, 3) * 0.75], [w(i) * 2.1 + 0.3 * w(i, 7), 1.75 + 0.35 * Math.abs(w(i, 2)), w(i, 3) * 0.95], 0.014);
    p.rod(paper, [-1.9, 1.6, 0.7], [1.9, 2.1, -0.6], 0.03);
  } else {
    p.box(0x6b4a2c, [-1.3, 1.62, 0], [1.1, 0.8, 1.2], [0, 0.1, 0]);
    p.box(wicker, [0.1, 1.5, 0.1], [1.2, 0.6, 1], [0, -0.14, 0]);
    p.egg(red, [1.35, 1.52, 0], [1.3, 0.6, 1.3]);
    for (let i = 0; i < 4; i++) p.rod(oak, [0.6 + i * 0.12, 1.4, 0.55], [0.9 + i * 0.3, 2.35, 0.4 - i * 0.2], 0.05);
    p.ring(brass, [-0.1, 1.98, 0], 0.5, 0.5, [Math.PI / 2, 0, 0]);
  }
}
export const lastMileKit = {
  ...wagonsKit,
  haywain: (p: Part) => haywain(p, 'hay'),
  housewain: (p: Part) => haywain(p, 'house'),
  /** Wicker, two straps, big enough for costumes or for somebody of seventy-one who is not very tall. */
  hamper(p: Part) {
    p.box(dark, [0, 0.03, 0], [1.02, 0.06, 0.64]);
    for (let i = 0; i < 7; i++) p.box(i % 2 ? wicker : 0x9c7843, [0, 0.1 + i * 0.075, 0], [1 + 0.012 * w(i), 0.07, 0.62 + 0.012 * w(i, 2)], undefined, 0.02);
    for (const x of [-0.48, -0.16, 0.16, 0.48]) for (const z of sides) p.rod(dark, [x, 0.06, z * 0.315], [x, 0.6, z * 0.315], 0.03);
    for (const x of [-0.27, 0.27]) p.box(0x4c3220, [x, 0.34, 0.322], [0.055, 0.5, 0.012]);
  },
  hamperLid(p: Part) {
    // Hinged at the back: z runs from the hinge to the front.
    for (let i = 0; i < 5; i++) p.box(i % 2 ? wicker : 0x9c7843, [0, 0.03, 0.07 + i * 0.128], [1.03, 0.06 + 0.01 * w(i), 0.125], undefined, 0.02);
    for (const x of [-0.27, 0.27]) p.box(0x4c3220, [x, 0.066, 0.32], [0.055, 0.012, 0.66]);
    p.rod(brass, [-0.06, 0.03, 0.66], [0.06, 0.03, 0.66], 0.03);
  },
  cask(p: Part) {
    p.turn(oak, [0, 0, 0], [[0.2, 0], [0.265, 0.18], [0.285, 0.36], [0.265, 0.54], [0.2, 0.72], [0, 0.72]]);
    for (const [y, r] of [[0.08, 0.485], [0.24, 0.56], [0.48, 0.56], [0.64, 0.485]] as const) p.ring(tar, [0, y, 0], r, r, [Math.PI / 2, 0, 0]);
  },
};
