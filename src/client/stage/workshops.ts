import { Part, brass, oak, paper, red, steel, tar, wood, yellow } from './kit.ts';

// What the Guild has built in five days out of a machine shop. Mission 14.
const sides = [-1, 1];
const iron = 0x45464a, rust = 0x6d4a34, weld = 0x8d8a84, soot = 0x26262a, crane = 0xb8871f;
export const workshops = {
  /** Five metres of welded pipe with shrunk-on hoops, looking along -z. The origin is its pivot. */
  cannon(p: Part) {
    p.rod(iron, [0, 0, 1.5], [0, 0, -3.5], 0.62);
    p.rod(soot, [0, 0, -3.44], [0, 0, -3.52], 0.4);
    p.rod(iron, [0, 0, 1.45], [0, 0, 1.95], 0.8);
    p.egg(iron, [0, 0, 2.02], [0.7, 0.7, 0.5]);
    for (let i = 0; i < 9; i++) { const z = 1.2 - i * 0.56; p.rod(i % 3 ? rust : weld, [0, 0, z], [0, 0, z - 0.17], 0.76 - i * 0.008); for (let k = 0; k < 4; k++) p.box(steel, [Math.cos(k * 1.57 + i) * 0.38, Math.sin(k * 1.57 + i) * 0.38, z - 0.085], [0.07, 0.07, 0.1]); }
    p.rod(rust, [0, 0, -3.28], [0, 0, -3.5], 0.82);
    // A street sign as a sight, and the touch hole with its brass pan.
    p.box(0x2f6b4a, [0, 0.52, 0.2], [0.86, 0.2, 0.015]); p.rod(steel, [0, 0.36, 0.2], [0, 0.46, 0.2], 0.04);
    p.rod(brass, [0, 0.36, 1.7], [0, 0.47, 1.7], 0.14);
    for (const s of sides) p.rod(steel, [s * 0.3, 0, 0.2], [s * 0.72, 0, 0.2], 0.2);
  },
  /** Cheeks, axle and wheels from two trailers. Same origin as the cannon. */
  carriage(p: Part) {
    for (const s of sides) {
      p.box(oak, [s * 0.62, -0.32, 0.5], [0.16, 0.72, 2.6], [0.05, 0, 0], 0.02);
      p.box(wood, [s * 0.62, -0.6, 2.1], [0.16, 0.34, 1.6], [0.2, 0, 0], 0.02);
      for (let i = 0; i < 4; i++) p.box(iron, [s * 0.71, -0.3, -0.4 + i * 0.7], [0.02, 0.62, 0.09]);
      p.rod(tar, [s * 0.86, -0.42, -0.2], [s * 1.1, -0.42, -0.2], 0.86); p.rod(weld, [s * 1.09, -0.42, -0.2], [s * 1.13, -0.42, -0.2], 0.46);
    }
    for (const z of [-0.5, 0.9, 2.2]) p.box(oak, [0, -0.62, z], [1.3, 0.16, 0.22]);
    p.rod(iron, [-1, -0.42, -0.2], [1, -0.42, -0.2], 0.12);
  },
  /** Three legs, a chain hoist from the shop, and a car battery that drives it. Its chain runs off towards -z. */
  chainHoist(p: Part) {
    for (const a of [0.4, 2.5, 4.6]) p.rod(yellow, [Math.cos(a) * 1.05, 0, Math.sin(a) * 1.05], [0, 2.7, 0], 0.08);
    p.box(yellow, [0, 2.42, 0], [0.42, 0.42, 0.36], undefined, 0.04); p.rod(tar, [-0.28, 2.42, 0], [0.3, 2.42, 0], 0.3);
    for (let i = 0; i < 12; i++) p.ring(steel, [0, 2.15 - i * 0.1, 0], 0.09, 0.13, [0, i % 2 ? 1.57 : 0, 0]);
    p.box(tar, [0.5, 0.17, 0.3], [0.46, 0.34, 0.26], undefined, 0.02); p.box(red, [0.36, 0.37, 0.3], [0.09, 0.07, 0.09]); p.box(iron, [0.62, 0.37, 0.3], [0.09, 0.07, 0.09]);
    p.line(red, [[0.36, 0.4, 0.3], [0.2, 0.9, 0.2], [0.1, 2.2, 0.06]], 0.028);
    p.box(tar, [0.18, 1.18, 0.3], [0.1, 0.24, 0.07], undefined, 0.015); p.rod(red, [0.18, 1.22, 0.335], [0.18, 1.22, 0.36], 0.045);
  },
  /** Doors and boards against Supple's brick, 5.2 by 3.4 m, one window. x along the wall, -z out of it. */
  storeShed(p: Part) {
    const skins = [0x7d6a50, 0x5f6e6b, 0x8a7a62, 0x6a4f3c, 0x91897a];
    const boards = (x0: number, x1: number, z: number, y0: number, y1: number, side = 0) => { for (let i = 0, x = x0; x < x1 - 0.05; i++) { const w = Math.min(0.42 + ((i * 7) % 3) * 0.13, x1 - x), at = x + w / 2, h = y1 - y0 - ((i * 5) % 3) * 0.04; p.box(skins[(i * 3 + Math.round(z)) % 5], side ? [side * 2.6, y0 + h / 2, -at] : [at, y0 + h / 2, z], side ? [0.07, h, w - 0.02] : [w - 0.02, h, 0.07], [0, 0, 0.008 * Math.sin(i * 4)]); x += w; } };
    boards(-2.6, -0.92, -3.4, 0, 2.5); boards(0.92, 2.6, -3.4, 0, 2.5); boards(-0.92, 0.92, -3.4, 0, 0.84); boards(-0.92, 0.92, -3.4, 2.36, 2.52);
    for (const s of sides) { boards(s > 0 ? 1.4 : 0, 3.4, 0, 0, 2.5, s); p.box(oak, [s * 0.95, 1.6, -3.43], [0.08, 1.6, 0.06]); }
    for (const y of [0.85, 1.6, 2.35]) p.box(oak, [0, y, -3.43], [1.86, 0.06, 0.05]); p.box(oak, [0, 1.6, -3.43], [0.05, 1.5, 0.05]);
    for (let i = 0; i < 7; i++) p.box(i % 2 ? weld : rust, [-2.5 + i * 0.83, 2.6 + (i % 2) * 0.02, -1.75], [0.86, 0.035, 3.9], [0.03, 0, 0]);
    // Somebody has chalked a skull on it, and under it a saint.
    p.egg(0xd9d4c4, [1.75, 1.62, -3.44], [0.3, 0.34, 0.02]); for (const s of sides) p.egg(tar, [1.75 + s * 0.07, 1.64, -3.455], [0.07, 0.08, 0.02]); p.box(0xd9d4c4, [1.75, 1.36, -3.445], [0.16, 0.1, 0.015]);
  },
  /** What the prisoner calls a water heater. Green, as tall as a man, a needle that is nearly at the end of its scale. The needle looks along -z. */
  greenTank(p: Part) {
    const green = 0x3f7a4c, dark = 0x2c5836;
    for (const a of [0.6, 2.7, 4.8]) p.rod(iron, [Math.cos(a) * 0.24, 0, Math.sin(a) * 0.24], [Math.cos(a) * 0.24, 0.3, Math.sin(a) * 0.24], 0.05);
    p.rod(green, [0, 0.26, 0], [0, 1.5, 0], 0.62); p.egg(green, [0, 1.5, 0], [0.62, 0.36, 0.62]); p.egg(dark, [0, 0.27, 0], [0.6, 0.2, 0.6]);
    for (const y of [0.42, 0.9, 1.38]) p.rod(dark, [0, y - 0.02, 0], [0, y + 0.02, 0], 0.65);
    p.rod(brass, [0, 1.66, 0], [0, 1.82, 0], 0.07); for (const a of [0, 1.57]) p.rod(red, [Math.cos(a) * 0.13, 1.82, Math.sin(a) * 0.13], [-Math.cos(a) * 0.13, 1.82, -Math.sin(a) * 0.13], 0.025); p.ring(red, [0, 1.82, 0], 0.28, 0.28, [1.57, 0, 0]);
    p.rod(brass, [0, 1.16, -0.29], [0, 1.16, -0.37], 0.2); p.rod(paper, [0, 1.16, -0.365], [0, 1.16, -0.378], 0.17); p.box(red, [0.03, 1.175, -0.382], [0.075, 0.012, 0.004], [0, 0, 0.5]);
    p.rod(iron, [0.3, 0.6, 0], [0.62, 0.6, 0], 0.06); p.rod(iron, [0.62, 0.6, 0], [0.62, 0, 0], 0.06);
    p.box(paper, [0, 0.72, -0.312], [0.3, 0.13, 0.006]);
  },
  /** One of theirs: a pipe on a piece of oak, a printed trigger. Nine notches in the stock. It lies along x, on its side. */
  shopGun(p: Part) {
    p.box(oak, [0.36, 0.03, 0.02], [0.42, 0.045, 0.13], [0, -0.12, 0], 0.012); p.box(oak, [-0.02, 0.028, 0], [0.46, 0.04, 0.06], undefined, 0.01);
    p.rod(iron, [0.1, 0.05, -0.012], [-0.66, 0.05, -0.012], 0.034); for (const x of [-0.12, -0.38]) p.rod(weld, [x, 0.05, -0.012], [x - 0.025, 0.05, -0.012], 0.046);
    p.box(steel, [0.12, 0.056, -0.004], [0.12, 0.03, 0.05]); p.box(0xcfc9bb, [0.15, 0.03, 0.055], [0.05, 0.014, 0.05]); p.box(0xcfc9bb, [0.135, 0.03, 0.07], [0.01, 0.016, 0.045]);
    for (let i = 0; i < 9; i++) p.box(0xd8bf8e, [0.25 + i * 0.026, 0.054, 0.02 + (i % 2) * 0.004], [0.007, 0.004, 0.07], [0, 0.14 + (i % 3) * 0.08, 0]);
  },
  /** Railway sleepers in two layers, and what the wheels have done to them. */
  gunBed(p: Part) {
    for (let i = 0; i < 9; i++) p.box(i % 2 ? 0x4e4032 : 0x5d4b39, [-1.52 + i * 0.38, 0.2, 0], [0.35, 0.46, 3.4 - ((i * 5) % 3) * 0.12], undefined, 0.02);
    for (let i = 0; i < 4; i++) p.box(0x53432f, [0, 0.62, -0.57 + i * 0.38], [1.5, 0.34, 0.34], undefined, 0.02);
    for (const s of sides) p.box(iron, [s * 1.0, 0.45, 0], [0.16, 0.05, 3.3]);
  },
  /** Blue plastic, a hazard diamond, and something in it that should not be warm. */
  chemDrum(p: Part) {
    p.rod(0x2f5a8a, [0, 0, 0], [0, 0.9, 0], 0.58); for (const y of [0.05, 0.32, 0.6, 0.88]) p.rod(0x274d78, [0, y - 0.02, 0], [0, y + 0.02, 0], 0.62);
    p.box(yellow, [0, 0.47, -0.295], [0.26, 0.26, 0.012], [0, 0, 0.785]); p.rod(tar, [0.12, 0.9, 0.05], [0.12, 0.94, 0.05], 0.09);
  },
  keg(p: Part) {
    p.rod(oak, [0, 0, 0], [0, 0.74, 0], 0.48); p.rod(wood, [0, 0.14, 0], [0, 0.6, 0], 0.56); for (const y of [0.1, 0.26, 0.48, 0.64]) p.rod(iron, [0, y - 0.018, 0], [0, y + 0.018, 0], y > 0.2 && y < 0.55 ? 0.585 : 0.54);
  },
  /** Printed firing pins in a row on a rag. `pins` are the ones that are there. */
  pinRow(p: Part) {
    p.box(0x6a4a3c, [0, 0.004, 0], [0.62, 0.008, 0.24], [0, 0.06, 0]);
    for (let i = 0; i < 12; i++) if (i !== 8) { const x = -0.26 + i * 0.047; p.rod(steel, [x, 0.02, -0.055], [x + 0.004, 0.02, 0.055], 0.017); p.rod(brass, [x + 0.004, 0.02, 0.05], [x + 0.004, 0.02, 0.072], 0.028); }
  },
  /** A printer from the makerspace, its door off, still working. */
  printer(p: Part) {
    for (const x of sides) for (const z of sides) p.box(tar, [x * 0.24, 0.27, z * 0.22], [0.04, 0.54, 0.04]);
    p.box(tar, [0, 0.02, 0], [0.54, 0.04, 0.5]); p.box(tar, [0, 0.54, 0], [0.54, 0.05, 0.5], undefined, 0.01); p.box(0x9a8f7c, [0, 0.13, 0], [0.38, 0.012, 0.36]);
    // On the bed: a trigger and its guard, nearly finished, still warm at the top.
    p.box(0xcfc9bb, [0, 0.155, 0], [0.13, 0.035, 0.03]); p.box(0xcfc9bb, [0.055, 0.185, 0], [0.018, 0.06, 0.026], [0, 0, 0.3]); p.box(0xcfc9bb, [-0.02, 0.185, 0], [0.014, 0.05, 0.022], [0, 0, -0.34]); p.box(0xff9a4a, [0.064, 0.217, 0], [0.018, 0.006, 0.026], undefined, 0, 6);
    p.rod(steel, [-0.22, 0.4, -0.1], [0.22, 0.4, -0.1], 0.014); p.box(red, [0.064, 0.37, -0.04], [0.07, 0.08, 0.07]); p.rod(brass, [0.064, 0.33, 0], [0.064, 0.226, 0], 0.012);
    p.box(paper, [0.16, 0.5, -0.255], [0.14, 0.05, 0.008]);
  },
  /** Eleven metres of ship's mast with the king's own cloth on it. It is held by one rope. Mission 15. */
  warBanner(p: Part) {
    p.rod(oak, [0, -0.4, 0], [0, 7, 0], 0.26); p.rod(wood, [0, 6.8, 0], [0, 11, 0], 0.17); p.egg(brass, [0, 11.15, 0], [0.34, 0.46, 0.34]);
    p.rod(wood, [-1.9, 10.1, 0], [1.9, 10.1, 0], 0.12); for (const s of sides) p.egg(brass, [s * 1.95, 10.1, 0], [0.2, 0.2, 0.2]);
    for (let i = 0; i < 12; i++) for (let j = 0; j < 14; j++) {
      const x = i * 0.3 - 1.65, torn = j > 11 && (i * 7) % 5 < 2; if (torn) continue;
      const cross = Math.abs(x) < 0.32 || (j > 3 && j < 6), edge = i === 0 || i === 11, wave = 0.16 * Math.sin(i * 0.7 + j * 0.5) * (j / 8);
      p.box(edge ? 0xb98a3a : cross ? 0xe3d3a6 : 0x7a1c20, [x, 9.8 - j * 0.42, wave], [0.31, 0.44, 0.018], [0.12 * Math.cos(j * 0.5 + i), 0.3 * Math.cos(i * 0.7 + j * 0.5), 0]);
    }
    for (let i = 0; i < 9; i++) p.fragment(0x6d675c, [0.75 * Math.cos(i * 0.7), 0.12, 0.75 * Math.sin(i * 0.7)], [0.5, 0.42, 0.46], [i, i, i]);
    for (const a of [0.6, 2.7, 4.8]) p.rod(0x9a855c, [0, 6.4, 0], [Math.cos(a) * 3.4, 0, Math.sin(a) * 3.4], 0.03);
    p.box(oak, [0.35, 1.05, 0], [0.3, 0.09, 0.09]); for (let i = 0; i < 6; i++) p.ring(0x9a855c, [0.34, 0.98 + i * 0.03, 0], 0.2, 0.2, [1.57, 0, 0]);
  },
  /** A steel railing along one flight, 3.8 m long, 1.77 m down towards +x. Mission 13. */
  flightRail(p: Part) {
    const y = (x: number) => ((1.9 - x) / 3.8) * 1.77;
    for (const h of [0.35, 0.68, 1.02]) p.rod(h > 1 ? tar : iron, [-1.9, y(-1.9) + h, 0], [1.9, y(1.9) + h, 0], h > 1 ? 0.05 : 0.026);
    for (let i = 0; i < 5; i++) { const x = -1.9 + i * 0.95; p.rod(iron, [x, y(x), 0], [x, y(x) + 1.02, 0], 0.042); }
  },
  /** Site railing along one flight, 3.3 m long, 2.2 m up towards +x: yellow tube. Mission 14. */
  siteRail(p: Part) {
    const y = (x: number) => ((x + 1.65) / 3.3) * 2.2;
    for (const h of [0.5, 1.02]) p.rod(yellow, [-1.65, y(-1.65) + h, 0], [1.65, y(1.65) + h, 0], 0.045);
    for (let i = 0; i < 4; i++) { const x = -1.65 + i * 1.1; p.rod(yellow, [x, y(x), 0], [x, y(x) + 1.02, 0], 0.045); }
  },
  /** Tower crane: one length of its mast, 6.14 m high and 1.9 wide. */
  mastLength(p: Part) {
    const H = 6.14, a = 0.9;
    for (const x of sides) for (const z of sides) p.box(crane, [x * a, H / 2, z * a], [0.17, H, 0.17]);
    for (let i = 0; i < 4; i++) {
      const y = (i * H) / 4, up = y + H / 4, d = i % 2 ? 1 : -1;
      for (const s of sides) {
        p.rod(crane, [-a, y, s * a], [a, y, s * a], 0.045); p.rod(crane, [s * a, y, -a], [s * a, y, a], 0.045);
        p.rod(crane, [-a * d, y, s * a], [a * d, up, s * a], 0.04); p.rod(crane, [s * a, y, a * d], [s * a, up, -a * d], 0.04);
      }
    }
  },
  /** One length of its arm, 6.16 m along x: two rails below, one tube above, and the lacing between them. */
  jibLength(p: Part) {
    const L = 6.16, w = 0.55, h = 1.25;
    for (const s of sides) p.box(crane, [0, 0, s * w], [L, 0.13, 0.13]);
    p.rod(crane, [-L / 2, h, 0], [L / 2, h, 0], 0.075);
    for (let i = 0; i < 4; i++) {
      const x = -L / 2 + (i * L) / 4, m = x + L / 8;
      p.rod(crane, [x, 0, -w], [x, 0, w], 0.04);
      for (const s of sides) { p.rod(crane, [x, 0, s * w], [m, h, 0], 0.038); p.rod(crane, [m, h, 0], [x + L / 4, 0, s * w], 0.038); }
    }
  },
  /** What turns on top of the mast: the cab, the peak with its stays, and the weights at the short end (+x). */
  craneHead(p: Part) {
    p.ring(iron, [0, -0.3, 0], 0.9, 1.15, [Math.PI / 2, 0, 0]);
    p.box(iron, [0, 0, 0], [2.1, 0.5, 2.1]);
    p.box(crane, [-2.2, -1.4, 0.2], [1.7, 2.1, 1.7], undefined, 0.06); p.box(0x232a30, [-3.06, -1.15, 0.2], [0.06, 1.2, 1.45]);
    for (const s of sides) { p.box(0x232a30, [-2.3, -1.1, 0.2 + s * 0.87], [1.1, 1, 0.04]); p.rod(crane, [s * 0.75, 0.2, -0.75], [0, 7, 0], 0.09); p.rod(crane, [s * 0.75, 0.2, 0.75], [0, 7, 0], 0.09); }
    p.rod(steel, [0, 7, 0], [-34, 1.5, 0], 0.045); p.rod(steel, [0, 7, 0], [-62, 1.5, 0], 0.045); p.rod(steel, [0, 7, 0], [16.5, 0.6, 0], 0.045);
    for (let i = 0; i < 4; i++) p.box(0x84827b, [14.1 + i * 0.92, -0.95, 0], [0.86, 2.6 - (i % 2) * 0.2, 1.9], undefined, 0.03);
    p.box(iron, [9, 0.62, 0.1], [2.2, 0.9, 1.1]);
  },
  /** The trolley that runs under the arm, with two sheaves. */
  craneTrolley(p: Part) {
    p.box(iron, [0, -0.25, 0], [1.7, 0.18, 1.3]);
    for (const x of sides) { p.ring(steel, [x * 0.45, -0.5, 0], 0.13, 0.3); for (const z of sides) p.ring(iron, [x * 0.65, -0.05, z * 0.55], 0.05, 0.15); }
  },
  /** Six metres of steel rope, hanging down from its origin. */
  wireRope(p: Part) {
    p.rod(0x3a3b3d, [0, 0, 0], [0, -6, 0], 0.028);
    for (let i = 0; i < 24; i++) p.rod(0x55565a, [0.02, -i * 0.25, 0], [-0.02, -i * 0.25 - 0.2, 0.02], 0.018);
  },
  /** The same, level, half as long. */
  deckRail(p: Part) {
    for (const h of [0.5, 1.02]) p.rod(yellow, [-0.83, h, 0], [0.83, h, 0], 0.045);
    for (const x of [-0.8, 0, 0.8]) p.rod(yellow, [x, 0, 0], [x, 1.02, 0], 0.045);
  },
};
