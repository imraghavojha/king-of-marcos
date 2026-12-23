// Runs, floors with holes, stairs and glazing for the campus halls on the west side. Axes as in the theatre kit:
// x along Academy Street, +y towards it, z up. The outdoor face of a wall is on the left of A to B.
import { seq, sides, between, PI, hypot, atan2, ceil, max, min, abs, turn, black, steel, bronze } from '../theatre-center/kit.mjs';
export const tan = 'brickTan#c2a075', band = 'brickRed#59382f', stoneBase = 'ashlar#dccbaa', cream = 'stucco#e9dcbd', trim = 'ashlar#e6d9bd',
  tileRoof = 'clayTile#b5603c', flatRoof = 'membrane#9d5c50', oldRoof = 'membrane#6d4a45', concrete = 'concrete#b9b3a6', white = 'paint#efece2',
  wallPaint = 'drywall#e8e0cd', khaki = 'drywall#b3a27c', terrazzo = 'tileFloor#ddd5c4', maroon = 'paint#5a1f2b', rubberRed = 'carpet#7b3f38',
  maple = 'woodFloor#dda75f', trackGrey = 'carpet#85908a', poolTile = 'tileFloor#cfc7b4', navyTile = 'tileFloor#2f3f5c', ceiling = 'ceilingTile#e8e5dc';

/** Cuts [0, length] at every opening and into pieces no longer than `most`. */
function pieces(length, holes, most) {
  const out = []; let at = 0;
  const plain = (a, b) => { const n = ceil((b - a - 0.02) / most); for (let i = 0; i < n; i++) out.push([a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n, null]); };
  for (const h of [...holes].sort((a, b) => a.at - b.at)) {
    const edge = h.edge ?? 0.35, a = max(at, h.at - h.w / 2 - edge), b = min(length, h.at + h.w / 2 + edge);
    if (h.at - h.w / 2 < at - 0.01) throw Error('openings overlap at ' + h.at);
    if (a > at + 0.02) plain(at, a);
    out.push([a, b, h]); at = b;
  }
  if (at < length - 0.02) plain(at, length);
  return out;
}
/** A straight wall in panels. holes: { at, w, z, h, fill, ... } with `at` along the wall and z above lo. */
export function run(s, label, A, B, lo, hi, m, st, { holes = [], most = 4, each, ...opt } = {}) {
  const L = hypot(B[0] - A[0], B[1] - A[1]);
  return pieces(L, holes, most).map(([a, b, h]) => {
    const w = b - a, mid = (a + b) / 2;
    const q = s.wall(h?.label ?? label, between(A, B, a / L), between(A, B, b / L), lo, hi, m, st, {
      ...opt, ...(h && { hole: [h.at - mid - h.w / 2, h.z ?? 0, h.at - mid + h.w / 2, (h.z ?? 0) + h.h] }),
    });
    q.along = mid; q.width = w; q.gap = h;
    if (h?.fill) q.pane = h.fill(q, h);
    each?.(q, mid, w, h);
    return q;
  });
}
/** Inner wall. */
export const room = (s, label, A, B, lo, hi, m = wallPaint, st = 0, opt = {}) =>
  run(s, label, A, B, lo, hi, m, st, { kind: 'partition', build: 'drywall', t: 0.16, inside: 1, ...opt });

