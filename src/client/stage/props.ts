import { Part, steel, brass, tar, red, wood, oak, paper, yellow, blue } from './kit.ts';

const sides = [-1, 1],
  flat: [number, number, number] = [Math.PI / 2, 0, 0];
function chest(p: Part, w: number, h: number, d: number, y = 0) {
  p.box(wood, [0, y + h / 2, 0], [w, h, d], undefined, 0.012);
  for (const s of sides) {
    p.box(oak, [0, y + h / 2, (s * d) / 2], [w * 0.94, h * 0.72, 0.014]);
    for (const x of sides) p.box(tar, [x * w * 0.36, y + h / 2, s * (d / 2 + 0.012)], [0.04, h, 0.018]);
    p.box(tar, [s * w * 0.36, y + h, 0], [0.04, 0.012, d]);
  }
}
function book(p: Part) {
  p.box(0x623a30, [0.167, 0, 0], [0.34, 0.022, 0.438], undefined, 0.009);
  p.box(paper, [0.167, 0.029, 0], [0.313, 0.049, 0.41], undefined, 0.009);
  for (let i = 0; i < 12; i++)
    p.box(0x9c805d, [0.154, 0.054, i * 0.027 - 0.16], [0.21 - (i % 4) * 0.017, 0.002, 0.003]);
  p.box(0xaa5139, [0.29, 0.054, 0], [0.004, 0.002, 0.37]);
}
function breaker(p: Part) {
  p.box(blue, [0, 0, 0], [0.56, 0.76, 0.24], undefined, 0.028);
  p.box(tar, [0, 0.025, 0.124], [0.49, 0.62, 0.022]);
  for (const s of sides) {
    p.box(yellow, [s * 0.18, 0.02, 0.154], [0.067, 0.32, 0.06], undefined, 0.008);
    for (let i = 0; i < 4; i++) p.box(tar, [s * 0.18, i * 0.07 - 0.09, 0.19], [0.073, 0.019, 0.006], [0, 0, 0.37]);
    p.rod(steel, [s * 0.16, -0.37, 0], [s * 0.16, -1, 0], 0.049);
    for (const y of sides) p.rod(steel, [s * 0.235, y * 0.33, 0.1], [s * 0.235, y * 0.33, 0.14], 0.023);
  }
  p.box(0xdac99c, [0, -0.23, 0.145], [0.24, 0.067, 0.01]);
  p.rod(brass, [-0.145, 0, 0.163], [0.145, 0, 0.163], 0.062);
}
export const models = {
  door(p: Part) {
    p.box(0x896548, [0.48, 1.035, 0], [0.96, 2.07, 0.058], undefined, 0.012);
    for (const s of sides) {
      for (const h of [0.55, 1.51]) p.box(0x967557, [0.48, h, s * 0.032], [0.74, 0.79, 0.012], undefined, 0.006);
      p.box(tar, [0.86, 1, s * 0.051], [0.083, 0.235, 0.03], undefined, 0.012);
      p.rod(brass, [0.86, 1, s * 0.065], [0.86, 1, s * 0.123], 0.037);
      p.rod(brass, [0.86, 1, s * 0.123], [0.714, 1, s * 0.123], 0.028);
    }
    for (const h of [0.2, 1, 1.84]) p.rod(steel, [0, h, 0], [0, h + 0.13, 0], 0.035);
  },
  latch(p: Part) {
    p.box(tar, [0, 0, 0], [0.39, 0.155, 0.038], undefined, 0.009);
    for (const s of sides) p.box(steel, [s * 0.12, 0, 0.045], [0.062, 0.123, 0.074]);
    p.rod(brass, [-0.182, 0, 0.067], [0.214, 0, 0.067], 0.048);
    p.ring(red, [0, -0.11, 0.092], 0.125, 0.185);
  },
  breaker,
  lever(p: Part) {
    for (const s of sides) p.rod(steel, [s * 0.098, 0, 0], [s * 0.098, 0, 0.19], 0.022);
    p.rod(red, [-0.14, 0, 0.2], [0.14, 0, 0.2], 0.068);
    for (const s of sides) p.rod(brass, [s * 0.139, 0, 0.2], [s * 0.153, 0, 0.2], 0.05);
  },
  control(p: Part) {
    chest(p, 0.55, 0.47, 0.43);
    p.box(tar, [0, 0.493, 0], [0.59, 0.055, 0.45], undefined, 0.01);
    p.rod(brass, [0, 0.49, 0], [0, 0.56, 0], 0.109);
    for (const s of sides) p.rod(red, [s * 0.21, 0.495, 0.1], [s * 0.21, 0.55, 0.1], 0.04);
  },
  plunger(p: Part) {
    p.rod(steel, [0, -0.29, 0], [0, 0, 0], 0.049);
    p.rod(red, [-0.21, 0, 0], [0.21, 0, 0], 0.074);
    for (const s of sides) p.rod(tar, [s * 0.18, 0, 0], [s * 0.198, 0, 0], 0.079);
  },
  lamp(p: Part) {
    p.turn(
      tar,
      [0, 0, 0],
      [
        [0, 0.002],
        [0.108, 0.002],
        [0.113, 0.044],
        [0.089, 0.075],
        [0.063, 0.092],
        [0.073, 0.1],
      ],
    );
    p.turn(
      blue,
      [0, 0, 0],
      [
        [0.072, 0.267],
        [0.113, 0.274],
        [0.115, 0.292],
        [0.061, 0.34],
        [0.046, 0.387],
        [0, 0.393],
      ],
    );
    for (const s of sides) p.rod(brass, [s * 0.084, 0.04, 0], [s * 0.084, 0.282, 0], 0.013);
    p.ring(tar, [0, 0.351, 0], 0.218, 0.233);
  },
  flame(p: Part) {
    p.egg(0xffb455, [0, 0, 0], [0.117, 0.19, 0.117], undefined, 930);
  },
  led(p: Part) {
    p.rod(0xffad3b, [0, 0, 0], [0, 0, 0.013], 0.04, 650);
  },
  /** Lamps with a colour of their own: a brake light, the bar of a patrol car, a floodlight. Round, so they are seen from every side. */
  ledRed(p: Part) {
    p.egg(0xff1a0c, [0, 0, 0], [0.04, 0.04, 0.04], undefined, 650);
  },
  ledBlue(p: Part) {
    p.egg(0x2348ff, [0, 0, 0], [0.04, 0.04, 0.04], undefined, 650);
  },
  ledWhite(p: Part) {
    p.egg(0xe6eeff, [0, 0, 0], [0.04, 0.04, 0.04], undefined, 1600);
  },
  post(p: Part) {
    p.box(wood, [0, 0.67, 0], [0.105, 1.34, 0.105]);
    p.box(tar, [0, 1.33, 0], [0.27, 0.044, 0.27]);
  },
  bronze(p: Part) {
    p.turn(
      brass,
      [0, 0, 0],
      [
        [0.27, -0.098],
        [0.28, -0.06],
        [0.21, 0.009],
        [0.176, 0.15],
        [0.166, 0.251],
        [0.126, 0.287],
        [0.03, 0.319],
        [0, 0.319],
        [0, 0.282],
        [0.127, 0.245],
        [0.16, 0.07],
        [0.225, -0.09],
        [0.27, -0.098],
      ],
    );
    p.ring(tar, [0, 0.355, 0], 0.125, 0.14);
    p.rod(tar, [0, 0.29, 0], [0, -0.11, 0], 0.026);
    p.egg(steel, [0, -0.125, 0], [0.08, 0.112, 0.08]);
  },
  bell(p: Part) {
    models.bronze(p);
    p.box(wood, [0, 0.426, 0], [0.8, 0.09, 0.113]);
  },
  rope(p: Part) {
    p.line(
      oak,
      [
        [0, 1.96, 0],
        [0.022, 1.1, 0],
        [0, 0.12, 0],
        [0.013, 0, 0.01],
      ],
      0.042,
    );
    for (let i = 0; i < 6; i++) p.ring(oak, [0, 0.038 * i, 0], 0.097, 0.097, flat);
    p.ring(wood, [0, -0.16, 0], 0.178, 0.31);
  },
  chain(p: Part) {
    for (let i = 0; i < 25; i++)
      p.ring(i % 3 ? steel : brass, [0, -i * 0.076, 0], 0.066, 0.114, [0, 0.24 + (i % 2) * 1.55, 0]);
    p.ring(red, [0, -1.97, 0], 0.235, 0.258);
    p.rod(red, [-0.155, -2.068, 0], [0.155, -2.068, 0], 0.049);
  },
  rail(p: Part) {
    for (const s of sides) p.rod(tar, [s, 0, 0], [s, 0.95, 0], 0.045);
    p.rod(steel, [-1.05, 0.95, 0], [1.05, 0.95, 0], 0.064);
    p.rod(tar, [-1, 0.28, 0], [1, 0.28, 0], 0.042);
  },
  cart(p: Part) {
    chest(p, 1.65, 0.63, 1.07, 0.54);
    for (const s of sides) {
      p.box(oak, [s * 0.73, 0.71, -1.02], [0.092, 0.095, 2.62], [0.09, 0, 0]);
      p.rod(tar, [0, 0.478, 0], [s * 1.11, 0.478, 0], 0.115);
      p.ring(tar, [s * 0.96, 0.478, 0], 0.91, 0.91, [0, Math.PI / 2, 0]);
      for (let i = 0; i < 12; i++)
        p.rod(
          oak,
          [s * 0.96, 0.478, 0],
          [s * 0.96, 0.478 + 0.45 * Math.sin(i * 0.524), 0.45 * Math.cos(i * 0.524)],
          0.042,
        );
    }
    for (let i = 0; i < 5; i++)
      p.egg(
        i % 2 ? paper : 0x9d7651,
        [((i % 3) - 1) * 0.51, 1.28, 0.24 - Math.floor(i / 3) * 0.47],
        [0.56, 0.352, 0.51],
        [0, i, 0.1],
      );
  },
  pin(p: Part) {
    p.rod(steel, [0, -0.32, 0], [0, 0.1, 0], 0.105);
    p.ring(brass, [0, 0.187, 0], 0.23);
    p.box(red, [0.176, 0.11, 0], [0.37, 0.131, 0.025], [0, 0, -0.24]);
  },
  band(p: Part) {
    p.box(red, [0, 0, 0], [0.15, 1.28, 0.035]);
    p.box(tar, [0, 0, 0.023], [0.115, 0.25, 0.052]);
    p.ring(brass, [0, 0.033, 0.074], 0.133, 0.206);
    p.rod(brass, [-0.07, -0.044, 0.092], [0.07, -0.044, 0.092], 0.026);
  },
  crate(p: Part) {
    chest(p, 0.86, 0.48, 0.59);
  },
  rockets(p: Part) {
    chest(p, 0.87, 0.59, 0.63);
    for (let i = -2; i <= 2; i++)
      for (let j = -1; j <= 1; j++) {
        const x = i * 0.149,
          z = j * 0.167,
          y = 0.82 + 0.038 * ((i + j + 4) % 3);
        p.rod(i % 2 ? red : blue, [x, 0.58, z], [x, y, z], 0.111);
        p.rod(paper, [x, 0.66, z], [x, 0.701, z], 0.115);
        p.turn(
          yellow,
          [x, y, z],
          [
            [0, 0],
            [0.069, 0],
            [0, 0.117],
          ],
        );
      }
  },
  fuse(p: Part) {
    p.line(
      red,
      [
        [-0.57, -1, 0],
        [-0.24, -0.8, 0.12],
        [-0.143, -0.21, 0],
        [0, 0, 0],
        [0.175, 0.03, -0.08],
      ],
      0.056,
    );
    p.rod(brass, [-0.12, -0.164, 0], [0, 0, 0], 0.08);
    for (let i = 0; i < 6; i++) p.rod(yellow, [0.117, 0, -0.06], [0.24, 0.09 - 0.035 * i, -0.074], 0.012);
  },
  bucket(p: Part) {
    p.turn(
      blue,
      [0, 0, 0],
      [
        [0, 0],
        [0.115, 0],
        [0.155, 0.327],
        [0.16, 0.34],
        [0.143, 0.34],
        [0.104, 0.019],
        [0, 0.019],
      ],
    );
    p.ring(steel, [0, 0.29, 0], 0.319, 0.411);
    p.rod(wood, [-0.057, 0.5, 0], [0.057, 0.5, 0], 0.029);
  },
  ledger: book,
  cover(p: Part) {
    book(p);
    p.box(0x754332, [0.17, -0.014, 0], [0.344, 0.014, 0.438]);
  },
  quill(p: Part) {
    p.rod(wood, [0, 0, 0], [0.17, 0.29, 0], 0.01);
    p.egg(paper, [0.122, 0.217, 0], [0.041, 0.197, 0.009], [0, 0, -0.53]);
  },
  meal(p: Part) {
    p.box(0xdfcea1, [0, 0.005, 0], [0.45, 0.009, 0.36]);
    for (let i = -1; i <= 1; i++) {
      p.egg(0xc37736, [i * 0.125, 0.074, 0], [0.144, 0.144, 0.268], [0, i * 0.12, 0]);
      for (const z of [-0.06, 0, 0.06]) p.egg(0xf0bf78, [i * 0.125, 0.139, z], [0.102, 0.015, 0.023], [0, 0.26, 0]);
    }
  },
  parcel(p: Part) {
    p.box(paper, [0, 0.087, 0], [0.413, 0.168, 0.319], undefined, 0.039);
    p.box(0xcaba94, [0, 0.172, 0], [0.35, 0.009, 0.139], [0, 0.05, 0]);
    p.box(wood, [0, 0.093, 0], [0.014, 0.182, 0.33]);
    p.box(wood, [0, 0.094, 0], [0.424, 0.18, 0.013]);
    for (const s of sides) p.ring(wood, [s * 0.041, 0.194, 0], 0.084, 0.035, [1.26, s * 0.25, 0]);
  },
  paper(p: Part) {
    p.box(paper, [0, 0, 0], [0.51, 0.35, 0.008]);
    for (const s of sides) p.rod(oak, [s * 0.251, -0.203, 0], [s * 0.251, 0.203, 0], 0.034);
    p.egg(red, [0.174, -0.144, 0.013], [0.061, 0.066, 0.02]);
  },
  wheel(p: Part) {
    p.box(blue, [0, -0.43, -0.186], [0.49, 0.92, 0.33], undefined, 0.048);
    p.ring(tar, [0, 0, 0.06], 0.407);
    for (let i = 0; i < 3; i++)
      p.rod(steel, [0, 0, 0], [0.2 * Math.sin(i * 2.094), 0.2 * Math.cos(i * 2.094), 0.06], 0.022);
    p.rod(red, [0.31, -0.11, 0], [0.31, 0.17, -0.028], 0.035);
    p.egg(tar, [0.31, 0.17, -0.028], [0.078, 0.093, 0.078]);
  },
};
/** `rails`: how high they go over the edge it leans at, for whoever steps off up there. Without it they end a hand's breadth over the wood. */
export function ladder(p: Part, h: number, rails = h + 0.25) {
  const top = rails - 0.25;
  for (const s of sides) {
    const x = 0.34 * s;
    p.box(oak, [x, h / 2, 0], [0.084, h, 0.118]);
    p.line(
      steel,
      [
        [x, h - 0.25, 0],
        [x, top + 0.17, 0],
        [x, top + 0.25, -0.165],
        [x, top + 0.19, -0.31],
        [x, h - 0.11, -0.32],
      ],
      0.07,
    );
    for (let i = 0; i < 5; i++) p.ring(wood, [x, h - 0.268 + i * 0.042, 0], 0.129, 0.129, flat);
  }
  for (let y = 0.28; y < h; y += 0.303) p.rod(wood, [-0.39, y, 0], [0.39, y, 0], 0.053);
}
