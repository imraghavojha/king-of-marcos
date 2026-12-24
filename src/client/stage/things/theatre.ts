import type { Vec3 } from '../../../shared/types.ts';
import { blend, clamp, look, mix, near, sides, thing, w, type Look, type Make, type P2 } from './make.ts';

// Mission 8. Everything here was made in a workshop behind a stage: board, canvas, size paint and gilding that has been
// through forty performances. From the ninth row it is a storm. From behind it is battens and somebody's pencil marks.

const pine = look('wood', 0xa57c4e, { under: 0xc9a877 }), oldPine = look('wood', 0x7d5c3a, { under: 0xb08f62 }), ply = look('wood', 0x9c7b55, { under: 0xbb9c74 });
const iron = look('metal', 0x3a3b3d, { under: 0x9a9894, rough: 0.55 }), brass = look('metal', 0xa8823f, { under: 0xe0bb6c, wear: 0.35 });
const gilt = look('lacquer', 0xb98c35, { under: 0x6a4a2c, wear: 0.35, edge: 0.8, rough: 0.38 }), rope = look('cloth', 0x8a7450, { edge: 0 }), black = look('cloth', 0x0d0c0e, { edge: 0 });
/** Size paint: matt, and gone to the canvas where it was carried. */
const paint = (c: Look['c'], wear: Look['wear'] = 0.3): Look => look('scenic', c, { under: 0xa8977a, wear, edge: 0.9 });
/** A brush point after point, mirrored about x = 0. */
const mirrored = (half: readonly P2[]): P2[] => [...half, ...half.filter(([x]) => x > 1e-6).map(([x, y]) => [-x, y] as P2).reverse()];
/** Drawn as one sees it, x to the right and the front at +z, and then turned so that it looks towards -z like everything else. */
const facing = (m: Make, then: () => void): void => m.at([0, 0, 0], [0, Math.PI, 0], then);

/** One wave, a metre long and as high as `h` says, that breaks to the right. Read from left to right. */
const CREST: P2[] = [[0, 0.5], [0.16, 0.53], [0.32, 0.62], [0.46, 0.77], [0.58, 0.93], [0.7, 1], [0.84, 0.97], [0.94, 0.88], [0.985, 0.76], [0.95, 0.66], [0.905, 0.63], [0.905, 0.72], [0.86, 0.8], [0.79, 0.81], [0.735, 0.74], [0.735, 0.63], [0.79, 0.54], [0.89, 0.5]];
const crests = (n: number, x: number, long: number, h: number): P2[] => Array.from({ length: n }, (_, k) => CREST.map(([a, b]) => [x + (k + a) * long, b * h * (1 - 0.06 * k)] as P2)).flat();
function waveBoard(m: Make, z: number, n: number, x: number, long: number, h: number, sea: number, deep: number): void {
  const top = crests(n, x, long, h), right = x + n * long;
  m.at([0, 0, z], [0, 0, 0], () => {
    m.board(paint(sea, 0.32), [[x, 0.05], [right, 0.05], [right, 0.5 * h * (1 - 0.06 * n)], ...[...top].reverse()], 0.018, { back: ply });
    // The deep, then what the brush did along the back of the wave, then the foam.
    m.flat(paint(deep, 0.35), [[x + 0.01, 0.06], [right - 0.01, 0.06], ...Array.from({ length: 13 }, (_, i): P2 => [mix(right - 0.01, x + 0.01, i / 12), h * (0.26 + 0.07 * Math.sin(i * 1.9 + z * 9))])], 0.002);
    for (let k = 0; k < n; k++) {
      const p = (a: number, b: number): P2 => [x + (k + a) * long, b * h * (1 - 0.06 * k)], slim = (d: number) => (t: number) => d * (0.35 + Math.sin(Math.PI * t));
      for (const [i, d] of [0.09, 0.19, 0.3].entries()) m.stroke(paint(blend(sea, 0xb9d4d2, 0.35 + 0.14 * (i % 2)), 0.25), [p(0.08 + d * 0.5, 0.45 - d * 0.5), p(0.34 + d * 0.3, 0.58 - d * 0.7), p(0.53 + d * 0.2, 0.8 - d * 0.9), p(0.66, 0.92 - d * 0.9)], slim(0.026 * h), 0.003, 7);
      m.stroke(paint(0xe6e2d2, 0.2), [p(0.36, 0.63), p(0.5, 0.79), p(0.61, 0.925), p(0.71, 0.965), p(0.83, 0.935), p(0.915, 0.85), p(0.945, 0.75), p(0.925, 0.67)], slim(0.062 * h), 0.0045, 14);
      m.stroke(paint(0xd8dcd2, 0.2), [p(0.75, 0.62), p(0.82, 0.53), p(0.92, 0.475), p(0.99, 0.47)], slim(0.034 * h), 0.0045, 6);
      for (let i = 0; i < 5; i++) { const [a, b] = p(0.62 + 0.09 * i, 0.55 - 0.045 * i + 0.05 * w(i + k)), r = 0.014 + 0.006 * w(i * 3); m.flat(paint(0xe6e2d2, 0.1), Array.from({ length: 6 }, (_, q): P2 => [a + r * Math.cos(q * 1.047), b + r * Math.sin(q * 1.047)]), 0.0038); }
    }
    // Behind: battens, glue blocks, and the number of the set.
    m.box(pine, [x + n * long / 2, 0.1, -0.034], [n * long - 0.04, 0.06, 0.028]); m.box(pine, [x + n * long / 2, 0.36 * h, -0.034], [n * long - 0.06, 0.05, 0.028]);
    for (let i = 0; i <= n; i++) m.box(oldPine, [mix(x + 0.06, right - 0.06, i / n), 0.24 * h + 0.04, -0.034], [0.05, 0.34 * h, 0.03]);
  });
}

/** A block of wood with a head of felt and a body of linen, on three iron feet. */
const torso = (t: number, a: number): Vec3 => {
  const rows = [[0.92, 0.15, 0.115], [0.98, 0.175, 0.13], [1.06, 0.165, 0.118], [1.14, 0.152, 0.108], [1.24, 0.172, 0.124], [1.34, 0.192, 0.134], [1.41, 0.186, 0.118], [1.46, 0.13, 0.085], [1.49, 0.062, 0.06], [1.54, 0.054, 0.056], [1.546, 0.02, 0.02]], k = Math.min(rows.length - 1.001, t * (rows.length - 1)), i = Math.floor(k), [y, x, z] = rows[i].map((q, n) => mix(q, rows[i + 1][n], k - i));
  return [x * Math.cos(a), y, z * Math.sin(a)];
};

/** Where the king's mouth is, above the lower edge of the board. */
export const MOUTH = 1.5;
/** How high the board hangs in front of the big king of the last scene (sets.ts), over the boards of the stage. */
const BREAST = 2.45;
/**
 * Where that board is while the big king comes down out of the loft, stands, and goes over: `up` metres above the stage,
 * `u` to the side, and its `roll` when it is turned to the house. Seconds since `death/king`, and since `death/rise` or -1.
 */
