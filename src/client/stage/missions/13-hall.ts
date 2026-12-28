import * as T from 'three/webgpu';
import type { Vec3 } from '../../../shared/types.ts';
import { BODIES, HALL, ITEMS, type HallItem, type HallKind } from '../../../../content/missions/13-bus-loop/hall.ts';
import type { ClientContext } from '../../core/context.ts';
import { render } from '../../render/api.ts';
import type { Frame } from '../score.ts';
import { look, Make, w, type Draw, type Look, type P2 } from '../things/make.ts';
import { material } from '../things/material.ts';

// The big hall of the student centre, as eighteen people left it: tables with their chairs, sofas round a low table, a coffee counter,
// machines, bins, boards full of notes, and at the far end what the army made of it. What stands where is in the mission's hall.ts, which
// also gives it a body. One draw for each kind of thing, and only while somebody is on that floor.
const HALF = Math.PI / 2;
const r = (i: number): number => { const n = Math.sin(i * 127.1 + 3.7) * 43758.5453; return n - Math.floor(n); };
const plain = { edge: 0 };
const steel = look('metal', 0x8d9294), dark = look('metal', 0x35383b, { rough: 0.6 }), maroon = look('plastic', 0x6e2430, { wear: 0.12 }), gold = look('plastic', 0xa98645, { wear: 0.12 });
const top = look('lacquer', 0xb9a383, { under: 0x6d5a44, wear: 0.1 }), oak = look('wood', 0x8d673f), pale = look('wood', 0xb8936a), black = look('plastic', 0x202226), white = look('plastic', 0xcfccc2, { wear: 0.1 });
const paper = look('paper', 0xe0dac8, plain), blueCloth = look('cloth', 0x3c4c5c), redCloth = look('cloth', 0x6b2c33), greyCloth = look('cloth', 0x6c6a66), pot = look('scenic', 0x9b968b), soil = look('earth', 0x33271d);
const leaf = look('leather', 0x3f5f35, { rough: 0.6, edge: 0 }), leafB = look('leather', 0x577341, { rough: 0.6, edge: 0 }), straw = look('bristle', 0xa98d52, plain), sack = look('cloth', 0x8d7a58);

const box = (m: Make, l: Look, at: Vec3, size: Vec3, turn?: Vec3) => m.box(l, at, size, turn, 0);
/** One pressed shell on four thin legs. The front looks towards -z. */
function chair(m: Make, l: Look, at: Vec3, turn: Vec3): void {
  m.at(at, turn, () => {
    m.sheet(l, 5, 7, (u, t) => {
      const x = (u - 0.5) * (0.43 - 0.06 * Math.max(0, t - 0.6)), dish = 0.05 * (u - 0.5) ** 2 * 4;
      return t < 0.5 ? [x, 0.445 + dish - 0.012 * Math.sin(t * 6.28), -0.2 + t * 0.76] : [x, 0.445 + 0.39 * ((t - 0.5) * 2) ** 1.15 + dish * (1.5 - t), 0.18 + 0.09 * ((t - 0.5) * 2) ** 0.8 - dish * 0.6];
    });
    for (const x of [-1, 1]) { m.rod(steel, [x * 0.15, 0.44, -0.13], [x * 0.2, 0, -0.19], 0.02, 0.02, 5); m.rod(steel, [x * 0.15, 0.44, 0.13], [x * 0.2, 0, 0.22], 0.02, 0.02, 5); m.rod(steel, [x * 0.17, 0.42, -0.14], [x * 0.17, 0.42, 0.15], 0.016, 0.016, 4); }
  });
}
const roundTable = (m: Make) => {
  m.turn(top, [0, 0.715, 0], [[0, 0], [0.44, 0], [0.45, 0.008], [0.45, 0.022], [0.44, 0.03], [0, 0.03]], 22); m.rod(dark, [0, 0.03, 0], [0, 0.72, 0], 0.07, 0.07, 9);
  m.turn(dark, [0, 0, 0], [[0.27, 0], [0.27, 0.012], [0.05, 0.045], [0, 0.045]], 16);
};
const cup = (m: Make, x: number, y: number, z: number, down = 0) => m.at([x, y + (down ? 0.035 : 0), z], [0, down * 2, down ? HALF : 0], () => { m.turn(look('paper', 0xd8d2c2, plain), [0, 0, 0], [[0, 0.002], [0.027, 0.002], [0.036, 0.1], [0.033, 0.1]], 9); m.turn(look('paper', 0x5d2a30, plain), [0, 0, 0], [[0.031, 0.03], [0.0355, 0.07]], 9); });
const sheetOf = (m: Make, x: number, y: number, z: number, yaw: number, l = paper) => m.at([x, y, z], [0, yaw, 0], () => m.sheet(l, 2, 1, (u, t) => [(u - 0.5) * 0.21, 0.004 + 0.012 * (2 * u - 1) ** 2, (0.5 - t) * 0.29]));
const trayOf = (m: Make, y: number) => { m.box(look('plastic', 0x6b4a35), [0, y + 0.008, 0], [0.42, 0.014, 0.3]); m.turn(white, [0.05, y + 0.016, 0], [[0, 0], [0.06, 0], [0.105, 0.018], [0.1, 0.018], [0.06, 0.006], [0, 0.006]], 14); };

