// Common geometry in the surveyed local frame. A facade's +Y is the street.
// Masks on details omit faces buried against masonry and under the slab.
import { ShapeUtils, Vector2 } from 'three';
import {
  seq,
  sides,
  between,
  PI,
  sin,
  cos,
  hypot,
  abs,
  min,
  max,
  ceil,
  round,
  black,
  steel,
  bone,
  oak,
  bronze,
  wine,
} from '../theatre-center/kit.mjs';
export const buff = 'brickTan#c4a681',
  cream = 'ashlar#e0d1b4',
  stone = 'ashlar#c7b69b',
  cast = 'concrete#c4bfb2',
  white = 'stucco#e5dfcd',
  red = 'brickRed#94513b',
  terra = 'clayTile#ab5039',
  metal = 'seamMetal#b96e5f',
  brass = 'steel#b49b60',
  glass = 'paint#394953',
  slate = 'paint#4c5457',
  roof = 'membrane#989183',
  warm = 'paint#ffebc7!0.09',
  hazard = 'paint#d77334';
export const AREA = (r) =>
  r.reduce((a, [x, y], i) => {
    let [u, v] = r[(i + 1) % r.length];
    return a + x * v - u * y;
  }, 0) / 2;
export const rings = (s, visit) => {
  for (const [j, r] of s.footprints.entries()) {
    const forward = AREA(r) < 0 !== Boolean(j);
    for (const [i, p] of r.entries()) {
      const end = r[(i + 1) % r.length],
        a = forward ? p : end,
        b = forward ? end : p;
      const w = hypot(a[0] - b[0], a[1] - b[1]);
      if (w > 0.01) visit(a, b, w, i, j);
    }
  }
};
export function plate(s, h, m, st, walls, t = 0.23, base = false) {
  const loops = s.footprints.map((r) => r.map(([x, y]) => new Vector2(x, y))),
    pts = s.footprints.flat();
  const triangles = ShapeUtils.triangulateShape(loops[0], loops.slice(1));
  const panels = [];
  for (const tri of triangles) {
    const v = tri.map((i) => pts[i]);
    if (abs(AREA(v)) < 0.001) continue;
    const props = { t, kind: base ? 'floor' : 'roof', under: base ? cast : 'ceilingTile#d5cfc2' };
    if (!base) {
      props.supports = [
        ...new Set(
          v.map(([x, y]) => walls.reduce((q, a) => (hypot(x - q.p[0], y - q.p[1]) < hypot(x - a.p[0], y - a.p[1]) ? q : a))),
        ),
      ];
      props.need = 0.33;
    }
    panels.push(s.poly(base ? 'base' : 'roof', v, h, m, st, props));
    if (!base && triangles.length < 420) s.far.face(m, ...(AREA(v) > 0 ? v : v.reverse()).map((p) => [...p, h]));
  }
  return panels;
}
export function bay(s, A, B, i, n, lo, hi, m, st, opt = {}) {
  return s.wall('bay', between(A, B, i / n), between(A, B, (i + 1) / n), lo, hi, m, st, { back: 'drywall#d5c7ae', ...opt });
}
export function pane(q, w, h, n = 2, m = glass, frame = bronze) {
  q.box(0, 0, 0, w + 0.13, 0.121, h + 0.135, frame, 58);
  q.box(0, 0.077, 0, w, 0.045, h, m, 16);
  for (let j = 1; j < n; j++) q.box((j / n - 0.5) * w, 0.108, 0, 0.046, 0.051, h, frame, 16);
  q.box(0, 0.112, h * 0.128, w, 0.046, 0.048, frame, 16);
}
export function stoneArch(q, r, h, m = stone, d = 0.27, band = 0.26, grid = true) {
  const pt = (i, R, y) => [R * cos((i * PI) / 18), y, h + R * sin((i * PI) / 18)];
  for (let i = 0; i < 18; i++) {
    q.face(m, pt(i, r, d), pt(i + 1, r, d), pt(i + 1, r + band, d), pt(i, r + band, d));
    q.face(m, pt(i, r, 0), pt(i + 1, r, 0), pt(i + 1, r, d), pt(i, r, d));
    q.face(m, pt(i, r + band, d), pt(i + 1, r + band, d), pt(i + 1, r + band, 0), pt(i, r + band, 0));
    if (grid) q.face(glass, [0, 0.022, h], pt(i + 1, r, 0.022), pt(i, r, 0.022));
  }
  for (let t of sides) q.box(t * (r + band / 2), d / 2, h / 2, band, d, h, m, 58);
  if (grid) {
    q.box(0, 0, h / 2, 2 * r, 0.052, h, glass, 16);
    const rows = max(1, round(h / 1.3)),
      n = max(2, round((2 * r) / 1.18));
    for (let j = 0; j <= n; j++) {
      const x = ((2 * j) / n - 1) * r,
        H = h + Math.sqrt(max(0, r * r - x * x));
      q.box(x, 0.072, H / 2, 0.083, 0.13, H, black, 58);
    }
    for (let j = 0; j <= rows; j++) q.box(0, 0.082, (j * h) / rows, 2 * r, 0.135, 0.095, black, 58);
  }
}
export function hip(q, w, d, rise, m = terra, ridge = 0) {
  for (let t of sides) {
    const p = q.at(0, 0, 0, t < 0 ? PI : 0);
    const a = [w / 2, d / 2, 0],
      b = [-w / 2, d / 2, 0],
      c = [-ridge / 2, 0, rise],
      e = [ridge / 2, 0, rise];
    p.face(m, a, b, c, ...(ridge ? [e] : []));
    p.face(m, [w / 2, -d / 2, 0], a, e);
    p.box(0, d / 2, -0.121, w + 0.14, 0.21, 0.28, m, 31);
    p.box(w / 2, 0, -0.121, 0.21, d + 0.14, 0.28, m, 31);
  }
}
export function gable(q, w, d, h, m, top) {
  for (let k of sides) {
    const v = q.at(0, 0, 0, k < 0 ? PI : 0);
    v.face(m, [w / 2, d / 2, 0], [-w / 2, d / 2, 0], [0, d / 2, h]);
    v.face(top, [w / 2, -d / 2, 0], [w / 2, d / 2, 0], [0, d / 2, h], [0, -d / 2, h]);
    for (let t of sides) v.rod([(t * w) / 2, d / 2 + 0.05, 0], [0, d / 2 + 0.05, h], 0.119, cream, 4, 0.119, false);
  }
}
export function doorPair(q, w = 2.54, m = glass) {
  q.box(0, 0, 1.39, w + 0.23, 0.18, 2.78, black, 58);
  for (let t of sides) {
    const a = q.at(w * t * 0.25, 0.11);
    a.box(0, 0, 1.36, w * 0.49 - 0.03, 0.06, 2.58, m, 16);
    a.box(0, 0.04, 1.03, w * 0.47, 0.069, 0.09, steel);
    a.box(-t * w * 0.19, 0.084, 1.14, 0.039, 0.08, 0.61, steel);
    a.box(0, 0.089, 0.17, w * 0.47, 0.04, 0.21, bronze);
  }
}
export function stair(q, width, run, rise) {
  if (rise < 0.15) return;
  const n = max(2, ceil(rise / 0.166));
  run = max(run, rise * 1.4);
  for (let i = 0; i < n; i++)
    q.box(
      0,
      ((i + 0.5) * run) / n,
      -((i / n) * rise + rise + 0.34) / 2,
      width,
      run / n + 0.002,
      rise + 0.34 - (i / n) * rise,
      cast,
      18,
    );
  for (let k of sides) {
    const x = k * (width / 2 - 0.19);
    q.rod([x, 0, 1.01], [x, run, 1.01 - rise], 0.046, black, 6, 0.046, false);
    for (let j of seq(4)) q.box(x, (run * j) / 3, 0.47 - (rise * j) / 3, 0.052, 0.062, 1.14, black);
  }
}
export function letters(q, sign, y, h, w, m = bronze) {
  if (sign) q.text(sign, 0, y, h, min(w, sign.length * 0.415), min(0.56, w / (sign.length * 0.64)), m);
}
export function vents(q, w = 3, d = 2, h = 1.41) {
  q.box(0, 0, h / 2, w, d, h, 'corrugated#bcb9ac');
  for (let t of sides) {
    const a = q.at(0, 0, 0, t > 0 ? 0 : PI);
    a.box(0, d / 2 + 0.014, h * 0.52, w * 0.84, 0.04, h * 0.59, slate, 16);
    for (let i = 0; i < 5; i++) a.box(0, d / 2 + 0.072, h * (0.3 + 0.111 * i), w * 0.87, 0.142, 0.034, steel, 18);
  }
}
export function lobby(q, w, h, type, seed = 0) {
  // Clear central lites, reflective head and kick panes, genuine furniture behind the mullions.
  const shop = ['market', 'shop', 'library'].includes(type),
    pool = type === 'rec';
  const D = pool ? 9 : shop ? 5.8 : 4.65;
  const floor = pool ? 'tileFloor#a4bebc' : shop ? 'tileFloor#dcd3bf' : 'tileFloor#c8b69e';
  q.box(0, -D * 0.5, 0.007, w, D, 0.05, floor, 2);
  q.box(0, -D * 0.5, h - 0.12, w, D, 0.16, 'ceilingTile#e1d7bf', 1);
  q.box(0, -D, h / 2, w, 0.15, h, shop ? 'paint#e1c899!0.01' : 'paint#ccbca1!0.01', 16);
  for (let t of sides) q.box(w * 0.49 * t, -D / 2, h / 2, 0.115, D, h, stone, 40);
  for (let i = 0; i < 3; i++) q.box((i - 1) * w * 0.28, -D * 0.49, h - 0.26, w * 0.16, 1.28, 0.09, warm);
  if (pool) {
    q.box(0, -5, 0.065, w - 0.57, 6.31, 0.011, 'paint#3c9cad!0.05', 2);
    for (let i of seq(5)) q.box(w * 0.18 * (i - 2), -5, 0.078, 0.068, 6.2, 0.02, i % 2 ? white : wine);
    for (let i of seq(13)) {
      const x = ((i - 6) * w) / 14;
      q.face(i % 2 ? bone : wine, [x + 0.12, -3, 3.4], [x - 0.12, -3, 3.4], [x, -3, 3.08]);
    }
  } else if (shop) {
    for (const x of [-0.27, 0.27]) {
      const p = q.at(x * w, -2.92, 0);
      p.box(0, 0, 1.07, w * 0.39, 0.4, 2.14, bronze);
      for (let k = 0; k < 4; k++) {
        p.box(0, 0.11, k * 0.44 + 0.28, w * 0.412, 0.65, 0.06, oak);
        for (let j = 0; j < 8; j++)
          p.box(
            (j - 3.5) * w * 0.044,
            0.31,
            k * 0.44 + 0.482,
            w * 0.039,
            0.15,
            0.23 + 0.068 * (j % 3),
            [red, slate, bone, 'paint#d4a432', wine][(j + k + seed) % 5],
            16,
          );
      }
    }
  } else {
    const cafe = type === 'cafe';
    for (let i of [-1, 1]) {
      const d = q.at(w * 0.242 * i, -2.34);
      if (cafe) {
        d.rod([0, 0, 0.73], [0, 0, 0.81], 0.62, oak, 10);
        d.box(0, 0, 0.38, 0.11, 0.11, 0.76, black);
      } else {
        d.box(0, 0, 0.71, w * 0.36, 0.71, 0.084, oak);
        d.box(0.08, 0, 0.99, 0.52, 0.089, 0.36, black);
        d.box(0.08, 0, 0.85, 0.093, 0.093, 0.25, black);
      }
      for (let k of sides) {
        d.box(k * 0.48, 0, 0.35, 0.057, 0.51, 0.71, bronze);
        d.chair(0, k * 0.78, 0, k < 0 ? PI : 0, cafe ? wine : slate);
      }
      d.rod([0, 0, h - 1.12], [0, 0, h], 0.021, black, 4);
      d.rod([0, 0, h - 1.33], [0, 0, h - 1.08], 0.29, warm, 8, 0.136);
    }
  }
}
export function far(s, a, b, h, m) {
  s.far.face(m, [...b, 0], [...a, 0], [...a, h], [...b, h]);
}
