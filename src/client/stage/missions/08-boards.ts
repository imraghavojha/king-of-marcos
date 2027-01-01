import type { Vec3 } from '../../../shared/types.ts';
import { Course, type Pose } from '../../../shared/course.ts';
import { STAGE, stagePoint } from '../../../../content/missions/08-command-performance/machines.ts';
import { FLAP, GATE, course } from '../../../../content/missions/08-command-performance/sets.ts';
import { blend, look, mix, sides, thing, w, type Look, type Make, type P2 } from '../things/make.ts';
import type { Frame } from '../score.ts';

// The painted boards of the play. The course (sets.ts) says where each one is and what stops a bullet; this says what it looks like:
// three sheets of ply with a sawn edge, paint put on with a wide brush for whoever sits in the ninth row, and behind it battens, a
// jack with a weight on its foot, and an arrow that says which end is up. Local metres of the piece, the front at +z.

const pine = look('wood', 0xa57c4e, { under: 0xc9a877 }), oldPine = look('wood', 0x7d5c3a, { under: 0xb08f62 }), iron = look('metal', 0x3a3b3d, { under: 0x9a9894, rough: 0.55 });
/** Pale, dark, pale: that is how one knows ply by its edge. */
const VENEER = [look('wood', 0xb28f63, { under: 0xd2b488 }), look('wood', 0x6f4f31, { under: 0x8a6a45 }), look('wood', 0xa98659, { under: 0xc9a87a })];
const paint = (c: Look['c'], wear: Look['wear'] = 0.25): Look => look('scenic', c, { under: 0xa8977a, wear, edge: 0.9 });
const THICK = 0.03, HOLDS = 0.04;
const mirrored = (half: readonly P2[]): P2[] => [...half, ...half.filter(([x]) => x > 1e-6).map(([x, y]) => [-x, y] as P2).reverse()];
const box = (x: number, y: number, a: number, b: number): P2[] => [[x - a, y - b], [x + a, y - b], [x + a, y + b], [x - a, y + b]];
const within = (o: readonly P2[], [x, y]: P2): boolean => {
  let is = false;
  for (let i = 0, j = o.length - 1; i < o.length; j = i++) if ((o[i][1] > y) !== (o[j][1] > y) && x < ((o[j][0] - o[i][0]) * (y - o[i][1])) / (o[j][1] - o[i][1]) + o[i][0]) is = !is;
  return is;
};
/** Sawn out, painted on the front only. Its face lies at `z`. */
function ply(m: Make, z: number, outline: readonly P2[], c: Look['c'], holes: readonly (readonly P2[])[] = []): void {
  for (const [k, sheet] of VENEER.entries()) m.at([0, 0, z - (k * THICK) / 3], [0, 0, 0], () => m.board(sheet, outline, THICK / 3, { holes, round: 0.002 }));
  m.flat(paint(c), outline, z + 0.002, holes);
}
/** A wide brush, nearly dry, `n` times. Whatever would go over the edge is left out. */
function brushed(m: Make, z: number, outline: readonly P2[], colours: readonly number[], n: number, long: number, wide: number, lie: (x: number, y: number) => number, holes: readonly (readonly P2[])[] = [], seed = 1): void {
  const xs = outline.map((p) => p[0]), ys = outline.map((p) => p[1]), [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  for (let i = 0; i < n; i++) {
    // Spread evenly, not thrown.
    const x = mix(x0, x1, (i * 0.618 + 0.07 * seed) % 1), y = mix(y0, y1, (i + 0.5) / n), a = lie(x, y) + 0.12 * w(i + seed), l = long * (0.7 + 0.3 * w(i * 3 + seed)) / 2, dx = Math.cos(a), dy = Math.sin(a), bow = 0.05 * long * w(i * 7);
    const line: P2[] = [[x - dx * l, y - dy * l], [x - dy * bow, y + dx * bow], [x + dx * l, y + dy * l]], r = wide * 0.6, good = (o: readonly P2[], out: boolean) => line.every(([p, q]) => [[-r, -r], [r, -r], [r, r], [-r, r]].every(([a, b]) => within(o, [p + a, q + b]) === out));
    if (!good(outline, true) || !holes.every((h) => good(h, false))) continue;
    m.stroke(paint(colours[i % colours.length], 0.35), line, (t) => wide * (0.45 + 0.55 * Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.12))), z + 0.0045 + 0.0007 * (i % 3), 5);
  }
}
/** Behind: uprights, rails, and one slanting across, so that it does not rack. `z` is the face of the board. */
function battens(m: Make, z: number, xs: readonly number[], ys: readonly number[], low: number, high: number): void {
  const back = z - THICK - HOLDS / 2, left = Math.min(...xs), right = Math.max(...xs);
  for (const x of xs) m.box(pine, [x, (low + high) / 2, back], [0.07, high - low, HOLDS]);
  for (const y of ys) m.box(oldPine, [(left + right) / 2, y, back - 0.012], [right - left + 0.07, 0.07, HOLDS]);
  if (ys.length > 1) { const [a, b] = [ys[0], ys[1]], l = right - left; m.box(pine, [(left + right) / 2, (a + b) / 2, back - 0.026], [Math.hypot(l, b - a) - 0.06, 0.05, 0.025], [0, 0, Math.atan2(b - a, l)]); }
}
/** This end up. */
const arrow = (m: Make, z: number, x: number, y: number): void => m.at([x, y, z - THICK - 0.001], [0, Math.PI, 0], () => {
  const black = paint(0x241c16, 0.4);
  m.stroke(black, [[0, -0.18], [0.01, 0], [0, 0.17]], 0.035, 0.001, 3); for (const s of sides) m.stroke(black, [[s * 0.1, 0.06], [s * 0.05, 0.12], [0, 0.18]], 0.035, 0.002, 3);
});
/** What keeps it on its feet. */
function jack(m: Make, x: number, z: number, high: number, long: number): void {
  m.box(pine, [x, high / 2, z - 0.03], [0.06, high, 0.05]); m.box(oldPine, [x, 0.035, z - long / 2], [0.09, 0.07, long]);
  m.rod(pine, [x, high * 0.94, z - 0.05], [x, 0.06, z - long + 0.06], 0.045, 0.045, 6);
  m.box(iron, [x, 0.12, z - long + 0.2], [0.13, 0.1, 0.22], [0, 0.1 * w(x), 0], 0.015);
}

