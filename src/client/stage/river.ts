import { Part, brass, oak, paper, steel, tar, wood, yellow } from './kit.ts';
const sides = [-1, 1];
const mud = 0x4a3a2a,
  plank = 0x6b5136,
  wet = 0x4d3b29,
  iron = 0x4b4a48,
  cloth = 0x8c2f28;
/** Three metres of dam: uprights and timber, and then whatever was made of wood or steel within a kilometre. */
function bay(p: Part, kind: number) {
  // The heap behind it, then two layers of boards with the river pressing through.
  p.box(mud, [0, 1.12, -0.25], [3.24, 2.3, 0.95], undefined, 0.09);
  for (let i = 0; i < 9; i++) p.box(i % 3 ? plank : wet, [0.05 * Math.sin(i * 5 + kind), 0.16 + i * 0.29, 0.4 + 0.03 * Math.sin(i * 3)], [3.16 - 0.16 * ((i * 7 + kind) % 3), 0.25, 0.09], [0.03 * Math.sin(i + kind), 0, 0.022 * Math.sin(i * 4 + kind)]);
  for (const x of [-1.5, 0.1, 1.5]) p.rod(wet, [x, -0.25, 0.56], [x + 0.04 * kind, 2.86, 0.5], 0.2);
  for (const x of [-0.8, 0.9]) p.rod(oak, [x, 0.02, 1.9], [x, 1.95, 0.55], 0.15);
  // The crown: somebody has walked here a great deal.
  p.box(wet, [0, 2.63, 0], [3.2, 0.09, 1.5]);
  for (let i = 0; i < 5; i++) p.box(plank, [0.02 * Math.sin(i * 9), 2.7, -0.6 + i * 0.3], [3.14, 0.045, 0.26], [0, 0.012 * Math.sin(i * 5 + kind), 0]);
  if (kind === 0) {
    // A front door with its number, and a road sign.
    p.box(0x3f5b52, [-0.62, 1.2, 0.72], [0.92, 2.04, 0.05], [0.05, 0, 0.06], 0.012);
    for (const y of [0.72, 1.62]) for (const x of [-0.82, -0.44]) p.box(0x35493f, [x, y, 0.755], [0.28, 0.6, 0.02], [0.05, 0, 0.06]);
    p.egg(brass, [-0.26, 1.14, 0.79], [0.07, 0.07, 0.07]);
    p.box(yellow, [0.95, 1.5, 0.72], [0.86, 0.86, 0.02], [0, 0, 0.72]);
    p.rod(steel, [0.6, 0, 0.7], [1.05, 1.7, 0.7], 0.06);
  } else if (kind === 1) {
    // A kayak, wedged in on its side, and a second one behind it.
    p.egg(0xb8622a, [0.05, 1.06, 0.82], [3.02, 0.62, 0.42], [0, 0, 0.07]);
    p.egg(tar, [0.1, 1.08, 0.98], [0.86, 0.3, 0.16], [0, 0, 0.07]);
    p.egg(0x3d6674, [-0.1, 0.44, 0.74], [2.8, 0.5, 0.4], [0, 0, -0.05]);
    p.box(0xcfc7b4, [0.9, 1.92, 0.62], [1.1, 0.7, 0.04], [0, 0, -0.1]);
  } else {
    // The side of a car, a picnic table, sacks.
    p.box(0x7a7f80, [-0.5, 0.8, 0.74], [1.36, 0.82, 0.12], [0.08, 0, 0.12], 0.05);
    p.box(tar, [-0.46, 1.4, 0.72], [1, 0.4, 0.06], [0.08, 0, 0.12], 0.03);
    p.box(oak, [0.96, 1.1, 0.7], [0.72, 1.86, 0.07], [0.03, 0, -0.09]);
    for (let i = 0; i < 6; i++) p.egg(0x57492f, [-1.2 + i * 0.47, 2.76 + 0.03 * (i % 2), 0.5], [0.5, 0.17, 0.3], [0, 0.2 * i, 0.1 * (i % 3)]);
  }
}
/** One strip of their standard. It hangs from its top edge, 2.8 m long, a little hollow, and torn at the foot. */
function strip(p: Part, sign: number) {
  for (let i = 0; i < 7; i++) {
    const y = -0.2 - i * 0.4, z = 0.05 * Math.sin(i * 0.9);
    p.box(i % 2 ? cloth : 0x82291f, [0, y, z], [0.92 - 0.012 * i, 0.415, 0.022], [0.06 * Math.cos(i * 0.9), 0, 0]);
  }
  for (let i = 0; i < 4; i++) p.box(cloth, [-0.33 + i * 0.22, -2.92 - 0.07 * (i % 2), 0.05], [0.17, 0.3, 0.02], [0.05 * i, 0, 0.05 * (i - 1.5)]);
  for (const x of [-0.36, 0, 0.36]) p.rod(paper, [x, 0.08, 0], [x, -0.06, 0.02], 0.03);
  const ochre = 0xd0a04c;
  if (sign) for (const z of [0.065, -0.045]) { p.box(ochre, [0, -1.5, z], [0.13, 1.75, 0.012]); p.box(ochre, [0, -0.72, z], [0.9, 0.42, 0.012]); }
}
/** High Water only: a river that is not there, and what it was stopped with. */
export const river = {
  damBayA: (p: Part) => bay(p, 0),
  damBayB: (p: Part) => bay(p, 1),
  damBayC: (p: Part) => bay(p, 2),
  // An oak wedge as long as an arm, beaten blunt, with a rag so that the crew can find it in the dark.
  wedge(p: Part) {
    p.box(oak, [0, 0, -0.1], [0.24, 0.22, 0.86], [0.1, 0, 0], 0.02);
    p.box(0xd6b98a, [0, 0.04, 0.35], [0.26, 0.24, 0.06], [0.1, 0, 0], 0.02);
    p.box(cloth, [0, 0.02, 0.18], [0.29, 0.26, 0.09], [0.1, 0, 0], 0.02);
    p.box(cloth, [0.17, -0.17, 0.2], [0.02, 0.36, 0.1], [0.1, 0, 0.16]);
    p.rod(iron, [-0.4, -0.5, -0.05], [-0.22, 0.55, 0.05], 0.05);
    p.box(iron, [-0.21, 0.6, 0.05], [0.3, 0.13, 0.13], [0, 0, 0.17], 0.015);
  },
  // What holds the middle: a post out of somebody's porch, beaten through the foot of the wall, with a ring for a rope.
  pin(p: Part) {
    p.rod(oak, [0, 0, -0.5], [0, 0.03, 0.62], 0.27);
    for (const z of [0.1, 0.5]) p.rod(iron, [0, 0.01, z - 0.035], [0, 0.012, z + 0.035], 0.31);
    p.box(0xd6b98a, [0, 0.03, 0.63], [0.2, 0.2, 0.03], undefined, 0.02);
    p.ring(iron, [0, -0.2, 0.5], 0.3, 0.3, [0, 0, 0]);
    p.box(cloth, [0, 0.01, 0.3], [0.32, 0.31, 0.16], undefined, 0.03);
    p.box(cloth, [0.15, -0.3, 0.32], [0.02, 0.5, 0.13], [0.1, 0, 0.12]);
    p.box(cloth, [-0.12, -0.24, 0.29], [0.02, 0.4, 0.1], [-0.08, 0, -0.1]);
    // Two boards were nailed across it so that nobody trips over it in the dark.
    for (const y of [-0.38, 0.42]) p.box(wet, [0.04, y, -0.02], [1.25, 0.18, 0.06], [0, 0, 0.05 * Math.sign(y)]);
  },
  // Sailcloth, dyed in the rain. The hammer of the guild goes over all three strips.
  warCloth: (p: Part) => strip(p, 0),
  warClothMiddle: (p: Part) => strip(p, 1),
  // Pine, pitch and a bandage. Held at shoulder height, so its foot is the hand.
  torchPole(p: Part) {
    p.rod(wood, [0, -0.55, 0], [0, 0.5, 0], 0.045);
    p.rod(tar, [0, 0.42, 0], [0, 0.66, 0], 0.09);
    p.egg(0xff7a1c, [0, 0.63, 0], [0.085, 0.08, 0.085], undefined, 300);
  },
  // An iron basket on three legs.
  fireBasket(p: Part) {
    for (let i = 0; i < 3; i++) p.rod(iron, [0.42 * Math.cos(i * 2.1), 0, 0.42 * Math.sin(i * 2.1)], [0.16 * Math.cos(i * 2.1 + 1), 1.15, 0.16 * Math.sin(i * 2.1 + 1)], 0.045);
    for (const y of [0.98, 1.2, 1.42]) {
      const w = 0.25 + (y - 0.98) * 0.18;
      p.line(iron, Array.from({ length: 13 }, (_, i) => [w * Math.cos(i * 0.5236), y, w * Math.sin(i * 0.5236)] as [number, number, number]), 0.028);
    }
    for (let i = 0; i < 8; i++) p.rod(iron, [0.24 * Math.cos(i * 0.785), 0.98, 0.24 * Math.sin(i * 0.785)], [0.33 * Math.cos(i * 0.785), 1.46, 0.33 * Math.sin(i * 0.785)], 0.02);
    for (let i = 0; i < 5; i++) p.rod(tar, [0.16 * Math.cos(i * 1.3), 0.98, 0.16 * Math.sin(i * 1.3)], [-0.13 * Math.cos(i * 2), 1.42, 0.1 * Math.sin(i * 2)], 0.08);
    for (let i = 0; i < 6; i++) p.egg(i % 2 ? 0xff8a2a : 0xe8480f, [0.13 * Math.cos(i * 1.05), 1.28 + 0.03 * (i % 3), 0.13 * Math.sin(i * 1.05)], [0.13, 0.1, 0.13], undefined, 260);
  },
  // A red-eared slider, twenty centimetres long. Nobody has told her.
  turtle(p: Part) {
    p.egg(0x2c3522, [0, 0.05, 0], [0.17, 0.1, 0.225]);
    p.egg(0x6d6536, [0, 0.032, 0], [0.158, 0.034, 0.208]);
    for (let i = 0; i < 5; i++) p.egg(0x3b4529, [0, 0.094 - 0.009 * Math.abs(i - 2), (i - 2) * 0.037], [0.052, 0.018, 0.033]);
    for (const s of sides) {
      for (let i = 0; i < 4; i++) p.egg(0x39432a, [s * 0.046, 0.083, (i - 1.5) * 0.043], [0.045, 0.02, 0.037], [0, 0, -s * 0.5]);
      for (const z of [-0.07, 0.072]) {
        p.rod(0x3d4a2a, [s * 0.05, 0.034, z * 0.8], [s * 0.112, 0.012, z * 1.25], 0.034);
        p.egg(0x3d4a2a, [s * 0.122, 0.009, z * 1.32], [0.044, 0.014, 0.034], [0, s * z * 4, 0]);
      }
    }
  },
  turtleHead(p: Part) {
    p.rod(0x4a5a33, [0, 0, 0.03], [0, 0.012, -0.035], 0.036);
    p.egg(0x4a5a33, [0, 0.016, -0.055], [0.042, 0.036, 0.056]);
    for (const s of sides) {
      p.box(0xb33a24, [s * 0.02, 0.02, -0.042], [0.004, 0.01, 0.03]);
      p.egg(tar, [s * 0.018, 0.026, -0.069], [0.008, 0.009, 0.009]);
    }
  },
  // Goat skin, rope and a barrel that has been to sea.
  drum(p: Part) {
    p.rod(0x7a3227, [0, 0, 0], [0, 0.82, 0], 0.86);
    for (const y of [0.02, 0.8]) p.rod(oak, [0, y - 0.04, 0], [0, y + 0.04, 0], 0.93);
    p.rod(0xd9c9a6, [0, 0.83, 0], [0, 0.86, 0], 0.85);
    for (let i = 0; i < 12; i++) p.rod(paper, [0.45 * Math.cos(i * 0.524), 0.04, 0.45 * Math.sin(i * 0.524)], [0.45 * Math.cos((i + 0.5) * 0.524), 0.8, 0.45 * Math.sin((i + 0.5) * 0.524)], 0.018);
  },
  kayak(p: Part) {
    p.egg(0xb8622a, [0, 0, 0], [0.72, 0.36, 3.4]);
    p.egg(tar, [0, 0.13, 0.2], [0.44, 0.14, 0.94]);
    p.line(yellow, [[0, 0.13, -1.6], [0, 0.17, -1.2], [0, 0.15, -0.6]], 0.02);
  },
  helmet(p: Part) {
    p.turn(iron, [0, 0, 0], [[0.145, 0], [0.15, 0.06], [0.128, 0.16], [0.07, 0.23], [0, 0.255]]);
    p.box(steel, [0, 0.03, -0.15], [0.035, 0.14, 0.02]);
    p.ring(steel, [0, 0.03, 0], 0.292, 0.292, [1.571, 0, 0]);
  },
  // As thick as an arm, three metres long, breaking up at the end.
  jet(p: Part) {
    for (let k = 0; k < 4; k++)
      for (let i = 0; i < 12; i++) {
        const t = i / 11;
        p.egg(k ? 0xc9d2d0 : 0x9a8a6c, [0.05 * (k - 1.5) * (1 + 3 * t), -1.9 * t * t, 3.7 * t], [0.15 + 0.34 * t, 0.13 + 0.2 * t, 0.5], [0.9 * t, k, 0]);
      }
  },
  // A lump of the front: brown, with white on top.
  boil(p: Part) {
    for (let i = 0; i < 7; i++) p.egg(i % 3 ? 0x8b7a5e : 0x6e5c42, [Math.cos(i * 0.9) * 0.9, 0.1 * Math.sin(i * 3), Math.sin(i * 0.9) * 0.6], [1.5, 0.9 + 0.2 * (i % 2), 1.2], [0, i, 0.2 * Math.sin(i)]);
    for (let i = 0; i < 16; i++) p.egg(0xd8d3c4, [1.3 * Math.sin(i * 2.4), 0.42 + 0.24 * Math.cos(i * 1.7), 0.8 * Math.cos(i * 2.4)], [0.34, 0.2, 0.3], [0, i, 0]);
  },
  propTimber(p: Part) {
    p.rod(oak, [0, 0, -1.2], [0, 0, 1.2], 0.15);
    p.box(iron, [0, 0, -1.2], [0.2, 0.2, 0.14]);
  },
};