/** On a wall or a board: a ground, a picture of a few shapes, lines that say something to whoever stands before it. Looks towards +z. */
function print(m: Make, wide: number, high: number, ground: number, ink: number, art: number): void {
  const at = (x: number, y: number): P2 => [x * wide, y * high], g = look('paper', ground, plain), i = look('paper', ink, plain), a = look('paper', art, plain);
  const patch = (l: Look, x: number, y: number, X: number, Y: number, z: number) => m.flat(l, [at(x, y), at(X, y), at(X, Y), at(x, Y)], z);
  patch(g, -0.5, -0.5, 0.5, 0.5, 0); patch(a, -0.42, -0.08, 0.42, 0.44, 0.001); patch(i, -0.42, -0.21, 0.3, -0.13, 0.001);
  for (let k = 0; k < 4; k++) patch(i, -0.42, -0.28 - k * 0.055, 0.42 - 0.3 * r(k + ground), -0.262 - k * 0.055, 0.001);
  // In the picture a low sun over two hills.
  m.flat(g, Array.from({ length: 14 }, (_, k): P2 => [0.12 * wide + Math.cos(k * 0.449) * wide * 0.13, 0.26 * high + Math.sin(k * 0.449) * wide * 0.13]), 0.002);
  m.flat(i, [at(-0.42, -0.08), at(0.42, -0.08), at(0.42, 0.06), at(0.2, 0.16), at(-0.05, 0.05), at(-0.25, 0.2), at(-0.42, 0.08)], 0.003);
}
const poster = (ground: number, ink: number, art: number, tilt: number): Draw => (m) => m.at([0, 0, -0.004], [0, Math.PI, tilt], () => print(m, 0.61, 0.91, ground, ink, art));

