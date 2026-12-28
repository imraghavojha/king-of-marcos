import { redCloth } from './red-cloth.ts';
import { Part, brass, oak, wood, tar, steel, red, paper, blue, yellow } from './kit.ts';

const sides = [-1, 1];
export const business = {
  /** Four badly painted faces under a red title, one corner torn off. */
  playbill(p: Part) {
    p.box(paper, [0, 0.03, 0], [0.5, 0.64, 0.008]);
    p.box(paper, [-0.07, -0.32, 0], [0.36, 0.09, 0.008], [0, 0, 0.12]);
    p.box(red, [0, 0.29, 0.006], [0.44, 0.075, 0.004]);
    p.box(tar, [0, 0.225, 0.006], [0.36, 0.018, 0.004]);
    for (let i = 0; i < 4; i++) {
      const x = (i % 2 ? 1 : -1) * 0.112, y = i < 2 ? 0.1 : -0.13;
      p.egg([blue, 0x95372e, 0x758289, 0x39443e][i], [x, y - 0.085, 0.005], [0.15, 0.07, 0.01]);
      p.egg([0xb07857, 0x8a5a3e, 0xbf8562, 0x9d6b4a][i], [x, y, 0.006], [0.09, 0.125, 0.012]);
      p.egg(tar, [x, y + 0.05, 0.007], [0.1, 0.05, 0.012]);
      for (const s of sides) p.egg(tar, [x + 0.019 * s, y + 0.008 * s, 0.013], [0.014, 0.018, 0.004]);
      p.box(red, [x, y - 0.034, 0.013], [0.036, 0.008, 0.003], [0, 0, 0.3 - 0.2 * i]);
    }
    for (const s of sides) p.egg(steel, [0.22 * s, 0.33, 0.008], [0.016, 0.016, 0.01]);
  },
  lecternStand(p: Part) {
    p.box(wood, [0, 0.07, -0.49], [0.46, 0.12, 0.35]);
    p.box(oak, [0, 0.56, -0.49], [0.106, 1, 0.106]);
    p.box(wood, [0, 1.09, -0.49], [0.62, 0.052, 0.46], [0.34, 0, 0]);
    p.box(brass, [0, 1.05, -0.27], [0.62, 0.048, 0.015]);
    p.box(red, [0, 0.81, -0.691], [0.386, 0.551, 0.021]);
    p.ring(brass, [0, 0.87, -0.711], 0.163);
  },
  mess(p: Part) {
    p.box(oak, [0, 0.754, 0], [3.98, 0.058, 0.5]);
    p.box(wood, [0, 0.435, 0.5], [3.99, 0.068, 0.324]);
    for (const x of [-1.66, 1.66]) {
      p.box(wood, [x, 0.22, 0.5], [0.085, 0.44, 0.306]);
      for (const side of sides) p.box(steel, [x, 0.37, side * 0.163], [0.076, 0.74, 0.046], [0.22 * side, 0, 0]);
    }
    for (let n = 0; n < 4; n++) {
      const x = (n - 1.5) * 0.98;
      p.turn(
        0x71614e,
        [x, 0.784, 0.02],
        [
          [0, 0],
          [0.092, 0],
          [0.154, 0.087],
          [0.147, 0.091],
          [0.091, 0.014],
          [0, 0.014],
        ],
      );
      p.rod(0xb48544, [x, 0.84, 0.02], [x, 0.85, 0.02], 0.247);
      p.rod(steel, [x, 0.841, 0.03], [x - 0.146, 0.918, 0.132], 0.011);
      p.rod(steel, [x + 0.231, 0.784, 0.08], [x + 0.231, 0.904, 0.08], 0.106);
    }
  },
  shades(p: Part) {
    for (const side of sides) {
      p.egg(0x303337, [side * 0.036, 0.012, 0], [0.064, 0.013, 0.049]);
      p.rod(tar, [side * 0.065, 0.011, 0], [side * 0.047, 0.015, 0.107], 0.007);
    }
    p.rod(brass, [-0.02, 0.017, 0], [0.02, 0.017, 0], 0.009);
  },
  stream(p: Part) {
    p.rod(0x61391c, [0, 0, 0], [0.033, -0.147, 0], 0.011);
  },
  brick(p: Part) {
    p.box(0x974f39, [0, 0, 0], [0.23, 0.078, 0.105], undefined, 0.01);
  },
  plaster(p: Part) {
    p.box(0xd6caba, [0, 0, 0], [1.42, 1.07, 0.05]);
  },
  shawl(p: Part) {
    p.egg(0xb08967, [0, -0.21, 0.12], [0.535, 0.64, 0.214]);
    for (const s of sides) {
      p.rod(0xb08967, [s * 0.202, 0.024, 0.066], [s * 0.167, -0.41, -0.166], 0.154);
      p.rod(0x753637, [s * 0.173, -0.37, -0.144], [s * 0.169, -0.39, -0.156], 0.161);
    }
  },
  shield(p: Part) {
    p.rod(wood, [0, -0.024, 0], [0, 0.024, 0], 0.77);
    p.ring(steel, [0, 0.026, 0], 0.746, 0.746, [1.57, 0, 0]);
    p.egg(steel, [0, 0.03, 0], [0.223, 0.137, 0.223]);
  },
  spray(p: Part) {
    for (let i = 0; i < 14; i++)
      p.line(
        0x99b1bd,
        [
          [0, 0, 0],
          [0.045 * Math.cos(i), -0.26, 0.081],
          [0.18 * Math.cos(i), -0.75 - 0.034 * i, 0.25 + 0.088 * Math.sin(i)],
        ],
        0.009,
      );
  },
  fallenBoard(p: Part) {
    p.box(tar, [0, 0, 0], [4.91, 3.77, 1.53], undefined, 0.081);
    for (const s of sides) {
      for (const t of sides) p.box(steel, [2.42 * s, 0, t * 0.78], [0.055, 3.73, 0.041]);
      p.box(0x612b32, [0, 0, s * 0.79], [4.69, 3.54, 0.067]);
      p.box(tar, [0, 0, s * 0.83], [4.43, 3.12, 0.06]);
      for (let i = -2; i < 3; i++) p.box(blue, [0, 0.51 * i, s * 0.88], [4.27, 0.024, 0.015]);
      p.box(steel, [0, s * 1.85, 0], [4.92, 0.068, 1.63]);
    }
  },
  /** Lit bars of a scoreboard figure. */
  segment(p: Part) {
    p.rod(0xff5630, [-0.3, 0, 0], [0.3, 0, 0], 0.13, 420);
  },
  segmentShort(p: Part) {
    p.rod(0xff5630, [-0.42, 0, 0], [0.42, 0, 0], 0.13, 420);
  },
  truss(p: Part) {
    p.rod(steel, [-2.14, 0, 0], [2.14, 0, 0], 0.06);
    for (const s of sides) p.rod(tar, [s * 1.92, 0.03, 0], [s * 1.92, 1.64, 0], 0.034);
  },
  staff(p: Part) {
    p.rod(oak, [-1.42, 0, 0], [0.57, 0, 0], 0.054);
    p.rod(brass, [-1.44, 0, 0], [-1.27, 0, 0], 0.079);
    p.egg(brass, [-1.49, 0, 0], [0.156, 0.16, 0.16]);
  },
  banquet(p: Part) {
    p.box(wood, [0, 0.76, 0], [1.19, 0.08, 3.74]);
    for (const s of sides) {
      for (const t of sides) p.box(oak, [s * 0.48, 0.39, t * 1.4], [0.092, 0.78, 0.092]);
      for (let j = -2; j <= 2; j++) {
        const z = 0.706 * j;
        p.rod(paper, [s * 0.38, 0.8, z], [s * 0.38, 0.833, z], 0.31);
        p.rod(steel, [s * 0.21, 0.8, z + 0.17], [s * 0.21, 0.952, z + 0.17], 0.083);
        p.box(steel, [s * 0.39, 0.82, z + 0.21], [0.228, 0.009, 0.026]);
      }
    }
  },
  charge(p: Part) {
    for (const i of [-1, 0, 1]) p.rod(red, [i * 0.076, -0.186, 0], [i * 0.076, 0.201, 0], 0.074);
    for (const s of sides) p.box(tar, [0, s * 0.115, 0], [0.252, 0.048, 0.086]);
    p.line(
      oak,
      [
        [0, 0.203, 0],
        [0.117, 0.301, 0.064],
        [0.21, 0.212, 0.085],
        [0.214, -0.268, 0.11],
      ],
      0.018,
    );
  },
  coats(p: Part) {
    for (const x of sides) {
      p.rod(steel, [x * 1.59, 0, 0], [x * 1.59, 1.92, 0], 0.044);
      p.rod(tar, [x * 1.59, 0.05, -0.38], [x * 1.59, 0.05, 0.38], 0.062);
    }
    p.rod(steel, [-1.66, 1.89, 0], [1.66, 1.89, 0], 0.041);
    for (let j = 0; j < 5; j++) {
      const x = (j - 2) * 0.61,
        c = [blue, 0x95372e, 0x758289, 0x39443e, 0xc3a067][j];
      p.ring(steel, [x, 1.847, 0], 0.083, 0.126);
      // Padded, in five rolls with a seam between them, and a hood that hangs down behind the collar. One round box with a ball on it looked like a toy.
      for (let q = 0; q < 5; q++) p.box(c, [x, 1.128 + q * 0.139, 0], [0.42 + 0.018 * Math.sin(q * 2.3 + j), 0.146, 0.158 + 0.012 * (q % 2)], undefined, 0.055);
      p.box(c, [x, 1.752, -0.01], [0.23, 0.085, 0.15], [0.12, 0, 0], 0.036);
      p.egg(c, [x, 1.688, -0.075], [0.3, 0.2, 0.13], [0.25, 0, 0]);
      p.box(tar, [x, 1.748, 0.012], [0.165, 0.092, 0.115], [0.12, 0, 0], 0.03);
      p.box(tar, [x, 1.42, 0.086], [0.01, 0.637, 0.012]);
      for (const s of sides) {
        p.rod(oak, [x, 1.793, 0], [x + 0.236 * s, 1.692, 0], 0.026);
        p.egg(c, [x + s * 0.231, 1.385, 0], [0.132, 0.687, 0.17], [0.16, 0, 0.105 * s]);
        p.box(tar, [x + s * 0.253, 1.079, -0.05], [0.108, 0.064, 0.113]);
      }
    }
  },
  comedy(p: Part) {
    // A pair of hand-painted flats, open at the waist and below the knee.
    for (const s of sides) {
      const z = s * 0.57;
      p.box(red, [0, 0, z], [2.68, 0.55, 0.05]);
      p.box(0xba4339, [-0.03, 0.497, z], [1.35, 0.55, 0.05]);
      for (const x of [-0.32, 0.29]) p.box(blue, [x, 0.49, z + s * 0.033], [0.51, 0.39, 0.02]);
      p.box(paper, [0, 0.102, z + s * 0.035], [2.68, 0.053, 0.022]);
      for (const x of [-0.91, 0.91]) {
        p.rod(tar, [x, -0.241, z], [x, -0.241, z + s * 0.041], 0.514);
        p.rod(steel, [x, -0.241, z + s * 0.041], [x, -0.241, z + s * 0.068], 0.24);
      }
      for (const sign of sides)
        p.rod(oak, [sign * 0.61 - 0.133, 0.19, 0.48 * s], [sign * 0.61 + 0.133, 0.19, 0.48 * s], 0.039);
      p.box(yellow, [1.24, 0.035, z + s * 0.049], [0.151, 0.14, 0.03]);
    }
    for (const x of [-1.32, 1.32]) p.box(wood, [x, 0, 0], [0.04, 0.53, 1.1]);
  },
  /** The painted footbridge of the play: an arch on castors, high enough to stand on and light enough to fly. */
  setBridge(p: Part) {
    p.box(oak, [0, 0.78, 0], [3.3, 0.08, 1.25]);
    for (const z of [-0.62, 0.62]) {
      for (let i = -4; i < 4; i++) {
        // Ribs that shorten toward the middle make the painted arch.
        const x = (i + 0.5) * 0.41,
          h = 0.16 + 0.52 * (x / 1.64) ** 2;
        p.box(i % 2 ? 0x8a3a35 : 0x9b443d, [x, 0.74 - h / 2, z], [0.4, h, 0.035]);
        p.rod(red, [x, 0.8, z], [x, 1.5, z], 0.035);
      }
      p.rod(red, [-1.65, 1.52, z], [1.65, 1.52, z], 0.07);
      p.rod(red, [-1.65, 1.16, z], [1.65, 1.16, z], 0.045);
      p.box(paper, [0, 0.72, z * 1.04], [3.3, 0.05, 0.02]);
      for (const s of sides) p.rod(tar, [s * 1.45, 0.11, z - 0.05], [s * 1.45, 0.11, z + 0.05], 0.22);
    }
  },
  mask(p: Part) {
    p.egg(paper, [0, 0, 0], [0.167, 0.104, 0.229]);
    for (const s of sides) p.egg(tar, [0.034 * s, 0.047, -0.028], [0.044, 0.012, 0.021]);
    p.egg(paper, [0, 0.055, 0.002], [0.028, 0.039, 0.067]);
  },
  sliders(p: Part) {
    p.box(tar, [0, 0, 0], [0.82, 0.294, 0.48], undefined, 0.023);
    for (let i = -4; i <= 4; i++) {
      p.box(steel, [i * 0.08, 0.15, 0], [0.016, 0.009, 0.32]);
      p.box(i % 2 ? red : paper, [i * 0.08, 0.177, 0.096 * Math.sin(i * 7)], [0.055, 0.043, 0.04]);
      p.box(yellow, [i * 0.08, 0.157, -0.204], [0.022, 0.014, 0.024], undefined, 0, 360);
    }
  },
  // slungPose looks down the roll along +z. +y faces out of the pack.
  clothRoll(p: Part) {
    const x = -0.05, y = 0.041;
    const wrap = (c: number, start: number, end: number, d: number) => p.rod(c, [x, y, start], [x, y, end], d);
    wrap(0x982129, -0.29, 0.16, 0.127);
    wrap(0x601721, -0.296, 0.164, 0.101);
    wrap(0x381d20, -0.298, 0.166, 0.044);
    // A turned-under edge, a narrow selvedge and two canvas loops secured to the bag.
    p.box(0xb83632, [x - 0.028, y + 0.056, -0.065], [0.032, 0.009, 0.449], [0, 0, 0.46]);
    wrap(0xd69d53, -0.278, -0.27, 0.129);
    for (const z of [-0.16, 0.092]) {
      wrap(0x383627, z - 0.015, z + 0.015, 0.136);
      p.box(0x494735, [0.009, y, z], [0.068, 0.024, 0.03]);
      p.box(0x817053, [x, y + 0.068, z], [0.028, 0.006, 0.038]);
    }
  },
  curtain(p: Part) { redCloth(p, 'hanging'); },
  windowCloth(p: Part) { redCloth(p, 'window'); },
  deskCloth(p: Part) { redCloth(p, 'desk'); },
  flask(p: Part) {
    p.turn(
      0x486354,
      [0, 0, 0],
      [
        [0, 0],
        [0.065, 0],
        [0.063, 0.266],
        [0.052, 0.289],
        [0.043, 0.29],
        [0.043, 0.317],
        [0, 0.317],
      ],
    );
    for (const h of [0.012, 0.25, 0.293]) p.rod(steel, [0, h, 0], [0, h + 0.019, 0], h > 0.29 ? 0.096 : 0.132);
    p.line(
      tar,
      [
        [0.045, 0.219, 0],
        [0.101, 0.204, 0],
        [0.101, 0.069, 0],
        [0.047, 0.057, 0],
      ],
      0.017,
    );
  },
  cup(p: Part) {
    p.turn(
      steel,
      [0, 0, 0],
      [
        [0, 0],
        [0.047, 0],
        [0.056, 0.082],
        [0.049, 0.082],
        [0.038, 0.007],
        [0, 0.007],
      ],
    );
    p.rod(0x4b342b, [0, 0.053, 0], [0, 0.061, 0], 0.091);
    p.ring(tar, [0.061, 0.04, 0], 0.046, 0.061);
  },
  bellLead(p: Part) {
    p.line(
      oak,
      [
        [0, 2.43, 0],
        [-0.31, 2.66, -1.14],
        [-0.51, 2.45, -3.46],
        [-0.49, 1.52, -3.65],
        [0.12, 0.69, -3.79],
        [0.68, 0.21, -3.83],
      ],
      0.032,
    );
    p.ring(tar, [0, 2.44, 0], 0.18);
    p.rod(steel, [0, 2.52, 0], [0, 3.77, 0], 0.038);
  },
  crook(p: Part) {
    p.box(tar, [0, 0.017, 0], [0.09, 0.058, 0.092]);
    p.line(
      steel,
      [
        [0, 0, 0],
        [0, 1.2, 0],
        [-0.61, 1.2, -0.4],
        [-0.61, 1.06, -0.4],
      ],
      0.026,
    );
    p.rod(brass, [-0.61, 1.023, -0.4], [-0.61, 1.088, -0.4], 0.057);
  },
  print(p: Part) {
    p.egg(0x655e52, [0, 0, -0.057], [0.121, 0.012, 0.167]);
    p.box(0x61594e, [0, 0.001, 0.058], [0.104, 0.009, 0.071]);
  },
  pendant(p: Part) {
    p.rod(tar, [0, 0.04, 0], [0, 1.87, 0], 0.013);
    p.rod(tar, [0, 0.05, 0], [0, 0.145, 0], 0.078);
  },
  coldBulb(p: Part) {
    p.rod(brass, [0, 0, 0], [0, 0.077, 0], 0.053);
    p.egg(0xc4b9aa, [0, -0.062, 0], [0.103, 0.144, 0.103]);
  },
  headlamp(p: Part) {
    p.rod(brass, [0, 0, 0], [0, 0.077, 0], 0.053);
    p.egg(0xffe6ae, [0, -0.062, 0], [0.103, 0.144, 0.103], undefined, 6100);
  },
  tent(p: Part) {
    for (let i = -6; i <= 6; i++)
      p.box(i % 2 ? paper : 0x9a3732, [i * 0.474, 0, 0], [0.478, 0.059, 2.33], [0.116, 0, 0]);
    for (const s of sides) p.rod(wood, [3 * s, -3.04, 0], [3 * s, 0.077, 0], 0.079);
    p.rod(oak, [-3.12, 0.043, 0], [3.12, 0.043, 0], 0.086);
  },
  lastPage(p: Part) {
    p.box(paper, [0, 0.005, 0], [0.363, 0.009, 0.501], undefined, 0.003);
    for (let i = 0; i < 14; i++) p.box(0x98816c, [0, 0.01, i * 0.029 - 0.173], [0.317, 0.002, 0.0018]);
    p.box(0xa76561, [-0.103, 0.011, 0], [0.0016, 0.002, 0.463]);
    p.rod(tar, [0.2, 0.009, 0.08], [0.231, 0.009, -0.08], 0.011);
    p.rod(brass, [0.197, 0.009, 0.092], [0.2, 0.009, 0.08], 0.004);
  },
  register(p: Part) {
    p.box(wood, [0, 0, 0], [0.804, 0.053, 0.62]);
    for (const s of sides) {
      p.box(paper, [s * 0.19, 0.039, 0], [0.367, 0.033, 0.58]);
      for (let i = 0; i < 20; i++) {
        const x = s * 0.19 - 0.135,
          z = i * 0.026 - 0.25;
        p.box(0x684236, [x + 0.089, 0.058, z], [0.142 + 0.054 * Math.cos(i * 7 + s), 0.003, 0.005]);
        p.box(tar, [x + 0.252, 0.058, z], [0.046, 0.003, 0.005]);
      }
    }
  },
  juke(p: Part) {
    p.box(wood, [0, 0.65, 0], [0.94, 1.3, 0.621], undefined, 0.099);
    p.box(tar, [0, 0.62, 0.314], [0.794, 1.11, 0.08], undefined, 0.033);
    for (const s of sides) p.rod(red, [s * 0.346, 0.12, 0.37], [s * 0.346, 0.976, 0.37], 0.058, 420);
    p.ring(yellow, [0, 0.902, 0.371], 0.55);
    for (let i = -6; i <= 6; i++) p.box(steel, [0.046 * i, 0.337, 0.37], [0.021, 0.411, 0.023]);
  },
  phone(p: Part) {
    p.box(tar, [0, 0.012, 0], [0.089, 0.02, 0.173], undefined, 0.009);
    p.box(0x486b81, [0, 0.024, 0], [0.078, 0.004, 0.154], undefined, 0, 145);
    for (let i = 0; i < 5; i++)
      p.rod(steel, [0.013, 0.026, 0.032], [0.034 * Math.cos(i * 2), 0.026, 0.068 * Math.sin(i * 2)], 0.002);
    for (const s of sides) p.ring(tar, [s * 0.03 + 0.168, 0.024, 0.084], 0.063, 0.046, [Math.PI / 2, 0, 0]);
    p.rod(steel, [0.103, 0.024, 0.077], [0.231, 0.024, 0.077], 0.005);
  },
  fish(p: Part) {
    p.egg(steel, [0, 0, 0], [0.36, 0.067, 0.11]);
    for (const s of sides) p.egg(blue, [0.188, 0, 0.031 * s], [0.092, 0.02, 0.042], [0, -s * 0.79, 0]);
  },
  plank(p: Part) {
    p.box(oak, [0, 0, 0], [0.215, 0.087, 2.54]);
    for (const s of sides) p.box(tar, [0, 0, s * 0.996], [0.218, 0.092, 0.075]);
  },
  broom(p: Part) {
    p.rod(oak, [0, 0.08, 0], [0, 1.36, 0.39], 0.034);
    p.box(wood, [0, 0.098, 0], [0.676, 0.043, 0.103]);
    p.box(0xcfa765, [0, 0.048, 0], [0.661, 0.073, 0.092]);
  },
  gull(p: Part) {
    // Several birds share one draw. The two wing angles are alternate beats.
    birdFlight(p, 1);
  },
  glide(p: Part) {
    birdFlight(p, -1);
  },
  leaf(p: Part) {
    p.box(paper, [0, 0, 0], [0.221, 0.003, 0.257]);
    p.box(paper, [0, 0.009, 0.145], [0.221, 0.003, 0.038], [-0.5, 0, 0]);
    for (let r = 0; r < 5; r++) p.box(0x756961, [-0.009, 0.002, 0.02 * r - 0.08], [0.136, 0.001, 0.003]);
  },
  scree(p: Part) {
    // A dark core, and on its slope broken concrete: a few large pieces low down, many small ones between them, bars out of the large ones.
    p.fragment(0x4a443d, [0, -0.29, 0], [22, 4.28, 22], [0, 0.72, 0]);
    const tones = [0x8d867b, 0x77716a, 0x69635b, 0x7e766b, 0x5c564f, 0x74695c];
    for (let i = 0; i < 230; i++) {
      const dice = (k: number) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
      const a = i * 2.4, r = 10.9 * Math.sqrt((i + 0.5) / 230) * (0.9 + 0.2 * dice(1)), x = r * Math.sin(a), z = r * Math.cos(a);
      const compact = Math.max(0, 1 - r / 11), h = 0.02 + 1.7 * compact, big = i % 9 === 4, s = big ? 2.3 + 1.5 * dice(2) : 0.5 + 1.5 * dice(2) ** 2;
      const tilt = 0.75 * (dice(3) - 0.5) - 0.15, roll = 0.8 * (dice(4) - 0.5);
      p.stone(tones[i % tones.length], [x, h + s * 0.08, z], [s * (0.8 + 0.7 * dice(5)), s * (0.24 + 0.3 * dice(6)), s], [tilt + (dice(7) < 0.35 ? Math.PI : 0), a, roll], i, big && i % 2 === 0);
      if (big) {
        p.rod(0x4b352a, [x, h, z], [x + 0.3, h + 0.6, z + 0.7], 0.06);
        p.rod(0x4b352a, [x + 0.3, h + 0.6, z + 0.7], [x + 0.75, h + 0.55, z + 1.1], 0.06);
      }
      if (i % 11 === 0) p.stone(0x784337, [x + 0.26, h + 0.3, z + 0.2], [0.8, 0.3, 0.5], [0.47 * i, a, -0.44], i);
    }
  },
};
function birdFlight(p: Part, beat: number) {
  for (let i = 0; i < 12; i++) {
    const x = 6 * Math.sin(4.78 * i),
      y = 1.8 * Math.cos(i * 28),
      z = i * 0.43;
    p.rod(tar, [x, y, z - 0.19], [x, y, z + 0.16], 0.089);
    for (const s of sides) {
      const elbow: [number, number, number] = [x + 0.212 * s, y + 0.111 * beat, z - 0.03];
      p.rod(tar, [x, y, z], elbow, 0.079);
      p.rod(tar, elbow, [x + 0.467 * s, y + 0.29 * beat, z + 0.145], 0.044);
    }
  }
}
