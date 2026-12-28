import { Part, blue, brass, oak, paper, red, steel, tar, wood, yellow } from './kit.ts';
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
// An iron basket on three legs.
function basket(p: Part) {
  for (let i = 0; i < 3; i++) p.rod(iron, [0.42 * Math.cos(i * 2.1), 0, 0.42 * Math.sin(i * 2.1)], [0.16 * Math.cos(i * 2.1 + 1), 1.15, 0.16 * Math.sin(i * 2.1 + 1)], 0.045);
  for (const y of [0.98, 1.2, 1.42]) {
    const w = 0.25 + (y - 0.98) * 0.18;
    p.line(iron, Array.from({ length: 13 }, (_, i) => [w * Math.cos(i * 0.5236), y, w * Math.sin(i * 0.5236)] as [number, number, number]), 0.028);
  }
  for (let i = 0; i < 8; i++) p.rod(iron, [0.24 * Math.cos(i * 0.785), 0.98, 0.24 * Math.sin(i * 0.785)], [0.33 * Math.cos(i * 0.785), 1.46, 0.33 * Math.sin(i * 0.785)], 0.02);
  for (let i = 0; i < 5; i++) p.rod(tar, [0.16 * Math.cos(i * 1.3), 0.98, 0.16 * Math.sin(i * 1.3)], [-0.13 * Math.cos(i * 2), 1.42, 0.1 * Math.sin(i * 2)], 0.08);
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
  gatePin(p: Part) {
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
  // A forged hook with an upturned lip. The leather loop bears on its shank, clear of the timber.
  hornStake(p: Part) {
    p.box(wet, [0, 0.725, 0], [0.105, 1.45, 0.105], undefined, 0.006);
    for (const y of [0.09, 1.32, 1.42]) p.box(iron, [0, y, 0], [0.114, 0.045, 0.114]);
    p.rod(steel, [0, 1.305, -0.05], [0, 1.305, -0.19], 0.024);
    p.rod(steel, [0, 1.3, -0.186], [0, 1.345, -0.199], 0.021);
    p.rod(iron, [0, 1.305, -0.057], [0, 1.305, -0.069], 0.044);
  },
  dryingBasket(p: Part) {
    basket(p);
    // Charred faces and thin glowing fissures, with an iron grate beneath the fuel.
    for (const x of [-0.15, 0, 0.15]) {
      const d = Math.sqrt(0.25 ** 2 - x ** 2);
      p.rod(iron, [x, 0.98, -d], [x, 0.98, d], 0.026);
    }
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, x = 0.155 * Math.cos(a), z = 0.155 * Math.sin(a), y = 1.14 + 0.066 * (i % 4);
      p.fragment(i % 2 ? 0x261e1b : 0x453832, [x, y, z], [0.18, 0.14, 0.17], [i, a, 0.4]);
      p.box(i % 3 ? 0xd85319 : 0xf29a42, [x * 1.43, y, z * 1.43], [0.025, 0.014, 0.104], [0.26 * (i % 4), -a, 0], 0, 82);
    }
  },
  fireBasket(p: Part) {
    basket(p);
    // Charred ends with the glow in their cracks. Six smooth eggs of light looked like balls as soon as one stood beside it.
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4, r = 0.05 + 0.011 * i, x = r * Math.cos(a), z = r * Math.sin(a), y = 1.14 + 0.055 * (i % 4);
      p.fragment(i % 2 ? 0x261e1b : 0x3a2c28, [x, y, z], [0.15, 0.12, 0.14], [i, a, 0.4]);
      p.box(i % 3 ? 0xe85a16 : 0xffa040, [x * 1.3, y + 0.035, z * 1.3], [0.03, 0.02, 0.11], [0.3 * (i % 4), -a, 0.2 * (i % 3)], 0, 190);
    }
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
  /** A beam as long as a car, with an iron shoe, and the ring where the chain is. It stands with its foot in the mud and its head under the crown. */
  brace(p: Part) {
    p.box(oak, [0, -0.75, 0.25], [0.34, 2.5, 0.36], [0.42, 0, 0], 0.03);
    p.box(iron, [0, 0.32, -0.23], [0.4, 0.3, 0.42], [0.42, 0, 0], 0.02);
    p.box(iron, [0, -1.72, 0.72], [0.42, 0.34, 0.44], [0.42, 0, 0], 0.02);
    p.ring(iron, [0.22, 0.12, -0.05], 0.3, 0.3, [0, 1.571, 0]);
    for (const y of [-0.3, -0.9]) p.box(wet, [0.01, y, 0.25 - 0.45 * (y + 0.75)], [0.37, 0.05, 0.39], [0.42, 0, 0]);
  },
  /** The king post: a tree with its bark still on, two collars, and a mallet that leans on it. */
  kingPost(p: Part) {
    p.rod(wet, [0, -2.3, 0.05], [0.02, 0.95, 0], 0.36);
    for (const y of [-0.1, 0.62]) p.rod(iron, [0.01, y - 0.05, 0], [0.01, y + 0.05, 0], 0.41);
    p.box(0xd6b98a, [0.02, 0.96, 0], [0.24, 0.03, 0.24], undefined, 0.01);
    for (const s of sides) p.rod(oak, [s * 0.75, -0.18, -0.3], [s * 0.05, 0.7, 0], 0.13);
    p.box(cloth, [0, 0.3, 0.17], [0.3, 0.26, 0.05]);
    p.rod(oak, [0.42, -0.22, 0.2], [0.24, 0.62, 0.12], 0.04);
    p.box(iron, [0.23, 0.68, 0.12], [0.3, 0.14, 0.14], [0, 0, 0.2], 0.015);
  },
  /** One metre of chain along z: links turned against each other. */
  towChain(p: Part) {
    for (let i = 0; i < 6; i++) p.ring(iron, [0, 0, -0.42 + i * 0.167], 0.12, 0.2, i % 2 ? [1.571, 0, 0] : [1.571, 0, 1.571]);
  },
  /** Trunks and porch beams, thrown on a heap. */
  timberPile(p: Part) {
    for (let i = 0; i < 9; i++) { const row = i < 4 ? 0 : i < 7 ? 1 : 2, x = (i - [1.5, 5, 7.5][row]) * 0.27; p.rod(i % 3 ? oak : wet, [x + 0.03 * Math.sin(i * 5), 0.13 + 0.22 * row, -1.25 - 0.12 * Math.sin(i * 3)], [x - 0.04 * Math.sin(i * 4), 0.13 + 0.22 * row, 1.25 + 0.14 * Math.cos(i * 2)], 0.2); }
    for (const z of [-0.8, 0.8]) p.rod(iron, [-0.62, 0, z], [-0.6, 0.5, z], 0.05);
  },
  /** The big one: a brewer's kettle with a cow's hide over it, on a cradle, taller than whoever beats it. It looks up the bed. */
  warDrum(p: Part) {
    p.rod(0x7a3227, [0, 0.98, -0.42], [0, 0.98, 0.42], 1.62);
    for (const z of [-0.4, 0.4]) p.rod(oak, [0, 0.98, z - 0.05], [0, 0.98, z + 0.05], 1.72);
    p.rod(0xd9c9a6, [0, 0.98, -0.47], [0, 0.98, -0.44], 1.6);
    p.rod(0xb79a6c, [0, 0.98, -0.476], [0, 0.98, -0.468], 0.62);
    for (let i = 0; i < 14; i++) { const a = i * 0.4488, b = a + 0.2244; p.rod(paper, [0.84 * Math.cos(a), 0.98 + 0.84 * Math.sin(a), -0.38], [0.84 * Math.cos(b), 0.98 + 0.84 * Math.sin(b), 0.38], 0.028); }
    for (const s of sides) { p.rod(oak, [s * 0.95, 0, -0.45], [s * 0.6, 0.62, 0], 0.11); p.rod(oak, [s * 0.95, 0, 0.45], [s * 0.6, 0.62, 0], 0.11); }
  },
  /** A stick as thick as a wrist with a head of felt. */
  mallet(p: Part) {
    p.rod(oak, [0, 0, 0], [0, 0, -0.62], 0.045);
    p.egg(0xb5a98c, [0, 0, -0.68], [0.17, 0.17, 0.2]);
  },
  // ---- The park as a lake
  /** Both wings of the front of the river centre with their glass, laid flat, and the sign that says when they open. Its top is y = 0.07. */
  frontDoors(p: Part) {
    for (const s of sides) {
      const x = s * 0.95;
      p.box(0x2c4640, [x, 0, 0], [1.7, 0.05, 4.3], undefined, 0.01);
      for (const e of sides) p.box(0x9aa19f, [x + e * 0.87, 0, 0], [0.15, 0.13, 4.6], undefined, 0.015);
      for (const z of [-2.22, -0.2, 2.22]) p.box(0x9aa19f, [x, 0, z], [1.86, 0.13, 0.17], undefined, 0.015);
      p.rod(steel, [s * 0.18, 0.14, -0.7], [s * 0.18, 0.14, 0.2], 0.035);
    }
    // Closed until March, and a drawing of a duck.
    p.box(paper, [-0.95, 0.045, 1.05], [0.95, 0.02, 0.68], [0, 0.04, 0]);
    p.box(red, [-0.95, 0.058, 0.86], [0.7, 0.012, 0.13], [0, 0.04, 0]);
    for (let i = 0; i < 3; i++) p.box(tar, [-1.05 + 0.03 * i, 0.058, 1.06 + 0.11 * i], [0.5 - 0.09 * i, 0.012, 0.035], [0, 0.04, 0]);
    p.egg(yellow, [-0.62, 0.06, 1.24], [0.13, 0.03, 0.09]);
    // Four barrels have come along underneath.
    for (const [x, z] of [[-1.2, -1.3], [1.2, -1.3], [-1.2, 1.4], [1.2, 1.4]]) p.rod(blue, [x - 0.4, -0.3, z], [x + 0.4, -0.3, z], 0.5);
  },
  /** A lamp of the park. Its foot is y = 0, its head four and a half metres up, with a bar for the flags of the summer. */
  parkLamp(p: Part) {
    p.rod(0x26332d, [0, 0, 0], [0, 4.5, 0], 0.13);
    p.rod(0x26332d, [0, 0, 0], [0, 0.7, 0], 0.24);
    p.rod(0x26332d, [-0.55, 2.08, 0], [0.55, 2.08, 0], 0.07);
    p.rod(0x26332d, [-0.4, 1.38, 0], [0.4, 1.38, 0], 0.07);
    p.turn(0x26332d, [0, 4.78, 0], [[0, 0.2], [0.3, 0.04], [0.32, 0]]);
    p.egg(0xffd9a0, [0, 4.66, 0], [0.34, 0.3, 0.34], undefined, 420);
  },
  /** Boards, two benches, one leg shorter than the others. Its top is y = 0. */
  picnicTable(p: Part) {
    for (let i = 0; i < 5; i++) p.box(i % 2 ? plank : wet, [-0.36 + i * 0.18, -0.03, 0], [0.165, 0.05, 1.9]);
    for (const s of sides) {
      for (let i = 0; i < 2; i++) p.box(plank, [s * (0.72 + i * 0.17), -0.33, 0], [0.155, 0.045, 1.9]);
      for (const z of [-0.65, 0.65]) p.rod(wet, [s * 0.75, -1.4, z], [s * 0.2, -0.04, z], 0.09);
    }
    for (const z of [-0.65, 0.65]) p.box(wet, [0, -0.38, z], [1.75, 0.09, 0.06]);
  },
  /** The big drum on its back, without its hide. There is room in it for one. */
  drumBoat(p: Part) {
    p.turn(0x7a3227, [0, 0, 0], [[0, -0.32], [0.7, -0.3], [0.82, 0.1], [0.84, 0.5], [0.76, 0.5], [0.72, 0], [0.6, -0.2], [0, -0.22]]);
    for (const y of [-0.05, 0.44]) p.ring(oak, [0, y, 0], 1.72, 1.72, [1.571, 0, 0]);
    for (let i = 0; i < 14; i++) p.box(paper, [0.845 * Math.cos(i * 0.4488), 0.2, 0.845 * Math.sin(i * 0.4488)], [0.02, 0.4, 0.02], [0, -i * 0.4488, 0.3 * (i % 2 ? 1 : -1)]);
  },
  /** Everything he had on, one piece after the other, laid out as he was taught: breastplate, helmet, two greaves, two gloves. */
  hisIron(p: Part) {
    p.egg(iron, [0, 0.12, 0], [0.46, 0.24, 0.52]);
    p.box(steel, [0, 0.235, 0], [0.03, 0.02, 0.44]);
    p.turn(iron, [0.02, 0, -0.52], [[0.15, 0], [0.155, 0.08], [0.13, 0.19], [0.06, 0.26], [0, 0.27]]);
    p.box(tar, [0.02, 0.12, -0.665], [0.2, 0.025, 0.02]);
    for (const s of sides) { p.rod(iron, [s * 0.14, 0.06, 0.42], [s * 0.16, 0.06, 0.82], 0.12); p.egg(iron, [s * 0.36, 0.05, -0.22], [0.12, 0.09, 0.2], [0, s * 0.4, 0]); }
  },
  propTimber(p: Part) {
    p.rod(oak, [0, 0, -1.2], [0, 0, 1.2], 0.15);
    p.box(iron, [0, 0, -1.2], [0.2, 0.2, 0.14]);
  },
  // ---- Life. See NOTES.md of the mission
  /** Orange foam with two straps. Its middle is the chest of whoever wears it. */
  lifeVest(p: Part) {
    for (const s of sides) {
      for (let i = 0; i < 3; i++) p.box(0xd9601f, [s * 0.115, 0.17 - i * 0.17, -0.15], [0.17, 0.155, 0.085], [0.05, s * 0.18, 0], 0.03);
      p.box(0xd9601f, [s * 0.1, 0.02, 0.16], [0.19, 0.46, 0.075], [-0.04, -s * 0.12, 0], 0.03);
      p.box(0xc95518, [s * 0.13, 0.27, 0.01], [0.085, 0.05, 0.34], undefined, 0.02);
      p.box(tar, [s * 0.205, 0, 0], [0.012, 0.045, 0.3]);
    }
    for (const y of [0.1, -0.09]) { p.box(tar, [0, y, -0.2], [0.36, 0.035, 0.012]); p.box(paper, [0, y, -0.21], [0.05, 0.05, 0.018]); }
  },
  /** Half a table's worth of river: sand, two banks, and six little boards across it with a peg at each end and one in the middle. */
  toyRiver(p: Part) {
    p.box(oak, [0, 0, 0], [1.2, 0.05, 0.72], undefined, 0.01);
    for (const s of sides) p.box(mud, [s * 0.42, 0.06, 0], [0.34, 0.1, 0.68], [0, 0, -s * 0.12], 0.03);
    p.box(wet, [0, 0.032, 0.17], [0.52, 0.02, 0.32]);
  },
  toyDam(p: Part) {
    for (let i = 0; i < 6; i++) p.box(i % 2 ? plank : oak, [-0.225 + i * 0.09, 0.09, 0], [0.084, 0.13, 0.022], [0.03 * Math.sin(i * 3), 0, 0.04 * Math.sin(i * 5)]);
  },
  toyPeg(p: Part) {
    p.box(0xd6b98a, [0, 0.045, 0], [0.026, 0.1, 0.05], [0.25, 0, 0], 0.004);
    p.box(cloth, [0, 0.085, 0.008], [0.032, 0.02, 0.054], [0.25, 0, 0]);
  },
  toyWater(p: Part) {
    p.box(0x6d7466, [0, 0, 0], [0.5, 0.016, 0.3], undefined, 0.006);
    for (let i = 0; i < 5; i++) p.egg(0xb9c0b6, [-0.18 + i * 0.09, 0.008, 0.05 * Math.sin(i * 3)], [0.05, 0.008, 0.03], [0, i, 0]);
  },
  /** Six wedges that nobody has needed yet. */
  spareWedges(p: Part) {
    for (const x of [-0.42, 0.42]) p.box(wet, [x, 0.16, 0], [0.04, 0.32, 0.56]);
    for (const z of [-0.27, 0.27]) p.box(plank, [0, 0.16, z], [0.84, 0.3, 0.03]);
    for (let i = 0; i < 6; i++) { const x = -0.32 + i * 0.128; p.box(oak, [x, 0.27, 0.02 * Math.sin(i * 4)], [0.11, 0.1, 0.5], [0.07, 0.05 * Math.sin(i), 0], 0.012); p.box(cloth, [x, 0.28, 0.16], [0.118, 0.108, 0.05], [0.07, 0, 0]); }
  },
  /** A bow saw, as it hangs in every garage here. Its blade is the line z = 0, y = 0. */
  bowSaw(p: Part) {
    p.box(steel, [0, 0, 0], [0.62, 0.022, 0.003]);
    p.line(red, [[-0.31, 0, 0], [-0.32, 0.14, 0], [-0.24, 0.24, 0], [0.05, 0.27, 0], [0.27, 0.2, 0], [0.32, 0.06, 0], [0.31, 0, 0]], 0.022);
  },
  /** Iron, ash and what is left of the clay. It stands in the ground by itself. */
  spade(p: Part) {
    p.rod(wood, [0, 0.2, 0], [0, 1.18, 0], 0.034);
    p.rod(wood, [-0.07, 1.18, 0], [0.07, 1.18, 0], 0.032);
    p.box(iron, [0, 0.1, 0], [0.19, 0.3, 0.014], undefined, 0.006);
    p.box(mud, [0, 0.03, -0.01], [0.17, 0.12, 0.02], undefined, 0.008);
  },
  grave(p: Part) {
    p.egg(mud, [0, 0.02, 0], [0.86, 0.42, 2.05]);
    for (let i = 0; i < 14; i++) p.egg(i % 3 ? 0x54432f : 0x3d3021, [0.33 * Math.sin(i * 2.4), 0.13 + 0.06 * Math.cos(i), -0.85 + i * 0.13], [0.2, 0.12, 0.17], [i, i * 2, 0]);
  },
  /** What everybody wears who hands out kayaks here. */
  riverCap(p: Part) {
    p.egg(0x2f5d5a, [0, 0.05, 0], [0.19, 0.17, 0.21]);
    p.box(0x274d4b, [0, 0.03, -0.14], [0.17, 0.014, 0.12], [0.12, 0, 0], 0.006);
    p.box(paper, [0, 0.085, -0.1], [0.07, 0.045, 0.01], [-0.35, 0, 0]);
  },
  /** A candle in half a bottle. */
  candle(p: Part) {
    p.turn(0x4d5b42, [0, 0, 0], [[0, 0], [0.04, 0], [0.042, 0.1], [0.036, 0.1], [0.034, 0.01]]);
    p.rod(0xe9dfc2, [0, 0.01, 0], [0, 0.085, 0], 0.03);
  },
  /** Bark, a splinter for a mast, a scrap of a prayer for a sail, and a candle end. As long as a hand and a half. */
  smallBoat(p: Part) {
    p.egg(0x5d4630, [0, 0.02, 0], [0.15, 0.06, 0.34]);
    p.egg(0x8a6a45, [0, 0.04, 0], [0.11, 0.03, 0.27]);
    p.rod(oak, [0, 0.03, -0.05], [0, 0.2, -0.05], 0.007);
    p.box(paper, [0, 0.135, -0.052], [0.1, 0.1, 0.003], [0.1, 0.1, 0]);
    p.rod(0xe9dfc2, [0, 0.03, 0.06], [0, 0.085, 0.06], 0.034);
  },
  crushedBoat(p: Part) {
    p.box(0x5d4630, [0.03, 0.01, 0.05], [0.12, 0.018, 0.16], [0.1, 0.5, 0.1]);
    p.box(0x8a6a45, [-0.05, 0.012, -0.07], [0.1, 0.016, 0.14], [0, -0.4, -0.12]);
    p.box(paper, [0.06, 0.02, -0.1], [0.1, 0.003, 0.09], [0.1, 0.7, 0]);
  },
  /** A tub out of the river centre with wet ground in it. */
  riceTub(p: Part) {
    p.turn(blue, [0, 0, 0], [[0, 0], [0.34, 0], [0.42, 0.3], [0.44, 0.31], [0.4, 0.31], [0.33, 0.04], [0, 0.04]]);
    p.rod(mud, [0, 0.04, 0], [0, 0.2, 0], 0.74);
  },
  /** Wild rice: long, thin, bright green, and it lies the way the water went. */
  rice(p: Part) {
    for (let i = 0; i < 11; i++) {
      const a = i * 0.57, r = 0.05, out = 0.16 + 0.05 * Math.sin(i * 3);
      p.line(i % 3 ? 0x6f8f3a : 0x8aa84a, [[r * Math.cos(a), 0, r * Math.sin(a)], [out * 0.6 * Math.cos(a), 0.2 + 0.03 * (i % 4), out * 0.6 * Math.sin(a)], [out * 1.7 * Math.cos(a), 0.14 + 0.05 * (i % 3), out * 1.7 * Math.sin(a)]], 0.011);
    }
    p.egg(mud, [0, 0, 0], [0.16, 0.09, 0.16]);
  },
  /** Its grip is in the hand, its tip points away from him. */
  rod(p: Part) {
    p.rod(0x3b2a1c, [0, -0.02, 0.18], [0, 0.03, -0.12], 0.03);
    p.line(0x7a6a48, [[0, 0.03, -0.12], [0, 0.42, -1.2], [0, 0.72, -2.1], [0, 0.8, -2.7]], 0.013);
    p.turn(steel, [0, -0.05, -0.04], [[0, -0.02], [0.03, -0.02], [0.03, 0.02], [0, 0.02]]);
  },
  bobber(p: Part) {
    p.egg(0xc9392b, [0, 0.03, 0], [0.07, 0.07, 0.07]);
    p.egg(paper, [0, 0.005, 0], [0.072, 0.05, 0.072]);
  },
  /** What two men leave who do not want to be soldiers any more, folded, because that is how they were taught. */
  kit(p: Part) {
    p.box(0x5a5b58, [0, 0.07, 0], [0.5, 0.13, 0.36], [0, 0.1, 0], 0.04);
    p.box(cloth, [0.02, 0.15, 0.01], [0.42, 0.045, 0.31], [0, 0.06, 0.02], 0.02);
    p.box(0x6a5238, [-0.62, 0.05, 0.1], [0.34, 0.1, 0.3], [0, -0.4, 0], 0.035);
    p.rod(wood, [-0.95, 0.04, -0.4], [0.85, 0.05, -0.32], 0.035);
  },
  /** One metre of fishing line along z. Thicker than a real one, or nobody sees it at all. */
  cast(p: Part) {
    p.rod(paper, [0, 0, -0.5], [0, 0, 0.5], 0.006);
  },
  /** One metre of wet rope along z. */
  tow(p: Part) {
    p.rod(0x8b7449, [0, 0, -0.5], [0, 0, 0.5], 0.035);
  },
};
