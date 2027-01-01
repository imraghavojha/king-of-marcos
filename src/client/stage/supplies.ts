import { standard } from './standard.ts';
import { finaleKit } from './missions/finale-kit.ts';
import { lastMileKit } from './missions/last-mile-kit.ts';
import { quietFloorKit } from './missions/quiet-floor-kit.ts';
import { tollKit } from './missions/toll-kit.ts';
import { Part, brass, red, steel, tar, wood, oak, paper, blue, yellow } from './kit.ts';
const sides = [-1, 1];
export const supplies = {
  ...finaleKit,
  ...lastMileKit,
  ...quietFloorKit,
  ...tollKit,
  glove(p: Part) {
    p.box(wood, [0, 0, 0], [0.123, 0.16, 0.06], undefined, 0.027);
    p.box(steel, [0, -0.068, 0], [0.138, 0.07, 0.068], undefined, 0.017);
    for (let i = -2; i < 2; i++) p.rod(wood, [i * 0.026, 0.051, 0], [i * 0.029, 0.141 - 0.008 * i * i, 0], 0.028);
    p.rod(wood, [0.052, 0, 0], [0.091, 0.077, 0], 0.032);
  },
  case(p: Part) {
    p.box(0x505546, [0, 0.08, 0], [1.34, 0.16, 0.49], undefined, 0.04);
    p.box(tar, [0, 0.158, 0], [1.27, 0.038, 0.418], undefined, 0.016);
    for (const x of [-0.49, -0.3, 0.3, 0.49]) p.box(steel, [x, 0.12, 0.247], [0.056, 0.081, 0.018]);
    p.line(
      tar,
      [
        [-0.12, 0.079, 0.24],
        [-0.1, 0.079, 0.313],
        [0.1, 0.079, 0.313],
        [0.12, 0.079, 0.24],
      ],
      0.028,
    );
  },
  lid(p: Part) {
    p.box(0x586052, [0, 0, 0.234], [1.34, 0.092, 0.479], undefined, 0.025);
    for (let i = -5; i <= 5; i++) p.box(tar, [i * 0.108, -0.05, 0.23], [0.087, 0.021, 0.364], undefined, 0.01);
  },
  rifle(p: Part) {
    p.box(wood, [-0.39, 0, 0.017], [0.315, 0.062, 0.132], [0, -0.13, 0], 0.016);
    p.box(tar, [-0.135, 0, 0], [0.23, 0.071, 0.11], undefined, 0.013);
    p.rod(steel, [-0.05, 0, -0.03], [0.58, 0, -0.03], 0.035);
    p.rod(tar, [0.12, 0, 0.01], [0.45, 0, 0.01], 0.027);
    p.box(oak, [0.136, 0, 0.017], [0.31, 0.075, 0.055], undefined, 0.019);
    p.ring(brass, [-0.16, 0, 0.078], 0.138, 0.081, [Math.PI / 2, 0, 0]);
    p.box(tar, [0.51, 0, -0.06], [0.021, 0.015, 0.05]);
  },
  bow(p: Part) {
    p.box(wood, [0, 0, 0], [0.77, 0.088, 0.081], undefined, 0.022);
    p.line(
      tar,
      [
        [0.15, 0, -0.51],
        [0.27, 0, -0.34],
        [0.31, 0, 0],
        [0.27, 0, 0.34],
        [0.15, 0, 0.51],
      ],
      0.036,
    );
    for (const s of sides) p.rod(paper, [-0.19, 0.05, 0], [0.15, 0.05, 0.51 * s], 0.007);
    p.rod(steel, [-0.17, 0.059, 0], [0.436, 0.059, 0], 0.014);
  },
  aid(p: Part) {
    p.box(0xa63932, [0, 0.115, 0], [0.442, 0.226, 0.287], undefined, 0.048);
    for (const x of [-0.15, 0.15]) p.box(0x6d3933, [x, 0.115, 0], [0.033, 0.236, 0.296], undefined, 0.011);
    for (const s of sides) {
      p.box(paper, [0, 0.115, s * 0.146], [0.146, 0.042, 0.006]);
      p.box(paper, [0, 0.115, s * 0.146], [0.042, 0.146, 0.006]);
    }
    p.box(paper, [0, 0.232, 0], [0.17, 0.007, 0.056]);
    p.box(paper, [0, 0.233, 0], [0.056, 0.007, 0.17]);
    p.line(
      tar,
      [
        [-0.079, 0.186, -0.136],
        [-0.054, 0.297, -0.136],
        [0.054, 0.297, -0.136],
        [0.079, 0.186, -0.136],
      ],
      0.021,
    );
    for (let i = 0; i < 2; i++) p.rod(paper, [0.27, 0.05, -0.1 + i * 0.104], [0.27, 0.05, -0.011 + i * 0.104], 0.097);
  },
  // Off the street, see src/sim/toss.ts. A little larger than life, or nobody finds them.
  junkBottle(p: Part) {
    p.rod(0x3f6b34, [0, 0, 0], [0, 0.2, 0], 0.088);
    p.rod(0x3f6b34, [0, 0.19, 0], [0, 0.32, 0], 0.036);
    p.rod(paper, [0, 0.06, 0], [0, 0.14, 0], 0.091);
    p.rod(brass, [0, 0.31, 0], [0, 0.33, 0], 0.041);
  },
  junkBrick(p: Part) {
    p.box(0x9a4a33, [0, 0.04, 0], [0.25, 0.08, 0.12], [0, 0.4, 0], 0.008);
    p.box(0x8a3f2c, [0.09, 0.035, 0.19], [0.14, 0.07, 0.115], [0, -0.7, 0], 0.008);
  },
  junkPhone(p: Part) {
    for (let i = -1; i < 2; i++) p.rod(red, [i * 0.045, 0.026, -0.13], [i * 0.045, 0.026, 0.13], 0.046);
    for (const s of sides) p.box(tar, [0, 0.026, s * 0.07], [0.15, 0.056, 0.027]);
    p.box(tar, [0, 0.062, 0], [0.082, 0.014, 0.17], undefined, 0.006);
    p.box(0xbfe4ff, [0, 0.07, 0], [0.068, 0.004, 0.142]);
  },
  ammo(p: Part) {
    p.box(0x596046, [0, 0.13, 0], [0.411, 0.26, 0.222], undefined, 0.017);
    p.box(0x474e39, [0, 0.268, 0], [0.424, 0.044, 0.235], undefined, 0.009);
    p.box(steel, [0, 0.301, 0], [0.18, 0.015, 0.054]);
    for (let i = -4; i <= 4; i++) p.rod(brass, [i * 0.026, 0.028, 0.13], [i * 0.026, 0.028, 0.218], 0.022);
  },
  tools(p: Part) {
    p.box(red, [0, 0.145, 0], [0.55, 0.29, 0.29], undefined, 0.02);
    p.line(
      tar,
      [
        [-0.1, 0.27, 0],
        [-0.085, 0.36, 0],
        [0.085, 0.36, 0],
        [0.1, 0.27, 0],
      ],
      0.032,
    );
    for (const s of sides) p.box(steel, [s * 0.18, 0.21, 0.151], [0.042, 0.091, 0.021]);
    p.rod(steel, [-0.209, 0.309, 0.09], [0.097, 0.309, 0.09], 0.029);
    p.ring(steel, [0.127, 0.309, 0.09], 0.07, 0.07, [1.57, 0, 0]);
  },
  // The three that only stand about, as large as the three above: PLAIN in score.ts. No red, no cross, no green, no brass.
  satchel(p: Part) {
    p.box(0x8b7d60, [0, 0.11, 0], [0.43, 0.216, 0.25], undefined, 0.05);
    p.box(0x75684e, [0, 0.165, 0.01], [0.444, 0.128, 0.272], undefined, 0.045);
    for (const x of [-0.12, 0.12]) p.box(0x4f3a28, [x, 0.115, 0.14], [0.034, 0.15, 0.012]);
    p.line(
      0x4f3a28,
      [
        [-0.205, 0.17, 0],
        [-0.16, 0.262, -0.05],
        [0.08, 0.246, -0.1],
        [0.205, 0.17, 0],
      ],
      0.024,
    );
  },
  woodChest(p: Part) {
    p.box(0x8d6a45, [0, 0.13, 0], [0.411, 0.26, 0.222], undefined, 0.008);
    p.box(0x7a5a3a, [0, 0.268, 0], [0.43, 0.034, 0.24], undefined, 0.006);
    for (const x of [-0.15, 0.15]) p.box(0x5d4530, [x, 0.132, 0], [0.036, 0.25, 0.238]);
    for (const s of sides)
      p.line(
        0xb09d78,
        [
          [s * 0.206, 0.19, -0.055],
          [s * 0.24, 0.13, 0],
          [s * 0.206, 0.19, 0.055],
        ],
        0.018,
      );
  },
  greyToolbox(p: Part) {
    p.box(0x59646a, [0, 0.13, 0], [0.55, 0.26, 0.27], undefined, 0.014);
    p.box(0x4b555b, [0, 0.262, 0], [0.556, 0.05, 0.278], undefined, 0.014);
    p.line(
      tar,
      [
        [-0.1, 0.28, 0],
        [-0.085, 0.34, 0],
        [0.085, 0.34, 0],
        [0.1, 0.28, 0],
      ],
      0.026,
    );
    for (const s of sides) p.box(tar, [s * 0.18, 0.225, 0.14], [0.04, 0.07, 0.016]);
  },
  litter(p: Part) {
    p.box(0x77765b, [0, 0, 0], [0.657, 0.065, 1.99], undefined, 0.023);
    for (const s of sides) {
      p.rod(steel, [s * 0.311, 0, -1.19], [s * 0.311, 0, 1.19], 0.044);
      p.box(wood, [0, 0.045, s * 0.54], [0.711, 0.021, 0.079]);
    }
    p.box(paper, [0, 0.071, 0.75], [0.53, 0.1, 0.337], undefined, 0.041);
  },
  flag: standard,
  strobe(p: Part) {
    p.box(0xff2117, [0, 0, 0], [0.83, 0.136, 0.32], undefined, 0.025, 78000);
  },
  siren(p: Part) {
    p.box(paper, [0, 0.93, 0], [2.18, 1.27, 5.53], undefined, 0.108);
    p.box(paper, [0, 1.96, 0.635], [2.29, 1.64, 4.29], undefined, 0.097);
    p.box(blue, [0, 1.71, -1.61], [2, 0.88, 1.53], undefined, 0.16);
    p.box(paper, [0, 2.18, -1.67], [2.076, 0.121, 1.54], undefined, 0.064);
    p.box(tar, [0, 0.384, -2.77], [2.22, 0.19, 0.21], undefined, 0.041);
    p.box(steel, [0, 0.839, -2.771], [1.37, 0.438, 0.052], undefined, 0.021);
    for (let j = -3; j <= 3; j++) p.box(tar, [0, 0.839 + 0.051 * j, -2.803], [1.27, 0.035, 0.016]);
    p.box(0x263941, [0, 1.823, -2.392], [1.95, 0.62, 0.052], [0.26, 0, 0], 0.024);
    for (const side of sides) {
      p.box(0xf7f3d9, [0.86 * side, 0.93, -2.763], [0.31, 0.192, 0.051], undefined, 0.026, 19000);
      p.box(yellow, [0.91 * side, 0.716, -2.763], [0.207, 0.069, 0.047], undefined, 0.012, 3100);
      p.rod(tar, [0.93 * side, 1.56, -2.32], [1.32 * side, 1.68, -2.25], 0.034);
      p.box(tar, [1.32 * side, 1.76, -2.25], [0.16, 0.26, 0.108], undefined, 0.029);
      p.rod(tar, [0.94 * side, 1.49, -2.43], [0.94 * side, 2.12, -2.31], 0.056);
      p.rod(tar, [0.18 * side, 1.59, -2.503], [0.76 * side, 1.69, -2.486], 0.021);
      for (let j = 0; j < 3; j++) {
        p.box(steel, [1.154 * side, 0.68, j * 0.67 - 0.46], [0.026, 0.68, 0.62]);
        p.box(paper, [1.17 * side, 0.68, j * 0.67 - 0.46], [0.012, 0.64, 0.575]);
        p.box(tar, [1.18 * side, 0.91, j * 0.67 - 0.46], [0.023, 0.058, 0.16]);
      }
      for (let j = 0; j < 5; j++) p.box(steel, [1.16 * side, 2.39, 0.21 + j * 0.102], [0.025, 0.226, 0.046]);
    }
    for (const s of sides) {
      p.box(red, [s * 1.15, 1.22, 0.635], [0.018, 0.32, 4.29]);
      p.box(red, [s * 1.15, 2, 0.6], [0.021, 0.17, 0.735]);
      p.box(red, [s * 1.15, 2, 0.6], [0.021, 0.735, 0.17]);
      p.box(red, [s * 0.58, 2.79, -1.367], [0.94, 0.135, 0.29], undefined, 0.042, 450);
      for (const z of [-1.86, 1.81]) {
        p.rod(tar, [s * 0.796, 0.441, z], [s * 1.16, 0.441, z], 0.88);
        p.rod(steel, [s * 1.16, 0.441, z], [s * 1.18, 0.441, z], 0.473);
      }
    }
  },
  crack(p: Part) {
    for (let i = -13; i < 13; i++) {
      const a = i * 0.18,
        b = a + 0.18;
      const drift = (n: number) => Math.sin(n * 0.8) * 0.105 + 0.091 * Math.cos(n * 2);
      p.rod(0x81bfe0, [drift(i), 0, a], [drift(i + 1), 0, b], 0.096, 3100);
      if (i % 3 === 0)
        p.line(
          0xa5cceb,
          [
            [drift(i), 0, a],
            [0.26, 0.01, b],
            [0.35, 0.01, b + 0.39],
          ],
          0.02,
          1370,
        );
    }
  },
  springBoil(p: Part) {
    // Upwelling breaks into foam and patches of unbroken blue water.
    for (let j = 0; j < 4; j++) {
      const x = 0.32 * Math.sin(j * 5),
        z = 0.57 * j;
      p.ring(0xdef3f1, [x, 0.015, z], 0.61 + 0.16 * j, 0.53 + 0.17 * j, [1.57, 0, 0]);
      for (let i = 0; i < 11; i++) {
        const angle = 4 * i + j,
          r = 0.45 * Math.sin(13 * i + 5 * j),
          w = 0.045 + 0.083 * Math.abs(Math.sin(i + j));
        p.fragment(
          i % 3 ? 0xd7e9e8 : 0x61a7a5,
          [x + r * Math.sin(angle), 0.042 + 0.077 * Math.sin(i * 11 + j), z + r * Math.cos(angle)],
          [w, 0.12, w],
          [i, j, 0.16],
        );
      }
    }
  },
  bubbles(p: Part) {
    for (let i = 0; i < 23; i++)
      p.ring(
        0xb6dbdf,
        [0.15 * Math.sin(i * 2.1), 0.008, i * 0.096],
        0.025 + (i % 6) * 0.026,
        0.056 + (i % 5) * 0.019,
        [1.57, 0, 0],
      );
  },
};