export function kingHangs(down: number, rises: number): { u: number; up: number; roll: number } {
  const soft = (k: number): number => k * k * (3 - 2 * k), slam = (k: number): number => (k < 0.7 ? (k / 0.7) ** 2 : 1 - 0.09 * Math.sin(((k - 0.7) / 0.3) * Math.PI));
  const high = down < 2.064 ? 9.5 - 9.25 * soft(clamp((down - 0.05) / 2.014)) : 0.25 * (1 - clamp((down - 2.064) / 0.336) ** 2);
  const lean = rises < 0 ? 0 : rises < 0.3 ? 0.05 * soft(rises / 0.3) : mix(0.05, 1.36, slam(clamp((rises - 0.3) / 1.6))), gone = clamp((lean - 0.05) / 1.31);
  return { u: 0.6 * gone - BREAST * Math.sin(lean), up: high + 0.7 * gone + BREAST * Math.cos(lean), roll: -lean };
}
export const theatre = {
  /** Two rows of sea on one truck. Pushed along the rail by whoever has nothing to say in this scene. */
  waves: thing('stand', [2.07, 1.085, 0.66], (m) => facing(m, () => {
    waveBoard(m, 0.24, 2, -1.02, 1, 0.8, 0x2f6274, 0x17323f); waveBoard(m, -0.12, 2, -0.95, 1, 1.08, 0x25505f, 0x122a36);
    for (const s of sides) {
      m.box(oldPine, [s * 0.86, 0.1, 0.03], [0.07, 0.07, 0.62]);
      m.rod(pine, [s * 0.845, 0.1, -0.265], [s * 0.82, 0.44, -0.18], 0.035);
      for (const z of [-0.22, 0.1]) { m.at([s * 0.86, 0.045, z], [0, 0, Math.PI / 2], () => m.turn(iron, [0, -0.012, 0], [[0.02, -0.004], [0.045, 0], [0.036, 0.012], [0.045, 0.024], [0.02, 0.028]], 10)); m.box(iron, [s * 0.86, 0.062, z], [0.05, 0.02, 0.05]); }
    }
    // Held here, and here only: the pole is black from hands.
    m.rod({ ...pine, under: 0x3a2c20, wear: 0.65 }, [-0.93, 0.5, -0.188], [0.93, 0.49, -0.188], 0.042, 0.042, 8);
    m.tube(rope, [[-0.86, 0.12, -0.28], [-0.4, 0.04, -0.31], [0.2, 0.07, -0.3], [0.86, 0.12, -0.28]], 0.018, 5, 8);
  })),
  /** Seven metres of what they run on. Two of them, end to end, cross the stage. */
  waveRail: thing('stand', [7, 0.03, 0.42], (m) => {
    for (const z of [-0.1, 0.22]) { for (const x of [-1.75, 1.75]) { m.box(oldPine, [x, 0.007, z], [3.496, 0.014, 0.06]); m.box({ ...iron, wear: 0.8, edge: 1 }, [x, 0.019, z], [3.496, 0.011, 0.014], [0, 0, 0], 0.003); } }
    for (let i = 0; i < 9; i++) m.box(oldPine, [i * 0.82 - 3.28, 0.005, 0.06], [0.06, 0.01, 0.42], [0, 0.03 * w(i), 0]);
  }),

  /** Three metres of king, sawn out of board and covered with canvas. The hole for his mouth is open; the jaw and the lips hang in front of it. */
  paperKing: thing('stand', [2.1, 3.02, 0.6], (m) => facing(m, () => {
    const skin = 0xc99a78, robe = 0x5c1a20, hole: P2[] = Array.from({ length: 12 }, (_, i): P2 => [0.25 * Math.cos(i * 0.5236), MOUTH - 0.03 + 0.12 * Math.sin(i * 0.5236)]);
    const outline = mirrored([[0, 0.02], [0.98, 0.02], [1.05, 0.2], [1.02, 0.48], [0.9, 0.72], [0.66, 0.9], [0.5, 1.02], [0.56, 1.22], [0.63, 1.5], [0.61, 1.8], [0.57, 2.1], [0.6, 2.3], [0.71, 2.74], [0.5, 2.55], [0.4, 2.9], [0.21, 2.6], [0, 3.02]]);
    m.board(paint(robe, 0.34), outline, 0.02, { holes: [hole], back: look('cloth', 0xa5957a, { edge: 0 }) });
    // Coat of ermine, its seam, and the chain.
    m.flat(paint(0xd8cdb4), mirrored([[0, 0.62], [0.3, 0.68], [0.62, 0.62], [0.86, 0.7], [0.64, 0.885], [0.48, 1], [0.25, 1.06], [0, 1.08]]), 0.002);
    for (let i = 0; i < 14; i++) { const x = (i - 6.5) * 0.115, y = 0.79 + 0.06 * w(i) + 0.02 * Math.abs(i - 6.5) * 0.3; m.flat(paint(0x1c1816, 0.1), [[x - 0.012, y + 0.05], [x - 0.02, y - 0.03], [x, y - 0.055], [x + 0.02, y - 0.03], [x + 0.012, y + 0.05]], 0.004); }
    for (const s of sides) for (let i = 0; i < 4; i++) m.stroke(paint(i % 2 ? 0x3c0f14 : 0x7d2a2c), [[s * (0.2 + 0.17 * i), 0.62 - 0.02 * i], [s * (0.24 + 0.2 * i), 0.34], [s * (0.26 + 0.205 * i), 0.04]], (t) => 0.03 + 0.05 * t, 0.003, 5);
    m.stroke(paint(0xb98c35, 0.4), [[-0.5, 0.96], [-0.34, 0.62], [0, 0.42], [0.34, 0.62], [0.5, 0.96]], 0.045, 0.006, 16);
    // Hair, face, and red on the cheeks for the ninth row.
    m.flat(paint(0x4b3a2c), mirrored([[0, 1.02], [0.42, 1.06], [0.54, 1.24], [0.6, 1.5], [0.58, 1.8], [0.545, 2.1], [0.56, 2.28], [0, 2.3]]), 0.002, [hole]);
    m.flat(paint(skin, 0.28), mirrored([[0, 1.12], [0.24, 1.16], [0.4, 1.34], [0.47, 1.6], [0.47, 1.9], [0.42, 2.18], [0.3, 2.28], [0, 2.3]]), 0.004, [hole]);
    for (const s of sides) {
      const oval = (x: number, y: number, a: number, b: number, n = 10): P2[] => Array.from({ length: n }, (_, i) => [s * x + a * Math.cos((i / n) * 6.2832), y + b * Math.sin((i / n) * 6.2832)]);
      m.flat(paint(0xb8644e), oval(0.29, 1.71, 0.105, 0.085), 0.006);
      m.flat(paint(0xe9e2d0, 0.1), oval(0.2, 1.965, 0.105, 0.058, 12), 0.006); m.flat(paint(0x35506a, 0.1), oval(0.19, 1.96, 0.045, 0.048), 0.008); m.flat(paint(0x0f0e10, 0), oval(0.187, 1.96, 0.021, 0.023, 8), 0.01); m.flat(paint(0xf4efe0, 0), oval(0.2, 1.978, 0.009, 0.009, 6), 0.012);
      m.stroke(paint(0x2a1d16, 0.1), [[s * 0.085, 1.955], [s * 0.15, 2.02], [s * 0.25, 2.018], [s * 0.315, 1.96]], (t) => 0.012 + 0.018 * Math.sin(Math.PI * t), 0.01, 7);
      m.stroke(paint(0x3a2a1f), [[s * 0.07, 2.08], [s * 0.18, 2.145], [s * 0.35, 2.09]], (t) => 0.058 * (1.1 - t * 0.8), 0.0065, 6);
      m.stroke(paint(0x9c6a50), [[s * 0.11, 1.68], [s * 0.2, 1.62], [s * 0.27, 1.5]], (t) => 0.02 * (1.2 - t), 0.008, 5);
      // Moustache, a board of its own, so that it throws a shadow.
      m.at([0, 0, 0.045], [0, 0, 0], () => m.board(paint(0x54402f, 0.35), ([[0.01, 1.665], [0.01, 1.61], [0.12, 1.592], [0.24, 1.6], [0.35, 1.66], [0.42, 1.73], [0.33, 1.7], [0.22, 1.69], [0.1, 1.7]] as P2[]).map(([x, y]) => [s * x, y] as P2), 0.012));
      m.box(oldPine, [s * 0.16, 1.65, 0.016], [0.05, 0.04, 0.035]);
    }
    // The nose is a wedge of wood. It has been knocked off three times.
    m.sheet(paint((x, y) => (y < 1.76 ? 0xb87a5c : skin), 0.4), 4, 5, (u, t) => { const y = mix(1.69, 2.02, t), r = mix(0.082, 0.022, t), a = (u - 0.5) * 2; return [a * r, y, 0.005 + (1 - a * a) * mix(0.12, 0.015, t) + (t === 0 ? -0.004 : 0)]; });
    m.flat(paint(0x5a3022), [[-0.075, 1.69], [0.075, 1.69], [0.04, 1.672], [-0.04, 1.672]], 0.012);
    // Crown. Bronze powder on card, and lids of jam jars for stones.
    const band = mirrored([[0, 2.24], [0.56, 2.28], [0.605, 2.4], [0, 2.36]]);
    m.flat(paint(0xb4862f, 0.45), mirrored([[0, 2.3], [0.575, 2.33], [0.67, 2.69], [0.5, 2.5], [0.4, 2.83], [0.215, 2.54], [0, 2.95]]), 0.004);
    m.at([0, 0, 0.022], [0, 0, 0], () => m.board({ ...gilt, wear: 0.4 }, band, 0.016));
    for (const [x, y, c] of [[0, 2.302, 0x7d1a20], [0.24, 2.308, 0x1f4a3c], [-0.24, 2.308, 0x1f4a3c], [0.45, 2.325, 0x7d1a20], [-0.45, 2.325, 0x7d1a20]] as const) m.ball(look('glass', c, { rough: 0.2 }), [x, y, 0.024], [0.075, 0.06, 0.03], [0, 0, 0], 8, 4);
    for (const [x, y] of [[0, 2.94], [0.4, 2.82], [-0.4, 2.82], [0.66, 2.68], [-0.66, 2.68]]) m.ball(gilt, [x, y, 0.008], [0.085, 0.085, 0.05], [0, 0, 0], 8, 5);
    // Dark behind the mouth, his upper teeth, and what he is nailed to.
    m.box(black, [0, MOUTH - 0.03, -0.075], [0.6, 0.34, 0.01], [0, 0, 0], 0); for (const s of sides) m.box(oldPine, [s * 0.29, MOUTH - 0.03, -0.045], [0.03, 0.34, 0.055]); m.box(oldPine, [0, MOUTH + 0.125, -0.045], [0.6, 0.03, 0.055]);
    for (let i = 0; i < 6; i++) m.box(paint(i === 1 ? 0x8a7a5a : 0xded3b4, 0.2), [(i - 2.5) * 0.064, MOUTH + 0.065, -0.03], [0.058, 0.075, 0.018], [0, 0, 0.03 * w(i)], 0.006); m.box(oldPine, [0, MOUTH + 0.095, -0.045], [0.56, 0.03, 0.03]);
    for (const s of sides) { m.box(pine, [s * 0.42, 1.25, -0.036], [0.07, 2.4, 0.032]); m.rod(pine, [s * 0.42, 1.55, -0.05], [s * 0.42, 0.03, -0.46], 0.045); m.box(oldPine, [s * 0.42, 0.025, -0.24], [0.07, 0.05, 0.46]); }
    for (const y of [0.12, 0.86, 2.36]) m.box(pine, [0, y, -0.036], [y === 2.36 ? 1.04 : y > 0.5 ? 1.2 : 1.9, 0.07, 0.032]);
    m.tube(rope, [[0.05, MOUTH - 0.12, -0.085], [0.05, 1.9, -0.09], [0.06, 2.28, -0.085], [0.15, 2.4, -0.062], [0.24, 2.28, -0.085], [0.25, 1.6, -0.09], [0.25, 0.86, -0.062]], 0.012, 5, 30);
  })),
  /** His jaw and beard. The same origin as the king; it slides down by up to 0.22 m and shows what is behind. */
  paperKingJaw: thing('stand', [0.86, 0.86, 0.05], (m) => facing(m, () => {
    m.at([0, 0, 0.032], [0, 0, 0], () => {
      m.board(paint(0x54402f, 0.35), mirrored([[0, 0.64], [0.1, 0.78], [0.2, 0.74], [0.24, 0.9], [0.35, 0.92], [0.36, 1.1], [0.43, 1.2], [0.41, 1.42], [0.36, 1.5], [0.3, 1.45], [0.2, 1.395], [0, 1.375]]), 0.018, { back: ply });
      for (let i = 0; i < 9; i++) { const x = (i - 4) * 0.082; m.stroke(paint(i % 2 ? 0x7a6048 : 0x3a2b20, 0.2), [[x, 1.3 + 0.02 * Math.abs(i - 4)], [x * 1.05 + 0.02 * w(i), 1.1], [x * 0.8, 0.88 + 0.028 * Math.abs(i - 4)]], (t) => 0.026 * (1.15 - t), 0.002, 5); }
      m.stroke(paint(0x9c3a34, 0.25), [[-0.2, 1.432], [-0.1, 1.398], [0, 1.39], [0.1, 1.398], [0.2, 1.432]], (t) => 0.02 + 0.045 * Math.sin(Math.PI * t), 0.004, 8);
    });
    for (let i = 0; i < 5; i++) m.box(paint(i === 3 ? 0x5a4c34 : 0xd6caa8, 0.2), [(i - 2) * 0.066, 1.4 + 0.004 * w(i), 0.007], [0.058, 0.07, 0.014], [0, 0, 0.04 * w(i)], 0.005);
    m.box(oldPine, [0, 1.3, -0.004], [0.4, 0.2, 0.02]);
  })),
  /** His lips on one bolt: as it is he smiles, and turned by half a circle (`roll: Math.PI`) he does not. Origin at the bolt. */
  paperKingLips: thing('hand', [0.6, 0.11, 0.047], (m) => facing(m, () => {
    const arc = (r: number, k: number, n = 10): P2[] => Array.from({ length: n + 1 }, (_, i) => { const t = i / n * 2 - 1; return [0.3 * t, k * (1 - t * t) + r * 0.1 - 0.05] as P2; });
    m.board(paint(0xa23a35, 0.35), [...arc(1.2, -0.105), ...arc(1.25, -0.03).reverse().slice(1, -1)], 0.012, { back: ply });
    m.stroke(paint(0x4a1214, 0.1), [[-0.24, 0.035], [-0.12, -0.008], [0, -0.022], [0.12, -0.008], [0.24, 0.035]], (t) => 0.004 + 0.012 * Math.sin(Math.PI * t), 0.002, 8);
    m.turn(iron, [0, -0.022, 0], [[0, 0.012], [0.011, 0.009], [0.014, 0]].map(([a, b]) => [a, b] as P2).reverse(), 8, [Math.PI / 2, 0, 0]); m.rod(iron, [0, -0.022, -0.035], [0, -0.022, 0.002], 0.012, 0.012, 6);
  })),

  /** Card, bronze powder and fur from a coat collar. Origin where it sits on the head: put it 7 cm below the top of it. */
  stageCrown: thing('hand', [0.26, 0.18, 0.28], (m) => {
    const oval = (u: number, r: number, y: number): Vec3 => { const a = -u * Math.PI * 2; return [r * 0.95 * Math.cos(a), y, r * 1.06 * Math.sin(a)]; };
    m.sheet({ ...gilt, wear: (x, y, z) => 0.3 + 0.4 * clamp((y - 0.1) / 0.06) + near([0.1, 0.05, 0.05], 0.08, 0.5)(x, y, z) }, 32, 3, (u, t) => { const tip = Math.abs(((u * 8 + 0.5) % 1) - 0.5) * 2, top = 0.075 + 0.082 * (1 - tip) ** 1.3; return oval(u, 0.105 + 0.02 * t * (0.6 + 0.4 * (1 - tip)), mix(0.012, top, t)); }, 'u');
    m.sheet(look('paper', 0x8d8168, { edge: 0 }), 16, 1, (u, t) => oval(1 - u, 0.1025, mix(0.014, 0.074, t)), 'u');
    // The cap inside, and the wadding that makes it fit whoever plays him.
    m.sheet(look('cloth', 0x4a1016, { edge: 0 }), 16, 4, (u, t) => { const p = oval(u, 0.1 * Math.cos(t * 1.57) * (1 + 0.05 * Math.sin(u * 50) * (1 - t)), 0.03 + 0.085 * Math.sin(t * 1.57)); return p; }, 'u');
    m.tube(look('cloth', (x, _, z) => (Math.abs(((Math.atan2(z, x) / 6.2832 * 7 + 7) % 1) - 0.5) < 0.09 ? 0x1a1614 : 0xcfc3a8), { edge: 0 }), Array.from({ length: 12 }, (_, i) => oval(i / 12, 0.108, 0.012 + 0.002 * w(i))), (t) => 0.034 + 0.005 * Math.sin(t * 90), 6, 28, true);
    for (let i = 0; i < 8; i++) { const p = oval(i / 8, 0.121, 0.052), q = oval(i / 8, 0.1255, 0.162); m.ball(look('glass', [0x7a141c, 0x173f5c, 0x7a141c, 0x1c4a34][i % 4], { rough: 0.18 }), p, [0.024, 0.026, 0.024], [0, 0, 0], 6, 4); m.ball(gilt, q, [0.017, 0.019, 0.017], [0, 0, 0], 6, 4); }
    m.tube(brass, Array.from({ length: 10 }, (_, i) => oval(i / 10, 0.1135, 0.079)), 0.006, 4, 24, true);
  }),
  /** Over the right shoulder and under the left arm. Origin in the middle of the chest, 0.42 m below the top of the head. */
  stageSash: thing('hand', [0.52, 0.76, 0.37], (m) => {
    const at = (u: number, v: number): Vec3 => {
      const a = -u * Math.PI * 2, x = Math.cos(a), z = Math.sin(a), drop = x * 0.23 - 0.03 + 0.012 * Math.sin(a * 5), wide = 0.055 * (1 + 0.1 * Math.sin(a * 3));
      // It lies on the shoulder at +x and is pulled in at the waist.
      return [0.225 * x - v * wide * 0.5 * Math.max(0, x), drop + v * wide * (1 - 0.6 * Math.max(0, x) ** 4), (0.172 + 0.02 * v * wide * 10 * Math.max(0, -x)) * z + 0.004 * Math.sin(v * 5 + a * 7)];
    }, silk = look('cloth', 0x6d1a22, { rough: 0.6, under: 0x9a5a50, edge: 0, wear: (x) => (x > 0.15 ? 0.55 : 0.15) });
    m.sheet(silk, 36, 4, (u, t) => at(u, t * 1.72 - 0.86), 'u');
    for (const s of sides) m.sheet(look('cloth', 0xb08a3c, { rough: 0.55, edge: 0, wear: 0.35, under: 0x6d4a2c }), 36, 1, (u, t) => at(u, s > 0 ? mix(0.8, 1, t) : mix(-1, -0.8, t)), 'u');
    // A knot at the hip with two ends, a rosette on the breast, and a medal that is a tap washer.
    m.ball(silk, [-0.232, -0.262, 0], [0.05, 0.085, 0.085], [0, 0, 0.3], 8, 6, (x, y, z) => 1 + 0.12 * Math.sin(Math.atan2(y, z) * 5));
    for (const s of sides) {
      m.sheet(silk, 3, 5, (u, t) => [-0.238 - 0.018 * Math.sin(t * 2.6) - 0.008 * Math.sin(u * 5), -0.28 - 0.2 * t, s * (0.012 + 0.05 * t) + (u - 0.5) * (0.04 + 0.05 * t)]);
      for (let i = 0; i < 5; i++) { const z = s * 0.062 + (i - 2) * 0.018, x = -0.2473 - 0.008 * Math.sin((0.5 + (i - 2) * 0.2) * 5); m.rod(look('cloth', 0xb08a3c, { edge: 0 }), [x, -0.474, z], [x - 0.004 + 0.004 * w(i), -0.525 - 0.008 * w(i * 3), z * 1.04], 0.009, 0.006, 4); }
    }
    m.at([0.09, 0.058, -0.161], [-Math.PI / 2 + 0.12, 0, 0], () => { m.sheet(look('cloth', 0xc4b48e, { edge: 0 }), 20, 1, (u, t) => { const a = -u * Math.PI * 2, r = mix(0.004, 0.036, t); return [r * Math.cos(a), 0.006 + 0.006 * Math.cos(a * 10) * t, r * Math.sin(a)]; }, 'u'); m.turn(brass, [0, 0.004, 0], [[0.017, 0], [0.017, 0.007], [0.006, 0.011], [0, 0.011]], 10); });
  }),
  /** Two boards of canvas bark, a hat of twigs, and leaves that a sewing class cut out. Origin at the top of the head. */
  treeCostume: thing('stand', [0.86, 1.53, 0.81], (m) => {
    const bark = (s: number): Look => look('scenic', (x, y) => blend([0x4a3524, 0x5f4732, 0x352618][Math.abs(Math.round(x * 31 + Math.sin(y * 9) * 1.6)) % 3], 0x6f6a45, clamp((-0.62 - y) * 0.9)), { under: 0x9c8663, wear: s > 0 ? 0.28 : 0.4, edge: 0 });
    for (const s of sides) {
      m.sheet(bark(s), 12, 7, (u, t) => {
        const a = (u - 0.5) * 2.5, y = mix(-0.99 + 0.035 * Math.sin(u * 23 + s), -0.35 + 0.03 * Math.cos(a * 1.6), t), r = mix(0.31, 0.245, t) * (1 + 0.035 * Math.sin(u * 40 + Math.sin(t * 7 + s))), k = s < 0 ? 1 : -1;
        return [k * -r * Math.sin(a) * 1.12, y, s * r * (0.74 * Math.cos(a) + 0.1)];
      });
      // Webbing over the shoulders, tied at the sides with whatever was there.
      m.sheet(look('cloth', 0x5b5236, { edge: 0 }), 6, 2, (u, t) => [s * (0.135 + 0.024 * (t * 2 - 1)), -0.36 + 0.135 * Math.sin(Math.PI * u) * 0.95 - 0.012, mix(-0.2, 0.2, s > 0 ? 1 - u : u)]);
      m.tube(rope, [[s * 0.28, -0.72, -0.123], [s * 0.312, -0.738, 0], [s * 0.28, -0.72, 0.123]], 0.012, 5, 6);
    }
    m.ball(look('scenic', 0x17110c, { edge: 0 }), [0.09, -0.66, -0.221], [0.09, 0.13, 0.036], [0, -0.3, 0], 10, 5);
    const ring = (u: number, y: number): Vec3 => [0.108 * Math.cos(u * 6.2832), y, 0.122 * Math.sin(u * 6.2832)], twig = look('wood', 0x54402c, { under: 0x8a7350 });
    m.tube(look('cloth', 0x6b5a3a, { edge: 0 }), Array.from({ length: 10 }, (_, i) => ring(i / 10, -0.055)), 0.022, 5, 20, true);
    const green = [0x46562a, 0x5d6b32, 0x38482a, 0x7a7436, 0x8a6a34];
    const leaf = (at: Vec3, turn: Vec3, long: number, n: number): void => m.at(at, turn, () => m.sheet(look('cloth', green[n % 5], { edge: 0, wear: 0.1 }), 2, 2, (u, t) => { const x = (u - 0.5) * 2, wide = long * 0.34 * [0.12, 1, 0.05][Math.round(t * 2)]; return [x * wide, 0.14 * long * Math.abs(x) - 0.12 * long * t * t, -t * long]; }));
    for (let i = 0; i < 9; i++) {
      const u = i / 9 + 0.03 * w(i), a = u * 6.2832, p = ring(u, -0.05), out = 0.2 + 0.12 * Math.abs(w(i, 3)), high = 0.16 + 0.24 * Math.abs(w(i, 5)), front = Math.sin(a) < -0.6 ? 0.55 : 1, q: Vec3 = [p[0] + out * front * Math.cos(a), high + (front < 1 ? 0.1 : 0), p[2] + out * front * Math.sin(a)], k: Vec3 = [mix(p[0], q[0], 0.4), mix(p[1], q[1], 0.62), mix(p[2], q[2], 0.4)];
      m.tube(twig, [p, k, q], (t) => 0.016 - 0.01 * t, 4, 5);
      for (let j = 0; j < 8; j++) { const t = 0.35 + 0.65 * (j / 7), e: Vec3 = t < 0.5 ? [mix(p[0], k[0], t * 2), mix(p[1], k[1], t * 2), mix(p[2], k[2], t * 2)] : [mix(k[0], q[0], t * 2 - 1), mix(k[1], q[1], t * 2 - 1), mix(k[2], q[2], t * 2 - 1)]; leaf(e, [0.25 + 0.5 * w(j + i * 9), -a - Math.PI / 2 + 1.5 * w(j * 3 + i), 0.5 * w(j + i)], 0.1 + 0.035 * w(j * 5 + i), i * 3 + j); }
    }
    // More of them on the shoulders, where the straps are to be hidden.
    for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, z = 0.17 * w(i, 3), x = 0.135 + 0.018 * w(i, 7), y = -0.372 + 0.128 * Math.sin(Math.PI * (0.5 + z / 0.4)); leaf([s * x, y, z], [-0.25 - 0.3 * Math.abs(w(i)), -s * (1.57 + 0.8 * w(i, 2)), 0], 0.13 + 0.03 * w(i, 5), i); }
    // A bird that came with the hat.
    m.at([-0.1, 0.045, -0.115], [0, 0.6, 0], () => { m.tube(twig, [[-0.05, -0.024, 0.012], [0.02, -0.022, 0], [0.09, -0.06, 0.03]], 0.012, 4, 5); m.ball(look('cloth', (x, y, z) => (y < 0 && z < 0 ? 0x9a4a28 : 0x5a5348), { edge: 0 }), [0, 0.012, 0], [0.05, 0.055, 0.082], [-0.3, 0, 0], 8, 6); m.ball(look('cloth', 0x5a5348, { edge: 0 }), [0, 0.05, -0.028], [0.038, 0.036, 0.038], [0, 0, 0], 8, 5); m.rod(look('wood', 0xb08a3c), [0, 0.049, -0.044], [0, 0.046, -0.062], 0.01, 0.002, 4); m.sheet(look('cloth', 0x453f38, { edge: 0 }), 1, 1, (u, t) => [(u - 0.5) * 0.03, 0.008 - 0.02 * t, 0.034 + 0.045 * t]); });
  }),
  /** A tailor's figure with a wooden head. Its top is 1.75 m up; whatever is worn is put there as on a person. */
  costumeStand: thing('stand', [0.5, 1.75, 0.44], (m) => {
    const linen = look('cloth', (x, y) => (Math.abs(x) < 0.006 ? 0x4a4238 : y > 1.47 ? 0x3a332c : 0xa8987a), { edge: 0, wear: (x, y, z) => near([0.18, 1.32, 0], 0.12, 0.6)(x, y, z) });
    m.sheet(linen, 16, 13, (u, t) => torso(t, -u * Math.PI * 2), 'u'); m.at([0, 0.92, 0], [0, 0, 0], () => m.disc(oldPine, [0, 0.002, 0], 0.14, 12, [Math.PI, 0, 0]), [1.05, 1, 0.82]);
    m.ball({ ...pine, wear: (_, y) => clamp(0.3 + y * 5) }, [0, 1.634, 0], [0.165, 0.232, 0.2], [0, 0, 0], 14, 9, (x, y, z) => 1 - 0.1 * Math.max(0, -y) * (1 - Math.abs(x)) + 0.02 * Math.max(0, -z));
    m.rod(iron, [0, 0.16, 0], [0, 0.94, 0], 0.028); m.turn(brass, [0, 0.52, 0], [[0.015, 0], [0.024, 0.004], [0.024, 0.036], [0.015, 0.04]], 10); m.rod(brass, [0.02, 0.54, 0], [0.055, 0.54, 0], 0.01); m.ball({ ...brass, wear: 0.9 }, [0.06, 0.54, 0], [0.026, 0.03, 0.012], [0, 0, 0], 8, 5);
    m.turn(iron, [0, 0.14, 0], [[0, 0], [0.034, 0.002], [0.036, 0.03], [0.018, 0.045]], 10);
    for (let i = 0; i < 3; i++) { const a = i * 2.0944 + 0.52, c = Math.cos(a), s = Math.sin(a); m.tube(iron, [[0.02 * c, 0.16, 0.02 * s], [0.12 * c, 0.14, 0.12 * s], [0.21 * c, 0.05, 0.21 * s], [0.265 * c, 0.02, 0.265 * s]], (t) => 0.026 - 0.008 * t, 6, 8); m.ball(look('rubber', 0x1c1b1b), [0.268 * c, 0.014, 0.268 * s], [0.036, 0.028, 0.036], [0, 0, 0], 8, 5); }
    // Pins, where the seamstress leaves them.
    for (let i = 0; i < 7; i++) { const [x, y, z] = torso(0.58 + 0.018 * i, -1.35 - 0.05 * w(i)); m.rod(look('metal', 0xb9b6ae), [x, y, z + 0.004], [x + 0.006, y + 0.004, z - 0.016], 0.0025, 0.0025, 3); m.ball(look('glass', [0x8a1c20, 0xd8c890, 0x24384a][i % 3]), [x + 0.006, y + 0.004, z - 0.017], [0.007, 0.007, 0.007], [0, 0, 0], 4, 3); }
  }),

  /** A shell of board at the edge of the stage, open towards the actors, over a hole in the floor. Origin on the boards; whoever sits in it stands 1.12 m lower. */
  prompterBox: thing('stand', [1.27, 0.73, 0.88], (m) => {
    const shell = (u: number, t: number, k: number): Vec3 => { const a = mix(-0.12, Math.PI + 0.12, u), b = t * Math.PI / 2, flute = 1 + 0.02 * Math.abs(Math.sin(u * Math.PI * 7)), c = Math.max(0, Math.cos(b)) ** 0.75; return [0.6 * k * flute * c * Math.cos(a), 0.05 + 0.64 * k * Math.sin(b), 0.44 * k * flute * c * Math.sin(a)]; };
    m.sheet(look('lacquer', (_, y) => (y < 0.13 ? 0x2c2220 : 0x3b1418), { under: 0x8a6a48, wear: (_, y) => 0.2 + 0.35 * clamp(1 - y * 5), rough: 0.55 }), 28, 8, (u, t) => shell(1 - u, t, 1));
    m.sheet(look('cloth', 0x14110f, { edge: 0 }), 20, 7, (u, t) => shell(u, t, 0.955));
    // The rim of the shell: gilded once, handled every night.
    const arch: Vec3[] = Array.from({ length: 13 }, (_, i) => { const b = Math.PI * i / 12, c = Math.cos(b), a = -0.12; return [0.59 * Math.sign(c) * Math.abs(c) ** 0.75 * Math.cos(a), 0.05 + 0.625 * Math.sin(b), 0.43 * Math.abs(c) ** 0.75 * Math.sin(a)]; });
    m.tube({ ...gilt, wear: (_, y) => 0.25 + 0.5 * clamp((y - 0.45) * 5) }, arch, 0.042, 7, 28);
    m.ball(gilt, [0, 0.69, -0.012], [0.16, 0.075, 0.05], [0, 0, 0], 10, 6, (x, y) => 1 - 0.16 * Math.abs(Math.sin(Math.atan2(y, x) * 4)));
    // A kerb round the hole, the hole, and the shelf for the book.
    const hole = look('cloth', 0x050505, { edge: 0 });
    m.box(hole, [0, 0.006, -0.02], [1.1, 0.008, 0.72], [0, 0, 0], 0);
    m.box(oldPine, [0, 0.026, -0.4], [1.24, 0.052, 0.07]); for (const s of sides) m.box(oldPine, [s * 0.6, 0.026, -0.16], [0.07, 0.052, 0.45]);
    m.box({ ...pine, under: 0x3a2c20, wear: near([0, 0, 0.1], 0.4, 0.8) }, [0, 0.1, -0.31], [0.98, 0.022, 0.24], [0.1, 0, 0]); for (const s of sides) m.box(oldPine, [s * 0.44, 0.056, -0.31], [0.03, 0.09, 0.18]); m.box(oldPine, [0, 0.107, -0.196], [0.98, 0.024, 0.012]);
    // What she needs: a pencil on a string.
    m.rod(look('lacquer', 0x9a3a24), [0.13, 0.108, -0.235], [0.27, 0.107, -0.215], 0.008, 0.008, 6); m.tube(rope, [[0.13, 0.108, -0.235], [0.09, 0.107, -0.232], [0.1, 0.105, -0.209], [0.24, 0.105, -0.207], [0.47, 0.107, -0.24]], 0.003, 3, 14);
  }),
  /** A candle in a brass pan with a tin behind it, so that the light goes to the page and not to the house. Its wick is 0.2 m up. */
  prompterLamp: thing('hand', [0.19, 0.265, 0.15], (m) => {
    const wax = look('snow', 0xd9cba6, { rough: 0.45 });
    m.turn(brass, [0, 0, 0], [[0, 0.001], [0.066, 0.001], [0.076, 0.014], [0.072, 0.015], [0.058, 0.006], [0.018, 0.006], [0.017, 0.045], [0.022, 0.05], [0.014, 0.05]], 14);
    m.turn(wax, [0, 0.03, 0], [[0.0125, 0], [0.0125, 0.156], [0.011, 0.161], [0.005, 0.157], [0, 0.157]], 10); m.rod(look('cloth', 0x15100c, { edge: 0 }), [0, 0.185, 0], [0.002, 0.2, 0], 0.003, 0.003, 4);
    for (let i = 0; i < 5; i++) { const a = i * 1.4, h = 0.03 + 0.05 * Math.abs(w(i)); m.ball(wax, [0.012 * Math.cos(a), 0.182 - h / 2, 0.012 * Math.sin(a)], [0.009, h, 0.009], [0, 0, 0], 5, 4); }
    m.ball(wax, [0.022, 0.009, 0.02], [0.05, 0.01, 0.04], [0, 0.4, 0], 8, 4);
    m.tube({ ...brass, wear: 0.8 }, [[0.07, 0.012, 0.02], [0.105, 0.02, 0.03], [0.11, 0.045, 0.032], [0.08, 0.05, 0.024], [0.06, 0.018, 0.018]], 0.007, 5, 12);
    // The tin: black outside, bright inside.
    const tin = (r: number) => (u: number, t: number): Vec3 => { const a = mix(-0.15, Math.PI + 0.15, u), y = mix(0.02, 0.265, t), k = r * (1 - 0.1 * t); return [k * Math.cos(a), y - 0.03 * t * (1 - Math.sin(Math.max(0, Math.min(Math.PI, a)))), k * 1.02 * Math.sin(a)]; };
    m.sheet(look('lacquer', 0x1d1c1b, { under: 0x9a968c, underMetal: 1, wear: 0.4 }), 12, 3, (u, t) => tin(0.066)(1 - u, t)); m.sheet(look('metal', 0xc9c2ae, { rough: 0.25, wear: 0 }), 12, 3, tin(0.0635));
  }),
  /** The only copy with every page. Origin under the middle of its spine; the upper edge lies towards -z. */
  prompterBook: thing('hand', [0.38, 0.047, 0.3], (m) => {
    m.box(look('leather', 0x3c2620, { under: 0x7a5a42 }), [0, 0.003, 0], [0.38, 0.005, 0.26], [0, 0, 0], 0.002); m.box(look('cloth', 0x5a2422), [0, 0.0045, 0], [0.034, 0.008, 0.262], [0, 0, 0], 0.003);
    const bend = (x: number): number => 0.007 + 0.03 * Math.exp(-(((x - 0.035) / 0.055) ** 2)) + 0.012 * (1 - x / 0.18) * Math.min(1, x / 0.03);
    for (const s of sides) {
      const much = s < 0 ? 0.75 : 1, page = look('paper', 0xd9caa2, { edge: 0, under: 0x9c8258, wear: near([s * 0.17, 0.01, 0.12], 0.075, 0.85) });
      m.sheet(page, 9, 4, (u, t) => { const x = s > 0 ? u : 1 - u; return [s * 0.178 * x, bend(x * 0.178) * much, mix(0.121, -0.121, t)]; });
      // The edges of the leaves on three sides.
      const leaves = look('paper', 0xb9a87f, { edge: 0 });
      for (const z of sides) m.sheet(leaves, 9, 1, (u, t) => { const x = z * s > 0 ? u : 1 - u; return [s * 0.178 * x, mix(0.004, bend(x * 0.178) * much, t), z * 0.121]; });
      m.sheet(leaves, 4, 1, (u, t) => [s * 0.178, mix(0.004, bend(0.178) * much, t), s * mix(0.121, -0.121, u)]);
      const line = (x0: number, x1: number, z: number, c: number, wide = 0.0022): void => m.sheet(look('paper', c, { edge: 0 }), 3, 1, (u, t) => { const x = mix(x0, x1, u); return [s * x, bend(x) * much + 0.0008, z + s * (0.5 - t) * wide]; });
      for (let i = 0; i < 15; i++) { const z = -0.1 + i * 0.0142, name = i % 4 === 0; line(name ? 0.07 : 0.034, name ? 0.115 : 0.15 - 0.03 * Math.abs(w(i * 3 + s)), z, 0x3a322a); }
      line(0.028, 0.15, -0.0165, 0x9a2c24, 0.0016); line(0.03, 0.12, 0.054, 0x9a2c24, 0.0016); if (s > 0) for (const z of [-0.07, 0.03]) line(0.155, 0.171, z, 0x2c4a7a, 0.006);
    }
    m.sheet(look('cloth', 0x8a1f24, { edge: 0, rough: 0.6 }), 1, 8, (u, t) => [0.004 + 0.008 * (0.5 - u) + 0.012 * Math.sin(t * 4), t < 0.8 ? 0.042 * (1 - 0.2 * t) : 0.004 + 0.01 * (1 - t), mix(-0.12, 0.165, t)]);
  }),
  /** One leaf of it, hinged at the origin. `roll` from 0 to Math.PI turns it from the right page to the left. */
  prompterPage: thing('hand', [0.18, 0.03, 0.24], (m) => {
    m.sheet(look('paper', 0xdccda6, { edge: 0, under: 0x9c8258, wear: near([0.17, 0.01, 0.11], 0.06, 0.8) }), 8, 3, (u, t) => [0.176 * u, 0.026 * Math.sin(u * 2.6) + 0.012 * u, mix(0.12, -0.12, t)]);
    for (let i = 0; i < 12; i++) m.sheet(look('paper', 0x3a322a, { edge: 0 }), 5, 1, (u, t) => { const x = mix(0.2, 0.62 + 0.22 * Math.abs(w(i)), u); return [0.176 * x, 0.0008 + 0.026 * Math.sin(x * 2.6) + 0.012 * x, -0.098 + i * 0.0165 + (0.5 - t) * 0.0024]; });
  }),

  // ---- What else hangs and lies about in that house
  /** Iron, as tall as a man, on two ropes. Shaken at its lower edge. Origin at the lower edge; `roll` and `pitch` move it. */
  thunderSheet: thing('stand', [0.98, 2.5, 0.07], (m) => {
    m.sheet(look('metal', 0x6a6c6e, { under: 0xa9a8a2, rough: 0.42, wear: (x, y) => clamp(0.85 - y * 1.6) + 0.12, edge: 0 }), 10, 14, (u, t) => [(0.5 - u) * 0.92, 0.02 + 2 * t, 0.028 * Math.sin(t * 5.2 + u * 2) * (1 - t) + 0.01 * Math.sin(u * 9 + t * 3)]);
    m.box(oldPine, [0, 2.0, 0], [0.98, 0.07, 0.045]); for (const s of sides) { m.tube(rope, [[s * 0.4, 2.0, 0], [s * 0.38, 2.24, 0], [s * 0.3, 2.5, 0]], 0.016, 5, 6); m.ball(rope, [s * 0.4, 2.05, 0], [0.05, 0.06, 0.07], [0, 0, 0], 7, 5); }
    for (let i = 0; i < 6; i++) m.ball(iron, [-0.4 + i * 0.16, 2.0, -0.024], [0.018, 0.018, 0.01], [0, 0, 0], 6, 4);
    // A grip of rag, because the edge cuts.
    m.rod(look('cloth', 0x7a6d58, { edge: 0, under: 0x3a3028, wear: 0.6 }), [-0.16, 0.022, 0.012], [0.16, 0.022, 0.012], 0.034, 0.036, 7);
  }),
  /** Sixty pounds of sand that hold up a border until somebody cuts the line. */
  sandbag: thing('stand', [0.44, 0.92, 0.42], (m) => {
    const sack = look('cloth', (_, y) => blend(0x4f4636, 0x7a6c52, clamp(y * 1.6)), { edge: 0, under: 0x2c2620, wear: (_, y) => clamp(0.55 - y) });
    m.sheet(sack, 16, 10, (u, t) => { const a = -u * Math.PI * 2, y = 0.62 * t, r = [0, 0.15, 0.195, 0.208, 0.208, 0.202, 0.188, 0.162, 0.118, 0.064, 0.036][Math.round(t * 10)] * (1 + 0.03 * Math.sin(a * 3 + t * 5) + (t > 0.65 ? 0.07 * Math.sin(a * 8) : 0)); return [r * Math.cos(a), t === 0 ? 0.004 : y - 0.045 * Math.sin(t * Math.PI), r * Math.sin(a)]; }, 'u');
    m.sheet(sack, 12, 2, (u, t) => { const a = -u * Math.PI * 2, r = mix(0.036, 0.085, t) * (1 + 0.16 * Math.sin(a * 5) * t); return [r * Math.cos(a), 0.62 + 0.09 * t, r * Math.sin(a)]; }, 'u');
    for (const y of [0.612, 0.63]) m.tube(rope, Array.from({ length: 8 }, (_, i): Vec3 => [0.041 * Math.cos(i * 0.785), y, 0.041 * Math.sin(i * 0.785)]), 0.017, 5, 14, true);
    m.tube({ ...rope, wear: 0.4 }, [[0.04, 0.62, 0], [0.055, 0.72, 0.01], [0.02, 0.86, 0], [-0.03, 0.86, 0], [-0.055, 0.72, -0.01], [-0.04, 0.62, 0]], 0.017, 5, 16);
    m.at([0, 0.3, 0], [0, 0, 0], () => m.sheet(look('scenic', 0xc4b48e, { edge: 0 }), 5, 1, (u, t) => { const a = -1.5708 + (0.5 - u) * 0.75, r = 0.2085 * (1 + 0.03 * Math.sin(a * 3 + 2.5)); return [r * Math.cos(a), mix(-0.05, 0.05, t), r * Math.sin(a)]; }));
  }),
  /** Belongs on a counter or in a hand; paid here as admission, and refused. */
  handbell: thing('hand', [0.12, 0.215, 0.12], (m) => {
    m.turn({ ...brass, wear: (_, y) => (y < 0.012 ? 0.9 : 0.3) }, [0, 0, 0], [[0.05, 0.004], [0.058, 0], [0.056, 0.012], [0.046, 0.03], [0.039, 0.055], [0.034, 0.078], [0.022, 0.092], [0, 0.096]], 18);
    m.turn(look('metal', 0x4c4030, { rough: 0.6, wear: 0 }), [0, 0, 0], [[0, 0.088], [0.029, 0.075], [0.035, 0.05], [0.05, 0.004]].map(([a, b]) => [a, b] as P2), 14);
    m.rod(iron, [0.004, 0.085, 0], [0.012, 0.014, 0.004], 0.006, 0.006, 5); m.ball({ ...iron, wear: 0.7 }, [0.0125, 0.01, 0.004], [0.02, 0.02, 0.02], [0, 0, 0], 8, 5);
    m.turn(look('wood', 0x4a2c1c, { under: 0xa07a50, wear: near([0, 0.06, 0.012], 0.06, 0.9) }), [0, 0.094, 0], [[0.008, 0], [0.013, 0.006], [0.009, 0.016], [0.012, 0.04], [0.0155, 0.07], [0.013, 0.09], [0.0085, 0.098], [0.014, 0.108], [0.012, 0.117], [0, 0.12]], 10);
  }),
  /** Somebody's good hat: grey felt, a black band, and a dent from the thumb that has lifted it for thirty years. */
  goodHat: thing('hand', [0.31, 0.14, 0.35], (m) => {
    const felt = look('cloth', 0x5a5650, { edge: 0, under: 0x8a8376, wear: near([0, 0.1, -0.08], 0.05, 0.8) });
    m.sheet(felt, 24, 4, (u, t) => { const a = -u * Math.PI * 2, r = mix(1.02, 0.56, t), y = 0.012 + 0.018 * Math.cos(2 * a) * (1 - t) + 0.004 * Math.sin(t * 3); return [0.15 * r * Math.cos(a), y, 0.17 * r * Math.sin(a)]; }, 'u');
    m.sheet(felt, 24, 7, (u, t) => { const a = -u * Math.PI * 2, r = [0.56, 0.55, 0.535, 0.515, 0.48, 0.36, 0.17, 0][Math.round(t * 7)], y = [0.012, 0.045, 0.08, 0.108, 0.128, 0.126, 0.108, 0.1][Math.round(t * 7)], x = 0.15 * r * Math.cos(a), z = 0.17 * r * Math.sin(a), pinch = t > 0.4 && z < -0.02 ? 1 - 0.2 * clamp(-z * 14) : 1; return [x * pinch, y - (Math.abs(x) < 0.03 && t > 0.6 ? 0.008 : 0), z]; }, 'u');
    m.sheet(look('cloth', 0x15130f, { edge: 0, rough: 0.55 }), 24, 1, (u, t) => { const a = -u * Math.PI * 2, r = mix(0.575, 0.56, t); return [0.15 * r * Math.cos(a), mix(0.014, 0.046, t), 0.17 * r * Math.sin(a)]; }, 'u');
    m.box(look('cloth', 0x15130f, { edge: 0, rough: 0.55 }), [-0.0875, 0.03, 0], [0.008, 0.026, 0.045], [0, 0, 0], 0.003); m.sheet(look('leather', 0x3a2818, { edge: 0 }), 18, 1, (u, t) => { const a = u * Math.PI * 2; return [0.081 * Math.cos(a), mix(0.004, 0.034, t), 0.0925 * Math.sin(a)]; }, 'u');
  }),
};