const STONE = [0x8f8576, 0x9c917f, 0x857a6b, 0xa39a88, 0x8a8272];
/** Course upon course, each stone with light along its top and shadow under it. */
function masonry(m: Make, z: number, outline: readonly P2[], hole: readonly P2[], wide: number, high: number, seed: number): void {
  const long = 0.62, up = 0.33;
  for (let r = 0; r * up < high - 0.1; r++) for (let k = -Math.ceil(wide / long) - 1; k <= wide / long + 1; k++) {
    const x0 = Math.max(-wide + 0.015, (k + (r % 2) / 2) * long + 0.02), x1 = Math.min(wide - 0.015, (k + (r % 2) / 2 + 1) * long - 0.02), y0 = r * up + 0.025, y1 = Math.min(high - 0.02, (r + 1) * up - 0.02), n = r * 17 + k + seed;
    if (x1 - x0 < 0.12) continue;
    const corners: P2[] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    if (!corners.every((c) => within(outline, c)) || (hole.length && corners.some((c) => within(hole, c) || within(corners, hole[0])))) continue;
    const j = (i: number) => 0.012 * w(n * 5 + i), c = STONE[((n % 5) + 5) % 5];
    m.flat(paint(c, 0.2), [[x0 + 0.03, y0 + j(1)], [x1 - 0.03, y0 + j(2)], [x1 + j(3), y0 + 0.04], [x1 + j(4), y1 - 0.03], [x1 - 0.04, y1 + j(5)], [x0 + 0.03, y1 + j(6)], [x0 + j(7), y1 - 0.04], [x0 + j(8), y0 + 0.03]], z + 0.004);
    m.stroke(paint(blend(c, 0xf0e6cf, 0.45), 0.3), [[x0 + 0.05, y1 - 0.035], [x1 - 0.06 - 0.1 * Math.abs(w(n)), y1 - 0.03 + j(9)]], (t) => 0.034 * (1.1 - 0.7 * t), z + 0.0055, 2);
    m.stroke(paint(blend(c, 0x2a231c, 0.55), 0.3), [[x0 + 0.05, y0 + 0.025], [x1 - 0.03, y0 + 0.02 + j(10)]], (t) => 0.03 * (0.5 + 0.6 * t), z + 0.0055, 2);
  }
}
/** Teeth along the top, one after another, drawn from right to left. */
const teeth = (wide: number, at: readonly number[], half: number, low: number, high: number): P2[] => {
  const all: P2[] = [[-wide, 0.005], [wide, 0.005], [wide, low], ...[...at].reverse().flatMap((x): P2[] => [[x + half, low], [x + half, high], [x - half, high], [x - half, low]]), [-wide, low]];
  // Where a tooth stands right at the end, two corners are one.
  return all.filter(([x, y], i) => { const [a, b] = all[(i + all.length - 1) % all.length]; return Math.hypot(x - a, y - b) > 1e-6; });
};
/** The front of a castle, `w2` half as wide as it is, with a gate nobody can open because it is painted on. As `wall` in sets.ts. */
function keep(m: Make, w2: number, h: number, seed: number): void {
  const z = 0.09, at = [-2, -1, 0, 1, 2].map((i) => i * (w2 / 2.4)), half = w2 / 6.5, outline = teeth(w2, at, half, h, h + 0.5);
  const arch: P2[] = [[-0.75, 0.01], [0.75, 0.01], [0.75, 1.35], ...Array.from({ length: 7 }, (_, i): P2 => [0.75 * Math.cos(((i + 1) * Math.PI) / 8), 1.35 + 0.55 * Math.sin(((i + 1) * Math.PI) / 8)]), [-0.75, 1.35]];
  ply(m, z, outline, 0x4d463c);
  masonry(m, z, outline, arch, w2, h, seed);
  for (const [i, x] of at.entries()) { m.flat(paint(STONE[(i + seed) % 5], 0.2), box(x, h + 0.25, half - 0.03, 0.215), z + 0.004); m.stroke(paint(0xd8ceb8, 0.3), [[x - half + 0.05, h + 0.44], [x + half - 0.08, h + 0.445]], 0.04, z + 0.0055, 2); }
  // The gate is a board of its own, so that it throws a shadow.
  ply(m, z + THICK, arch, 0x3a281b);
  for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 0.23, top = 1.3 + 0.5 * Math.sqrt(1 - (x / 0.75) ** 2); m.stroke(paint(blend(0x7b5a3a, 0x54391f, Math.abs(w(i + seed))), 0.35), [[x, 0.05], [x + 0.012 * w(i), 0.9], [x, top - 0.02]], 0.19, z + THICK + 0.005, 4); m.stroke(paint(0xa58457, 0.4), [[x - 0.06, 0.1], [x - 0.05, top - 0.15]], 0.02, z + THICK + 0.007, 2); }
  for (const y of [0.42, 1.24]) { m.stroke(paint(0x24221f, 0.35), [[-0.7, y], [0.7, y + 0.01]], 0.1, z + THICK + 0.009, 2); for (let i = 0; i < 7; i++) m.disc(paint(0x8f8d86, 0.2), [(i - 3) * 0.21, y + 0.005, z + THICK + 0.011], 0.022, 6, [Math.PI / 2, 0, 0]); }
  battens(m, z, w2 > 2 ? [-w2 + 0.12, -0.95, 0.95, w2 - 0.12] : [-w2 + 0.12, 0, w2 - 0.12], [0.3, h * 0.55, h - 0.12], 0.02, h);
  arrow(m, z, 0.4, h * 0.8);
  for (const s of sides) jack(m, s * (w2 - 0.35), z - THICK - HOLDS, 1.6, 0.87);
}

