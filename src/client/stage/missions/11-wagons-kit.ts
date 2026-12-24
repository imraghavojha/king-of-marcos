import { brass, oak, steel, tar, wood, type Part } from '../kit.ts';

// What stands behind the wagons in Last Mile, for 11-wagons.ts. Everything that has a front has it at -z.
const hide = 0x8a5a38, pale = 0xcbb08a, horn = 0xd9cdb0, iron = 0x3c3f43, earth = 0x4a3726, rope = 0xa58a58, sides = [-1, 1];
const w = (i: number, k = 1) => Math.sin(i * 12.9898 * k + k * 78.233);
export const wagonsKit = {
  /** Broad, low, slow, and with horns as wide as a door. Head and legs are extra, so that they can move. */
  ox(p: Part) {
    p.egg(hide, [0, 1.13, 0.1], [0.86, 0.92, 1.95]);
    p.egg(hide, [0, 1.24, 0.72], [0.82, 0.78, 0.8]);
    p.egg(hide, [0, 1.28, -0.62], [0.8, 0.94, 0.86]);
    p.egg(hide, [0, 1.62, -0.5], [0.4, 0.34, 0.72]);
    p.egg(pale, [0, 0.86, 0.12], [0.62, 0.5, 1.5]);
    p.egg(hide, [0, 0.92, -0.98], [0.2, 0.62, 0.42], [0.4, 0, 0]);
    p.rod(hide, [0, 1.42, 1.08], [0, 0.72, 1.2], 0.06);
    p.egg(tar, [0, 0.62, 1.2], [0.12, 0.3, 0.12]);
    for (const s of sides) p.egg(pale, [s * 0.36, 1.2, 0.34], [0.2, 0.44, 0.6]);
  },
  /** Turns about the neck. */
  oxHead(p: Part) {
    p.egg(hide, [0, -0.04, -0.24], [0.46, 0.56, 0.72], [0.35, 0, 0]);
    p.egg(hide, [0, 0, -0.6], [0.36, 0.42, 0.46]);
    p.egg(pale, [0, -0.16, -0.84], [0.27, 0.28, 0.36], [0.5, 0, 0]);
    p.egg(0x5b4038, [0, -0.24, -0.99], [0.24, 0.17, 0.13]);
    for (const s of sides) {
      p.line(horn, [[s * 0.12, 0.17, -0.55], [s * 0.42, 0.21, -0.56], [s * 0.66, 0.32, -0.66], [s * 0.78, 0.52, -0.74]], 0.07);
      p.egg(tar, [s * 0.79, 0.55, -0.75], [0.05, 0.09, 0.05]);
      p.egg(hide, [s * 0.28, 0.05, -0.5], [0.28, 0.11, 0.07], [0, 0, s * -0.25]);
      p.egg(tar, [s * 0.16, 0.03, -0.75], [0.05, 0.06, 0.06]);
      p.egg(tar, [s * 0.06, -0.24, -1.05], [0.04, 0.04, 0.03]);
    }
    p.ring(brass, [0, -0.33, -1.03], 0.1, 0.1);
  },
  /** From the shoulder down to the ground: 0.92 m. */
  oxLeg(p: Part) {
    p.egg(hide, [0, -0.1, 0], [0.26, 0.56, 0.36]);
    p.rod(hide, [0, -0.25, 0.02], [0, -0.52, 0], 0.15);
    p.egg(hide, [0, -0.52, 0], [0.15, 0.16, 0.17]);
    p.rod(pale, [0, -0.52, 0], [0, -0.82, 0.01], 0.11);
    p.turn(tar, [0, -0.92, 0], [[0, 0], [0.09, 0], [0.08, 0.05], [0.06, 0.12], [0, 0.12]]);
  },
  /** Over two necks, with a bow round each. */
  yoke(p: Part) {
    p.line(oak, [[-0.95, 0, 0], [-0.5, 0.09, 0], [0, 0, 0], [0.5, 0.09, 0], [0.95, 0, 0]], 0.13);
    for (const s of sides) p.line(wood, [[s * 0.5 - 0.24, 0.04, 0], [s * 0.5 - 0.22, -0.5, -0.05], [s * 0.5, -0.68, -0.07], [s * 0.5 + 0.22, -0.5, -0.05], [s * 0.5 + 0.24, 0.04, 0]], 0.045);
    p.ring(iron, [0, -0.08, 0.02], 0.2, 0.2, [0, Math.PI / 2, 0]);
  },
  /** One metre of it along -z, from the origin. */
  ironChain(p: Part) {
    for (let i = 0; i < 8; i++) p.ring(i % 3 ? iron : steel, [0, 0, -0.0625 - i * 0.125], 0.11, 0.17, [Math.PI / 2, 0, (i % 2) * Math.PI / 2]);
  },
  /** A pin as long as a forearm through both chains, and a red rag on it, so that they find it themselves. */
  wainPin(p: Part) {
    p.rod(steel, [0, -0.3, 0], [0, 0.24, 0], 0.055);
    p.ring(steel, [0, 0.31, 0], 0.17, 0.17);
    p.box(iron, [0, -0.02, 0], [0.24, 0.2, 0.14], undefined, 0.03);
    p.box(0xc02f28, [0.07, 0.16, 0.05], [0.16, 0.24, 0.015], [0.2, 0.3, -0.35]);
    p.box(0xa62822, [0.13, 0.02, 0.06], [0.1, 0.24, 0.015], [0.1, 0.5, 0.2]);
  },
  /** Two metres of thrown-up earth along x, with stakes in it that look at -z. */
  stakes(p: Part) {
    for (let i = 0; i < 6; i++) p.egg(i % 2 ? earth : 0x5a452f, [-0.85 + i * 0.34, 0.08, 0.12 * w(i)], [0.72, 0.42 + 0.1 * w(i, 3), 0.95]);
    for (let i = 0; i < 4; i++) {
      const x = -0.76 + i * 0.5, a = 0.1 * w(i, 2), tip = [x + a, 1.18 + 0.12 * w(i, 5), -0.86] as const;
      p.rod(i % 2 ? wood : oak, [x, -0.1, 0.32], [...tip], 0.12);
      p.rod(0xdcc08c, [...tip], [tip[0] + a * 0.2, tip[1] + 0.2, tip[2] - 0.18], 0.065);
    }
    p.rod(wood, [-1, 0.44, -0.2], [1, 0.48, -0.18], 0.08);
    for (let i = 0; i < 4; i++) p.ring(rope, [-0.75 + i * 0.5, 0.46, -0.19], 0.17, 0.2, [0, Math.PI / 2, 0]);
  },
  /** What is left of a wagon that has been over a kerb sideways. */
  wainWreck(p: Part) {
    for (let i = 0; i < 9; i++) p.box(i % 2 ? oak : wood, [w(i) * 1.5, 0.05 + 0.03 * i, w(i, 3) * 1], [1.5 + 0.7 * Math.abs(w(i, 4)), 0.05, 0.17], [0.1 * w(i, 2), w(i, 6) * 1.6, 0.07 * w(i, 5)]);
    for (const [x, z] of [[-1.3, 0.5], [0.9, -0.8]]) { p.ring(0x7a5a34, [x, 0.09, z], 1.1, 1.1, [Math.PI / 2, 0, 0]); for (let k = 0; k < 5; k++) p.rod(oak, [x, 0.09, z], [x + 0.5 * Math.cos(k * 1.257), 0.09, z + 0.5 * Math.sin(k * 1.257)], 0.045); }
    for (let i = 0; i < 6; i++) p.egg(i % 2 ? 0xc9a24c : 0xb18a3c, [w(i, 7) * 1.4, 0.16, w(i, 8) * 1.1], [0.9, 0.3, 0.8]);
  },
};
