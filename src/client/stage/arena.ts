import { Part, brass, oak, paper, steel, tar, wood, yellow } from './kit.ts';
const sides = [-1, 1];
const maroon = 0x6d1f2e,
  galv = 0x8d9391,
  /** Paint that has stood in the mud for three weeks. */
  red = 0x58201c;
/** Things that belong to a football field on an ordinary Saturday, and what has been done to them. Gladiator only. */
export const arena = {
  // Rebar and a street gate, chained across a restroom door. Two leaves, 2.8 m.
  cageDoor(p: Part) {
    for (const y of [0.12, 1.18, 2.5]) p.box(tar, [0, y, 0], [3, 0.07, 0.05]);
    for (let i = 0; i <= 20; i++) p.rod(galv, [i * 0.147 - 1.47, 0.02, 0], [i * 0.147 - 1.47, 2.66, 0], 0.026);
    for (const s of sides) p.box(tar, [s * 0.05, 1.34, 0], [0.05, 2.66, 0.07]);
    p.line(steel, [[-0.24, 1.1, 0.06], [0, 0.94, 0.1], [0.24, 1.12, 0.06], [0.02, 1.2, 0.12], [-0.24, 1.1, 0.06]], 0.034);
    p.box(brass, [0.02, 0.93, 0.11], [0.09, 0.12, 0.04], undefined, 0.012);
  },
  // Boards nailed to two rails with whatever gaps the boards had, and a bedsheet somebody has bled on.
  mouthBoards(p: Part) {
    const widths = [0.31, 0.24, 0.36, 0.28, 0.33, 0.22, 0.35, 0.27, 0.3];
    let x = -1.55;
    for (const [i, w] of widths.entries()) {
      p.box(i % 3 ? 0x3b2b1e : 0x2b2018, [x + w / 2, 1.5 + 0.05 * Math.sin(i * 5), 0.012 * (i % 2)], [w - 0.035 - 0.03 * (i % 2), 3.05, 0.05], [0, 0, 0.012 * Math.sin(i * 3)]);
      x += w + 0.055;
    }
    for (const y of [0.55, 2.35]) p.box(0x2b2018, [0, y, 0.06], [3.15, 0.18, 0.06]);
    for (let i = 0; i < 6; i++) p.box(i === 3 ? 0x5b2a22 : 0x837a68, [i * 0.23 + 0.3, 2.3 - 0.03 * i, -0.06], [0.24, 1.3 + 0.1 * Math.sin(i * 2), 0.014], [0, 0.35 * Math.sin(i * 2.2), 0]);
  },
  grilleWide(p: Part) {
    for (const y of [0.2, 1.2, 2.3, 3.1]) p.box(tar, [0, y, 0], [6.4, 0.09, 0.07]);
    for (let i = 0; i <= 30; i++) p.rod(galv, [i * 0.21 - 3.15, -0.05, 0], [i * 0.21 - 3.15, 3.25, 0], 0.045);
  },
  plankDoor(p: Part) {
    for (let i = 0; i < 9; i++) p.box(i % 3 ? wood : oak, [i * 0.34 - 1.36, 1.3, 0.012 * (i % 2)], [0.325, 2.6, 0.045], [0, 0, 0.008 * (i % 3)]);
    for (const y of [0.5, 2.05]) p.box(oak, [0, y, 0.06], [3, 0.17, 0.05]);
  },
  // The torn corner of a steel partition, bright where it has been used before.
  tornEdge(p: Part) {
    p.box(0xc9c2b2, [0, 0, 0], [0.62, 0.92, 0.024]);
    p.box(steel, [0.33, 0.06, 0.05], [0.1, 0.5, 0.012], [0, 0.7, 0.11]);
    p.box(steel, [0.36, -0.2, 0.08], [0.07, 0.22, 0.01], [0, 1, -0.2]);
    p.box(0x5c1512, [0.35, 0.02, 0.072], [0.05, 0.09, 0.012], [0, 0.7, 0.11]);
  },
  // Five men wide, two pads high. The guild has looked at it for a long time.
  tackleSled(p: Part) {
    for (const z of [-0.5, 0.9]) p.box(galv, [0, 0.1, z], [4.6, 0.1, 0.1]);
    for (let i = -2; i <= 2; i++) {
      const x = i * 1.05;
      p.box(galv, [x, 0.08, 0.2], [0.09, 0.09, 2.1]);
      p.rod(tar, [x, 0.15, 0.85], [x, 1.16, -0.42], 0.075);
      p.box(maroon, [x, 1, -0.6], [0.52, 1.18, 0.28], [-0.12, 0, 0], 0.07);
      p.box(yellow, [x, 1.26, -0.77], [0.3, 0.1, 0.02], [-0.12, 0, 0]);
    }
    p.line(steel, [[-1.2, 0.12, 1.2], [0, 0.05, 2.4], [1.2, 0.12, 1.2]], 0.045);
  },
  // Four wheels, a tank and a trolley handle. It has only ever wanted to draw a straight line.
  lineMachine(p: Part) {
    p.box(red, [0, 0.42, 0.05], [0.52, 0.16, 1.02], undefined, 0.03);
    p.rod(0xe9e6dc, [0, 0.52, -0.1], [0, 0.96, -0.1], 0.42);
    p.rod(tar, [0, 0.96, -0.1], [0, 1, -0.1], 0.3);
    p.box(tar, [0, 0.62, 0.36], [0.34, 0.24, 0.28], undefined, 0.03);
    for (const s of sides) {
      for (const z of [-0.36, 0.44]) p.ring(tar, [s * 0.3, 0.17, z], 0.32, 0.32, [0, Math.PI / 2, 0]);
      p.rod(galv, [s * 0.2, 0.46, 0.5], [s * 0.22, 1.05, 1.02], 0.032);
      p.rod(0xe9e6dc, [s * 0.16, 0.2, -0.6], [s * 0.16, 0.02, -0.64], 0.03);
    }
    p.rod(tar, [-0.24, 1.05, 1.02], [0.24, 1.05, 1.02], 0.045);
  },
  // Air tank, two barrels, a bucket of rolled shirts.
  shirtCannon(p: Part) {
    p.box(galv, [0, 0.36, 0.1], [0.62, 0.06, 1]);
    for (const s of sides) p.ring(tar, [s * 0.36, 0.24, 0.2], 0.46, 0.46, [0, Math.PI / 2, 0]);
    p.rod(red, [0, 0.56, 0.52], [0, 0.56, -0.22], 0.3);
    for (const s of sides) p.rod(tar, [s * 0.11, 0.78, 0.4], [s * 0.11, 1.24, -0.72], 0.13);
    p.rod(galv, [0, 0.4, -0.3], [0, 0, -0.42], 0.05);
    p.rod(maroon, [0.62, 0, 0.3], [0.62, 0.44, 0.3], 0.42);
    for (let i = 0; i < 6; i++) p.rod(i % 2 ? paper : yellow, [0.62 + 0.11 * Math.cos(i), 0.36, 0.3 + 0.11 * Math.sin(i)], [0.62 + 0.13 * Math.cos(i), 0.56, 0.3 + 0.13 * Math.sin(i)], 0.1);
  },
  shirt(p: Part) {
    p.rod(maroon, [-0.13, 0, 0], [0.13, 0, 0], 0.1);
  },
  // One sprinkler's throw, leaning away from its head.
  waterJet(p: Part) {
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < 11; i++) {
        const t = i / 10,
          x = 9.4 * t,
          y = 0.12 + 7.6 * t * (1 - t) * (1 - 0.13 * k);
        p.egg(0xc4d6de, [x, y, (k - 1) * 0.3 * t], [0.34 + 0.4 * t, 0.045 + 0.09 * t, 0.045 + 0.16 * t], [0, 0, Math.atan(0.81 * (1 - 2 * t))]);
      }
  },
  bread(p: Part) {
    p.egg(0xa9743a, [0, 0, 0], [0.24, 0.13, 0.17]);
    p.box(0xd9b27a, [0, 0.058, 0], [0.13, 0.012, 0.02], [0, 0.5, 0]);
  },
  // Twenty-five metres of lamp mast and its bank, foot at the origin, lamps towards +x.
  lampMast(p: Part) {
    p.rod(galv, [0, 0, 0], [0, 13, 0], 0.62);
    p.rod(galv, [0, 12.6, 0], [0, 25.4, 0], 0.44);
    for (let i = 0; i < 24; i++) p.box(tar, [-0.36, 1 + i, 0], [0.05, 0.05, 0.5]);
    for (const y of [22.3, 23.3, 24.3, 25.2]) p.box(tar, [0.1, y, 0], [0.16, 0.12, 8]);
    for (let i = 0; i < 10; i++)
      for (let j = 0; j < 4; j++) {
        const z = (i - 4.5) * 0.78,
          y = 22.4 + j * 0.86;
        p.box(steel, [0.34, y, z], [0.3, 0.62, 0.64]);
        p.box((i * 7 + j * 3) % 5 ? 0x23262a : 0xdfe6ee, [0.5, y, z], [0.02, 0.5, 0.52]);
      }
  },
  lampStump(p: Part) {
    p.rod(galv, [0, 0, 0], [0, 0.7, 0], 0.64);
    for (let i = 0; i < 9; i++) p.box(steel, [0.29 * Math.cos(i * 0.7), 0.78, 0.29 * Math.sin(i * 0.7)], [0.05, 0.3, 0.13], [0.4 * Math.sin(i), 0.7 * i, 0.5]);
  },
  // Chain, drum and a ratchet the guild has added for reasons of its own.
  guyWinch(p: Part) {
    p.box(tar, [0, 0.3, 0], [0.7, 0.6, 0.5], undefined, 0.02);
    p.rod(oak, [-0.4, 0.72, 0], [0.4, 0.72, 0], 0.3);
    p.ring(steel, [0.46, 0.72, 0], 0.5, 0.5, [0, Math.PI / 2, 0]);
    p.rod(wood, [0.48, 0.72, 0], [0.48, 1.12, 0.24], 0.05);
    p.line(steel, [[0, 0.8, 0], [-0.4, 3, 0.4], [-0.6, 7.6, 0.6]], 0.04);
  },
  // The announcer's stand microphone and a page he does not need.
  heraldDesk(p: Part) {
    p.box(oak, [0, 0.98, 0], [0.7, 0.05, 0.44], [0.3, 0, 0]);
    p.rod(oak, [0, 0, 0.05], [0, 0.96, 0.05], 0.1);
    p.box(paper, [0, 1.025, 0], [0.42, 0.008, 0.3], [0.3, 0, 0]);
    p.line(tar, [[0.22, 0.98, -0.1], [0.24, 1.3, -0.12], [0.08, 1.46, 0.06]], 0.024);
    p.egg(tar, [0.07, 1.47, 0.08], [0.07, 0.07, 0.12]);
  },
  // A drain cover with its frame, and the ring the chain has already worn in the turf.
  drainCover(p: Part) {
    p.box(tar, [0, 0.03, 0], [1.1, 0.05, 1.1]);
    for (let i = -4; i <= 4; i++) p.box(galv, [i * 0.12, 0.06, 0], [0.05, 0.03, 1]);
  },
  drainHole(p: Part) {
    p.box(0x050505, [0, 0.012, 0], [1, 0.02, 1]);
    for (const s of sides) {
      p.box(galv, [s * 0.54, 0.05, 0], [0.09, 0.08, 1.16]);
      p.box(galv, [0, 0.05, s * 0.54], [1.16, 0.08, 0.09]);
    }
    for (let i = 0; i < 40; i++) p.box(0x241c12, [6 * Math.cos(i * 0.157), 0.012, 6 * Math.sin(i * 0.157)], [0.16, 0.012, 0.98], [0, -i * 0.157, 0]);
  },
  chainLink(p: Part) {
    p.ring(steel, [0, 0, 0], 0.13, 0.2);
  },
  straw(p: Part) {
    for (let i = 0; i < 46; i++)
      p.rod(i % 3 ? 0xb89a55 : 0x8e7438, [Math.sin(i * 2.4) * 0.9, 0.012 + 0.0007 * i, Math.cos(i * 5.1) * 0.55], [Math.sin(i * 2.4) * 0.9 + 0.3 * Math.cos(i), 0.02 + 0.0007 * i, Math.cos(i * 5.1) * 0.55 + 0.3 * Math.sin(i)], 0.011);
    p.box(0x5b4a3c, [0.1, 0.05, 0.1], [1.2, 0.05, 0.62], [0, 0.2, 0], 0.02);
  },
};