const cushions = (m: Make, l: Look, wide: number, n: number, arm: number) => {
  m.box(l, [0, 0.2, 0], [wide, 0.24, 0.84], [0, 0, 0], 0.03); for (const x of [-1, 1]) { m.box(l, [x * (wide / 2 - arm / 2), 0.33, -0.02], [arm, 0.5, 0.82], [0, 0, 0], 0.05); for (const z of [-1, 1]) m.rod(dark, [x * (wide / 2 - 0.09), 0.09, z * 0.34], [x * (wide / 2 - 0.09), 0, z * 0.34], 0.035, 0.03, 6); }
  const each = (wide - arm * 2) / n;
  for (let i = 0; i < n; i++) { const x = -wide / 2 + arm + each * (i + 0.5); m.box(l, [x, 0.39, -0.08], [each - 0.012, 0.16, 0.68], [0.02, 0, 0.01 * w(i)], 0.045); m.box(l, [x, 0.64, 0.27], [each - 0.014, 0.44, 0.17], [0.16, 0, 0.012 * w(i + 3)], 0.055); }
  m.box(l, [0, 0.45, 0.37], [wide, 0.7, 0.1], [0.05, 0, 0], 0.03);
};
const littered = (m: Make, seed: number, n: number, wide: number) => { for (let i = 0; i < n; i++) { const a = i * 2.4 + seed, d = wide * Math.sqrt((i + 0.4) / n); sheetOf(m, Math.cos(a) * d, 0.001 * i, Math.sin(a) * d, r(i + seed) * 6.3, i % 4 === 1 ? look('paper', 0xb9a24f, plain) : i % 5 === 2 ? look('paper', 0x9a4a48, plain) : paper); } };

