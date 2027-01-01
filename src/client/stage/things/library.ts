import type { Vec3 } from '../../../shared/types.ts';
import { blend, clamp, look, mix, near, sides, thing, w, type Draw, type Look, type Make, type P2 } from './make.ts';
import { ring, strap } from './newyear.ts';

// Mission 12, the small situations of a library without a sound: a chess game by lamp, a chest of books for two, the voice
// that still says when it closes, headphones, a slot for books that come back late, shoes by the stair.

const HALF = Math.PI / 2;
const noise = (x: number, y: number, z: number): number => Math.sin(x * 23 + y * 11) * Math.sin(z * 19 - x * 7) + 0.5 * Math.sin(y * 31 + z * 37);
const steel = look('metal', 0x85898a, { under: 0xb9bdbf, wear: 0.15 }), iron = look('metal', (x, y, z) => (noise(x, y, z) > 0.7 ? 0x6a4630 : 0x47484a), { rough: 0.6, under: 0x8a8d8a, wear: 0.15 }), brass = look('metal', 0x94753c, { under: 0xc7a765, wear: 0.2 });
const black = look('plastic', 0x222428, { under: 0x5f6165, wear: 0.12 }), rubber = look('rubber', 0x26272a, { under: 0x55565a, wear: 0.12 });

// ---- Chess. Heights and feet as in a tournament, a little smaller: the squares are 55 mm.
export type Man = 'king' | 'queen' | 'rook' | 'bishop' | 'knight' | 'pawn';
const box = (c: number, under: number): Look => look('wood', (x, y, z) => blend(c, 0x1a120c, 0.22 * clamp(Math.sin(y * 260 + x * 90 + z * 70))), { rough: 0.38, under, wear: (_x, y) => 0.15 + 0.5 * clamp((y - 0.045) * 30) });
const WHITE = box(0xc9a468, 0xe6cd9c), BLACK = box(0x33201a, 0x6d4a34), felt = look('cloth', 0x2f5238, { edge: 0 });
function one(m: Make, l: Look, man: Man, at: Vec3, yaw = 0): void {
  const h = { king: 0.086, queen: 0.077, bishop: 0.064, knight: 0.055, rook: 0.05, pawn: 0.043 }[man], r = { king: 0.0185, queen: 0.0175, bishop: 0.0155, knight: 0.0155, rook: 0.016, pawn: 0.0135 }[man];
  m.at(at, [0, yaw, 0], () => {
    const foot: P2[] = [[r * 0.96, 0], [r, 0.004], [r * 0.9, 0.009], [r * 0.62, 0.014]];
    m.disc(felt, [0, 0.0006, 0], r * 0.9, 8, [Math.PI, 0, 0]);
    if (man === 'pawn') m.turn(l, [0, 0, 0], [...foot, [r * 0.4, h * 0.56], [r * 0.7, h * 0.62], [r * 0.4, h * 0.67], [r * 0.64, h * 0.82], [r * 0.4, h * 0.97], [0, h]], 8);
    else if (man === 'rook') { m.turn(l, [0, 0, 0], [...foot, [r * 0.55, h * 0.66], [r * 0.74, h * 0.74], [r * 0.74, h * 0.9], [r * 0.45, h * 0.9], [0, h * 0.86]], 10); for (let i = 0; i < 4; i++) m.box(l, [r * 0.62 * Math.cos(i * HALF + 0.78), h * 0.94, r * 0.62 * Math.sin(i * HALF + 0.78)], [r * 0.32, h * 0.12, r * 0.6], [0, -i * HALF - 0.78, 0], 0); }
    else if (man === 'knight') {
      m.turn(l, [0, 0, 0], [...foot, [r * 0.7, h * 0.32], [0, h * 0.34]], 10);
      m.at([0, h * 0.3, 0.0045], [0, Math.PI, 0], () => m.at([0, 0, 0], [0, HALF, 0], () => m.board(l, [[-0.011, 0], [0.011, 0], [0.012, 0.012], [0.007, 0.02], [0.013, 0.021], [0.019, 0.018], [0.02, 0.023], [0.012, 0.033], [0.007, 0.039], [0.002, 0.037], [-0.007, 0.032], [-0.013, 0.02]].map(([x, y]): P2 => [x, y]), 0.011, { round: 0.0015 }), [1, 1, 1]));
    } else {
      m.turn(l, [0, 0, 0], [...foot, [r * 0.36, h * 0.52], [r * 0.4, h * 0.6], [r * 0.74, h * 0.635], [r * 0.4, h * 0.67]], 10);
      if (man === 'bishop') m.turn(l, [0, 0, 0], [[r * 0.36, h * 0.67], [r * 0.6, h * 0.76], [r * 0.5, h * 0.86], [r * 0.16, h * 0.94], [r * 0.2, h * 0.97], [0, h]], 8);
      else m.turn(l, [0, 0, 0], [[r * 0.4, h * 0.67], [r * 0.74, h * 0.87], [r * 0.66, h * 0.89], [r * 0.3, h * 0.915], [0, h * (man === 'queen' ? 0.94 : 0.925)]], 10);
      if (man === 'queen') m.ball(l, [0, h * 0.965, 0], [0.007, 0.006, 0.007], [0, 0, 0], 6, 4);
      if (man === 'king') { m.box(l, [0, h * 0.955, 0], [0.0035, h * 0.1, 0.0035], [0, 0, 0], 0); m.box(l, [0, h * 0.965, 0], [0.011, 0.0034, 0.0034], [0, 0, 0], 0); }
    }
  });
}
const square = (x: number, y: number): Vec3 => [0.055 * (x - 3.5), 0, 0.055 * (y - 3.5)];

