import { brass, oak, red, steel, tar, wood, yellow, type Part } from '../kit.ts';

/** Five three-metre bays per wall, hinged at grade for the breach. */
export const finaleKit = {
  ridgeDeck(p: Part) {
    for (let i = 0; i < 8; i++) {
      const z = (i - 3.5) * 0.234;
      p.box(i % 2 ? oak : wood, [0, 0, z], [1.99, 0.15, 0.226], undefined, 0.01);
      for (const x of [-0.86, 0.86]) p.rod(steel, [x, 0.071, z], [x, 0.08, z], 0.018);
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