const inside = (x, y, rects) => rects.some(([a, b, c, d]) => x > a && x < c && y > b && y < d);
/** A floor in rectangles, leaving out the holes. Seams follow the hole edges. */
export function deck(s, label, [x, y, X, Y], z, m, st, { holes = [], size = 4.6, ...opt } = {}) {
  const cut = (a, b, k) => {
    const at = [a, b, ...holes.flatMap((h) => [h[k], h[k + 2]]).filter((v) => v > a + 0.05 && v < b - 0.05)].sort((p, q) => p - q);
    return at.flatMap((v, i) => { if (i === at.length - 1) return [v]; const n = ceil((at[i + 1] - v - 0.02) / size); return n < 1 ? [] : seq(n).map((j) => v + ((at[i + 1] - v) * j) / n); });
  };
  const us = cut(x, X, 0), vs = cut(y, Y, 1), made = [];
  for (let i = 0; i + 1 < us.length; i++) for (let j = 0; j + 1 < vs.length; j++)
    if (!inside((us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2, holes)) made.push(s.floor(label, us[i], vs[j], us[i + 1], vs[j + 1], z, m, st, opt));
  made.at = (u, v) => made.find((q) => abs(u - q.p[0]) <= q.props.size[0] / 2 + 0.01 && abs(v - q.p[1]) <= q.props.size[1] / 2 + 0.01) ?? made.reduce((a, b) => (hypot(a.p[0] - u, a.p[1] - v) < hypot(b.p[0] - u, b.p[1] - v) ? a : b));
  return made;
}
/** A flight: a sloped slab that carries people, with treads, nosings and rails on it. */
export function flight(s, label, A, B, w, st, { m = concrete, nose = 'paint#33302e', rails = sides, railing = white, steps = true, name = label, ...opt } = {}) {
  const q = s.ramp(label, A, B, w, steps ? null : m, st, { inside: 1, ...opt }), g = q.global;
  const run2 = hypot(B[0] - A[0], B[1] - A[1]), rise = B[2] - A[2], a = atan2(B[1] - A[1], B[0] - A[0]) - PI / 2, n = max(1, Math.round(abs(rise) / 0.165)), at = (t) => between(A, B, t);
  if (steps) for (let i = 0; i < n; i++) {
    const p = at((i + 0.5) / n), f = g.at(p[0], p[1], A[2] + (rise * (i + 0.5)) / n, a), r = abs(rise) / n, d = run2 / n;
    f.box(0, 0, r / 2 - 0.13 - r / 2, w, d, 0.26 + r, m);
    f.box(0, (rise > 0 ? -1 : 1) * (d / 2 - 0.03), r / 2 + 0.002, w, 0.06, 0.012, nose, 2);
  }
  for (const k of rails) {
    const side = (t, h) => { const p = at(t); return [p[0] + Math.cos(a) * k * (w / 2 - 0.05), p[1] + Math.sin(a) * k * (w / 2 - 0.05), p[2] + h]; };
    g.rod(side(0, 1), side(1, 1), 0.035, steel, 6, 0.035, false);
    for (const h of [0.28, 0.46, 0.64, 0.82]) g.rod(side(0, h), side(1, h), 0.014, railing, 4, 0.014, false);
    const posts = max(2, ceil(run2 / 1.4)); for (let i = 0; i <= posts; i++) g.rod(side(i / posts, 0), side(i / posts, 1), 0.024, railing, 5, 0.024, false);
  }
  s.place(name + ' foot', ...(rise > 0 ? A : B)); s.place(name + ' head', ...(rise > 0 ? B : A));
  return q;
}
/** White horizontal bars under a steel handrail, as on the track and round the lobby. */
export function guard(s, label, A, B, z, st, { support, h = 1.07, m = white, most = 4, inside: ins = 1, ...opt } = {}) {
  const L = hypot(B[0] - A[0], B[1] - A[1]), n = ceil(L / most), out = [];
  for (let i = 0; i < n; i++) {
    const q = s.wall(label, between(A, B, i / n), between(A, B, (i + 1) / n), z, z + h, null, st, { t: 0.1, kind: 'rail', build: 'railing', inside: ins, ...(support && { supports: [].concat(support) }), ...opt }), w = L / n, f = q.foot;
    f.rod([-w / 2, 0, h], [w / 2, 0, h], 0.036, steel, 6, 0.036, false);
    for (const u of [0.15, 0.34, 0.53, 0.72, 0.91]) if (u < h - 0.08) f.rod([-w / 2, 0, u], [w / 2, 0, u], 0.014, m, 3, 0.014, false);
    for (const t of [-0.5, 0]) f.box(t * w + (t ? 0.03 : 0), 0, h / 2, 0.05, 0.05, h, m, 60);
    out.push(q);
  }
  return out;
}
/** A window you can see through: the frame is geometry, the sheet of glass is a pane the client draws, and all of it breaks. */
export function clear(s, q, { nx = 1, ny = 0, frame = 'paint#24292d', rows, arch = false, label = 'glazing', build = 'glass', kind = 'window', tint, inset = 0 } = {}) {
  const [x, z, X, Z] = q.props.opening, w = X - x, h = Z - z;
  const f = s.panel(label, turn([(x + X) / 2, inset, (z + Z) / 2], q.a, q.p), q.a, [w, h, 0.08], kind, build, q.props.storey, { supports: [q], ...(q.props.set && { set: q.props.set }) });
  const top = (u) => (arch ? h / 2 - w / 2 + Math.sqrt(max(0, (w / 2) ** 2 - u * u)) : h / 2);
  for (let i = 0; i <= nx + 1; i++) { const u = (i / (nx + 1) - 0.5) * (w - 0.07), t = i === 0 || i === nx + 1 ? (arch ? h / 2 - w / 2 : h / 2) : top(u); f.box(u, 0, (t - h / 2) / 2, 0.07, 0.11, t + h / 2, frame, 60); }
  for (const v of rows ?? seq(ny + 2).map((i) => i / (ny + 1))) f.box(0, 0, (v - 0.5) * (h - 0.07), w, 0.11, 0.07, frame, 63);
  (s.panes ??= []).push({ panel: f.id, position: s.world(f.p), yaw: +(s.info.yaw + q.a).toFixed(4), w: +w.toFixed(3), h: +h.toFixed(3), ...(arch && { arch: 1 }), ...(tint && { tint }) });
  return f;
}
/** A doorway that is open: frame and transom, with the leaves standing against the reveal. Nothing to bump into. */
export function doorway(q, h, { leaves = 2, m = 'paint#24292d', glassy = true, swing = 1.45, trimM = bronze } = {}) {
  const [x, , X] = q.props.opening, f = q.foot, w = X - x, z = h.z ?? 0, c = (x + X) / 2, t = q.props.size[2] + 0.06;
  for (const k of sides) f.box(c + k * (w / 2 - 0.03), 0, z + h.h / 2, 0.08, t, h.h, trimM, 60);
  f.box(c, 0, z + h.h - 0.03, w, t, 0.08, trimM);
  const each = w / leaves;
  for (const k of leaves === 1 ? [-1] : sides) {
    const p = f.at(c + k * (w / 2 - 0.07), 0, z, k < 0 ? -swing : PI + swing), lw = min(each, 1.05) - 0.05, u = lw / 2;
    if (glassy) {
      for (const v of [0.05, lw - 0.05]) p.box(v, 0, 1.08, 0.1, 0.05, 2.14, m);
      for (const v of [0.13, 1.02, 2.11]) p.box(u, 0, v, lw, 0.05, v === 1.02 ? 0.09 : 0.18, m);
    } else { p.box(u, 0, 1.08, lw, 0.05, 2.14, m); p.box(u, 0.03, 1.5, 0.14, 0.012, 0.62, 'paint#9fb0ae'); }
    for (const v of sides) p.rod([lw - 0.1, v * 0.06, 0.92], [lw - 0.1, v * 0.06, 1.24], 0.014, steel, 5);
  }
}
export { black };