/** One man, white or black, his foot at the origin. */
export const chessman = (m: Make, white: boolean, man: Man): void => one(m, white ? WHITE : BLACK, man, [0, 0, 0]);
/** The folding board without its men. They stand at 0.0187. */
export function chessTable(m: Make): void {
  const frame = look('wood', (x, y, z) => (noise(x * 2, y, z * 2) > 0.5 ? 0x3d2518 : 0x4d3020), { rough: 0.45, under: 0x9a744c, wear: near([0.2, 0, 0.24], 0.16, 0.5) });
  for (const s of sides) m.box(frame, [0, 0.0095, s * 0.121], [0.484, 0.017, 0.2415], [0, 0, 0], 0.003);
  m.sheet(look('wood', (x, _y, z) => (noise(x * 3, 0, z * 3) > 0.4 ? 0xb8925a : 0xc7a46c), { rough: 0.45, edge: 0, under: 0x9a7a4c, wear: near([0.03, 0.02, 0.05], 0.14, 0.4) }), 4, 4, (u, t) => [0.22 - 0.44 * u, 0.0186, -0.22 + 0.44 * t]);
  for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) if ((x + y) % 2) { const [a, , b] = square(x, y); m.at([a, 0.0189, b], [-HALF, 0, 0], () => m.flat(look('wood', blend(0x4a2c1c, 0x38200f, 0.5 + 0.5 * w(x * 8 + y)), { edge: 0, rough: 0.42, under: 0x8a6440, wear: 0.1 + 0.25 * clamp(1 - Math.hypot(x - 3.5, y - 4) / 3) }), [[-0.0275, -0.0275], [0.0275, -0.0275], [0.0275, 0.0275], [-0.0275, 0.0275]], 0)); }
  for (const s of sides) m.box(brass, [s * 0.18, 0.0195, 0], [0.03, 0.0015, 0.018], [0, 0, 0], 0);
}

// ---- The chest
const oak = look('wood', (x, y, z) => (noise(x, y, z) > 0.55 ? 0x553c26 : y < 0.05 ? 0x4a3826 : 0x6b4c30), { under: 0xa98458, wear: near([0, 0.46, 0], 0.5, 0.3) }), belt = look('leather', (x, _y, z) => (Math.sin((x + z) * 190) > 0.9 ? 0x2c1c12 : 0x5a3820), { under: 0x9a744c, wear: 0.25 });
/** 0.86 long, along x. Boards, corner irons, loops of rope for two pairs of hands. Without its lid it is open. */
const chest = (open: boolean): Draw => (m) => {
  const H = 0.4;
  for (const s of sides) {
    for (const k of [0, 1]) { m.box(oak, [0, 0.03 + H * (0.25 + 0.5 * k), s * 0.225], [0.84, H * 0.495, 0.024], [0, 0, 0], 0.004); m.box(oak, [s * 0.408, 0.03 + H * (0.25 + 0.5 * k), 0], [0.024, H * 0.495, 0.428], [0, 0, 0], 0.004); }
    m.box(oak, [s * 0.424, 0.23, 0], [0.018, 0.07, 0.3], [0, 0, 0], 0.005);
    // Rope through two holes; a hand has made it dark in the middle.
    m.tube(look('cloth', (x, y, z) => blend(Math.sin((x + y + z) * 420) > 0 ? 0xa08a5e : 0x7b6845, 0x3f3324, clamp(1 - Math.abs(z) * 14)), { edge: 0 }), [[s * 0.425, 0.24, -0.1], [s * 0.45, 0.245, -0.1], [s * 0.52, 0.25, -0.06], [s * 0.535, 0.25, 0], [s * 0.52, 0.25, 0.06], [s * 0.45, 0.245, 0.1], [s * 0.425, 0.24, 0.1]], 0.022, 7, 18);
    for (const z of sides) { m.ball(look('cloth', 0x8a7550, { edge: 0 }), [s * 0.437, 0.242, z * 0.1], [0.024, 0.034, 0.034], [0, 0, 0], 7, 5); m.box(iron, [s * 0.4, 0.23, z * 0.2385], [0.07, 0.4, 0.004], [0, 0, 0], 0.0015); m.box(iron, [s * 0.4215, 0.23, z * 0.205], [0.004, 0.4, 0.066], [0, 0, 0], 0.0015); for (const y of [0.09, 0.37]) m.ball(iron, [s * 0.4, y, z * 0.2405], [0.016, 0.016, 0.008], [0, 0, 0], 6, 4); }
    m.box(oak, [s * 0.3, 0.015, 0], [0.06, 0.03, 0.44], [0, 0, 0], 0.006);
  }
  m.box(oak, [0, 0.042, 0], [0.8, 0.02, 0.43], [0, 0, 0], 0);
  if (open) {
    // What has not fallen out: backs of books, leaning.
    const hides = [0x6a2a26, 0x2f4a3a, 0x7a5a34, 0x2c3a52, 0x4c3a30, 0x86703f];
    for (let i = 0; i < 11; i++) { const h = 0.2 + 0.05 * w(i * 3), lean = i < 7 ? 0.1 + 0.05 * w(i) : 1.35; m.at([-0.33 + 0.058 * i, 0.055, 0.02 * w(i * 7)], [0, 0, -lean], () => { m.box(look('leather', hides[i % 6], { under: 0xa88a62, wear: 0.15 }), [0.02, h / 2, 0], [0.044, h, 0.19 + 0.02 * w(i)], [0, 0, 0], 0.006); m.box(look('paper', 0xcbbd98, { edge: 0 }), [0.02, h / 2 + 0.002, 0.004], [0.034, h - 0.002, 0.19 + 0.02 * w(i)], [0, 0, 0], 0); }); }
    // The lid has jumped off its rail and hangs behind.
    m.at([0, 0.43, 0.236], [1.95, 0.03, 0.05], () => lid(m));
  } else m.at([0, 0.43, 0.236], [0, 0, 0], () => lid(m));
};
/** Hinged at the origin, lying towards -z. */
function lid(m: Make): void {
  for (const k of [0, 1, 2]) m.box(oak, [0, 0.013, -0.082 - 0.158 * k], [0.87, 0.025, 0.156], [0, 0, 0], 0.005);
  for (const s of sides) { m.box(oak, [s * 0.32, 0.031, -0.24], [0.06, 0.012, 0.44], [0, 0, 0], 0.004); m.box(iron, [s * 0.32, 0.0275, -0.03], [0.045, 0.006, 0.1], [0, 0, 0], 0.0015); m.rod(iron, [s * 0.32 - 0.03, 0.006, 0.006], [s * 0.32 + 0.03, 0.006, 0.006], 0.016, 0.016, 7); }
}
/** Round the chest, 3 mm outside of it, from the front edge below over the lid. */
const around: Vec3[] = [[0, 0.012, -0.243], [0, 0.25, -0.243], [0, 0.45, -0.246], [0, 0.462, -0.232], [0, 0.4605, 0], [0, 0.462, 0.232], [0, 0.45, 0.246], [0, 0.25, 0.243], [0, 0.012, 0.243]];
const alongBelt = (t: number): [Vec3, Vec3] => { const k = clamp(t) * (around.length - 1), i = Math.min(around.length - 2, Math.floor(k)), a = around[i], b = around[i + 1], d = Math.hypot(b[1] - a[1], b[2] - a[2]); return [[0, mix(a[1], b[1], k - i), mix(a[2], b[2], k - i)], [0, (b[2] - a[2]) / d, -(b[1] - a[1]) / d]]; };
function beltPart(m: Make, a: number, b: number): void { for (let i = Math.floor(a * 8); i < b * 8; i++) { const from = Math.max(a, i / 8), to = Math.min(b, (i + 1) / 8), n = alongBelt((from + to) / 2)[1]; if (to - from < 0.001) continue; strap(m, belt, 1, (t) => alongBelt(mix(from, to, t * 0.9999))[0], () => [0.025, 0, 0], [0, n[1], n[2]], 0.005); } }

