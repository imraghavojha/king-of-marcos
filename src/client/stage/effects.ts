import * as table from '../../shared/stage-table.ts';
import { Part, oak, paper, steel, tar, red, brass, wood, blue, yellow } from './kit.ts';
const sides = [-1, 1];
export const effects = {
  // Two lengths of the field crew's rope light. Bake all 28 pools into
  // one mesh. They stay visible from both ends with the banks off.
  laneLights(p: Part) {
    for (const side of sides) {
      const x = side < 0 ? -4.86 : 7.5;
      for (let k = -6; k <= 7; k++) {
        const z = k * 6.25;
        p.rod(tar, [x, 0, z - 0.68], [x, 0, z + 0.68], 0.092);
        p.rod(side < 0 ? 0xffb06a : 0xffe4ac, [x, 0.032, z - 0.61], [x, 0.032, z + 0.61], 0.071, 130);
      }
    }
  },
  wetPrint(p: Part) {
    p.egg(0x1c343d, [0, 0.014, -0.056], [0.132, 0.011, 0.204]);
    p.egg(0x1c343d, [0, 0.014, 0.094], [0.11, 0.011, 0.094]);
    for (let j = 0; j < 3; j++) p.egg(0x4e737c, [0.063 + j * 0.011, 0.014, 0.14 + j * 0.045], [0.018, 0.012, 0.021]);
  },
  // What a stone in the air throws on the ground where it will come down. A metre across at size 1, and it grows with the stone.
  stoneShade(p: Part) {
    p.egg(0x23221f, [0, 0.008, 0], [0.42, 0.007, 0.4]);
    p.egg(0x34322e, [0.03, 0.005, -0.02], [0.5, 0.005, 0.48]);
  },
  // The independent half-metre pieces of the balcony light string pivot
  // as the ladder catches them.
  festive(p: Part) {
    p.rod(0x254234, [0, 0, 0], [0, 0, -0.51], 0.019);
    p.rod(0x2f3529, [0, 0, -0.26], [0, -0.072, -0.26], 0.034);
    p.egg(0xffc274, [0, -0.093, -0.26], [0.054, 0.094, 0.054], undefined, 5);
  },
  // A flattened underwater silhouette, seen foreshortened through the
  // narrow well in Still Water. The hands and bubbles have separate timing.
  lakeShadow(p: Part) {
    const dark = 0x0d2927;
    p.egg(dark, [0, 0.005, 0], [0.76, 0.04, 0.45]);
    p.egg(0x102321, [-0.49, 0.008, 0], [0.28, 0.042, 0.26]);
    for (const s of sides) {
      p.egg(dark, [0.61, 0.001, s * 0.107], [0.83, 0.035, 0.149], [0, -s * 0.09, 0]);
      p.egg(dark, [1.05, 0, s * 0.143], [0.24, 0.04, 0.1]);
      p.egg(dark, [-0.38, 0.003, s * 0.253], [0.42, 0.035, 0.106], [0, s * 0.46, 0]);
      p.egg(dark, [-0.69, 0.003, s * 0.294], [0.34, 0.031, 0.085], [0, -s * 0.34, 0]);
    }
  },
  tube(p: Part) {
    p.ring(blue, [0, 0, 0], 0.784, 0.784);
    for (let i = -3; i < 4; i++) p.ring(i === 0 ? yellow : tar, [0, 0, 0.031 * i], 0.819 - 0.007 * i * i);
    for (const s of sides)
      p.line(
        red,
        [
          [s * 0.332, -0.129, 0],
          [s * 0.452, 0, 0.09],
          [s * 0.332, 0.129, 0],
        ],
        0.031,
      );
  },
  ball(p: Part) {
    p.egg(0xb05a35, [0, 0, 0], [0.24, 0.24, 0.24]);
    for (let i = 0; i < 3; i++) p.ring(tar, [0, 0, 0], 0.231, 0.231, [i === 2 ? 1.57 : 0, i === 1 ? 1.57 : 0, 0]);
  },
  arrow(p: Part) {
    p.rod(oak, [0, -0.38, 0], [0, 0.37, 0], 0.014);
    p.turn(
      steel,
      [0, 0.37, 0],
      [
        [0, 0],
        [0.024, 0],
        [0, 0.104],
      ],
    );
    for (const s of sides) p.box(paper, [0.016 * s, -0.297, 0], [0.023, 0.151, 0.006]);
  },
  hood(p: Part) {
    p.box(tar, [0, 0, 0], [0.438, 0.427, 0.438], undefined, 0.013);
    for (const y of [-0.18, 0.18]) p.box(brass, [0, y, 0], [0.446, 0.026, 0.446]);
  },
  rock(p: Part) {
    p.egg(0x777066, [0, 0, 0], [0.58, 0.42, 0.53], [0.34, 0.28, -0.43]);
    p.egg(0x80776e, [0.119, 0.015, 0], [0.418, 0.407, 0.37], [0.23, 0.83, 0.19]);
  },
  /** The same one in two halves, after the ground. */
  rockBroken(p: Part) {
    p.fragment(0x777066, [-0.14, -0.03, 0], [0.4, 0.44, 0.5], [0.3, 0.2, 0]);
    p.fragment(0x80776e, [0.19, -0.05, 0], [0.36, 0.4, 0.48], [0.1, 0.9, 0.4]);
  },
  boot(p: Part) {
    p.box(tar, [0, 0.018, 0], [0.121, 0.033, 0.31], undefined, 0.016);
    p.egg(0x795039, [0, 0.067, -0.021], [0.132, 0.091, 0.283]);
    p.box(0x6a4836, [0, 0.116, 0.075], [0.125, 0.167, 0.141], undefined, 0.03);
    for (let i = 0; i < 4; i++)
      p.rod(
        paper,
        [-0.048, 0.101 + i * 0.012, -0.08 + 0.018 * i],
        [0.048, 0.101 + i * 0.012, -0.08 + 0.018 * i],
        0.006,
      );
  },
  knife(p: Part) {
    p.box(steel, [0.071, 0, 0], [0.193, 0.009, 0.043], undefined, 0.004);
    p.box(tar, [-0.086, 0, 0], [0.129, 0.024, 0.041], undefined, 0.01);
    for (let i = 0; i < 3; i++) p.rod(brass, [-0.13 + i * 0.045, 0, 0], [-0.13 + i * 0.045, 0.014, 0], 0.008);
  },
  pistol(p: Part) {
    p.box(tar, [0, 0, 0], [0.192, 0.039, 0.045], undefined, 0.005);
    p.box(0x594235, [-0.068, 0, 0.066], [0.049, 0.04, 0.116], [0, -0.21, 0], 0.009);
    p.ring(steel, [-0.014, 0, 0.039], 0.056, 0.039, [1.57, 0, 0]);
    p.box(steel, [0.042, 0, -0.021], [0.087, 0.014, 0.008]);
  },
  shotgun(p: Part) {
    p.box(wood, [-0.333, 0, 0.042], [0.388, 0.063, 0.134], [0, 0.16, 0], 0.018);
    p.box(steel, [-0.094, 0, 0], [0.163, 0.07, 0.098], undefined, 0.012);
    p.ring(tar, [-0.157, 0, 0.062], 0.117, 0.051, [1.57, 0, 0]);
    for (const s of sides) p.rod(tar, [-0.03, s * 0.019, -0.012], [0.554, s * 0.019, -0.012], 0.037);
    p.box(wood, [0.13, 0, 0.019], [0.28, 0.067, 0.036], undefined, 0.015);
  },
  bottle(p: Part) {
    p.turn(
      0xd6d0c0,
      [0, 0, 0],
      [
        [0.121, 0],
        [0.121, 0.032],
        [0.151, 0.092],
        [0.151, 0.36],
        [0.11, 0.42],
        [0.039, 0.45],
        [0, 0.45],
      ],
    );
    p.rod(brass, [0, 0.441, 0], [0, 0.51, 0], 0.035);
    p.ring(red, [0, 0.509, 0], 0.101, 0.101, [1.57, 0, 0]);
    for (const s of sides) p.box(steel, [s * 0.088, 0.48, 0], [0.014, 0.143, 0.087]);
  },
  hatchet(p: Part) {
    p.rod(oak, [-0.62, 0, 0], [0.61, 0, 0], 0.048);
    p.box(steel, [0.47, 0, 0], [0.145, 0.059, 0.36], undefined, 0.016);
    p.box(tar, [0.47, 0, 0.171], [0.241, 0.037, 0.076]);
  },
  battery(p: Part) {
    p.box(tar, [0, 0.12, 0], [0.393, 0.249, 0.211], undefined, 0.009);
    p.box(0x404344, [0, 0.239, 0], [0.415, 0.03, 0.237]);
    for (const s of sides) {
      p.rod(steel, [s * 0.141, 0.23, 0.05], [s * 0.141, 0.289, 0.05], 0.032);
      p.line(
        s === 1 ? red : tar,
        [
          [s * 0.141, 0.279, 0.05],
          [s * 0.221, 0.307, 0.14],
          [s * 0.21, 0.158, 0.19],
          [s * 0.248, -0.34, 0.153],
          [s * 0.241, -0.41, 0],
        ],
        0.012,
      );
    }
  },
  keys(p: Part) {
    p.ring(steel, [0, 0, 0], 0.069, 0.069, [1.57, 0, 0]);
    p.box(yellow, [0.013, 0, 0.075], [0.049, 0.01, 0.094], [0, 0.15, 0], 0.004);
    for (const s of sides) {
      p.rod(brass, [s * 0.021, 0, -0.023], [s * 0.057, 0, -0.087], 0.01);
      p.box(brass, [s * 0.058, 0, -0.077], [0.024, 0.01, 0.019]);
    }
  },
  mesh(p: Part) {
    for (let i = 0; i < 25; i++) p.rod(wood, [-4 + 0.333 * i, 0, 0], [-4 + 0.333 * i, 1.48, 0], 0.017);
    for (let i = 0; i < 8; i++)
      p.rod(i === 7 ? oak : wood, [-4, 0.21 * i, 0], [4, 0.21 * i, 0], i === 7 ? 0.042 : 0.018);
    for (let i = 0; i < 13; i++) p.egg(oak, [-4 + 0.666 * i, 1.48, 0], [0.177, 0.134, 0.146]);
  },
  spool(p: Part) {
    p.rod(red, [-0.111, 0, 0], [0.111, 0, 0], 0.29);
    for (const s of sides) p.rod(steel, [s * 0.11, 0, 0], [s * 0.134, 0, 0], 0.411);
    p.rod(tar, [-0.159, 0, 0], [0.159, 0, 0], 0.062);
  },
  wire(p: Part) {
    p.line(
      red,
      [
        [0, 0, 0],
        [0.144, 0.011, -0.87],
        [-0.084, 0.02, -2],
        [0.104, 0.021, -3.11],
        [0, 0, -4],
      ],
      0.03,
    );
  },
  flash(p: Part) {
    for (let i = 0; i < 46; i++) {
      const z = (i + 0.5) / 23 - 1,
        a = i * 2.39996,
        r = Math.sqrt(1 - z * z),
        x = r * Math.cos(a),
        y = r * Math.sin(a),
        l = 0.82 + 0.16 * Math.sin(17 * i);
      p.rod(i % 3 ? yellow : 0xff7140, [x * l * 0.71, y * l * 0.71, z * l * 0.71], [x * l, y * l, z * l], 0.012, 9900);
    }
  },
  wheelRim(p: Part) {
    p.ring(tar, [0, 0, 0], 0.56);
    p.ring(tar, [0, 0, 0.08], 0.56);
    p.ring(steel, [0, 0, 0.121], 0.471);
  },
  sill(p: Part) {
    for (const s of sides) p.box(0xd5d1c8, [s * 0.54, 1.063, 0], [0.119, 2.127, 0.152], undefined, 0.009);
    p.box(0xd5d1c8, [0, 2.124, 0], [1.214, 0.12, 0.154], undefined, 0.008);
    p.box(steel, [0, 0.009, 0], [1.08, 0.019, 0.172]);
  },
  stripe(p: Part) {
    p.box(0xf3e0bd, [0, 0.003, 0], [1.91, 0.006, 0.098], undefined, 0, 14);
  },
  table(p: Part) {
    p.box(oak, [0, table.board, 0], table.top, undefined, 0.027);
    for (const [x, z] of table.legs) p.rod(steel, [x, 0, z], [x, table.length, z], table.leg);
  },
  tray(p: Part) {
    p.box(red, [0, 0.018, 0], [0.512, 0.034, 0.399], undefined, 0.013);
    for (const s of sides) p.box(red, [s * 0.25, 0.044, 0], [0.025, 0.044, 0.392]);
    p.rod(steel, [0.053, 0.063, -0.071], [0.211, 0.063, 0.099], 0.009);
    p.rod(wood, [0.049, 0.062, -0.092], [0.117, 0.063, -0.021], 0.029);
  },
  vanRear(p: Part) {
    p.box(tar, [0, 0.359, 0.028], [2.39, 0.166, 0.327], undefined, 0.022);
    for (const s of sides) {
      p.box(0xc4baa3, [s * 0.458, 1.527, 0.007], [0.901, 1.952, 0.041], undefined, 0.042);
      p.box(blue, [s * 0.458, 1.886, 0.036], [0.72, 0.735, 0.04], undefined, 0.04);
      p.box(red, [s * 0.457, 1.223, 0.041], [0.901, 0.312, 0.055]);
      p.box(tar, [s * 0.096, 1.147, 0.093], [0.078, 0.237, 0.058], undefined, 0.02);
      p.box(red, [s * 0.823, 2.611, 0.04], [0.48, 0.139, 0.064], undefined, 0.023, 960);
      for (let i = 0; i < 3; i++)
        p.box(
          i < 2 ? red : paper,
          [s * 1.017, 0.684 + 0.16 * i, 0.048],
          [0.151, 0.129, 0.054],
          undefined,
          0.014,
          i < 2 ? 220 : 0,
        );
    }
  },
};