/** Leaves, as one sees them from far off: a cloud with a saw round it, darker below, dabs of light on top. */
function leaves(m: Make, at: P2, a: number, b: number, z: number, seed: number): void {
  const outline = Array.from({ length: 30 }, (_, i): P2 => { const t = (i / 30) * Math.PI * 2, r = 0.9 + 0.1 * Math.sin(i * 2.1 + seed) + 0.05 * w(i + seed), sq = 1 / Math.max(0.78, (Math.abs(Math.cos(t)) ** 3 + Math.abs(Math.sin(t)) ** 3) ** (1 / 3)); return [at[0] + a * r * sq * Math.cos(t) * 0.94, at[1] + b * r * sq * Math.sin(t) * 0.94]; });
  ply(m, z, outline, 0x2c3f26);
  brushed(m, z, outline, [0x23331f, 0x3d5a30, 0x34502c], 16, 0.34, 0.11, (x) => 0.9 * Math.sin(x * 4 + seed), [], seed);
  brushed(m, z + 0.0008, outline.map(([x, y]): P2 => [x, y > at[1] - b * 0.1 ? y : at[1] - b * 0.1]), [0x6d8a45, 0x88a052, 0x5b7a3c], 13, 0.17, 0.06, (x, y) => 0.5 + x * 2 + y, [], seed + 4);
  m.box(pine, [at[0], at[1], z - THICK - HOLDS / 2], [a * 1.5, 0.06, HOLDS]);
}
/** A trunk with a foot. Its boards are nailed on in front and behind. */
function trunk(m: Make, high: number, foot: boolean): void {
  const outline: P2[] = [[-0.17, 0.01], [0.17, 0.01], [0.145, 0.5], [0.12, high * 0.5], [0.1, high], [-0.09, high], [-0.11, high * 0.55], [-0.14, 0.45]];
  ply(m, 0.02, outline, 0x4a3524);
  brushed(m, 0.02, outline, [0x6f5237, 0x33241a, 0x8a6c48], 16, 0.5, 0.045, () => Math.PI / 2);
  m.box(oldPine, [0, high / 2, -0.03], [0.09, high - 0.04, 0.04]);
  if (foot) { m.box(oldPine, [0, 0.04, 0], [0.09, 0.08, 0.8]); m.box(pine, [0, 0.06, 0.07], [0.96, 0.1, 0.05]); m.rod(pine, [0, 0.75, -0.05], [0, 0.08, -0.36], 0.04, 0.04, 6); }
}
/** Linen on a frame, or what is left of it, with the shadow of the wind in it. */
function sail(m: Make, y: number, a: number, b: number, z: number, torn: boolean): void {
  const outline: P2[] = [...Array.from({ length: 9 }, (_, i): P2 => { const u = i / 4 - 1; return [u * a, y - b + (torn ? 0.12 * Math.abs(w(i)) + (i % 2 ? 0.3 : 0) : 0.2 * (1 - u * u))]; }), [a * 0.95, y], [a * 0.98, y + b], [-a * 0.98, y + b], [-a * 0.95, y]];
  ply(m, z, outline, 0xb8a987);
  // Wind: every width of cloth has its light side and its dark one, from the yard down and round the belly. Between two of them a seam.
  const n = torn ? 2 : 7, low = y - b + (torn ? 0.45 : 0.24), wide = (a * 1.8) / n;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n * 2 - 1, x = u * a * 0.9, down = (dx: number): P2[] => [[x + dx, y + b - 0.05], [(x + dx) * 1.03, y + b * 0.25], [(x + dx) * 1.02, mix(y, low, 0.6)], [(x + dx) * 0.97, low + 0.015 * w(i)]];
    m.stroke(paint(0x93835f, 0.3), down(wide * 0.24), (t) => wide * (0.2 + 0.26 * Math.sin(Math.PI * t)), z + 0.0045, 7);
    m.stroke(paint(0xdfd3b3, 0.3), down(-wide * 0.2), (t) => wide * (0.16 + 0.3 * Math.sin(Math.PI * t)), z + 0.005, 7);
    if (i) m.stroke(paint(0x65563c, 0.3), down(-wide / 2), 0.018, z + 0.006, 7);
  }
  if (!torn) m.stroke(paint(0x7a6b4c, 0.35), [[-a * 0.9, low + 0.06], [0, low + 0.09], [a * 0.9, low + 0.06]], (t) => 0.09 + 0.05 * Math.sin(Math.PI * t), z + 0.0065, 8);
}