const green = look('lacquer', (x, y, z) => blend(0x46584c, 0x33413a, 0.5 + 0.5 * noise(x, y, z)), { under: 0x8f9292, underMetal: 1, wear: 0.16 });
function bolt(m: Make, glow: number): void {
  m.box(black, [0, 0.1, 0.035], [0.5, 0.2, 0.07], [0, 0, 0], 0.01); m.box(steel, [0, 0.1, 0.071], [0.43, 0.13, 0.006], [0, 0, 0], 0.002);
  m.box(look('glass', glow ? 0xff1408 : 0x4a0d0a, { edge: 0, glow }), [0, 0.1, 0.08], [0.37, 0.075, 0.03], [0, 0, 0], 0.012);
  for (const s of sides) for (const y of [0.05, 0.15]) m.rod(steel, [s * 0.232, y, 0.066], [s * 0.232, y, 0.076], 0.009, 0.009, 6);
}
export const library = {
  /** One leaf of the fire exit, 98 cm wide, its foot in the middle at the origin. Inside, towards +z, is the bar one pushes, across its whole width, and over it a pane with wire in it. */
  exitLeaf: thing('stand', [0.98, 2.78, 0.145], (m) => {
    const glass = look('glass', (x, y) => (Math.abs(Math.sin(x * 125)) > 0.94 || Math.abs(Math.sin(y * 125)) > 0.94 ? 0x23272a : 0x6d7f7c), { edge: 0 }), red = look('lacquer', 0xb3261c, { under: 0xd8d2c8, wear: 0.2 });
    // Round the pane, and not through it.
    m.box(green, [0, 0.69, 0], [0.98, 1.38, 0.05]); m.box(green, [0, 2.44, 0], [0.98, 0.68, 0.05]); for (const s of sides) m.box(green, [s * 0.32, 1.74, 0], [0.34, 0.72, 0.05]); m.box(glass, [0, 1.74, 0], [0.3, 0.72, 0.012], [0, 0, 0], 0);
    for (const z of sides) { m.box(steel, [0, 0.17, z * 0.027], [0.9, 0.28, 0.004], [0, 0, 0], 0.001); for (const s of sides) m.box(steel, [s * 0.155, 1.74, z * 0.027], [0.016, 0.75, 0.006], [0, 0, 0], 0.001); for (const y of [1.374, 2.106]) m.box(steel, [0, y, z * 0.027], [0.326, 0.016, 0.006], [0, 0, 0], 0.001); }
    for (const s of sides) m.box(black, [s * 0.4, 1.04, 0.05], [0.07, 0.12, 0.05], [0, 0, 0], 0.006); m.rod(steel, [-0.4, 1.04, 0.088], [0.4, 1.04, 0.088], 0.034, 0.034, 10);
    m.box(red, [0, 1.17, 0.028], [0.5, 0.08, 0.005], [0, 0, 0], 0.001); m.rod(steel, [-0.42, 0.95, -0.03], [-0.42, 1.2, -0.03], 0.02, 0.02, 8);
  }),
  /** One of two leaves of an office door, 77 cm, its hinge at +x: veneer, a strip of glass, a handle and a plate of steel at the foot. Foot in the middle at y = 0. */
  officeLeaf: thing('stand', [0.77, 2.5, 0.15], (m) => {
    const veneer = look('wood', (x, y, z) => blend(0x9a6a3c, 0x7d5230, 0.5 + 0.5 * Math.sin(x * 46 + Math.sin(y * 2.3) * 2.2 + noise(x * 3, y * 0.4, z))), { under: 0xc9a06c, wear: 0.1 }), pane = look('glass', 0x59666a, { edge: 0 });
    m.box(veneer, [0, 0.5, 0], [0.77, 1, 0.044], [0, 0, 0], 0.004); m.box(veneer, [0, 2.3, 0], [0.77, 0.4, 0.044], [0, 0, 0], 0.004); m.box(veneer, [0.135, 1.55, 0], [0.5, 1.1, 0.044], [0, 0, 0], 0.004); m.box(veneer, [-0.345, 1.55, 0], [0.08, 1.1, 0.044], [0, 0, 0], 0.004); m.box(pane, [-0.21, 1.55, 0], [0.19, 1.1, 0.01], [0, 0, 0], 0);
    for (const z of sides) { m.box(steel, [0, 0.12, z * 0.0235], [0.73, 0.2, 0.003], [0, 0, 0], 0.001); m.rod(steel, [-0.325, 0.94, z * 0.062], [-0.325, 1.3, z * 0.062], 0.02, 0.02, 10); for (const y of [0.98, 1.26]) m.rod(steel, [-0.325, y, z * 0.02], [-0.325, y, z * 0.062], 0.013, 0.013, 8); }
  }),
  /** What holds the exit shut: a box of steel on the leaf with a red lamp across it. Its back is at the origin, it looks towards +z. */
  exitLock: thing('stand', [0.5, 0.2, 0.1], (m) => bolt(m, 0)),
  exitLockLit: thing('stand', [0.5, 0.2, 0.1], (m) => bolt(m, 26)),
  /** Three metres of the grille that comes down over the entrances in the evening. */
  lobbyGrille: thing('stand', [3, 2.9, 0.06], (m) => {
    for (let i = 0; i < 25; i++) m.rod(steel, [-1.49, 0.1 + i * 0.1145, 0], [1.49, 0.1 + i * 0.1145, 0], 0.012, 0.012, 5);
    for (let i = 0; i <= 12; i++) m.box(iron, [-1.485 + i * 0.2475, 1.47, 0], [0.022, 2.84, 0.014], [0, 0, 0], 0);
    m.box(iron, [0, 0.035, 0], [3, 0.07, 0.06], [0, 0, 0], 0.006);
  }),
  /** A folding board, 0.48 m, and all men of a game but one: the white queen stands on it as a thing of its own, at square (3, 5), and goes to (7, 1), which is mate. Squares are 55 mm; (0, 0) is the corner at -x and -z; white plays from +z. */
  chessGame: thing('stand', [0.484, 0.104, 0.495], (m) => {
    chessTable(m);
    const put = (l: Look, list: readonly (readonly [Man, number, number])[], turn: number) => { for (const [i, [man, x, y]] of list.entries()) { const [a, , b] = square(x, y); one(m, l, man, [a + 0.004 * w(i * 5 + turn), 0.0187, b + 0.004 * w(i * 7 + turn)], turn + 0.35 * w(i * 3)); } };
    put(WHITE, [['king', 6, 7], ['rook', 4, 7], ['pawn', 0, 6], ['pawn', 1, 5], ['pawn', 5, 6], ['pawn', 6, 6], ['knight', 6, 3]], 0);
    put(BLACK, [['king', 6, 0], ['rook', 5, 0], ['pawn', 5, 1], ['pawn', 6, 1], ['pawn', 0, 1], ['pawn', 1, 2], ['bishop', 1, 1]], Math.PI);
    // Taken already: beside the board there is no room, so they lie on its edge.
    m.at([0.0, 0, 0], [0, 0, 0], () => { for (const [x, l, k] of [[-0.12, BLACK, 0.4], [-0.075, BLACK, -0.3]] as const) m.at([x, 0.0315, -0.2315], [HALF, 0, 0], () => m.at([0, 0, 0], [0, k, 0], () => one(m, l, 'pawn', [0, -0.0215, 0]))); });
  }),
  /** The one that is moved. */
  chessQueen: thing('hand', [0.035, 0.077, 0.033], (m) => one(m, WHITE, 'queen', [0, 0, 0])),
  /** A chest for books, 0.86 long along x, with a loop of rope at both ends (hands 0.53 from the middle, 0.25 up). Its strap is the next thing. */
  bookChest: thing('stand', [1.092, 0.467, 0.5], chest(false)),
  /** The same after its strap has burst: the lid hangs behind, half of the books are still in it. */
  bookChestOpen: thing('stand', [1.092, 0.874, 0.703], chest(true)),
  /** Its strap, with a buckle on the lid. The same origin as the chest. */
  chestStrap: thing('hand', [0.068, 0.461, 0.497], (m) => { beltPart(m, 0, 1); buckle(m); }),
  /** Cut half through beside the buckle. One has to look. */
  chestStrapCut: thing('hand', [0.068, 0.464, 0.497], (m) => {
    beltPart(m, 0, 0.44); beltPart(m, 0.452, 1); buckle(m);
    // What still holds: a third of its breadth, stretched, and two ends that curl up.
    const n = alongBelt(0.446)[0], pale = look('leather', 0xa9855a, { edge: 0 });
    strap(m, pale, 1, (t) => [0.0165, n[1], mix(n[2] - 0.016, n[2] + 0.016, t)], () => [0.008, 0, 0], [0, 1, 0], 0.004);
    for (const s of sides) strap(m, pale, 2, (t) => [-0.008, n[1] + 0.003 + 0.011 * t * t, n[2] + s * (0.012 - 0.008 * t)], () => [0.0165, 0, 0], [0, 1, s * 0.4], 0.002);
  }),
  /** The loudspeaker under the ceiling: a square box of painted sheet, eight inches of holes in it, on a pipe. The origin is the middle of the box, the pipe goes 1.54 m up, the holes look towards -z. */
  ceilingSpeaker: thing('stand', [0.292, 1.682, 0.184], (m) => {
    const paint = look('lacquer', (x, y, z) => blend(0xcfcabb, 0x8f897a, clamp((noise(x, y, z) - 0.2) * 0.5) + (y > 0.13 ? 0.3 : 0)), { under: 0x7d7f80, underMetal: 1, wear: 0.06 }), dark = look('cloth', 0x1c1d20, { edge: 0 });
    m.at([0, 0, 0], [-0.22, 0, 0], () => {
      m.box(paint, [0, 0, 0.02], [0.267, 0.267, 0.13], [0, 0, 0], 0.012);
      m.at([0, 0, -0.0455], [0, Math.PI, 0], () => {
        m.disc(dark, [0, 0, 0.0005], 0.098, 24, [HALF, 0, 0]); m.turn(paint, [0, 0, 0], [[0.112, 0], [0.108, 0.006], [0.1, 0.008], [0.096, 0.004], [0.096, 0]], 24, [HALF, 0, 0]);
        // The grille: bars instead of a thousand holes, and a ring in the middle.
        for (let i = -5; i <= 5; i++) { const y = i * 0.0165, half = Math.sqrt(0.097 ** 2 - y * y); m.box(paint, [0, y, 0.003], [half * 2, 0.0075, 0.003], [0, 0, 0], 0); }
        m.turn(paint, [0, 0, 0.0032], [[0.03, 0], [0.03, 0.003], [0, 0.0045]], 14, [HALF, 0, 0]);
        for (const x of sides) for (const y of sides) m.turn(steel, [x * 0.118, y * 0.118, 0], [[0.006, 0], [0.005, 0.003], [0, 0.0035]], 7, [HALF, 0, 0]);
      });
    });
    for (const s of sides) m.box(iron, [s * 0.1375, 0.075, 0.02], [0.006, 0.2, 0.03], [0, 0, 0], 0.0015); m.box(iron, [0, 0.172, 0.02], [0.281, 0.006, 0.03], [0, 0, 0], 0.0015); for (const s of sides) m.rod(steel, [s * 0.132, 0, 0.02], [s * 0.146, 0, 0.02], 0.024, 0.024, 8);
    m.rod(paint, [0, 0.17, 0.02], [0, 1.52, 0.02], 0.021, 0.021, 8); m.turn(paint, [0, 1.515, 0.02], [[0.012, 0], [0.05, 0.018], [0.055, 0.03]], 14);
    m.tube(black, [[0.03, 0.12, 0.085], [0.045, 0.19, 0.09], [0.022, 0.26, 0.045], [-0.012, 0.55, 0.033], [0.0125, 0.95, 0.025], [0.013, 1.5, 0.026]], 0.006, 5, 22);
  }),
  /** The microphone at the desk: a heavy foot with one worn key, a neck that bends, a capsule in foam. It looks towards -z, where whoever speaks stands. A place for its red lamp: (0.035, 0.05, -0.04). */
  deskMic: thing('hand', [0.114, 0.308, 0.259], (m) => {
    const cast = look('lacquer', (x, y, z) => (noise(x * 4, y * 4, z * 4) > 0.6 ? 0x3c4044 : 0x4a4f54), { rough: 0.55, under: 0x9da2a5, underMetal: 1, wear: near([0, 0.05, -0.05], 0.07, 0.6) }), foam = look('cloth', 0x1a1b1d, { edge: 0 });
    m.sheet(cast, 20, 5, (u, t) => { const a = -u * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = (v: number) => Math.sign(v) * Math.abs(v) ** 0.55, [r, y] = ([[0.98, 0], [1, 0.006], [0.96, 0.022], [0.86, 0.034], [0.6, 0.041], [0, 0.043]] as const)[Math.round(t * 5)]; return [0.057 * r * e(c), y + (r < 0.9 ? 0.008 * s * r : 0), 0.081 * r * e(s)]; }, 'u');
    m.at([0, 0.0405, -0.035], [0.07, 0, 0], () => { m.box(black, [-0.012, 0, 0], [0.046, 0.012, 0.03], [0, 0, 0], 0.004); m.turn(cast, [0.035, -0.002, 0], [[0.008, 0], [0.007, 0.006], [0.004, 0.007]], 8); });
    m.turn(cast, [0, 0.036, 0.045], [[0.018, 0], [0.013, 0.016], [0.008, 0.026]], 12);
    m.tube(look('metal', (_x, y, z) => (Math.sin((y + z) * 800) > 0 ? 0x4b4e50 : 0x2f3133), { rough: 0.4, edge: 0 }), [[0, 0.055, 0.045], [0, 0.17, 0.057], [0.002, 0.25, 0.03], [0.003, 0.292, -0.03], [0.003, 0.29, -0.075]], 0.0095, 7, 24);
    m.ball(foam, [0.003, 0.287, -0.105], [0.04, 0.042, 0.066], [0.1, 0, 0], 12, 8, (x, y, z) => 1 + 0.02 * Math.sin(x * 21 + y * 17 + z * 13));
    m.tube(black, [[0, 0.012, 0.078], [0.004, 0.006, 0.1], [0.02, 0.0035, 0.12]], 0.006, 5, 6);
  }),
  /** Headphones, taken off and put down on a table: one cup on its side, the other looking up. The cord is the next thing. */
  headphones: thing('hand', [0.22, 0.09, 0.161], (m) => {
    const shell = look('plastic', (x, y, z) => (noise(x * 3, y * 3, z * 3) > 0.7 ? 0x35383d : 0x292b30), { under: 0x7a7c80, wear: 0.12 }), pad = look('leather', 0x1d1c1c, { under: 0x9a9080, wear: 0.3 });
    m.at([0, 0.042, 0.01], [HALF - 0.12, 0, 0], () => {
      const arc = (a: number, r: number): Vec3 => [r * Math.sin(a) * 0.92, r * Math.cos(a), 0];
      m.tube(steel, Array.from({ length: 9 }, (_, i) => arc(-1.65 + i * 0.4125, 0.089)), 0.005, 5, 22);
      strap(m, pad, 14, (t) => arc(mix(-1.15, 1.15, t), 0.084), () => [0, 0, 0.0165], [0, 0.4, 0], 0.012);
      for (const s of sides) m.at([s * 0.079, -0.026, 0], [0, 0, s * HALF + 0.16 * s], () => {
        m.turn(shell, [0, 0, 0], [[0.036, 0], [0.041, -0.004], [0.041, -0.018], [0.034, -0.026], [0, -0.028]].reverse() as unknown as P2[], 16);
        m.turn(pad, [0, 0, 0], [[0.041, -0.001], [0.044, 0.007], [0.038, 0.016], [0.026, 0.012], [0.024, 0.002]], 16); m.disc(look('cloth', 0x3a3c42, { edge: 0 }), [0, 0.003, 0], 0.025, 12);
        m.box(shell, [0, -0.012, -s * 0 - 0.0], [0.014, 0.012, 0.09], [0, 0, 0], 0.004);
      });
    });
  }),
  /** Their cord on the way from the player (the origin, on the table) over the edge of the table, to somebody who sits at -z, 0.8 m away. */
  headphoneCord: thing('hand', [0.084, 0.406, 0.803], (m) => m.tube(look('rubber', (_x, y, z) => (y > 0.18 ? 0x3c3d41 : Math.sin(z * 90) > 0.8 ? 0x46474b : 0x232427), { under: 0x55565a, wear: 0.12 }), [[0, 0.012, 0], [0.03, 0.004, -0.08], [-0.05, 0.004, -0.2], [0.02, 0.004, -0.38], [0.01, 0.004, -0.53], [0, -0.07, -0.6], [0.01, -0.05, -0.69], [0, 0.13, -0.75], [0.02, 0.33, -0.8]], 0.005, 5, 46)),
  /** And pulled out: it lies there with its plug beside the player. */
  headphoneCordOff: thing('hand', [0.321, 0.01, 0.205], (m) => {
    m.tube(rubber, [[0.04, 0.0045, -0.03], [0.1, 0.0035, 0.03], [0.17, 0.004, -0.05], [0.12, 0.0085, -0.1], [0.06, 0.004, -0.06], [0.14, 0.009, 0.0], [0.26, 0.0035, 0.06], [0.33, 0.0035, 0.1]], 0.005, 5, 44);
    m.rod(black, [0.044, 0.006, -0.034], [0.024, 0.006, -0.05], 0.009, 0.009, 8); m.rod(brass, [0.025, 0.006, -0.049], [0.011, 0.006, -0.0605], 0.0035, 0.003, 6);
  }),
  /** The slot in the wall for books that come back: a frame of dented sheet with a sill, its opening 0.38 by 0.1. The wall is at z 0, the front towards -z. */
  slotFrame: thing('stand', [0.56, 0.26, 0.105], (m) => {
    const tin = look('metal', (x, y, z) => (noise(x, y, z) > 0.75 ? 0x6b5a48 : 0x7e8384), { rough: 0.42, under: 0xb4b8ba, wear: (x, y) => 0.7 * clamp(1 - Math.abs(y + 0.07) * 14) * clamp(1.2 - Math.abs(x) * 5) });
    m.board(tin, [[-0.28, -0.13], [0.28, -0.13], [0.28, 0.13], [-0.28, 0.13]], 0.006, { holes: [[[-0.19, -0.055], [0.19, -0.055], [0.19, 0.055], [-0.19, 0.055]]], round: 0.002 });
    m.box(tin, [0, -0.062, -0.055], [0.4, 0.008, 0.1], [-0.18, 0, 0], 0.003); m.box(look('paper', 0x141414, { edge: 0 }), [0, 0, -0.0005], [0.385, 0.115, 0.003], [0, 0, 0], 0);
    for (const s of sides) { m.box(tin, [s * 0.2, -0.035, -0.045], [0.005, 0.07, 0.085], [0, 0, 0], 0.002); for (const y of sides) m.turn(steel, [s * 0.25, y * 0.1, -0.006], [[0.009, 0], [0.007, 0.004], [0, 0.005]], 8, [-HALF, 0, 0]); }
    m.rod(steel, [-0.2, 0.062, -0.012], [0.2, 0.062, -0.012], 0.012, 0.012, 7);
    // Tape, over a tape that no longer held.
    m.box(look('cloth', 0xb7ad95, { edge: 0, under: 0x8a8272, wear: 0.4 }), [0.1, 0.105, -0.0067], [0.13, 0.036, 0.0012], [0, 0, 0.09], 0);
  }),
  /** Its flap, hinged at the origin. The place on the frame: (0, 0.062, -0.012). It swings with `pitch`. */
  slotFlap: thing('hand', [0.374, 0.128, 0.021], (m) => {
    const tin = look('metal', (x, y, z) => (noise(x, y, z) > 0.8 ? 0x6b5a48 : 0x8a8f90), { rough: 0.38, under: 0xc3c7c9, wear: (_x, y) => 0.65 * clamp((-y - 0.06) * 18) });
    m.sheet(tin, 6, 3, (u, t) => { const x = 0.187 - 0.374 * u; return [x, 0.002 - 0.116 * t, -0.008 - 0.004 * Math.sin(u * 7 + 1) * t]; }); m.sheet(tin, 6, 3, (u, t) => { const x = -0.187 + 0.374 * u; return [x, 0.002 - 0.116 * t, -0.005 - 0.004 * Math.sin((1 - u) * 7 + 1) * t]; });
    m.rod(tin, [-0.185, -0.114, -0.008], [0.185, -0.114, -0.008], 0.008, 0.008, 6); for (const s of sides) m.rod(steel, [s * 0.12, 0, 0], [s * 0.18, 0, 0], 0.019, 0.019, 8); for (const s of sides) m.box(tin, [s * 0.15, -0.004, -0.004], [0.05, 0.02, 0.006], [0, 0, 0], 0.002);
  }),
  /** A shoe of this army, for the right foot: turned leather, laced at the side, the toe worn grey. */
  turnShoe: thing('hand', [0.109, 0.106, 0.279], (m) => shoe(m, look('leather', (x, y, z) => blend(noise(x * 2, y * 2, z * 2) > 0.4 ? 0x4d3524 : 0x5d412b, 0x8f8576, 0.5 * clamp((-z - 0.07) * 14) * clamp(1 - y * 14)), { under: 0xa08058, wear: near([0, 0.05, -0.12], 0.08, 0.5) }), look('leather', 0x2a2019, { under: 0x5f5040, wear: 0.3 }), 0.012, false)),
  /** A running shoe of the town: white sole, laces, a tongue. */
  runShoe: thing('hand', [0.107, 0.128, 0.279], (m) => shoe(m, look('cloth', (x, y, z) => (z < -0.09 ? 0x8a8f94 : Math.sin(z * 60 + y * 80) > 0.72 && Math.abs(x) > 0.02 ? 0xc9c6bd : noise(x * 2, y * 2, z * 2) > 0.5 ? 0x334a63 : 0x3d5570), { edge: 0, under: 0x9aa0a5, wear: 0.12 }), look('rubber', (_x, y, z) => (y < 0.006 ? 0x4a4a4a : z > 0.08 ? 0xa8a396 : 0xc6c1b4), { under: 0x7f7a6e, wear: 0.25 }), 0.026, true)),
  /** A blanket over somebody who sits on the floor against a wall: chest, knees, feet. The origin is on the floor under him, he looks towards -z. */
  lapBlanket: thing('stand', [1.018, 0.724, 1.132], (m) => {
    const wool = look('cloth', (x, y, z) => (Math.abs(Math.sin(z * 4.6 + 1.2)) < 0.07 ? 0x2f4058 : noise(x, y, z) > 0.4 ? 0x7a6a50 : 0x6a5b45), { edge: 0, under: 0x948468 });
    const top: P2[] = [[0.12, 0.72], [-0.02, 0.69], [-0.12, 0.5], [-0.22, 0.42], [-0.36, 0.53], [-0.46, 0.55], [-0.56, 0.4], [-0.68, 0.18], [-0.82, 0.13], [-0.92, 0.09], [-0.98, 0.02]];
    m.sheet(wool, 18, 20, (u, t) => {
      const k = t * (top.length - 1), i = Math.min(top.length - 2, Math.floor(k)), q = k - i, s = (u - 0.5) * 2, z = mix(top[i][0], top[i + 1][0], q), h = mix(top[i][1], top[i + 1][1], q), fall = clamp((Math.abs(s) - 0.42) / 0.58);
      // It falls over the sides down to the floor, and what is left lies there.
      const y = Math.max(0.012, h * (1 - fall ** 1.35) - 0.03 * Math.cos(s * 3.2) * (Math.abs(z + 0.42) < 0.12 ? 1 : 0)), x = -s * (0.3 + 0.16 * fall + 0.05 * fall * Math.sin(z * 17 + s));
      return [x, y + 0.012 * Math.sin(z * 23 + s * 5) * (1 - fall), z + 0.02 * fall * Math.sin(s * 9)];
    });
  }),
};

