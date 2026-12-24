// Outside walls, measured off the architect's street photograph (tower 8.9 m wide on the survey) and the 2017 lidar.
import { seq, sides, between, PI, sin, cos, hypot, atan2, min, max, abs, ceil, turn, steel, black } from '../theatre-center/kit.mjs';
import { tan, band, stoneBase, cream, trim, khaki, wallPaint, white } from './build-kit.mjs';
import { rear } from './rear.mjs';
import { NAMES } from '../../../../content/names.ts';
const dark = 'paint#24292d', pale = 'ashlar#e3d3b4', brown = 'brickRed#59382f', shade = 'brickTan#ab9474';

/** Round arch with ring and reveal, on the outdoor face of a panel. z is the springing line, in foot space. */
function arch(f, x, z, r, y, width, depth, m) {
  const n = 18, pt = (i, R, v) => [x + R * cos((i * PI) / n), v, z + R * sin((i * PI) / n)];
  for (let i = 0; i < n; i++) {
    f.face(m, pt(i, r, y), pt(i + 1, r, y), pt(i + 1, r + width, y), pt(i, r + width, y));
    f.face(m, pt(i, r, y - depth), pt(i + 1, r, y - depth), pt(i + 1, r, y), pt(i, r, y));
    f.face(m, pt(i, r + width, y), pt(i + 1, r + width, y), pt(i + 1, r + width, y - depth), pt(i, r + width, y - depth));
  }
}
/** Masonry left over between a round head and the square opening it sits in. */
function spandrel(f, x, z, r, top, y0, y1, m, back) {
  const n = 14;
  for (let i = 0; i < n; i++) {
    const a = (i * PI) / n, b = ((i + 1) * PI) / n, p = [x + r * cos(a), z + r * sin(a)], q = [x + r * cos(b), z + r * sin(b)];
    f.face(m, [p[0], y1, p[1]], [p[0], y1, top], [q[0], y1, top], [q[0], y1, q[1]]);
    f.face(back, [q[0], y0, q[1]], [q[0], y0, top], [p[0], y0, top], [p[0], y0, p[1]]);
    f.face(back, [p[0], y0, p[1]], [p[0], y1, p[1]], [q[0], y1, q[1]], [q[0], y0, q[1]]);
  }
}
/** Mullions of the big arched windows: a small arch and spokes inside the round head. */
function fan(g, r, z, m = dark) {
  const pt = (a, R) => [R * cos(a), 0, z + R * sin(a)];
  for (let i = 0; i < 16; i++) g.rod(pt((i * PI) / 16, r - 0.05), pt(((i + 1) * PI) / 16, r - 0.05), 0.055, m, 4, 0.055, false);
  for (let i = 0; i < 10; i++) g.rod(pt((i * PI) / 10, r * 0.5), pt(((i + 1) * PI) / 10, r * 0.5), 0.045, m, 4, 0.045, false);
  for (const a of [PI / 4, PI / 2, (3 * PI) / 4]) g.rod(pt(a, a === PI / 2 ? 0 : r * 0.5), pt(a, r), 0.045, m, 4, 0.045, false);
}

