import { Part, steel, brass, tar, red, wood, oak, paper, yellow, blue } from './kit.ts';
const sides = [-1, 1];
export const street = {
  // The reflective border and amber bulbs read from across the junction
  // even when the sunrise washes the road surface out.
  turnBoard(p: Part) {
    for (const side of sides) {
      p.box(steel, [side * 0.95, 1.07, 0], [0.116, 2.18, 0.116], undefined, 0.01);
      p.box(tar, [side * 0.95, 0.05, 0], [0.28, 0.14, 0.28], undefined, 0.02);
    }
    p.box(0x373631, [0, 2.48, 0], [3.14, 1.48, 0.18], undefined, 0.055);
    p.box(yellow, [0, 2.48, 0.092], [3.02, 1.36, 0.02], undefined, 0.009, 2);
    p.box(tar, [0, 2.48, 0.109], [2.92, 1.26, 0.02]);
    for (const x of [-0.77, 0.08, 0.93]) for (const side of sides) {
      p.rod(yellow, [x - 0.29, 2.48, 0.122], [x + 0.27, 2.48 + 0.47 * side, 0.122], 0.13, 15);
      for (let i = 0; i <= 4; i++) {
        if (!i && side < 0) continue;
        p.egg(0xffa320, [x - 0.29 + 0.14 * i, 2.48 + i * side * 0.1175, 0.176], [0.061, 0.061, 0.031], undefined, 560);
      }
    }
  },
  // One bulb of that board while it is lit. As strong as a turn signal: 650 looks like paint at dawn.
  arrowLamp(p: Part) {
    p.egg(0xffa024, [0, 0, 0], [0.14, 0.14, 0.06], undefined, 26000);
  },
  // Inset amber road studs. The reflectors on the trailing edges face
  // the approaching driver. Each housing is low enough to drive over.
  roadStud(p: Part) {
    p.box(tar, [0, 0.014, 0], [0.32, 0.056, 0.2], undefined, 0.014);
    p.box(0xffbb44, [0, 0.05, 0.028], [0.27, 0.032, 0.13], undefined, 0.005, 560);
    p.box(0xff9b22, [0, 0.029, 0.095], [0.27, 0.05, 0.025], undefined, 0, 850);
  },
  // Two-sided charge indicator on the cab, visible across the lot even
  // when the mechanic or the bed hides the jumper pack.
  chargePanel(p: Part) {
    p.box(tar, [0, 0.095, 0], [0.86, 0.19, 0.072], undefined, 0.018);
    for (let i = 0; i < 6; i++)
      p.box(0x514536, [(i - 2.5) * 0.128, 0.095, 0], [0.103, 0.125, 0.078], undefined, 0.008);
    p.box(steel, [0.445, 0.095, 0], [0.035, 0.084, 0.051]);
  },
  chargeSegment(p: Part) {
    p.box(0xffab29, [0, 0, 0], [0.095, 0.12, 0.082], undefined, 0.007, 340);
  },
  chargeReady(p: Part) {
    p.box(0x62ef98, [0, 0, 0], [0.095, 0.12, 0.082], undefined, 0.007, 340);
  },
  chair(p: Part) {
    for (const s of sides) {
      p.rod(steel, [s * 0.225, 0, 0.195], [s * 0.225, 0.91, 0.228], 0.028);
      p.rod(steel, [s * 0.225, 0, -0.195], [s * 0.225, 0.45, -0.18], 0.028);
      p.rod(steel, [s * 0.225, 0.243, -0.181], [s * 0.225, 0.243, 0.203], 0.017);
    }
    p.box(0x854334, [0, 0.452, 0], [0.515, 0.066, 0.464], undefined, 0.025);
    p.box(0x854334, [0, 0.803, 0.236], [0.523, 0.235, 0.054], [-0.13, 0, 0], 0.023);
  },
  wheelchair(p: Part) {
    street.chair(p);
    for (const s of sides) {
      p.ring(tar, [s * 0.32, 0.303, 0.082], 0.573, 0.573, [0, 1.57, 0]);
      p.ring(steel, [s * 0.36, 0.303, 0.082], 0.504, 0.504, [0, 1.57, 0]);
      for (let i = 0; i < 14; i++)
        p.rod(
          steel,
          [s * 0.32, 0.302, 0.082],
          [s * 0.32, 0.302 + 0.27 * Math.cos(0.449 * i), 0.082 + 0.27 * Math.sin(0.449 * i)],
          0.007,
        );
      p.ring(tar, [s * 0.205, 0.081, -0.298], 0.159, 0.159, [0, 1.57, 0]);
      p.rod(tar, [s * 0.226, 0.894, 0.202], [s * 0.226, 0.913, 0.423], 0.042);
      p.rod(steel, [s * 0.21, 0.407, -0.186], [s * 0.21, 0.107, -0.402], 0.023);
    }
    p.box(tar, [0, 0.114, -0.415], [0.45, 0.024, 0.19]);
  },
  bag(p: Part) {
    p.box(blue, [0, 0.216, 0], [0.355, 0.433, 0.222], undefined, 0.068);
    p.box(0x3a4947, [0, 0.155, -0.11], [0.319, 0.237, 0.111], undefined, 0.041);
    for (const s of sides)
      p.line(
        tar,
        [
          [s * 0.118, 0.358, 0.082],
          [s * 0.103, 0.31, 0.243],
          [s * 0.122, 0.115, 0.226],
          [s * 0.115, 0.046, 0.104],
        ],
        0.042,
      );
    p.line(
      tar,
      [
        [-0.056, 0.396, 0],
        [0, 0.49, 0],
        [0.056, 0.396, 0],
      ],
      0.024,
    );
    p.box(oak, [0, 0.207, -0.171], [0.06, 0.057, 0.009], [0, 0, 0.785]);
  },
  news(p: Part) {
    for (const s of sides) p.rod(tar, [s * 0.337, 0, 0], [s * 0.337, 1.25, 0.14], 0.027);
    for (let i = 0; i < 4; i++) {
      p.box(tar, [0, 0.18 + i * 0.28, 0.025 * i], [0.72, 0.031, 0.242]);
      p.box(paper, [0, 0.224 + i * 0.28, 0.025 * i], [0.62, 0.054, 0.216], [0, 0.04 * Math.sin(i), 0]);
      p.box(red, [0, 0.257 + i * 0.28, 0.025 * i - 0.1], [0.715, 0.048, 0.011]);
    }
  },
  sheet(p: Part) {
    for (let i = 0; i < 21; i++)
      p.box(
        0xe4dfcc,
        [i * 0.095 - 0.95, 0.011 * Math.cos(i), 0.045 * Math.sin(i * 0.64)],
        [0.111, 0.89, 0.018],
        [0, -0.27 * Math.cos(i * 0.64), 0],
      );
  },
  can(p: Part) {
    p.box(red, [0, 0.223, 0], [0.31, 0.446, 0.171], undefined, 0.029);
    for (const s of sides) {
      p.box(0x97332b, [0, 0.208, 0], [0.254, 0.032, 0.184], [0, 0, s * 0.83]);
      p.line(
        red,
        [
          [-0.078, 0.417, s * 0.049],
          [-0.051, 0.51, s * 0.049],
          [0.112, 0.51, s * 0.049],
          [0.143, 0.413, s * 0.049],
        ],
        0.027,
      );
    }
    p.rod(tar, [-0.117, 0.431, 0], [-0.137, 0.483, 0], 0.075);
  },
  cooler(p: Part) {
    p.box(blue, [0, 0.182, 0], [0.644, 0.346, 0.401], undefined, 0.035);
    p.box(0xe7e2d1, [0, 0.38, 0], [0.673, 0.076, 0.435], undefined, 0.022);
    p.box(tar, [0, 0.335, 0.212], [0.086, 0.118, 0.022]);
  },
  trolley(p: Part) {
    for (const s of sides) {
      for (const z of [-0.231, 0.231]) {
        p.rod(steel, [s * 0.4, 0.11, z], [s * 0.4, 1.03, z], 0.031);
        p.ring(tar, [s * 0.4, 0.066, z], 0.127);
      }
      p.rod(steel, [s * 0.4, 1.03, -0.231], [s * 0.4, 1.03, 0.231], 0.034);
    }
    for (let j = 0; j < 3; j++) {
      const y = 0.186 + 0.315 * j;
      p.box(blue, [0, y, 0], [0.837, 0.05, 0.464]);
      for (let i = 0; i < 14; i++)
        p.box(
          [red, wood, 0x415646, blue, tar, oak][(i + 2 * j) % 6],
          [-0.354 + 0.054 * i, y + 0.129, 0],
          [0.049, 0.218 + 0.043 * Math.sin(i * 18), 0.341],
        );
    }
  },
  /** The pipe and the spindle. Its wheel is a thing of its own, at the same place; it turns in `roll`. */
  valve(p: Part) {
    p.rod(steel, [0, 0, 0], [0, 0, -0.229], 0.069);
    p.rod(steel, [0, -1, -0.21], [0, 0.35, -0.21], 0.098);
  },
  valveWheel(p: Part) {
    p.ring(red, [0, 0, 0], 0.36);
    for (let i = 0; i < 5; i++)
      p.rod(red, [0, 0, 0], [0.18 * Math.cos(1.257 * i), 0.18 * Math.sin(1.257 * i), 0], 0.025);
  },
  pole(p: Part) {
    p.rod(wood, [0, 0, 0], [0, 3.62, 0], 0.057);
    p.egg(brass, [0, 3.64, 0], [0.12, 0.24, 0.12]);
  },
  shutter(p: Part) {
    for (let i = 0; i < 16; i++)
      p.box(i === 0 ? yellow : blue, [0, 0.072 + i * 0.145, 0], [2.6, 0.144, 0.066], undefined, 0.008);
    for (const s of sides) p.box(tar, [1.31 * s, 1.17, 0], [0.083, 2.35, 0.137]);
  },
};
