import type { Vec3 } from '../../../shared/types.ts';
import { Build, rand } from '../siege/build.ts';
import { arrow, boards, hides, ladder, log, poly } from '../siege/recipe.ts';
import { knot, lashing, line, type Post } from './ropes.ts';

// The marshals' watch tower in the arena, from the same hands and the same heap of wood as the siege towers. Origin at the middle of its
// foot, the ladder on +x, the stand towards -x. What somebody stands on or runs into is in content/missions/04-new-year/moment.ts: posts
// at 2.03, the deck at 13.94, knee-high boards to the north, two thin rails to the south and towards the stand.
const oak = 0x5a4029, dark = 0x33241a, raw = 0x7c603f, grey = 0x5b5145, iron = 0x35322e, wine = 0x5a1518, linen = 0x857659, coal = 0xff5a16;
const both = [-1, 1], DECK = 13.945;

/** The middle of the lantern's panes. */
export const LANTERN: Vec3 = [-1.1, 14.56, 2.52];
/** All that does not move by itself. */
export function watchtower(b: Build) {
  const r = rand(404);
  // --- Four legs, each of three trunks that were not quite long enough.
  for (const x of both) for (const z of both) {
    const leg = [0, 1, 2].map((k): Post => [[x * (2.06 - 0.02 * k), k * 4.7 - 0.25, z * (2.06 - 0.02 * k)], [x * (2.03 - 0.02 * k), k * 4.7 + 4.85, z * (2.03 - 0.02 * k)], 0.33 - 0.03 * k]);
    leg.forEach((l, k) => log(b, [dark, oak, dark][k], ...l));
    // One climbs past the legs beside the ladder, and stands above the topmost turns. The others nobody comes up to.
    for (const y of [0.5, 4.46, 4.7, 9.16, 9.4, 13.3]) lashing(b, leg, y, { near: x > 0 || y > 13 });
    // Wedges, driven in after it had begun to lean.
    if (b.fine < 2) for (const a of [0.4, 2.2]) b.beam('wood', raw, [x * (2.05 + 0.42 * Math.cos(a)), -0.1, z * (2.05 + 0.42 * Math.sin(a))], [x * 2.1, 0.55, z * 2.1], 0.13, 0.1, a, 0.06);
  }
  for (let k = 0; k < 3; k++) {
    const y = k * 4.65 + 0.4, top = y + 4.2;
    for (const t of both) {
      log(b, k % 2 ? raw : grey, [-2, y, t * 2.18], [2, top, t * 2.18], 0.15); log(b, oak, [2, y, t * 2.3], [-2, top, t * 2.3], 0.14);
      lashing(b, [[[0, y, t * 2.24], [0, top, t * 2.24], 0.27]], (y + top) / 2 - 0.08, { near: false });
      log(b, dark, [-2.45, top + 0.2, t * 2.16], [2.45, top + 0.2, t * 2.16], 0.22); log(b, dark, [t * 2.14, top + 0.08, -2.4], [t * 2.14, top + 0.08, 2.4], 0.2);
      if (t < 0 || k > 0) log(b, grey, [-2.18, y, t * 2], [-2.18, top, -t * 2], 0.14);
    }
    // Floors nobody finished.
    if (k < 2) boards(b, 410 + k, 9, (i, t) => [i * 0.46 - 1.84, top + 0.34, -2.1 + (i > 6 ? 2 : 4.2) * t], { w: 0.055, h: 0.41, miss: 0.16, joints: 2 });
  }
  // --- The deck: boards with gaps, and one sees the field through them.
  for (const x of [-1.2, 0, 1.2]) log(b, oak, [x, DECK - 0.24, -2.45], [x, DECK - 0.24, 2.45], 0.2);
  boards(b, 421, 13, (i, t) => [-2.42 + 4.86 * t, DECK - 0.028, -2.2 + i * 0.367], { w: 0.055, h: 0.345, miss: 0, joints: 2 });
  if (!b.fine) for (let i = 0; i < 13; i++) for (const x of [-1.2, 0, 1.2]) if (r() > 0.15) b.beam('iron', 0x6a6258, [x + 0.05 * r(), DECK - 0.01, -2.2 + i * 0.367 + 0.09 * (r() - 0.5)], [x + 0.05 * r(), DECK + 0.012, -2.2 + i * 0.367 + 0.09 * (r() - 0.5)], 0.028, 0.028);
  // --- To the north boards of whatever was lying about, knee-high, with skins over them, and a rope between the posts above.
  for (const z of [-1]) {
    for (const y of [14.05, 14.5]) log(b, oak, [-2.4, y, z * 2.2], [2.4, y + 0.02, z * 2.2], 0.11);
    // The post at the ladder's corner is a stump: over it goes the lens.
    const tops = [15.24, 15.24, 14.66];
    for (const [k, x] of [-2.2, 0, 2.2].entries()) { const post: Post = [[x, 13.75, z * 2.24], [x, tops[k], z * 2.24], 0.11]; log(b, dark, ...post); if (k < 2) lashing(b, [post], tops[k] - 0.17, { d: 0.024 }); }
    for (const [k, x] of [-2.2, 0].entries()) line(b, [x, tops[k] - 0.11, z * 2.24], [x + 2.2, tops[k + 1] - 0.11, z * 2.24], 0.026, 0.05);
    boards(b, 430 + z, 11, (i, t) => [-2.18 + i * 0.436 + 0.03 * Math.sin(i * 3), 13.72 + (0.82 + 0.07 * Math.sin(i * 2.3 + z)) * t, z * 2.29], { w: 0.05, h: 0.4, miss: 0.08, joints: 1, lean: 1.57 });
    hides(b, 440 + z, (u, y) => [u * z, y, z * (2.38 + (14.66 - y) * 0.03)], [z, 0, 0], [0, -1, 0.04 * z], [14.6], 3, 4.5, 0.12, { ragged: 0.13, curl: 0.24, bulge: 0.12, sway: 0.05 }, 1.7);
  }
  // Laid over the rail and hanging in on both sides, where one leans on it.
  for (const [y, d] of [[14.36, 0.08], [15.14, 0.1]] as const) log(b, y > 15 ? raw : oak, [-2.4, y, 2.24], [2.4, y + 0.03, 2.24], d);
  for (const x of [-1.1, 0, 1.1, 2.2]) { const post: Post = [[x, 13.75, 2.24], [x, 15.24, 2.24], 0.12]; log(b, dark, ...post); lashing(b, [post], 14.96, { d: 0.024 }); }
  b.sheet('hide', 0x6d4d30, [2.05, 15.22, 2.2], [-1, 0, 0], [0, -1, 0.02], 0.8, 0.6, 451, { ragged: 0.16, curl: 0.1, bulge: 0.05 });
  b.sheet('hide', 0x9c7e55, [-1.1, 14.64, -2.12], [1, 0, 0], [0, -1, -0.02], 1.05, 0.6, 452, { ragged: 0.18, curl: 0.12, bulge: 0.05 });
  // Shields hung outside, and what the town had: a road sign, a car door.
  if (b.fine < 2) {
    for (const [x, z, c] of [[-1.5, 1, wine], [0.1, 1, 0x6d5a35], [1.5, -1, 0x24394f], [-0.4, -1, wine]] as const) b.plate('paint', c, [x, z > 0 ? 13.1 : 13.95, z * 2.52], [z, 0.04, 0], [0, 1, 0.1 * z], [[0, -0.56], [0.33, -0.1], [0.36, 0.38], [0, 0.46], [-0.36, 0.38], [-0.33, -0.1]], 0.05, 0x3a2c1c);
    b.plate('paint', 0xb98a1e, [1.35, 13, 2.54], [1, 0.14, 0], [-0.14, 1, 0.08], poly(4, 0.48), 0.02, 0x9b9b98);
    b.plate('paint', 0x8f8e88, [-1.75, 12.6, -2.5], [-1, 0.1, 0], [0.1, 1, 0], [[-0.4, -0.5], [0.4, -0.5], [0.4, 0.5], [-0.4, 0.5]], 0.03, 0x55534f);
  }
  // --- Towards the stand only a rail, so that the marshals could see. It is what everybody lands on.
  for (const [y, d] of [[14.36, 0.08], [15.14, 0.1]] as const) log(b, y > 15 ? raw : oak, [-2.24, y, -2.4], [-2.24, y + 0.03, 2.4], d);
  for (const z of [-2.2, -1.1, 0, 1.1, 2.2]) { const post: Post = [[-2.24, 13.75, z], [-2.24, 15.24, z], 0.12]; log(b, dark, ...post); lashing(b, [post], 14.96, { d: 0.024 }); }
  line(b, [-2.24, 15.02, 2.2], [-2.31, 14.42, 0.04], 0.024, 0.16); line(b, [-2.31, 14.42, 0.04], [-2.34, 13.2, -0.3], 0.024, 0.03); knot(b, [-2.31, 14.42, 0.04], 0.024); knot(b, [-2.34, 13.2, -0.3], 0.024);
  // --- The ladder, a hand's breadth longer than it needs to be, and the rope they pull things up on.
  ladder(b, [2.52, 0, 0], [2.5, 14.4, 0], [0, 0, 0.27]);
  // Its boom sits below the deck: up there the lens looks over their shoulders from this very corner, all through midnight.
  log(b, dark, [1.75, 12.8, -2.03], [3.35, 13.05, -2.03], 0.13); log(b, grey, [2.05, 11.8, -2.03], [3, 12.9, -2.03], 0.09);
  if (b.fine < 2) { b.rod('iron', iron, [[3.2, 12.94, -2.06], [3.2, 12.94, -2]], 0.26, 1, 9); line(b, [3.2, 12.86, -2.03], [3.22, 0.9, -2.05], 0.03, 0.02); line(b, [3.2, 12.86, -2.03], [2.05, 10.6, -2.03], 0.03, 0.05); knot(b, [3.22, 0.9, -2.05], 0.03); }
  // --- Skins lower down against the wind, the marshals' colours under the rail, and arrows from people with opinions.
  hides(b, 461, (u, y) => [2.32, y, -u], [0, 0, -1], [0.05, -1, 0], [8.6], 2, 2.6, 0.2, { ragged: 0.14, curl: 0.3, sway: 0.09 }, 2.4);
  b.sheet('cloth', wine, [-2.42, 13.35, 0.1], [0, 0, 1], [-0.03, -1, 0], 3.5, 2.7, 462, { stripe: 0, ragged: 0.12, sway: 0.14, bulge: 0.14, curl: 0.2 });
  b.sheet('cloth', linen, [-0.2, 9.1, 2.42], [1, 0, 0], [0, -1, 0.05], 2.3, 2.6, 463, { ragged: 0.18, sway: 0.15 });
  const shots = [16, 8, 0][b.fine];
  for (let i = 0; i < shots; i++) { const z = i % 2 ? 1 : -1; arrow(b, [(r() - 0.5) * 4.2, 13.2 + r() * 1.9, z * 2.42], [(r() - 0.5) * 0.7, 0.2 + 0.5 * r(), z * 0.8]); }
  // The pole the colours fly from. The cloth is flag.ts.
  const pole: Post = [[1.9, 13.7, 1.95], [1.94, 18.9, 1.98], 0.11]; log(b, dark, ...pole); for (const y of [14.5, 14.98]) lashing(b, [pole], y, { d: 0.024 });
  // A lantern on an iron arm, outside the rail to their left: nobody looks past it. Four bars, a floor, a roof with a chimney, a stump of candle and its
  // flame. The panes are glass and stand in bowl/tower.ts, and so does its light.
  const [lx, ly, lz] = LANTERN, w = 0.095;
  b.rod('iron', iron, [[lx, 14.94, 2.2], [lx, 14.96, lz], [lx, ly + 0.27, lz]], 0.022, 1, 5);
  b.beam('iron', 0x2b2622, [lx, ly - 0.17, lz], [lx, ly - 0.13, lz], 0.23, 0.23); b.beam('iron', 0x2b2622, [lx, ly + 0.13, lz], [lx, ly + 0.16, lz], 0.24, 0.24); b.beam('iron', 0x2b2622, [lx, ly + 0.16, lz], [lx, ly + 0.21, lz], 0.13, 0.13);
  if (b.fine < 2) for (const x of both) for (const z of both) b.rod('iron', iron, [[lx + x * w, ly - 0.14, lz + z * w], [lx + x * w, ly + 0.14, lz + z * w]], 0.016, 1, 4);
  b.rod('wood', 0xd8c49a, [[lx, ly - 0.13, lz], [lx, ly - 0.05, lz]], 0.055, 1, 7, 6);
  b.rod('wood', 0xffa040, [[lx, ly - 0.045, lz], [lx, ly - 0.015, lz]], 0.034, 1, 6, 240); b.rod('wood', 0xffc46a, [[lx, ly - 0.015, lz], [lx, ly + 0.05, lz]], 0.032, 0.15, 6, 300);
}