export function front({ s, ring, run, clear, doorway, walls, F, W, U, B, post }) {
  const out = {};
  // ---- the 1995 building: ten bays of tan brick over an arcade, two bands of windows to one storey
  const x0 = 2.73, bay = 69.15 / 10, y = 38.41;
  for (let i = 0; i < 10; i++) {
    const a = [x0 + i * bay, y], b = [x0 + (i + 1) * bay, y], wide = i === 0 || i === 4, blank = i === 0;
    const low = s.wall('arcade', a, b, -0.9, 3.96, tan, 0, { build: 'brick', t: 0.6, hole: wide ? [-2.75, 1, 2.75, i === 4 ? 4.2 : 3.45] : null, back: tan });
    if (!wide) { // two openings with a pier between them: the panel carries the left one, a pier panel makes the pair
      low.channels && Object.keys(low.channels).forEach((k) => delete low.channels[k]);
      const w = bay, h = 4.86, q = low;
      const rect = (u, v, U1, V) => q.box((u + U1) / 2, 0, (v + V - h) / 2, U1 - u, 0.6, V - v, tan);
      rect(-w / 2, 0, -2.75, h); rect(2.75, 0, w / 2, h); rect(-2.75, 0, 2.75, 1); rect(-2.75, 3.45, 2.75, h);
      q.props.opening = [-2.75, 1 - h / 2, 2.75, 3.45 - h / 2];
      const pier = s.wall('arcade pier', [x0 + (i + 0.5) * bay - 0.55, y], [x0 + (i + 0.5) * bay + 0.55, y], 0.1, 2.55, tan, 0, { build: 'brick', t: 0.6, kind: 'column' });
      pier.foot.box(0, 0, 0.24, 1.2, 0.7, 0.48, stoneBase);
    }
    const f = low.foot;
    for (const k of sides) f.box(k * 3.1, 0.36, 2.43, 0.7, 0.24, 4.86, tan, 60), f.box(k * 3.1, 0.38, 0.92, 0.78, 0.32, 1, stoneBase);
    f.box(0, 0.05, 4.8, bay, 0.7, 0.1, trim);
    const holes = blank || i === 5 ? [] : [{ at: bay / 2, w: 5, z: 1.15, h: 1.4, edge: 0.96, fill: (q) => clear(s, q, { nx: 2, inset: -0.06 }) }];
    const mid = run(s, 'track wall', a, b, 3.96, 7.9, tan, 1, { most: 7, build: 'brick', t: 0.42, back: khaki, holes })[0];
    const up = run(s, 'track wall', a, b, 7.9, 12.3, tan, 2, { most: 7, build: 'brick', t: 0.42, back: wallPaint, holes: holes.map((h) => ({ ...h, z: 0.6, h: 1.35 })) })[0];
    for (const q of [mid, up]) for (const k of sides) q.foot.box(k * 3.1, 0.38, q === mid ? 1.97 : 1.88, 0.7, 0.36, q === mid ? 3.94 : 3.76, tan, 60);
    for (const q of [mid, up]) q.foot.box(-bay / 2, -0.33, q === mid ? 1.97 : 1.85, 0.8, 0.25, q === mid ? 3.94 : 3.7, khaki, 62); // pilasters along the track, as in the photograph
    for (const [q, zs] of [[mid, [0.1, 0.34, 3.3, 3.54]], [up, []]]) for (const z of zs) q.foot.box(0, 0.22, z, 5.5, 0.035, 0.15, brown, 58);
    up.foot.box(0, 0.35, 3.42, bay, 0.62, 0.66, tan); up.foot.box(0, 0.42, 3.92, bay, 0.86, 0.36, trim); up.foot.box(0, 0.5, 4.2, bay, 1.04, 0.2, trim); up.foot.box(0, 0.2, 4.34, bay, 0.7, 0.12, 'seamMetal#d8d1bf');
    walls.old.push(up); walls.old.push(mid);
  }
  // The wall behind the arcade. Doors in the first bay, the big court gate in the fifth.
  s.gates.court = []; s.gates.front = []; s.gates.east = [];
  const inner = run(s, 'court wall', [2.7, 34.75], [71.9, 34.75], F - 0.6, U - 0.25, 'brickTan#5c4a35', 0, { build: 'brick', t: 0.5, back: 'block#d8caa9', most: 3.9, holes: [
    { at: 3.4, w: 3.6, z: 0.6, h: 2.5, label: 'arcade doors', fill: (q, h) => doorway(q, h) },
    { at: 31.15, w: 4.8, z: 0.6, h: 3.1, edge: 0.4, label: 'court gate frame' }, { at: 63.8, w: 1.1, z: 0.6, h: 2.3, label: 'arcade exit', fill: (q, h) => doorway(q, h, { leaves: 1, glassy: false }) },
    ...[14, 21, 49].map((at) => ({ at, w: 3.2, z: 1.5, h: 1.5, fill: (q) => clear(s, q, { nx: 2 }) }))] });
  const gate = inner.find((q) => q.name.startsWith('court gate frame'));
  for (const k of [-1.2, 1.2]) { // two steel leaves that a stampede takes with it
    const c = turn([gate.gap.at - gate.along + k, 0], gate.a, gate.p), g = s.panel('court gate', [c[0], c[1], F + 1.55], gate.a, [2.36, 3.06, 0.09], 'door', 'metalDoor', 0, { supports: [gate], health: 260 });
    g.box(0, 0, 0, 2.34, 0.07, 3.04, 'paint#6b2b36'); for (const v of [-1.1, 0, 1.1]) g.box(0, 0.045, v, 2.2, 0.03, 0.12, 'paint#55202b'); for (const v of sides) g.box(-k * 0.82, v * 0.08, -0.4, 0.05, 0.09, 1.1, steel);
    s.gates.court.push(g);
  }
  // ---- the cream block with the entrance arch
  const xa = -4.6, xb = 2.73, dx = (xa + xb) / 2;
  const low = s.wall('entrance', [xa, 38.62], [xb, 38.62], -0.9, 10.6, pale, 0, { build: 'limestone', t: 0.7, back: cream, hole: [-2.1, 1.1, 2.1, 9.7] }), e = low.foot;
  spandrel(e, 0, 7.6, 2.1, 9.72, -0.35, 0.35, pale, cream); arch(e, 0, 7.6, 2.1, 0.36, 0.5, 0.1, trim);
  for (const k of sides) e.box(k * 2.35, 0.34, 4.35, 0.5, 0.05, 6.5, trim, 60);
  for (const z of seq(9).map((i) => 1.8 + i * 0.98)) for (const k of sides) e.box(k * 2.98, 0.353, z, 1.2, 0.006, 0.018, 'ashlar#bba883', 8);
  e.box(0, 0.1, 3.72, 4.2, 0.72, 0.34, trim); e.box(0, 0.36, 0.5, 7.33, 0.12, 1.1, stoneBase, 58);
  for (const k of sides) { const l = e.at(k * 2.86, 0.44); l.box(0, 0, 4.4, 0.16, 0.16, 1.5, 'paint#f7ecd0!0.35'); for (const z of [3.62, 5.18]) l.box(0, 0, z, 0.2, 0.2, 0.08, steel); }
  walls.old.push(low);
  const pane = s.panel('entrance window', [dx, 38.62, (3 + 8.8) / 2], 0, [4.2, 5.8, 0.09], 'window', 'glass', 0, { supports: [low] });
  for (const k of [-0.5, -0.25, 0, 0.25, 0.5]) pane.box(k * 4.12, 0, -1.05, 0.075, 0.12, 3.7, dark, 60);
  for (const z of [-2.86, -1.62, -0.38, 0.8]) pane.box(0, 0, z, 4.2, 0.12, 0.075, dark);
  fan(pane, 2.1, 0.8); s.gates.front.push(pane);
  s.panes.push({ panel: pane.id, position: s.world(pane.p), yaw: +s.info.yaw.toFixed(4), w: 4.2, h: 5.8, arch: 1, art: 'entrance' });
  for (const k of [-1, 1]) { // outer leaves are shut, the middle pair stands open
    const d = s.panel('entrance door', [dx + k * 1.56, 38.62, 0.2 + 1.2], 0, [1.02, 2.4, 0.07], 'door', 'glass', 0, { supports: [low] });
    for (const u of [-0.47, 0.47]) d.box(u, 0, 0, 0.09, 0.07, 2.4, dark, 60); for (const z of [-1.1, -0.1, 1.14]) d.box(0, 0, z, 1.02, 0.07, z === -1.1 ? 0.2 : 0.09, dark);
    s.panes.push({ panel: d.id, position: s.world(d.p), yaw: +s.info.yaw.toFixed(4), w: 1, h: 2.4 }); s.gates.front.push(d);
    const l = e.at(k * 1.04, -0.05, 1.1, k < 0 ? -1.4 : PI + 1.4); for (const u of [0.05, 0.93]) l.box(u, 0, 1.2, 0.09, 0.06, 2.4, dark); for (const z of [0.1, 1.05, 2.34]) l.box(0.49, 0, z, 0.98, 0.06, 0.12, dark);
  }
  const attic = run(s, 'entrance attic', [xa, 38.62], [xb, 38.62], 10.6, 15.05, cream, 2, { most: 8, build: 'studStucco', t: 0.6, holes: [{ at: 4.1, w: 1.25, z: 2.4, h: 1.3, edge: 3, fill: (q) => clear(s, q, { nx: 0 }) }] });
  for (const q of attic) { const f = q.foot, w = q.width; f.box(0, 0.38, 1.25, w, 0.4, 0.5, trim); f.box(0, 0.44, 1.56, w, 0.56, 0.14, trim); f.box(0, 0.4, 4.24, w, 0.5, 0.34, trim); }
  const a0 = attic[0].foot; for (const [k, u] of [[2.7, 0], [-0.75, 0]]) a0.box(k, 0.42 + u, 2.9, 0.36, 0.28, 2.4, trim);
  walls.front.push(...attic);
  // ---- the tower
  const cx = -9.52, hw = 4.44, ty0 = 36.4, ty1 = 45;
  const tow = (label, A, B2, lo, hi, m, st, opt = {}) => s.wall(label, A, B2, lo, hi, m, st, { build: 'brick', t: 0.7, back: cream, ...opt });
  const stage = [];
  const face = (A, B2, open) => { // two sides and the front share one design
    const w = hypot(B2[0] - A[0], B2[1] - A[1]);
    const base = tow('tower base', A, B2, -1.4, 3.5, pale, 0, { build: 'limestone' });
    base.foot.box(0, 0.4, 4.78, w + 0.2, 0.2, 0.24, trim); for (const z of [1.9, 2.7, 3.5, 4.3]) base.foot.box(0, 0.353, z, w, 0.006, 0.018, 'ashlar#bba883', 8);
    const shaft = tow('tower shaft', A, B2, 3.5, 18.4, tan, 1, { hole: open ? [-2.25, 0.05, 2.25, 13.15] : null }), f = shaft.foot;
    if (open) {
      spandrel(f, 0, 10.9, 2.25, 13.17, -0.35, 0.35, tan, cream); arch(f, 0, 10.9, 2.25, 0.4, 0.34, 0.12, trim);
      for (const k of sides) f.box(k * 2.42, 0.36, 5.5, 0.34, 0.12, 10.9, trim, 60); f.box(0, 0.1, 8.4, 4.9, 0.8, 0.44, trim); f.box(0, 0.4, 0.03, 5.2, 0.3, 0.16, trim);
      for (const [z, h, rows, round] of [[3.58, 8.1, 3, 0], [12.1, 4.55, 0, 1]]) {
        const g = s.panel('tower window', turn([0, 0, z + h / 2 - 10.95], shaft.a, [...shaft.p.slice(0, 2), 10.95]), shaft.a, [4.5, h, 0.09], 'window', 'glass', 1, { supports: [shaft] }), H = round ? h / 2 - 2.25 : h / 2;
        for (const k of [-0.5, -0.25, 0, 0.25, 0.5]) g.box(k * 4.42, 0, (H - h / 2) / 2, 0.085, 0.13, H + h / 2, dark, 60);
        for (const v of round ? [-h / 2 + 0.04, H] : seq(rows + 2).map((i) => -h / 2 + 0.04 + ((h - 0.08) * i) / (rows + 1))) g.box(0, 0, v, 4.5, 0.13, 0.085, dark);
        if (round) fan(g, 2.25, H);
        s.panes.push({ panel: g.id, position: s.world(g.p), yaw: +(s.info.yaw + shaft.a).toFixed(4), w: 4.5, h, ...(round && { arch: 1 }) });
      }
    }
    for (const k of sides) f.box(k * (w / 2 - 1.05), 0.5, 7.45, 2.1, 0.34, 14.9, tan, 60);
    f.box(0, 0.42, 14.98, w + 0.3, 1.2, 0.3, trim); f.box(0, 0.42, 14.62, w + 0.1, 0.9, 0.34, trim); for (const k of sides) f.box(k * (w / 2 - 1.05), 0.52, 14.8, 2.34, 0.66, 0.66, trim);
    stage.push(shaft); return shaft;
  };
  face([cx - hw, ty1], [cx + hw, ty1], 1); face([cx + hw, ty1], [cx + hw, 38.97], 0); face([cx - hw, 38.97], [cx - hw, ty1], 0);
  // From the roofs up the tower is free on all four sides.
  const back = tow('tower back', [cx + hw, ty0], [cx - hw, ty0], 15.2, 18.4, tan, 2, { supports: stage }); stage.push(back);
  for (const k of sides) stage.push(tow('tower cheek', k > 0 ? [cx + hw, 39] : [cx - hw, ty0], k > 0 ? [cx + hw, ty0] : [cx - hw, 39], 15.2, 18.4, tan, 2, { supports: stage.slice(0, 3) }));
  const lid = s.floor('tower deck', cx - hw, ty0, cx + hw, ty1, 18.6, 'membrane#989183', 2, { kind: 'roof', supports: stage, under: cream });
  const hx = 3.5, by0 = 37.4, by1 = 44.1, belfry = [];
  for (const [A, B2] of [[[cx - hx, by1], [cx + hx, by1]], [[cx + hx, by1], [cx + hx, by0]], [[cx + hx, by0], [cx - hx, by0]], [[cx - hx, by0], [cx - hx, by1]]]) {
    const w = hypot(B2[0] - A[0], B2[1] - A[1]), q = tow('belfry', A, B2, 18.6, 24.2, tan, 3, { t: 0.4, supports: [lid], hole: [-1.25, 0.6, 1.25, 4.5] }), f = q.foot;
    spandrel(f, 0, 3.25, 1.25, 4.52, -0.2, 0.2, tan, cream); arch(f, 0, 3.25, 1.25, 0.28, 0.3, 0.12, trim); for (const k of sides) f.box(k * 1.4, 0.24, 1.92, 0.3, 0.12, 2.66, trim, 60); f.box(0, 0.26, 0.54, 3.1, 0.24, 0.14, trim);
    const g = s.panel('belfry window', turn([0, 0, 2.55 - 2.8], q.a, q.p), q.a, [2.5, 3.9, 0.08], 'window', 'glass', 3, { supports: [q] }); for (const k of [-0.5, -0.167, 0.167, 0.5]) g.box(k * 2.44, 0, -0.62, 0.06, 0.1, 2.65, dark, 60); for (const v of [-1.92, -0.62, 0.7]) g.box(0, 0, v, 2.5, 0.1, 0.06, dark); fan(g, 1.25, 0.7);
    s.panes.push({ panel: g.id, position: s.world(g.p), yaw: +(s.info.yaw + q.a).toFixed(4), w: 2.5, h: 3.9, arch: 1 });
    for (const k of sides) f.box(k * (w / 2 - 0.55), 0.38, 1.24, 1.3, 0.4, 2.1, tan, 58), f.box(k * (w / 2 - 0.55), 0.4, 2.4, 1.44, 0.56, 0.3, trim);
    f.box(0, 0.3, 5.1, w + 0.4, 0.5, 0.34, trim); f.box(0, 0.42, 5.42, w + 0.9, 0.8, 0.32, trim); belfry.push(q);
  }
  const cap = s.floor('tower roof', cx - 4.3, by0 - 0.8, cx + 4.3, by1 + 0.8, 24.42, 'clayTile#b5603c', 4, { kind: 'roof', build: 'trussTile', supports: belfry }), t = cap.top, X = 4.4, Y = (by1 - by0) / 2 + 0.9;
  for (const [p, q] of [[[X, Y], [-X, Y]], [[-X, Y], [-X, -Y]], [[-X, -Y], [X, -Y]], [[X, -Y], [X, Y]]]) { t.face('clayTile#b5603c', [...p, 0], [...q, 0], [0, 0, 1.35]); t.rod([...p, 0], [0, 0, 1.35], 0.11, 'clayTile#a85636', 5, 0.11, false); }
  // ---- the new gym over the weight floor, towards the street and the fields
  const gx0 = -53.86, gx1 = -13.96, pitch = (gx1 - gx0) / 6;
  const gymSide = (A, C, n, opt = {}) => {
    const L = hypot(C[0] - A[0], C[1] - A[1]), p = L / n, doorBay = opt.door ?? -1;
    for (let i = 0; i < n; i++) {
      const a = between(A, C, i / n), c = between(A, C, (i + 1) / n), lo = opt.lo ?? -1.5;
      const base = opt.plain ? [] : i === doorBay ? [{ at: p / 2, w: 2.2, z: -0.05 - lo, h: 2.6, edge: 0.5, label: 'fields door', fill: (q, h) => doorway(q, h) }] : [0.26, 0.74].map((k) => ({ at: p * k, w: 2, z: 0.35 - lo, h: 2.35, edge: 0.5, fill: (q) => clear(s, q, { nx: 1, ny: 0 }) }));
      const g = run(s, 'gym base', a, c, lo, 3.96, tan, 0, { build: 'brick', t: 0.5, back: wallPaint, holes: base, most: 4 });
      for (const q of g) { q.foot.box(0, 0.28, (0.35 - lo) / 2, q.width, 0.12, 0.35 - lo + 0.1, stoneBase, 58); q.foot.box(0, 0.3, 3.2 - lo, q.width, 0.22, 0.3, trim); }
      const m = run(s, 'gym wall', a, c, 3.96, 11.7, tan, 1, { most: 7, build: 'brick', t: 0.5, back: 'block#e6dfcb' })[0], f = m.foot;
      for (const k of sides) f.box(k * (p / 2 - 0.68), 0.38, 3.87, 1.36, 0.28, 7.74, tan, 60);
      f.box(0, 0.38, 7.24, p, 0.28, 1, tan); arch(f, 0, 3.7, 2.1, 0.262, 0.1, 0.03, shade); for (const k of sides) f.box(k * 2.15, 0.258, 1.85, 0.1, 0.02, 3.7, shade, 60);
      const h = run(s, 'gym clerestory', a, c, 11.7, 15.05, cream, 2, { most: 7, build: 'studStucco', t: 0.4, holes: [], back: wallPaint });
      void h;
      walls[opt.list].push(m, ...h);
      h[0].foot.box(0, 0.36, 0.2, p, 0.42, 0.4, trim); h[0].foot.box(0, 0.42, 0.46, p, 0.56, 0.14, trim); h[0].foot.box(0, 0.36, 3.16, p, 0.4, 0.34, trim); for (const k of sides) h[0].foot.box(k * (p / 2 - 0.16), 0.32, 1.9, 0.32, 0.24, 2.6, trim, 60);
      // Three square windows to a bay, cut as one long opening with two mullions of wall colour.
      const q = h[0], H = 3.35, wv = p / 2 - 0.55; Object.keys(q.channels).forEach((k) => { if (k === cream || k === wallPaint) delete q.channels[k]; });
      const rect = (u, v, U1, V) => q.box((u + U1) / 2, 0, (v + V - H) / 2, U1 - u, 0.4, V - v, [cream, cream, wallPaint, cream, cream, cream]);
      rect(-p / 2, 0, p / 2, 1.1); rect(-p / 2, 2.4, p / 2, H); rect(-p / 2, 1.1, -wv, 2.4); rect(wv, 1.1, p / 2, 2.4); q.props.opening = [-wv, 1.1 - H / 2, wv, 2.4 - H / 2];
      const g3 = clear(s, q, { nx: 2, label: 'clerestory' }); for (const k of sides) g3.box(k * wv / 3, 0, 0, 0.62, 0.36, 1.3, cream, 60);
    }
  };
  gymSide([gx0, 38.64], [gx1, 38.64], 6, { list: 'front' });
  gymSide([gx0, 5.38], [gx0, 38.64], 5, { list: 'front', door: 2 });
  gymSide([-53.96, -33.93], [-53.96, -0.98], 5, { list: 'back', lo: -1.9, plain: 1 });
  rear({ s, ring, run, clear, doorway, walls, F, W, U, B });
  return out;
}