function buckle(m: Make): void {
  const y = 0.468;
  for (const s of sides) { m.box(brass, [s * 0.031, y, -0.08], [0.006, 0.006, 0.046], [0, 0, 0], 0.002); m.box(brass, [0, y, -0.08 + s * 0.022], [0.066, 0.006, 0.006], [0, 0, 0], 0.002); }
  m.rod(brass, [0, y + 0.001, -0.1], [0, y + 0.002, -0.056], 0.005, 0.005, 6); m.box(belt, [0, y - 0.003, -0.02], [0.05, 0.005, 0.11], [0, 0, 0], 0.0015); m.box(belt, [0, y + 0.001, -0.012], [0.058, 0.008, 0.014], [0, 0, 0], 0.002);
  for (let i = 0; i < 3; i++) m.disc(look('leather', 0x120c08, { edge: 0 }), [0, y + 0.0001, 0.004 + 0.012 * i], 0.0028, 6);
}
/** Toe towards -z. A last with a sole under it and an opening at the ankle. */
function shoe(m: Make, upper: Look, sole: Look, thick: number, laces: boolean): void {
  const half = (t: number) => 0.049 * (0.8 + 0.22 * Math.sin((t - 0.15) * 4.4)), side = (t: number) => -0.012 * Math.sin(t * Math.PI) * (t < 0.6 ? 1 : 0.4);
  const outline = (grow: number, a: number): [number, number] => { const s = Math.sin(a), t = (1 - s) / 2, c = Math.cos(a); return [side(t) + (half(t) + grow) * Math.sign(c) * Math.abs(c) ** 0.72, -0.14 * s * (1 + grow * 6) ]; };
  // Seen from above, the toe is at -z: a runs from the ball of the foot round.
  m.sheet(sole, 18, 4, (u, t) => { const a = -u * Math.PI * 2, [r, y] = ([[0, 0], [0.93, 0.0], [1, thick * 0.3], [1, thick], [0.94, thick * 1.1]] as const)[Math.round(t * 4)], [x, z] = outline(0.002, a); return [x * r, y + 0.006 * clamp((-z - 0.09) * 20) * (y > 0 || r ? 1 : 0), z * r]; }, 'u');
  const up = laces ? 0.098 : 0.09;
  m.sheet(upper, 18, 7, (u, t) => {
    const a = -u * Math.PI * 2, [x, z] = outline(-0.001, a), k = t ** 0.9, open = 0.036, back = 0.065, y = thick + k * up * (0.5 + 0.5 * clamp((z + 0.14) * 7.5)) + 0.022 * Math.sin(k * Math.PI) * clamp((-z) * 9);
    // From the edge of the sole to the hole for the foot.
    const ox = open * 0.8 * Math.cos(a), oz = back - 0.012 - 0.052 * Math.sin(a), q = k ** 1.7; return [mix(x, ox, q), y, mix(z, oz, q)];
  }, 'u');
  // Inside it is dark, and there is a rim.
  m.at([0, 0, 0], [0, 0, 0], () => m.sheet(look('leather', 0x15110e, { edge: 0 }), 14, 1, (u, t) => { const a = -u * Math.PI * 2, r = 1 - t; return [0.027 * r * Math.cos(a), thick + up * 0.8 * (0.5 + 0.5 * clamp((0.053 - 0.05 * r * Math.sin(a) + 0.14) * 7.5)), 0.053 - 0.05 * r * Math.sin(a)]; }, 'u'));
  m.tube(upper, Array.from({ length: 9 }, (_, i): Vec3 => { const a = (i / 9) * Math.PI * 2, z = 0.053 - 0.052 * Math.sin(a); return [0.0288 * Math.cos(a), thick + up * (0.5 + 0.5 * clamp((z + 0.14) * 7.5)), z]; }), 0.009, 5, 18, true);
  const cord = look('cloth', laces ? 0xd8d4c8 : 0x2f2117, { edge: 0 });
  if (laces) for (let i = 0; i < 5; i++) { const z = -0.012 - 0.015 * i, y = thick + 0.061 - 0.0015 * i; m.tube(cord, [[-0.023, y - 0.001, z], [0, y - 0.006, z - 0.004], [0.023, y - 0.001, z - 0.006]], 0.0055, 5, 5); }
  else { m.tube(cord, [[0.036, thick + 0.055, 0.0], [0.034, thick + 0.076, 0.012], [0.032, thick + 0.066, 0.026], [0.043, thick + 0.036, 0.034]], 0.0055, 5, 9); m.box(upper, [0.034, thick + 0.055, 0.004], [0.01, 0.036, 0.03], [0, 0, 0.3], 0.004); }
}
