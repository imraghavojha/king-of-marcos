import { BOARDS, LANDINGS, RAILS, SHAFT_RAIL } from '../../../../content/missions/16-first-day/places.ts';
import { brass, oak, red, steel, tar, wood, yellow, type Part } from '../kit.ts';

function landing(p: Part, level: number) {
  for (const [x, z, width, depth] of LANDINGS[level].boards) {
    const count = Math.ceil(width / 0.22), span = width / count;
    for (let i = 0; i < count; i++)
      p.box(i % 2 ? oak : wood, [x - width / 2 + (i + 0.5) * span, -0.06, z], [span - 0.005, 0.12, depth], undefined, 0.005);
  }
  for (const side of [-SHAFT_RAIL, SHAFT_RAIL]) {
    for (const corner of [-SHAFT_RAIL, SHAFT_RAIL]) p.box(wood, [side, 0.55, corner], [0.09, 1.1, 0.09]);
    for (const h of [0.54, 1.06]) {
      p.box(oak, [side, h, 0], [0.07, 0.08, 2 * SHAFT_RAIL]);
      p.box(oak, [0, h, side], [2 * SHAFT_RAIL, 0.08, 0.07]);
    }
  }
}

/** Five three-metre bays per wall, hinged at grade for the breach. */
export const finaleKit = {
  // A perspective exercise in dry-erase marker. The two dormers
  // frame the same ridge the player just crossed.
  firstLesson(p: Part) {
    const ink = 0x263249,
      tile = 0x9d3034,
      guide = 0x69788b;
    function stroke(c: number, points: [number, number][], width = 0.016) {
      p.line(
        c,
        points.map(([x, y]) => [x, y, 0.002]),
        width,
      );
    }
    stroke(
      guide,
      [
        [-2.22, -0.06],
        [-0.84, -0.075],
        [0.11, -0.065],
        [1.23, -0.08],
        [2.16, -0.06],
      ],
      0.009,
    );
    stroke(ink, [
      [-0.9, -0.49],
      [0, -0.056],
      [0.91, -0.48],
    ]);
    for (const side of [-1, 1]) {
      const x = side * 1.22;
      stroke(ink, [
        [x - 0.245, -0.48],
        [x - 0.255, -0.14],
        [x + 0.25, -0.141],
        [x + 0.24, -0.47],
      ]);
      stroke(
        tile,
        [
          [x - 0.32, -0.15],
          [x - 0.18, 0.035],
          [x, 0.434],
          [x + 0.16, 0.046],
          [x + 0.32, -0.148],
          [x - 0.326, -0.15],
        ],
        0.022,
      );
      stroke(tile, [
        [x + 0.01, 0.405],
        [x - 0.018, -0.136],
      ]);
      stroke(
        ink,
        [
          [x, 0.42],
          [x, 0.542],
          [x + 0.17, 0.49],
          [x, 0.469],
        ],
        0.014,
      );
      for (const j of [-1, 0, 1]) {
        const u = x + j * 0.12;
        stroke(
          ink,
          [
            [u - 0.038, -0.426],
            [u - 0.04, -0.29],
            [u, -0.245],
            [u + 0.043, -0.29],
            [u + 0.04, -0.423],
          ],
          0.012,
        );
      }
      stroke(ink, [
        [x + side * 0.26, -0.18],
        [side * 1.76, -0.28],
        [side * 2.18, -0.48],
      ]);
      stroke(tile, [
        [x - side * 0.26, -0.165],
        [side * 0.52, -0.13],
        [0, -0.057],
      ]);
      for (let i = 0; i < 4; i++)
        stroke(
          guide,
          [
            [x - 0.21 + i * 0.066, -0.124],
            [x - 0.12 + i * 0.05, 0.013],
          ],
          0.009,
        );
    }
    stroke(
      ink,
      [
        [-0.43, -0.348],
        [0.43, -0.345],
      ],
      0.011,
    );
    stroke(
      ink,
      [
        [-0.193, -0.18],
        [0.206, -0.177],
      ],
      0.011,
    );
  },
  /** A sword in the grass, and a helmet somebody has taken off. */
  laid(p: Part) {
    p.box(steel, [0, 0.02, -0.38], [0.052, 0.012, 0.86], undefined, 0.004);
    p.box(brass, [0, 0.025, 0.07], [0.23, 0.026, 0.034], undefined, 0.006);
    p.rod(tar, [0, 0.025, 0.08], [0, 0.025, 0.24], 0.032);
    p.egg(brass, [0, 0.026, 0.265], [0.055, 0.05, 0.055]);
    p.egg(steel, [0.42, 0.12, 0.12], [0.24, 0.3, 0.27], [0.5, 0, 0.7]);
    p.ring(tar, [0.5, 0.07, 0.14], 0.2, 0.23, [0.5, 0, 0.7]);
  },
  wardLanding(p: Part) { landing(p, 0); },
  atticLanding(p: Part) { landing(p, 1); },
  ridgeDeck(p: Part) {
    for (const [u, v, half] of BOARDS) {
      const n = Math.ceil(half), span = (2 * half) / n;
      for (let j = 0; j < n; j++) {
        const x = u - half + (j + 0.5) * span;
        for (let i = 0; i < 8; i++) {
          const z = v + (i - 3.5) * 0.234;
          p.box(i % 2 ? oak : wood, [x, 0, z], [span - 0.01, 0.15, 0.226], undefined, 0.01);
          for (const side of [-1, 1]) p.rod(steel, [x + side * (span / 2 - 0.14), 0.071, z], [x + side * (span / 2 - 0.14), 0.08, z], 0.018);
        }
      }
    }
    for (const [u, v, half, turn] of RAILS) {
      const n = Math.ceil(half);
      for (let i = 0; i <= n; i++) {
        const d = half * ((2 * i) / n - 1);
        p.box(wood, [u + Math.cos(turn) * d, 0.56, v - Math.sin(turn) * d], [0.09, 1.13, 0.09]);
      }
      // Keep the view through the rail open for the stretcher and the horse.
      const dx = Math.cos(turn) * half, dz = Math.sin(turn) * half;
      for (const h of [0.55, 1.13]) p.rod(0x937557, [u - dx, h, v + dz], [u + dx, h, v - dz], 0.018);
    }
  },
  stockade(p: Part) {
    for (let i = 0; i < 12; i++) {
      const x = -1.375 + i * 0.25,
        h = 3.52 + 0.18 * Math.sin(i * 2.71);
      p.box(
        [0x8b613c, 0x936643, 0x785133, 0x69492d][i % 4],
        [x, (h - 0.95) / 2, 0],
        [0.241, h + 0.95, 0.24],
        undefined,
        0.014,
      );
      p.turn(
        0xb38757,
        [x, h, 0],
        [
          [0.122, 0],
          [0.122, 0.08],
          [0.019, 0.38],
          [0, 0.38],
        ],
      );
    }
    for (const side of [-1, 1]) {
      for (const y of [0.45, 2.6]) {
        p.box(wood, [0, y, side * 0.164], [2.99, 0.25, 0.108]);
        for (let j = 0; j < 6; j++)
          p.rod(steel, [j * 0.5 - 1.25, y, side * 0.2], [j * 0.5 - 1.25, y, side * 0.236], 0.057);
      }
      p.box(oak, [0, 1.54, side * 0.22], [3.58, 0.18, 0.12], [0, 0, side * 0.76]);
      for (const x of [-1.23, 1.23]) p.box(tar, [x, 1.51, side * 0.18], [0.078, 3.19, 0.045]);
    }
  },
  looseBumper(p: Part) {
    p.box(steel, [0, 0, 0], [1.79, 0.145, 0.16], undefined, 0.032);
    p.box(tar, [0, 0.018, 0.079], [1.76, 0.049, 0.026]);
    for (const side of [-1, 1]) p.box(tar, [side * 0.73, 0.065, -0.17], [0.08, 0.12, 0.29]);
  },
  loadingRamp(p: Part) {
    for (const x of [-1.5, 1.5]) {
      p.box(tar, [x, 0.48, 0], [0.19, 0.18, 8.8], [0.112, 0, 0]);
      p.rod(steel, [x, 0.02, -3.86], [x, 0.9, -3.86], 0.16);
    }
    for (let n = 0; n < 22; n++) {
      const z = 4.2 - n * 0.4;
      p.box(n % 2 ? oak : wood, [0, 0.5 - z * 0.112, z], [3.58, 0.097, 0.386], [0.112, 0, 0]);
      if (n % 4 === 0)
        for (const x of [-1.5, 1.5]) p.box(yellow, [x, 0.56 - z * 0.112, z], [0.45, 0.023, 0.32], [0.112, 0, 0]);
    }
    for (const x of [-1.66, 1.66]) {
      p.rod(brass, [x, 0, -3.85], [x, 1.56, -3.85], 0.045);
      p.box(red, [x, 1.54, -3.85], [0.154, 0.11, 0.112], undefined, 0.018, 500);
    }
  },
};
