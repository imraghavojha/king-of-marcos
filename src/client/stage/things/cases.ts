import { look, thing, w, type Thing } from './make.ts';

// The hall's trophy cases, after everything that looked like gold went to the King. People hide behind them, see missions/06.ts.
const oak = look('wood', 0x6a4424, { under: 0xb08a5a }), dark = look('wood', 0x3a2414, { under: 0x7a5a3a }), felt = look('cloth', 0x4a1420, { edge: 0 }), brass = look('metal', 0xb08a3a), pewter = look('metal', 0x8a8c90), shard = look('glass', 0xb8d0cc);
const W = 1.7, H = 1.92, D = 0.44, FOOT = 0.42;
export const cases = {
  /** Oak, three shelves, two panes broken out of their frames. Two cups were not worth a journey, and one fell over. Front to -z. */
  trophyCase: thing('stand', [1.76, 1.94, 0.5], (m) => {
    m.box(dark, [0, 0.04, 0.01], [W - 0.04, 0.08, D - 0.04]);
    m.box(oak, [0, 0.25, 0], [W, FOOT - 0.08, D], [0, 0, 0], 0.008);
    for (const s of [-1, 0, 1]) m.box(dark, [s * 0.55, 0.25, -D / 2 - 0.004], [0.46, 0.24, 0.016], [0, 0, 0], 0.006);
    m.box(oak, [0, FOOT + 0.015, 0], [W + 0.04, 0.03, D + 0.04], [0, 0, 0], 0.01);
    m.box(oak, [0, H - 0.02, 0], [W + 0.06, 0.08, D + 0.06], [0, 0, 0], 0.014);
    m.box(felt, [0, (FOOT + H) / 2, D / 2 - 0.014], [W - 0.04, H - FOOT - 0.06, 0.02], [0, 0, 0], 0);
    for (const s of [-1, 1]) { m.box(oak, [s * (W / 2 - 0.02), (FOOT + H) / 2, 0], [0.04, H - FOOT - 0.06, D], [0, 0, 0], 0.005); m.box(oak, [s * 0.28, (FOOT + H) / 2, -D / 2 + 0.018], [0.036, H - FOOT - 0.06, 0.036], [0, 0, 0], 0.005); }
    for (const y of [0.88, 1.34]) m.box(oak, [0, y, 0.01], [W - 0.08, 0.024, D - 0.06], [0, 0, 0], 0.004);
    // What still sticks in the frames.
    for (let i = 0; i < 9; i++) { const x = -0.8 + 0.2 * i, up = i % 2 ? H - 0.1 : FOOT + 0.07; m.box(shard, [x, up + 0.03 * w(i), -D / 2 + 0.02], [0.09 + 0.04 * w(i * 3), 0.11, 0.004], [0, 0, 0.5 + w(i * 5)], 0); }
    const cup = (x: number, y: number, k: number, l = brass, turn: [number, number, number] = [0, 0, 0]) => m.at([x, y, 0.03], turn, () => {
      m.box(dark, [0, 0.03, 0], [0.12, 0.06, 0.12], [0, 0, 0], 0.005);
      m.turn(l, [0, 0.06, 0], [[0.045, 0], [0.012, 0.03], [0.012, 0.1], [0.05, 0.14], [0.07, 0.21], [0.075, 0.29], [0.069, 0.288], [0.05, 0.16], [0, 0.14]], 16);
      for (const s of [-1, 1]) m.tube(l, [[s * 0.066, 0.33, 0], [s * 0.12, 0.31, 0], [s * 0.11, 0.24, 0], [s * 0.056, 0.21, 0]], 0.01, 6);
    }, k);
    cup(-0.56, 0.892, 0.8); cup(0.1, 1.352, 1.05, pewter); cup(0.44, 0.96, 0.75, pewter, [0, 0.5, Math.PI / 2 + 0.12]);
    // Plates that name a cup which is no longer there.
    for (const [x, y] of [[-0.62, 1.352], [-0.2, 0.892], [0.62, 1.352], [-0.5, 0.45], [0.02, 0.45], [0.55, 0.45]]) m.box(brass, [x, y + 0.012, -0.12], [0.1, 0.034, 0.012], [-0.5, 0, 0], 0.001);
  }),
} satisfies Record<string, Thing>;