/** What stands on the deck and does not stay there. Drawn LIFT metres up, because the wood of this kit is muddy near the ground. */
export const LIFT = 6;
export function chest(b: Build) {
  const y = LIFT, r = rand(71);
  for (const [z, s] of [[-0.35, 1], [0.35, -1]] as const) for (let i = 0; i < 4; i++) b.beam('wood', [oak, grey, raw, 0x503925][i], [-0.38, y + 0.09 + i * 0.158, z], [0.38, y + 0.09 + i * 0.158 + 0.008 * r(), z], 0.04, 0.148, s * 0.02 * r(), 0.03);
  for (const x of [-0.37, 0.37]) for (let i = 0; i < 4; i++) b.beam('wood', [raw, oak, 0x503925, grey][i], [x, y + 0.09 + i * 0.158, -0.33], [x, y + 0.09 + i * 0.158, 0.33], 0.04, 0.148, 0.02 * r(), 0.03);
  for (let i = 0; i < 5; i++) b.beam('wood', [oak, raw, grey, oak, 0x67502f][i], [-0.4, y + 0.675, -0.3 + i * 0.15], [0.4, y + 0.675, -0.3 + i * 0.15], 0.14, 0.04, 0.02 * (r() - 0.5), 0.05);
  for (const x of [-0.24, 0.24]) { for (const z of [-0.38, 0.38]) b.beam('iron', iron, [x, y + 0.02, z], [x, y + 0.7, z], 0.05, 0.012); b.beam('iron', iron, [x, y + 0.702, -0.38], [x, y + 0.702, 0.38], 0.05, 0.012); }
  for (const z of [-0.37, 0.37]) line(b, [-0.16, y + 0.45, z * 0.97], [0.16, y + 0.45, z * 0.97], 0.024, 0.11, Math.sign(z) * 0.055);
}
export function cask(b: Build) {
  const y = LIFT, n = b.fine ? 9 : 16, at = (a: number, h: number): Vec3 => { const w = 0.25 + 0.085 * Math.sin((h / 0.92) * Math.PI); return [Math.cos(a) * w, y + h, Math.sin(a) * w]; };
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; for (let k = 0; k < 4; k++) b.beam('wood', [oak, 0x47331f, raw, grey][(i * 5) % 4], at(a, k * 0.23), at(a, (k + 1) * 0.23), 0.028, (6.283 * 0.33) / n, a, 0); }
  for (const h of [0.1, 0.27, 0.65, 0.82]) b.rod('iron', iron, Array.from({ length: 17 }, (_, i) => { const p = at((i / 16) * 6.283, h); return [p[0] * 1.06, p[1], p[2] * 1.06] as Vec3; }), 0.026, 1, 4);
  b.plate('wood', dark, [0, y + 0.86, 0], [1, 0, 0], [0, 0, 1], poly(12, 0.27), 0.03);
}
/** An iron basket of coals. bowl/tower.ts puts the fire into it, and spills it. */
export function basket(b: Build) {
  const y = LIFT;
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.3; b.rod('iron', iron, [[0.36 * Math.cos(a), y, 0.36 * Math.sin(a)], [0.17 * Math.cos(a), y + 0.45, 0.17 * Math.sin(a)], [0.27 * Math.cos(a), y + 0.86, 0.27 * Math.sin(a)]], 0.035, 1, 5); }
  for (const [h, w] of [[0.46, 0.2], [0.62, 0.24], [0.8, 0.29]] as const) b.rod('iron', iron, Array.from({ length: 15 }, (_, i) => [Math.cos((i / 14) * 6.283) * w, y + h, Math.sin((i / 14) * 6.283) * w] as Vec3), 0.028, 1, 4);
  for (let i = 0; i < 9; i++) { const a = i * 0.698; b.rod('iron', iron, [[0.1 * Math.cos(a), y + 0.4, 0.1 * Math.sin(a)], [0.21 * Math.cos(a), y + 0.5, 0.21 * Math.sin(a)], [0.29 * Math.cos(a), y + 0.82, 0.29 * Math.sin(a)]], 0.02, 1, 4); }
  const r = rand(9); for (let i = 0; i < 16; i++) { const a = r() * 6.28, w = r() * 0.17, h = y + 0.5 + r() * 0.16; b.beam('wood', i % 3 ? coal : 0x1a1210, [Math.cos(a) * w, h, Math.sin(a) * w], [Math.cos(a) * w + 0.11 * (r() - 0.5), h + 0.06, Math.sin(a) * w + 0.11 * (r() - 0.5)], 0.09, 0.08, r() * 3, 0.03, i % 3 ? 260 : 0); }
}