const DRAW: Record<HallKind, Draw> = {
  roundSet: (m) => { roundTable(m); chair(m, maroon, [0.86, 0, 0.1], [0, HALF + 0.1, 0]); chair(m, maroon, [-0.84, 0, -0.12], [0, -HALF + 0.25, 0]); chair(m, gold, [0.08, 0, 0.9], [0, -0.1, 0]); cup(m, 0.18, 0.745, -0.1); cup(m, -0.2, 0.745, 0.16, 1); sheetOf(m, 0.02, 0.745, 0.14, 0.5); m.at([-0.12, 0, -0.14], [0, 0.4, 0], () => trayOf(m, 0.745)); },
  roundLeft: (m) => { roundTable(m); chair(m, gold, [-0.12, 0, -0.95], [0, Math.PI + 0.2, 0]); chair(m, maroon, [0.95, 0.235, 0.5], [0, 0.6, HALF]); cup(m, 0.1, 0.745, 0.2); },
  tableDown: (m) => { m.at([0, 0.45, 0.02], [-HALF, 0, 0], () => m.at([0, -0.73, 0], [0, 0, 0], () => roundTable(m))); },
  longSet: (m) => {
    m.box(top, [0, 0.725, 0], [1.84, 0.03, 0.8]); for (const x of [-1, 1]) { m.box(dark, [x * 0.8, 0.36, 0], [0.05, 0.7, 0.05]); box(m, dark, [x * 0.8, 0.02, 0], [0.06, 0.04, 0.66]); } box(m, dark, [0, 0.66, 0], [1.56, 0.06, 0.03]);
    chair(m, maroon, [-0.5, 0, 0.72], [0, 0.1, 0]); chair(m, maroon, [0.46, 0, 0.78], [0, -0.25, 0]); chair(m, gold, [0.4, 0, -0.74], [0, Math.PI - 0.1, 0]);
    // Somebody's work: a computer left open, two books, a page.
    m.box(steel, [-0.42, 0.75, 0.08], [0.32, 0.016, 0.22]); m.at([-0.42, 0.757, -0.03], [-0.3, 0, 0], () => { m.box(black, [0, 0.105, -0.004], [0.32, 0.21, 0.01]); }); m.box(redCloth, [0.3, 0.755, 0.14], [0.17, 0.03, 0.24], [0, 0.3, 0]); m.box(blueCloth, [0.31, 0.782, 0.13], [0.16, 0.024, 0.23], [0, -0.1, 0]); sheetOf(m, 0.02, 0.742, 0.12, 0.2); cup(m, 0.62, 0.74, -0.16);
  },
  chairDown: (m) => chair(m, maroon, [0.2, 0.225, 0], [0, 0, HALF]),
  sofa: (m) => cushions(m, blueCloth, 1.96, 2, 0.17),
  armchair: (m) => cushions(m, redCloth, 0.86, 1, 0.15),
  lowTable: (m) => { m.box(oak, [0, 0.39, 0], [1.1, 0.035, 0.64]); for (const x of [-1, 1]) for (const z of [-1, 1]) m.rod(dark, [x * 0.46, 0.38, z * 0.25], [x * 0.5, 0, z * 0.28], 0.03, 0.022, 6); m.box(pale, [0, 0.16, 0], [0.92, 0.018, 0.5]); cup(m, 0.3, 0.408, 0.1); cup(m, -0.36, 0.408, -0.14, 1); sheetOf(m, -0.1, 0.408, 0.06, 0.4); sheetOf(m, 0.02, 0.412, -0.05, 1.2, look('paper', 0x9a4a48, plain)); },
  rug: (m) => {
    const ground = look('cloth', (x, _y, z) => { const e = Math.min(1.7 - Math.abs(x), 1.2 - Math.abs(z)); return e < 0.14 ? 0x3a2023 : e < 0.24 ? 0x9a7d48 : (Math.floor((x + 9) / 0.34) + Math.floor((z + 9) / 0.34)) % 2 ? 0x5c2a31 : 0x67333a; }, plain);
    m.sheet(ground, 34, 24, (u, t) => [(u - 0.5) * 3.4, 0.012, (0.5 - t) * 2.4]);
  },
  planter: (m) => {
    m.box(pot, [0, 0.27, 0], [1.1, 0.54, 0.48], [0, 0, 0], 0.02); m.box(soil, [0, 0.535, 0], [1.02, 0.02, 0.4]);
    // Long leaves from three roots, bent by their own weight.
    for (let i = 0; i < 33; i++) {
      const root = (i % 3 - 1) * 0.32, a = i * 2.4, long = 0.45 + 0.5 * r(i), lean = 0.25 + 0.55 * r(i + 0.5), wide = 0.045 + 0.03 * r(i + 0.2);
      m.sheet(i % 3 ? leaf : leafB, 1, 4, (u, t) => { const out = lean * t ** 1.6 * long, x = Math.cos(a) * out, z = Math.sin(a) * out, s = (u - 0.5) * wide * Math.sin(Math.PI * (0.12 + 0.88 * t)) * 2; return [root + x - Math.sin(a) * s, 0.54 + long * (t - 0.35 * lean * t * t), z * 0.8 + Math.cos(a) * s]; });
    }
  },
  bins: (m) => {
    for (const [i, c] of [0x3d4a3c, 0x3b4c5e, 0x54504a].entries()) { const x = (i - 1) * 0.43, l = look('plastic', c, { wear: 0.15 }); m.box(l, [x, 0.46, 0], [0.41, 0.92, 0.5], [0, 0, 0], 0.02); m.box(black, [x, 0.96, 0], [0.42, 0.09, 0.52], [0, 0, 0], 0.02); box(m, look('plastic', 0x0d0e10), [x, 0.8, -0.247], [0.26, 0.1, 0.012]); box(m, white, [x, 0.6, -0.252], [0.13, 0.13, 0.004]); }
    cup(m, -0.36, 1.005, -0.08); cup(m, 0.02, 1.005, 0.06, 1); cup(m, 0.38, 0, -0.42, 1); sheetOf(m, -0.2, 0.002, -0.5, 0.7);
  },
  notices: (m) => {
    m.box(look('cloth', 0x8a6b45), [0, 1.25, 0], [1.72, 1.1, 0.03]); for (const x of [-1, 1]) { m.box(steel, [x * 0.88, 0.95, 0], [0.035, 1.9, 0.045]); box(m, steel, [x * 0.88, 0.03, 0], [0.045, 0.05, 0.6]); } for (const y of [0.69, 1.81]) box(m, steel, [0, y, 0], [1.74, 0.03, 0.045]);
    const COLOURS = [[0xd9d2bd, 0x35383f, 0x8d5a4a], [0x8d3038, 0xe0d6bd, 0xb99a55], [0x33465a, 0xd9d2bd, 0x8fa0a6], [0xc0a35a, 0x33262a, 0x6e2430], [0xd6d3c8, 0x4b2a30, 0x5d7a68]];
    for (const back of [0, 1]) m.at([0, 0, 0], [0, back ? 0 : Math.PI, 0], () => { for (let i = 0; i < 9; i++) { const c = COLOURS[(i + back * 2) % 5], s = 0.26 + 0.1 * r(i + back); m.at([-0.66 + (i % 5) * 0.33 + 0.03 * w(i), i < 5 ? 1.52 + 0.03 * w(i + 2) : 1.02 + 0.04 * w(i + 2), 0.018 + 0.0015 * i], [0, 0, 0.06 * w(i + 5)], () => print(m, s, s * 1.36, c[0], c[1], c[2])); } });
  },
  vending: (m) => {
    m.box(look('lacquer', 0x4c2027, { wear: 0.12 }), [0, 0.95, 0.02], [0.9, 1.88, 0.76], [0, 0, 0], 0.015); box(m, look('plastic', 0x0c0f12), [-0.11, 1.12, -0.366], [0.58, 1.26, 0.02]);
    for (let y = 0; y < 5; y++) { box(m, steel, [-0.11, 0.58 + y * 0.24, -0.382], [0.56, 0.012, 0.02]); for (let x = 0; x < 6; x++) if (r(y * 7 + x) > 0.38) box(m, look('paper', [0x9a3b34, 0xb08a3c, 0x44627a, 0x5c7550, 0xa9a395][Math.floor(r(y * 3 + x + 0.3) * 5)], plain), [-0.345 + x * 0.094, 0.665 + y * 0.24, -0.381], [0.07, 0.14, 0.016]); }
    box(m, black, [0.33, 1.2, -0.366], [0.17, 0.5, 0.02]); for (let k = 0; k < 8; k++) box(m, white, [0.3 + (k % 2) * 0.06, 1.34 - (k >> 1) * 0.055, -0.379], [0.04, 0.034, 0.008]); box(m, steel, [0.33, 1.08, -0.379], [0.09, 0.02, 0.01]); box(m, look('plastic', 0x0c0f12), [-0.08, 0.25, -0.366], [0.56, 0.2, 0.02]);
    // The glass has a star where a boot went in.
    for (let k = 0; k < 9; k++) { const a = k * 0.698 + 0.2; m.rod(look('glass', 0x9fb0b4, plain), [-0.16, 0.95, -0.395], [-0.16 + Math.cos(a) * (0.1 + 0.13 * r(k)), 0.95 + Math.sin(a) * (0.12 + 0.2 * r(k + 3)), -0.395], 0.006, 0.002, 3); }
  },
  bench: (m) => { for (let k = 0; k < 4; k++) m.box(pale, [0, 0.445, -0.15 + k * 0.1], [1.8, 0.035, 0.085]); for (const x of [-1, 1]) { m.box(dark, [x * 0.72, 0.21, 0], [0.05, 0.42, 0.36]); } },
  counter: (m) => {
    m.box(look('wood', 0x5e4030), [0, 0.5, 0.02], [4.16, 1, 0.6]); m.box(look('scenic', 0x3a3936, { rough: 0.45 }), [0, 1.02, 0], [4.26, 0.045, 0.74], [0, 0, 0], 0.01); for (let k = 0; k < 14; k++) box(m, pale, [-1.95 + k * 0.3, 0.52, -0.29], [0.045, 0.86, 0.02]); box(m, black, [0, 0.05, -0.285], [4.16, 0.1, 0.012]);
    // The machine, a till, cups in towers, a glass case with nothing left in it.
    m.box(steel, [-1.2, 1.26, 0.06], [0.72, 0.42, 0.46], [0, 0, 0], 0.02); m.box(black, [-1.2, 1.12, -0.14], [0.66, 0.06, 0.1]); for (const x of [-1.38, -1.02]) { m.rod(black, [x, 1.22, -0.17], [x, 1.22, -0.33], 0.028, 0.034, 7); m.turn(steel, [x, 1.14, -0.2], [[0.02, 0], [0.036, 0.05], [0.036, 0.075], [0, 0.075]], 9); } for (let k = 0; k < 9; k++) m.turn(white, [-1.46 + (k % 5) * 0.12, 1.47, 0 + (k > 4 ? 0.12 : 0)], [[0, 0], [0.03, 0], [0.042, 0.06], [0.038, 0.06]], 8);
    m.box(black, [0.1, 1.1, 0.02], [0.34, 0.11, 0.36]); m.box(black, [0.1, 1.27, 0.06], [0.32, 0.24, 0.03], [0.3, 0, 0]); for (let k = 0; k < 3; k++) for (let y = 0; y < 5 - k; y++) m.turn(look('paper', 0xd8d2c2, plain), [0.55 + k * 0.1, 1.045 + y * 0.03, 0.08], [[0.034, 0], [0.04, 0.09], [0.036, 0.09]], 8);
    for (const x of [-1, 1]) for (const z of [-1, 1]) m.box(steel, [1.42 + x * 0.42, 1.24, z * 0.21], [0.02, 0.4, 0.02]); for (const y of [1.06, 1.25, 1.44]) box(m, y > 1.4 ? steel : pale, [1.42, y, 0], [0.86, 0.014, 0.44]); sheetOf(m, -0.4, 1.043, -0.12, 0.5); cup(m, -0.24, 1.043, -0.2, 1);
  },
  backBar: (m) => {
    m.box(look('wood', 0x5e4030), [0, 0.45, 0], [4.16, 0.9, 0.52]); m.box(look('scenic', 0x3a3936, { rough: 0.45 }), [0, 0.915, 0], [4.2, 0.035, 0.56]);
    for (const y of [1.5, 1.9]) m.box(pale, [0, y, 0.14], [3.9, 0.035, 0.24]); for (let k = 0; k < 30; k++) { const x = -1.85 + 0.125 * k, y = k % 2 ? 1.518 : 1.918; if (r(k + 40) < 0.3) continue; if (r(k) > 0.55) m.turn(look('glass', [0x6b3f2a, 0x4a5a3c, 0x8d7a4a][k % 3], plain), [x, y, 0.12], [[0, 0], [0.036, 0], [0.036, 0.14], [0.014, 0.19], [0.014, 0.24], [0, 0.24]], 8); else m.box(k % 3 ? sack : redCloth, [x, y + 0.08, 0.13], [0.1, 0.16, 0.08], [0, 0.2 * w(k), 0], 0.012); }
    // Over it the board with what there was: chalk, prices rubbed out.
    m.box(oak, [0, 2.38, 0.24], [3.6, 0.72, 0.03]); box(m, look('paper', 0x242a28, plain), [0, 2.38, 0.223], [3.48, 0.62, 0.006]); for (let c = 0; c < 4; c++) for (let k = 0; k < 5; k++) { box(m, k ? paper : gold, [-1.42 + c * 0.86 + 0.06 * r(c + k), 2.6 - k * 0.1, 0.219], [k ? 0.36 + 0.14 * r(c * 5 + k) : 0.42, k ? 0.018 : 0.035, 0.002]); if (k && r(c * 3 + k) > 0.4) box(m, paper, [-1.05 + c * 0.86, 2.6 - k * 0.1, 0.219], [0.07, 0.022, 0.002]); }
  },
  stool: (m) => { m.turn(maroon, [0, 0.7, 0], [[0, 0], [0.16, 0], [0.175, 0.02], [0.17, 0.05], [0, 0.06]], 14); m.rod(steel, [0, 0.02, 0], [0, 0.7, 0], 0.045, 0.045, 8); m.turn(steel, [0, 0, 0], [[0.2, 0], [0.2, 0.01], [0.04, 0.03], [0, 0.03]], 14); m.tube(steel, Array.from({ length: 10 }, (_, i): Vec3 => [0.13 * Math.cos(i * 0.628), 0.26, 0.13 * Math.sin(i * 0.628)]), 0.016, 4, 16, true); },
  litter: (m) => { littered(m, 3, 9, 1.1); cup(m, 0.4, 0, -0.3, 1); cup(m, -0.62, 0, 0.42, 0.4); },
  tray: (m) => { trayOf(m, 0); m.ball(look('leather', 0x8a5a30, plain), [0.3, 0.03, 0.12], [0.09, 0.055, 0.07], [0, 0, 0], 8, 5); cup(m, -0.36, 0, 0.1, 1.4); m.sheet(look('lacquer', 0x3a2618, { rough: 0.25, edge: 0 }), 12, 1, (u, t) => { const a = u * 6.283, d = t * (0.2 + 0.05 * Math.sin(a * 3 + 1)); return [-0.55 + Math.cos(a) * d, 0.005, 0.12 - Math.sin(a) * d * 0.7]; }); },
  bag: (m) => { const cloth = look('cloth', 0x3b4a44), flap = look('cloth', 0x2b3531); m.ball(cloth, [0, 0.15, 0], [0.34, 0.32, 0.48], [0.1, 0, 0.1], 12, 8, (x, y, z) => 1 + 0.1 * Math.sin(x * 5 + z * 3) - (y < -0.6 ? 0.12 : 0)); m.ball(flap, [0.1, 0.17, 0.02], [0.2, 0.22, 0.34], [0, 0, 0], 9, 6); for (const z of [-0.09, 0.09]) m.tube(flap, [[-0.1, 0.25, z], [-0.24, 0.14, z * 1.5], [-0.3, 0.02, z * 1.9], [-0.14, 0.02, z * 1.2]], 0.028, 4, 8); },
  banner: (m) => {
    const cloth = look('cloth', (x, y) => (Math.abs(x) > 0.36 ? 0x8f7440 : y < 0.12 ? 0x8f7440 : 0x5c222b), plain), fold = (x: number, y: number) => 0.03 * Math.sin(x * 9 + 1) * (1.4 - y) + 0.02 * Math.sin(y * 3);
    m.sheet(cloth, 14, 10, (u, t) => [(u - 0.5) * 0.86, t * 1.4, -fold((u - 0.5) * 0.86, t * 1.4)]); m.rod(dark, [-0.48, 1.41, 0], [0.48, 1.41, 0], 0.025, 0.025, 6); for (const x of [-1, 1]) m.rod(dark, [x * 0.42, 1.41, 0], [x * 0.42, 1.95, 0], 0.008, 0.008, 4);
    // A star with eight points, sewn on, on both sides.
    for (const s of [0, Math.PI]) m.at([0, 0.78, s ? -0.035 : 0.035], [0, s, 0], () => m.flat(look('cloth', 0xb39a5c, plain), Array.from({ length: 16 }, (_, i): P2 => { const d = i % 2 ? 0.1 : 0.25; return [Math.cos(i * 0.3927) * d, Math.sin(i * 0.3927) * d]; }), 0));
  },
  posterA: poster(0xd8cfb6, 0x4a2028, 0xa9854a, 0.012), posterB: poster(0x2f4456, 0xd8d2c0, 0x7e929a, -0.02), posterC: poster(0x7a2a33, 0xe0d4b8, 0xb8954c, 0.03),
  straw: (m) => {
    m.sheet(straw, 12, 16, (u, t) => { const x = (u - 0.5) * 0.95, z = (0.5 - t) * 2, e = Math.min(1, (0.5 - Math.abs(u - 0.5)) * 6, (0.5 - Math.abs(t - 0.5)) * 9); return [x * (1 + 0.06 * w(t * 40)), 0.004 + e * (0.09 + 0.025 * w(u * 31 + t * 77)), z]; });
    for (let i = 0; i < 46; i++) { const a = r(i) * 6.3, x = (r(i + 0.2) - 0.5) * 1.25, z = (r(i + 0.4) - 0.5) * 2.3; m.rod(straw, [x, 0.012, z], [x + Math.cos(a) * 0.2, 0.012 + 0.09 * r(i + 0.7), z + Math.sin(a) * 0.2], 0.008, 0.004, 3); }
    m.sheet(greyCloth, 10, 10, (u, t) => [(u - 0.5) * 1.05, 0.125 + 0.02 * Math.sin(u * 14 + t * 5) - 0.1 * Math.max(0, Math.abs(u - 0.5) * 2 - 0.8) * 5, 0.95 - t * 1.25 + 0.05 * Math.sin(u * 9)]); m.box(sack, [0, 0.15, -0.72], [0.52, 0.12, 0.3], [0, 0.1, 0], 0.045);
  },
  stack: (m) => { chair(m, maroon, [-0.36, 0, 0.02], [0, 0.4, 0]); chair(m, gold, [0.34, 0, -0.06], [0, 2.5, 0]); chair(m, maroon, [-0.3, 0.95, 0.1], [Math.PI, 0.3, 0.1]); chair(m, maroon, [0.3, 0.62, 0.12], [0.5, 1.2, 0.9]); chair(m, gold, [0.02, 0.5, -0.2], [-0.4, -0.6, HALF - 0.3]); },
};