const HOLE = box(0, (GATE.low + GATE.high) / 2, GATE.wide, (GATE.high - GATE.low) / 2);
export const boards = {
  /** The robe, the cape and the arms of the big king. His face is `paperKing`, which hangs in front of it. */
  setKing: thing('stand', [5, 4.91, 0.13], (m) => {
    const z = 0.1, robe = mirrored([[0, 0.01], [1.5, 0.01], [1.47, 0.6], [1.34, 1.5], [1.2, 2.3], [1.16, 2.7], [1.13, 3.3], [0.95, 3.62], [0.56, 3.72], [0.5, 4.6], [0, 4.92]]);
    ply(m, z, robe, 0x5c1a20);
    // Folds, from the shoulders down and always wider, and then the light on them.
    for (const s of sides) for (let i = 0; i < 5; i++) m.stroke(paint([0x3c0f14, 0x7d2a2c][i % 2], 0.35), [[s * (0.12 + 0.2 * i), 2.95], [s * (0.14 + 0.225 * i), 1.6], [s * (0.15 + 0.275 * i), 0.42]], (t) => 0.05 + 0.1 * t, z + 0.004, 6);
    brushed(m, z + 0.0008, robe, [0x8d3834, 0x471217, 0x6d2226], 42, 0.75, 0.085, (x) => Math.PI / 2 - 0.12 * x);
    // Ermine along the hem.
    m.flat(paint(0xd8cdb4), [[-1.47, 0.03], [1.47, 0.03], ...Array.from({ length: 13 }, (_, i): P2 => [1.43 - (i * 2.86) / 12, 0.36 + 0.03 * (i % 2)])], z + 0.01);
    for (let i = 0; i < 13; i++) m.stroke(paint(0x1c1816, 0.1), [[(i - 6) * 0.215, 0.27 - 0.09 * (i % 2)], [(i - 6) * 0.217 + 0.01, 0.12 - 0.05 * (i % 2)]], (t) => 0.035 * (1.1 - t), z + 0.012, 2);
    // Both arms out, as if he had caught a fish.
    for (const s of sides) {
      const arm: P2[] = [[0.95, 3.02], [1.9, 3.0], [2.2, 3.06], [2.47, 3.1], [2.5, 3.2], [2.44, 3.3], [2.2, 3.33], [1.9, 3.42], [0.95, 3.4]].map(([x, y]) => [s * x, y] as P2);
      m.at([0, 0, THICK], [0, 0, 0], () => { ply(m, z, arm, 0x6a2025); m.flat(paint(0xc99a78), arm.filter(([x]) => Math.abs(x) > 2.1).sort((p, q) => Math.atan2(p[1] - 3.2, p[0] - s * 2.34) - Math.atan2(q[1] - 3.2, q[0] - s * 2.34)), z + 0.004); m.stroke(paint(0xd8cdb4), [[s * 2.13, 3.05], [s * 2.15, 3.2], [s * 2.13, 3.35]], 0.12, z + 0.007, 4);
        brushed(m, z + 0.0008, arm.map(([x, y]): P2 => [Math.abs(x) > 2.05 ? s * 2.05 : x, y]), [0x8d3834, 0x471217], 12, 0.6, 0.05, () => 0, [], 3); });
      m.box(pine, [s * 1.6, 3.2, z - 0.045], [1.5, 0.08, 0.05]);
    }
    battens(m, z, [-1.02, -0.38, 0.38, 1.02], [0.35, 1.7, 3.1], 0.03, 3.5); m.box(pine, [0, 4.1, z - THICK - 0.02], [0.09, 1.5, HOLDS]); arrow(m, z, 0.7, 2.2);
  }),
  /** Let go, not lowered. He hides behind it. */
  setCastle: thing('stand', [5.2, 3.2, 1], (m) => keep(m, 2.6, 2.7, 1)),
  /** Two of them on the field of battle. */
  setTower: thing('stand', [3, 3.9, 1], (m) => keep(m, 1.5, 3.4, 3)),
  /** The front with one window, which is where one has to stand when it comes down. */
  setGate: thing('stand', [5.91, 5.9, 0.18], (m) => {
    const z = 0.1, a = GATE.wide + 1.8, at = [-2, -1, 0, 1, 2].map((i) => i * 1.25), outline = teeth(a, at, 0.45, GATE.top, GATE.top + 0.5);
    ply(m, z, outline, 0x4d463c, [HOLE]); masonry(m, z, outline, HOLE, a, GATE.top, 2);
    for (const [i, x] of at.entries()) m.flat(paint(STONE[i], 0.2), box(x, GATE.top + 0.25, 0.42, 0.215), z + 0.004);
    // A frame round the window, painted, and a sill that is real.
    for (const s of sides) { m.stroke(paint(0xc9bfa8, 0.3), [[s * (GATE.wide + 0.09), GATE.low], [s * (GATE.wide + 0.1), GATE.high]], 0.13, z + 0.008, 3); m.box(pine, [s * (GATE.wide + 0.05), (GATE.low + GATE.high) / 2, z - THICK - HOLDS / 2], [0.09, GATE.high - GATE.low + 0.2, HOLDS]); }
    m.stroke(paint(0xc9bfa8, 0.3), [[-GATE.wide - 0.15, GATE.high + 0.09], [GATE.wide + 0.15, GATE.high + 0.1]], 0.14, z + 0.0095, 3); m.box(oldPine, [0, GATE.low - 0.05, z + 0.03], [GATE.wide * 2 + 0.3, 0.09, 0.08]);
    for (const x of [-a + 0.1, a - 0.1]) m.box(pine, [x, GATE.top / 2, z - THICK - HOLDS / 2], [0.08, GATE.top - 0.05, HOLDS]);
    for (const y of [0.15, 1.05, GATE.low - 0.1, GATE.high + 0.1, GATE.top - 0.08]) m.box(oldPine, [0, y, z - THICK - 0.034], [a * 2 - 0.14, 0.08, HOLDS]);
    for (const s of sides) m.box(pine, [s * (a - 1), 1.05, z - THICK - 0.06], [2.3, 0.06, 0.03], [0, 0, s * 0.75]);
    arrow(m, z, 2.1, 3);
  }),
  /** Mast, sail and both sides of a ship, which roll as one. */
  setShip: thing('stand', [11.1, 5.98, 0.41], (m) => {
    m.rod(oldPine, [0, 0.02, 0], [0, 6, 0], 0.24, 0.17, 10); m.rod(pine, [-2.5, 5.2, 0], [2.5, 5.2, 0], 0.13, 0.13, 8); m.rod(pine, [-2.3, 2.7, 0], [2.3, 2.7, 0], 0.11, 0.11, 8);
    sail(m, 3.95, 2.2, 1.2, 0.13, false);
    for (const s of sides) {
      const side: P2[] = ([[1.22, 0.02], [5.2, 0.02], [5.42, 0.5], [5.5, 0.9], [4.2, 0.84], [2.6, 0.82], [1.2, 0.84]] as P2[]).map(([x, y]) => [s * x, y]), z = 0.25;
      ply(m, z, side, 0x4a3323);
      for (let r = 0; r < 4; r++) { const y = 0.12 + r * 0.19; m.stroke(paint([0x7b5938, 0x6a4a2f][r % 2], 0.35), [[s * 1.27, y], [s * 3.2, y - 0.01], [s * (5.1 + 0.07 * r), y + 0.03]], 0.145, z + 0.004, 7); m.stroke(paint(0xa9875a, 0.4), [[s * 1.3, y + 0.055], [s * 3.4, y + 0.045], [s * 5.05, y + 0.08]], 0.018, z + 0.006, 5); }
      for (const x of [2.1, 3.3, 4.5]) { m.disc(paint(0xb08a3c, 0.3), [s * x, 0.5, z + 0.008], 0.14, 12, [Math.PI / 2, 0, 0]); m.disc(paint(0x120f0e, 0.1), [s * x, 0.5, z + 0.01], 0.1, 12, [Math.PI / 2, 0, 0]); }
      m.box(oldPine, [s * 3.35, 0.9, 0.2], [4.4, 0.09, 0.18]); m.box(pine, [s * 3.3, 0.3, z - THICK - 0.02], [3.8, 0.07, HOLDS]); for (const x of [1.5, 3.3, 5]) m.box(pine, [s * x, 0.44, z - THICK - 0.03], [0.07, 0.82, HOLDS]);
    }
    m.box(pine, [0, 0.3, 0.15], [3.2, 0.09, 0.08]); arrow(m, 0.25, -2.6, 0.55);
  }),
  /** One of four. */
  setTree: thing('stand', [1.77, 4.4, 0.8], (m) => { trunk(m, 4.1, true); leaves(m, [0, 2.7], 1, 0.42, 0.08, 1); leaves(m, [0.12, 3.4], 0.78, 0.42, -0.02, 2); leaves(m, [-0.06, 4.05], 0.5, 0.36, 0.07, 3); }),
  /** The same wood when nobody holds the rope any more. */
  setSnag: thing('stand', [1.67, 3.98, 0.18], (m) => { trunk(m, 3.4, false); leaves(m, [0, 2.7], 0.9, 0.42, 0.08, 5); leaves(m, [0, 3.6], 0.6, 0.42, -0.02, 6); }),
  /** What is left of the ship. */
  setMast: thing('stand', [1, 5.98, 2.6], (m) => { m.rod(oldPine, [0, 0.02, 0], [0, 6, 0], 0.28, 0.18, 10); m.rod(pine, [0, 4.4, -1.3], [0, 4.4, 1.3], 0.14, 0.14, 8); sail(m, 3, 0.5, 1.2, 0.21, true); m.box(pine, [0, 3.9, 0.14], [0.9, 0.07, 0.09]); m.box(pine, [0, 2.6, 0.14], [0.8, 0.07, 0.09]); }),
  /** A pipe's length of batten with a piece of wall still on it. */
  setBatten: thing('stand', [4.4, 0.91, 0.23], (m) => {
    const torn: P2[] = [[-1.1, 0.16], [1.7, 0.18], [1.62, 0.5], [1.66, 0.7], [1.3, 0.78], [1.18, 0.95], [0.5, 0.88], [0.1, 0.94], [-0.5, 0.8], [-0.62, 0.9], [-1.06, 0.72]];
    m.box(oldPine, [0, 0.12, 0], [4.4, 0.16, 0.16], [0, 0, 0], 0.02); ply(m, 0.14, torn, 0x4d463c); m.at([0, 0.16, 0], [0, 0, 0], () => masonry(m, 0.14, torn.map(([x, y]) => [x, y - 0.16]), [], 1.7, 0.82, 4)); m.box(pine, [0.3, 0.55, 0.09], [2.4, 0.07, HOLDS]); for (const x of [-0.7, 1.2]) m.box(pine, [x, 0.42, 0.08], [0.07, 0.6, 0.05]);
  }),
  /** At the top of the west ramp, on a hinge. One sees more of its back than of its front. */
  setFlap: thing('stand', [2.8, 2.59, 0.15], (m) => {
    const wide = FLAP.wide * 2, high = (FLAP.high + 0.15) * 2, z = 0.05, wall = box(wide / 2, high / 2, wide / 2, high / 2 - 0.005);
    ply(m, z, wall, 0x54604f); brushed(m, z, wall, [0x65735d, 0x434d3f, 0x5d6a56], 40, 0.9, 0.13, () => Math.PI / 2);
    for (const y of [0.55, 0.62]) m.stroke(paint(0xb3a06a, 0.4), [[0.05, y], [1.4, y + 0.01], [2.75, y]], 0.02, z + 0.009, 6);
    battens(m, z, [0.09, wide / 2, wide - 0.09], [0.25, 1.5, high - 0.1], 0.02, high - 0.02); m.box(pine, [FLAP.wide, 1.1, 0.085], [wide, 0.12, 0.05]); arrow(m, z, 0.8, 2);
  }),
};
/** Which piece of the course is which. Their own boxes are not drawn (`look: 'none'` in sets.ts), so none may be missing here. */
export const DRAWN: Record<string, keyof typeof boards> = {
  king: 'setKing', 'castle/1': 'setCastle', 'castle/2': 'setCastle', 'tower/0': 'setTower', 'tower/1': 'setTower', 'wreck/castle': 'setGate', ship: 'setShip', flap: 'setFlap',
  'tree/0': 'setTree', 'tree/1': 'setTree', 'tree/2': 'setTree', 'tree/3': 'setTree', 'wreck/tree0': 'setSnag', 'wreck/tree1': 'setSnag', 'wreck/mast': 'setMast', 'wreck/batten': 'setBatten',
};
/** Three angles in the order of the stage: about y, then x, then z. Flat on its face the first and the last are the same, and the last is 0. */
export function angles({ r }: Pose): { yaw: number; pitch: number; roll: number } {
  const pitch = Math.asin(Math.max(-1, Math.min(1, -r[7])));
  return Math.abs(r[7]) > 0.99999 ? { yaw: Math.atan2(-r[2], r[0]), pitch, roll: 0 } : { yaw: Math.atan2(r[6], r[8]), pitch, roll: Math.atan2(r[1], r[4]) };
}
const sets = new Course(course), all = Object.entries(DRAWN).map(([id, model]) => ({ id, model, i: sets.piece(id) }));
/** Up there they are behind the ceiling. */
const SEEN = STAGE + 9;
export function painted(f: Frame): void {
  // Each takes a few hundredths of a second to make, and they come in by surprise. So one after another is made on the way to the stage, at no size at all. The clock of a scene begins before nought.
  if (f.is('queue', 'wardrobe', 'call', 'play')) { const names = Object.keys(boards) as (keyof typeof boards)[]; f.put('set/early', names[Math.max(0, Math.floor(f.t)) % names.length], stagePoint(0, 0), { size: 0, far: 200 }); }
  if (!f.s.course) return;
  sets.state = f.s.course;
  for (const { id, model, i } of all) {
    if (sets.def.pieces![i].late && !(sets.state.starts[i] > 0)) continue;
    const pose = sets.poseAt(i, f.s.tick);
    if (pose.p[1] < SEEN) f.put('set/' + id, model, [...pose.p] as Vec3, { ...angles(pose), far: 90 });
  }
}