export const hallShape = (k: HallKind): T.BufferGeometry => { const m = new Make(); DRAW[k](m); return m.bake(); };
const spin = new T.Euler(0, 0, 0, 'YXZ');
export const hallMatrix = (o: HallItem): T.Matrix4 => new T.Matrix4().compose(new T.Vector3(o.u, o.up, -o.v), new T.Quaternion().setFromEuler(spin.set(0, o.yaw, 0)), new T.Vector3(1, 1, 1));

let made: T.Group | undefined;
function build(): T.Group {
  const root = new T.Group(); root.name = 'What stands in the hall';
  for (const kind of Object.keys(BODIES) as HallKind[]) {
    const items = ITEMS.filter((o) => o.kind === kind); if (!items.length) continue;
    const mesh = new T.InstancedMesh(hallShape(kind), material(), items.length); mesh.name = 'hall/' + kind; mesh.receiveShadow = true; mesh.castShadow = false;
    items.forEach((o, i) => mesh.setMatrixAt(i, hallMatrix(o))); mesh.instanceMatrix.setUsage(T.StaticDrawUsage); mesh.computeBoundingSphere(); root.add(mesh);
  }
  return root;
}
if (typeof document !== 'undefined') { made = build(); render.prepare(made); }

/** The stage only knows single things, so one of them, a penny under the floor, is asked for like any other, and everything else hangs on it: it comes and goes with the mission. */
export function hall(f: Frame): void {
  f.put('hallRoot', 'penny', [HALL.at[0], -8, HALL.at[2]], { yaw: HALL.yaw, far: 1e6 });
  const ctx = (globalThis as { __game?: { ctx: ClientContext } }).__game?.ctx;
  if (!ctx || !made) return;
  const anchor = made.parent?.parent ? made.parent : ctx.scene.getObjectByName('stage/hallRoot');
  if (!anchor) return;
  if (made.parent !== anchor) { made.position.y = HALL.at[1] + 8; anchor.add(made); }
  const [x, y, z] = ctx.camera.position.toArray();
  made.visible = Math.abs(y - HALL.at[1] - 1.6) < 3.2 && Math.hypot(x - HALL.at[0], z - HALL.at[2]) < 95;
}
