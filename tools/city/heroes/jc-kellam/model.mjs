import { NAMES } from '../../../../content/names.ts';
import { workstation, office, windowDetails } from './offices.mjs';
import {
  Site,
  seq,
  sides,
  turn,
  between,
  PI,
  sin,
  cos,
  hypot,
  atan2,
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
  light,
  wine,
  tile,
} from '../theatre-center/kit.mjs';
const s = new Site('jc-kellam'),
  cx = -3,
  cy = -1.8;
const tan = 'concrete#bea880@0.43',
  stucco = 'stucco#b69f79',
  white = 'drywall#e8e5de',
  brick = 'brickRed#8d5141',
  red = 'seamMetal#bf877a',
  dark = 'paint#37383c';
const rug = 'carpet#beb9b2',
  slats = 'lumber#44363a',
  inner = { inside: 1 };
const levels = [1.02, 4.96, 8.27, 11.93, 15.59, 19.25, 22.91, 26.57, 30.23, 33.89, 37.55, 42.11];
const at = (x, y, h) => [cx + x, cy + y, h],
  place = (n, x, y, z) => s.place(n, ...at(x, y, z));
const stage = levels[10],
  rooftop = levels[11];
const podium = s.info.footprints[0],
  piers = [];
const exterior = s.floor('entry stairs', -6.95, 29.1, 0.35, 30.9, levels[0], 'concrete#ccc7be', 0, { t: 1.28 });
const step = s.ramp('forecourt', [-3.3, 33.7, -0.14], [-3.3, 30.9, 1.02], 7.3, 'concrete#c9c6b9', 0, { t: 0.46 });
const entry = exterior.global.at(-3.3, 29.12);
for (let i = 0; i < 7; i++) entry.box(0, 2 + i * 0.4, 0.93 - i * 0.165, 7.32, 0.4, 0.18, 'concrete#dbd3c5');
for (let t of [-1, 0, 1]) {
  const x = t * 3.59;
  entry.rod([x, 1.83, 1.93], [x, 4.58, 0.8], 0.043, black);
  for (let j = 0; j < 4; j++) entry.box(x, 1.84 + j * 0.91, 1.45 - j * 0.37, 0.067, 0.067, 0.95, black);
}
entry.box(0, 2.41, 7.83, 20.82, 5.02, 0.29, bronze);
for (let i = 0; i < 55; i++) entry.box(-10.25 + i * 0.38, 2.4, 7.65, 0.33, 4.85, 0.14, 'lumber#765039');
for (let k of sides) {
  for (let x of [3.95, 9.85]) entry.box(k * x, 4.77, 3.89, 0.23, 0.23, 7.8, bronze);
  entry.box(k * 7.1, 2.36, 0.61, 6.78, 4.78, 2.97, brick);
  entry.box(k * 7.1, 2.36, 2.12, 6.93, 4.93, 0.13, 'concrete#d9cdbc');
  const q = entry.at(k * 6.27, 4.11, 2.16);
  q.rod([0, 0, 0], [0, 0, 3.9], 0.11, black, 8, 0.06);
  q.rod([0, 0, 3.9], [0, 0, 4.39], 0.16, light, 6, 0.24);
  q.rod([0, 0, 4.39], [0, 0, 4.79], 0.29, black, 6, 0.02);
  for (let i of seq(21)) {
    const r = q.at(s.random() * 4 - 2, -1 - s.random() * 2.6);
    r.rod([0, 0, 0], [s.random() * 0.37, 0.07, 0.27 + s.random() * 0.52], 0.08, 'paint#687552', 6, 0.14);
  }
}
const sign = entry.at(6, 4.84, 1.12);
sign.box(0, 0, 0, 4.55, 0.22, 1.83, 'ashlar#d3c8b5');
sign.text(NAMES['TEXAS STATE'].replace(' ', '   '), 0, 0.116, 0.34, 3.97, 0.36, bronze, true);
sign.text('UNIVERSITY', 0, 0.116, -0.35, 3.08, 0.31, bronze, true);
for (let i of seq(5)) {
  const p = (j) => [sin((j * PI) / 5) * (j % 2 ? 0.12 : 0.36), 0.12, 0.35 + cos((j * PI) / 5) * (j % 2 ? 0.12 : 0.36)];
  sign.face(bronze, [0, 0.12, 0.35], p(i * 2), p(i * 2 + 1));
  sign.face(bronze, [0, 0.12, 0.35], p(i * 2 + 1), p(i * 2 + 2));
}
entry.at(-11, 3, 0.1).sign('J.C. Kellam/Administration/Building');
for (const i of seq(podium.length)) {
  const a = podium[(i + 1) % podium.length],
    b = podium[i],
    L = hypot(a[0] - b[0], a[1] - b[1]),
    n = round(L / 4.35);
  for (let j = 0; j < n; j++) {
    const A = between(a, b, j / n),
      B = between(a, b, (j + 1) / n),
      main = i === 14 && j === 2,
      side = i === 1 && (j === 3 || j === 7),
      door = main || side;
    const base = s.wall('podium footing', A, B, -1.32, 1.02, brick, 0, { build: 'brick', t: 0.55 });
    const w = min(1.46, (L / n) * 0.34);
    const q = s.wall('arcade', A, B, 1.02, 8.21, stucco, 0, { t: 0.48, back: white, hole: [-w, 0, w, 6.23], supports: [base] });
    piers.push(q);
    const f = q.foot;
    if (!door) s.glass(q, bronze, 'glass#52626a', 2, 2);
    else {
      for (let k of sides) {
        const leaf = f.at(k * (w - 0.09), -0.69, 0, PI / 2);
        leaf.box(0, 0, 1.36, 1.34, 0.12, 2.72, 'lumber#77432e');
        for (let h of [0.69, 2.04]) leaf.box(0, -0.08, h, 1.1, 0.063, 1.12, 'lumber#9b6b48');
        leaf.box(-0.42, -0.16, 1.34, 0.067, 0.08, 0.51, steel);
        f.box((w * k) / 3, 0.01, 4.42, 0.07, 0.14, 3.39, bronze);
      }
      f.box(0, 0.03, 4.49, w * 2, 0.035, 3.51, 'paint#44505a');
      f.box(0, 0.08, 2.74, w * 2, 0.24, 0.16, bronze);
    }
    // Tapered jambs and arched spandrels on both sides of the wall.
    for (const t of sides) {
      for (const k of sides) {
        let pt = (v) => [k * (w - 0.29) * cos((v * PI) / 20), t * 0.259, 6.23 - (w - 0.29) * (1 - sin((v * PI) / 20))];
        const tri = (a, b, c) => f.face(t > 0 ? stucco : white, ...(k * t < 0 ? [a, b, c] : [a, c, b]));
        const corner = [k * w, t * 0.259, 6.24];
        tri([k * w, t * 0.259, 0], corner, pt(0));
        for (let v = 0; v < 10; v++) {
          tri(pt(v), corner, pt(v + 1));
          const u = pt(v),
            b = pt(v + 1),
            shift = ([x, y, z]) => [x * 0.93, y, z - 0.047];
          f.face(bronze, ...(k * t < 0 ? [u, b, shift(b), shift(u)] : [b, u, shift(u), shift(b)]));
        }
        f.rod([k * w, t * 0.259, 0], pt(0), 0.053, bronze, 4, 0.053, false);
      }
    }
    f.box((L / n) * 0.43, 0.29, 3.05, 0.14, 0.14, 0.34, black);
    f.box(0, 0.04, 7.09, L / n, 0.62, 0.16, tan);
  }
}
s.place('Front steps', -3.3, 33.7, -0.14);
s.place('Canopy', -3.3, 30, 1.02);
s.route('Entry', [-4.55, 33.7, -0.14], [-4.55, 30.9, 1.02], [-3.34, 30.4, 1.02], [-3.34, 14, 1.02]);
// Stairs have their own continuous load path, independent of the four failing corners.
const start = s.panels.length,
  cores = [];
for (const k of sides) {
  const x = cx + k * 4.1,
    U = x - 2.18,
    V = x + 2.18;
  let last = [];
  const path = [];
  for (let i = 0; i < 12; i++) {
    const z = levels[i],
      h = levels[i + 1] ?? z + 2.83;
    const spine = s.wall('core spine', [U, -8.18], [V, -8.18], i ? z : -1.25, h, white, i, {
      t: 0.32,
      health: 65535,
      ...(i ? { supports: last } : {}),
      inside: i < 11 ? 1 : 0,
    });
    const bounds = sides.map((t) =>
      s.wall('core cheek', [x + t * 2.18, -8.18], [x + t * 2.18, 0.6], i ? z : -1.25, h, i === 11 ? tan : white, i, {
        t: 0.21,
        health: 65535,
        ...(i ? { supports: last } : {}),
        inside: i < 11 ? 1 : 0,
      }),
    );
    last = [spine, ...bounds];
    const landing = s.floor('core threshold', U, -1.71, V, 0.6, z, tile, i, { ...inner, supports: last });
    const low = at(k * 4.1 - 1.04, 1.36, z),
      up = at(k * 4.1 + 1.04, 1.36, z);
    path.push(low);
    s.place('Core ' + (k < 0 ? 'A' : 'B') + ' landing ' + (i === 11 ? 'roof' : i + 1), x, -0.52, z);
    s.lamp(x, -0.41, z + 2.68, 180, 4.25);
    landing.top.box(0, 0, 2.87, 1.14, 0.24, 0.048, light);
    const num = landing.top.at(1.98, 0, 1.46, PI / 2);
    num.box(0, 0, 0, 0.62, 0.048, 0.62, wine);
    num.text(i === 11 ? 'R' : String(i + 1), 0, 0.029, 0, 0.29, 0.34);
    if (i === 11) {
      s.floor('core hood', U, -8.2, V, 0.6, h, 'membrane#aba08c', 12, { kind: 'roof', supports: last });
      cores.push(bounds);
      break;
    }
    const mid = (z + h) / 2;
    const turn = s.floor('core return', U, -8.18, V, -5.91, mid, tile, i, { ...inner, supports: last });
    for (let d of sides) {
      const A = [x + 1.04 * d, d < 0 ? -1.71 : -5.91, d < 0 ? z : mid],
        B = [A[0], d < 0 ? -5.91 : -1.71, d < 0 ? mid : h];
      const flight = s.ramp('core stair', A, B, 2.09, 'concrete#b4aaa1', i, { ...inner, t: 0.145, supports: last });
      const len = flight.props.size[1];
      for (let j of seq(11)) flight.top.box(0, len * ((j + 0.5) / 11 - 0.5), 0.019, 2.08, 0.048, 0.041, steel);
      flight.top.box(-0.97, 0, 1, 0.05, len, 0.05, bronze);
      for (let j of [-1, 0, 1]) flight.top.box(-0.97, j * len * 0.45, 0.47, 0.044, 0.044, 0.94, bronze);
      path.push(A, B, [B[0], d < 0 ? -7 : -0.49, B[2]]);
    }
  }
  s.route('Core ' + k, ...path.reverse());
}
const protectedIds = seq(s.panels.length - start).map((i) => i + start);
const slabRows = [],
  towerFacades = [];
for (let i = 0; i <= 11; i++) {
  let z = levels[i],
    h = levels[i + 1],
    board = i === 10,
    roof = i === 11;
  const m = roof ? 'membrane#a89989' : board ? rug : i === 6 ? 'concreteWorn#877e70' : i ? 'carpet#706861' : tile;
  const foundations = i === 0 ? piers : i === 1 ? piers : i === 2 ? piers : towerFacades[i - 1];
  const floors = [];
  function pad(x, y, X, Y, top = m, foyer = false) {
    const a = foundations
      .slice()
      .sort((a, b) => hypot(a.p[0] - (x + X) / 2, a.p[1] - (y + Y) / 2) - hypot(b.p[0] - (x + X) / 2, b.p[1] - (y + Y) / 2));
    const q = s.floor(roof ? 'roof slab' : 'floor ' + (i + 1), x, y, X, Y, z, top, i, {
      kind: roof ? 'roof' : 'floor',
      t: i ? 0.24 : 1.05,
      under: board ? white : 'ceilingTile#dbd8cf',
      inside: roof || foyer ? 0 : 1,
      supports: a.slice(0, 4),
      need: 0.25,
    });
    floors.push(q);
    return q;
  }
  const r = 13.55;
  const xs = [-16.55, -12.8, -9.28, -4.92, -1.08, 3.28, 6.8, 10.55],
    ys = [-15.35, -11.6, -8.18, -1.71, 0.6, 4.8, 8, 11.75];
  for (let j = 0; j < 7; j++)
    for (let l = 0; l < 7; l++) {
      if ((l === 2 || l === 4) && (j === 2 || j === 3)) continue;
      if (i > 1 && i < 10 && (l === 0 || l === 6) && (j === 0 || j === 6)) continue;
      pad(xs[l], ys[j], xs[l + 1], ys[j + 1]);
    }
  if (i <= 2) {
    const caps = i === 2,
      mat = caps ? 'gravelRoof#b29f89' : m;
    for (const [x, y, X, Y] of [
      [-25.14, -23.92, -16.55, 20.32],
      [10.55, -23.92, 18.99, 20.32],
      [-16.55, -23.92, 10.55, -15.35],
      [-16.55, 11.75, 10.55, 20.32],
      [-13.9, 20.32, 7.3, 29.1],
      [-14.8, -33.24, 6.27, -23.92],
      [18.99, -12.72, 36.34, 8.69],
    ]) {
      if (i === 1 && Y === 29.1) continue;
      const n = ceil((X - x) / 7),
        l = ceil((Y - y) / 7);
      for (let u of seq(n))
        for (let v of seq(l))
          pad(
            x + ((X - x) * u) / n,
            y + ((Y - y) * v) / l,
            x + ((X - x) * (u + 1)) / n,
            y + ((Y - y) * (v + 1)) / l,
            mat,
            caps,
          );
    }
    if (caps) for (const x of [-16.55, 6.8]) for (const y of [-15.35, 8]) pad(x, y, x + 3.75, y + 3.75, mat, true);
  }
  slabRows.push(floors);
  if (i < 2 || roof) continue;
  const row = (towerFacades[i] = []);
  for (let k of seq(4)) {
    const face = (x, y) => turn([x, y], (k * PI) / 2, [cx, cy]).slice(0, 2);
    const edge = (x, y, X, Y, hole, tag = 'tower') => {
      const A = face(x, y),
        B = face(X, Y);
      const near = [...floors].sort((a, b) => hypot(a.p[0] - A[0], a.p[1] - A[1]) - hypot(b.p[0] - A[0], b.p[1] - A[1]));
      const q = s.wall(tag, A, B, z, h, tan, i, { hole, back: white, t: 0.35, supports: near.slice(0, 3), need: 0.32 });
      row.push(q);
      return q;
    };
    if (board) {
      for (let j = 0; j < 9; j++) {
        const q = edge((j - 4.5) * 3, 13.5, (j - 3.5) * 3, 13.5, [-1.46, 0.1, 1.46, 4.13]);
        const lite = s.glass(q, black, 'glass#3f555d', 1);
        // Attach the interior frame to the actual glazing so a hit opens the entire bay.
        if (k === 0) {
          const metal = 'paint#272d36';
          lite.box(0, -0.104, 1.44, 2.933, 0.16, 0.94, metal, 4);
          lite.box(0, -0.211, 1.44, 2.82, 0.071, 0.78, 'paint#334958', 4);
          for (let t of [-1, 0, 1]) lite.box(t * 1.431, -0.129, -0.51, 0.097, 0.211, 3.06, metal);
          for (let z of [-1.967, 0.91]) lite.box(0, -0.132, z, 2.91, 0.214, 0.124, metal);
          lite.box(0, -0.189, 0.63, 2.91, 0.07, 0.423, 'canvas#647887', 4);
          lite.box(0, -0.233, 0.411, 2.91, 0.046, 0.041, metal);
        }
      }
    } else {
      for (let j = 0; j < 8; j++) {
        const cut = i === 2 && k === 3 && j === 3;
        const q = edge(
          (j - 4) * 2.45,
          r,
          (j - 3) * 2.45,
          r,
          cut ? [-1.06, 0, 1.06, 2.78] : i === 2 ? null : [-1.14, 1.06, 1.14, 2.4],
        );
        if (cut) {
          s.place('Hill entry', q.p[0], q.p[1], z);
          s.route('Hill entry', [15, q.p[1], z], [7, q.p[1], z]);
        }
        if (i !== 2) {
          windowDetails(q, i, j);
          s.glass(q, bronze, 'glass#394857', 0);
          q.foot.box(0, 0.18, 1, 2.37, 0.24, 0.085, tan);
        }
      }
      edge(9.8, r, 9.8, 9.8, null, 'setback');
      edge(9.8, 9.8, r, 9.8, null, 'setback');
    }
  }
}
// Deep cantilever, folded salmon fascia, louvred air handlers.
const eaves = [];
for (let k of seq(4)) {
  const pt = (x, y) => turn([x, y], (k * PI) / 2, [cx, cy]);
  for (let j = 0; j < 8; j++) {
    const x = (j - 3.5) * 4.42,
      [u, v] = pt(x, 15.47);
    const q = s.floor('cantilever', u - 2.21, v - 2.16, u + 2.21, v + 2.16, 42.32, tan, 11, {
      a: (k * PI) / 2,
      kind: 'roof',
      under: tan,
      t: 0.64,
      supports: towerFacades[10].slice(9 * k, 9 * k + 9),
    });
    const f = q.top;
    eaves.push(q);
    const A = [-2.22, 2.24, 0.66],
      B = [2.22, 2.24, 0.66],
      C = [2.22, 1.02, 1.94],
      D = [-2.22, 1.02, 1.94];
    f.face(red, B, A, D, C);
    f.face(red, C, D, [-2.22, 0.82, 1.94], [2.22, 0.82, 1.94]);
    for (let j = 0; j < 7; j++)
      f.rod([-2.13 + j * 0.63, 2.26, 0.66], [-2.13 + j * 0.63, 1.03, 1.95], 0.026, 'paint#a45c52', 4, 0.026, false);
  }
}
for (let k of sides) {
  const x = cx + k * 7.78;
  const plant = s.wall('air handler', [x - 2.31, 6.74], [x + 2.31, 6.74], rooftop, 44.37, 'seamMetal#b7b1a2', 11, {
    build: 'metalSheet',
    t: 3,
    supports: slabRows[11].filter((q) => abs(q.p[0] - x) < 4 && abs(q.p[1] - 6.74) < 4),
  });
  for (let j of seq(15)) plant.box(0, 1.53, -0.78 + 0.11 * j, 4, 0.08, 0.057, steel);
  for (let i of sides) {
    plant.rod([i, 0, 1.14], [i, 0, 1.27], 0.82, black, 16);
    for (let j of seq(6)) plant.box(i, j * 0.21 - 0.55, 1.29, 1.24, 0.045, 0.05, steel);
  }
  plant.box(0, -2.91, -0.6, 0.98, 3, 1, 'corrugated#afa99e');
  plant.rod([0, -1, 0], [0, -1, 2.95], 0.044, steel);
  for (let j = 0; j < 4; j++) plant.box(0, -1, 1.66 + j * 0.28, 1.33, 0.05, 0.047, steel);
  s.place('Plant ' + k, x, 4.4, rooftop);
}
// The hill reaches level three via a double turn exterior stair.
s.ramp('hill bridge', [36, -4, 8.27], [40.69, -4, 8.27], 3.2, tan, 2, { supports: piers.slice(0, 3) });
s.ramp('hill stair', [39.3, 4.86, 3.51], [39.3, -2.4, 8.27], 2.6, tan, 2, { supports: piers.slice(0, 3) });
s.place('Hill stair', 39.3, 4.86, 3.51);
s.route('Hill stair', [39.3, 4.86, 3.51], [39.3, -2.4, 8.27], [39.3, -4, 8.27], [36, -4, 8.27], [14, -3, 8.27]);
const lobby = slabRows[0].find((q) => q.p[1] > 19 && abs(q.p[0] + 3) < 4).global;
const ground = levels[0];
for (let i = 0; i < 11; i++) {
  const a = PI * (i / 22 + 0.17),
    point = (t) => [6.2 + 8.43 * cos(t), 13.92 + 8.43 * sin(t)];
  const wall = s.room('bronze curve', point(a), point(a + PI / 22), ground, 4.86, 'steel#977952', 0, 0, {
    t: 0.22,
    build: 'metalSheet',
  });
  for (let j of seq(3))
    wall.foot.box(
      0,
      0.13,
      0.61 + 1.24 * j,
      1.18,
      0.055,
      1.21,
      ['paint#685138', 'paint#796346', 'paint#594535'][(2 * i + j) % 3],
    );
}
for (let i = 0; i < 6; i++) {
  const p = lobby.at(3 + i * 0.7, 23.48, 4.41);
  p.rod([0, 0, 0], [0, 0, 0.11], 0.066, light, 8);
}
const screen = lobby.at(4.66, 22.49, ground, 0.18);
screen.box(0, 0, 1.92, 2.93, 0.3, 1.78, black);
screen.box(0, 0.17, 1.92, 2.75, 0.08, 1.59, 'paint#793356!0.4');
screen.text(NAMES['TEXAS STATE'], 0, 0.215, 1.97, 2.26, 0.32, bone, true);
for (let t of sides) {
  const q = lobby.at(-3.3 + t * 6.62, 23.69, ground);
  q.box(0, 0, 0.009, 6.86, 9.47, 0.017, rug);
  for (let j = 0; j < 185; j++)
    q.box(
      -3 + s.random() * 6,
      -4 + s.random() * 8,
      0.019,
      0.08 + s.random() * 0.74,
      0.31,
      0.014,
      j % 3 ? 'carpet#bda185' : 'carpet#723e31',
    );
  for (let j = 0; j < 3; j++) q.at(t * 1.49, j * 1.26, 0, (-t * PI) / 2).lounge('canvas#968679');
  q.rod([0, 0.48, 0], [0, 0.48, 0.8], 0.065, bronze);
  q.rod([0, 0.48, 0.8], [0, 0.48, 0.87], 0.44, oak, 12);
}
lobby.box(-3.3, 26.63, ground + 0.016, 4.18, 3.24, 0.03, 'carpet#532f2c');
lobby.box(-3.3, 23.65, 4.85, 19.72, 7.63, 0.16, white);
for (let k of sides) {
  const q = lobby.at(-3.3 + k * 4.66, 24.38, ground);
  for (let i of seq(20)) {
    q.box(
      k * (0.99 + s.random() * 3.8),
      s.random() * 6.3 - 3.41,
      0.021,
      0.41 + s.random() * 0.74,
      0.074,
      0.009,
      'carpet#805144',
    );
  }
  q.rod([0, -4.55, 3.35], [0, 1.5, 3.35], 0.22, bone, 12);
  for (let j of seq(6)) q.rod([0, -4.55 + j, 3.35], [0, -4.5 + j, 3.35], 0.233, bone, 12);
}
for (let j of seq(19)) lobby.box(-3.3, 26.12 + j * 0.14, 4.69, 19.78, 0.085, 0.19, slats);
for (let j of seq(4)) {
  lobby.box(-3.3, 20.51 + j * 1.45, 4.68, 12.76, 0.26, 0.3, white);
  for (let k of [-1, 0, 1]) lobby.box(-3.3 + 3.64 * k, 21 + j * 1.45, 4.52, 2.86, 0.09, 0.09, light);
}
lobby.box(-16, 9.6, 2.11, 13, 0.9, 2.17, wine);
lobby.box(-16, 9.6, 3.23, 13.18, 1.02, 0.13, tile);
for (let j = 0; j < 7; j++) lobby.box(-21 + j * 1.66, 9.41, 3.65, 0.75, 0.105, 0.54, black);

s.place('One Step counter', -16, 11, ground);
s.place('Bronze screen', 3.6, 24, ground);
s.banner(-9.77, 26, 4.47, PI);
s.banner(3.1, 26, 4.47, PI);
// Three different floor plans. Leave the transverse corridor and both entrances free.
for (let i = 0; i < 11; i++) {
  const z = levels[i],
    h = levels[i + 1],
    mode = i % 3,
    f = slabRows[i];
  const near = (row) => (x, y) => [...row].sort((a, b) => hypot(a.p[0] - x, a.p[1] - y) - hypot(b.p[0] - x, b.p[1] - y))[0];
  const owner = near(f), over = near(slabRows[i + 1]);
  const room = (A, B, door = 1.7, m = white) => s.room('office partition', A, B, z, h - 0.18, m, i, door);
  let jDesk = 0;
  const desk = (x, y, a = 0) => {
    let q = owner(x, y).global.at(x, y, z, a);
    q.box(0, 0, 0.76, 1.77, 0.79, 0.079, oak);
    for (let t of sides) q.box(t * 0.77, 0, 0.36, 0.082, 0.66, 0.72, bronze);
    q.box(-0.25, 0.13, 1.11, 0.69, 0.084, 0.4, dark);
    q.box(-0.25, 0.13, 0.88, 0.08, 0.08, 0.16, black);
    q.box(0.45, 0.09, 0.82, 0.32, 0.28, 0.041, bone);
    workstation(q, i, jDesk++);
    q.chair(0, -0.66, 0, PI, 'canvas#4c5159');
    q.box(0, -0.902, 0.784, 0.461, 0.076, 0.451, 'canvas#35343a');
    for (let k of sides) {
      q.box(k * 0.277, -0.644, 0.64, 0.061, 0.301, 0.051, black);
      q.box(k * 0.268, -0.63, 0.545, 0.026, 0.05, 0.15, black, 60);
    }
  };
  for (const k of sides) {
    // Nine has a through passage between the stairs and the guard's
    // office. A dummy lift front here cut straight through the route.
    // On ten it is the only way out of the back half once both corners have fallen.
    if (i !== 8 && i !== 9) {
      const q = owner(cx + k * 1.2, -3).global.at(cx + k * 0.86, -1, z);
      q.box(0, 0, 1.28, 1.61, 0.27, 2.56, black);
      for (let j of sides) q.box(0.366 * j, 0.17, 1.21, 0.71, 0.14, 2.42, steel);
      q.box(0, 0.18, 2.65, 0.35, 0.08, 0.12, light);
    }
    s.lamp(cx + k * 7, 2.43, h - 0.57, 400, 6);
    if (i < 2) {
      for (let j of seq(4))
        for (let t of sides) {
          const x = -3 + t * (12 + j * 2.3),
            y = k * 15;
          desk(x, y, k > 0 ? PI : 0);
        }
      continue;
    }
    if (i === 10) continue;
    if (i === 6) {
      for (let j of seq(5)) {
        const x = cx + k * (1.4 + j * 2.03);
        const rack = s.room('server', [x - 0.47, 7], [x + 0.47, 7], z, z + 2.2, dark, i, 0, { t: 1.04, build: 'metalSheet' });
        for (let l of seq(14)) rack.foot.box(0, -0.535, 0.18 + l * 0.14, 0.74, 0.09, 0.086, 'paint#555957');
        rack.foot.box(0.36, -0.61, 1.71, 0.05, 0.07, 0.1, 'paint#54cc8e!0.8');
      }
      room([cx + k * 9, 4], [cx + k * 9, 10], 2.12, 'canvas#b6c1b6');
      continue;
    }
    const y = k < 0 ? -10.68 : 5.78;
    if (mode !== 1 || k > 0) {
      for (let j of seq(4)) {
        const x = -12.66 + j * 4.83;
        room([x, y], [x + 4.83, y], 1.56, mode === 2 ? 'drywall#b4a38d' : white);
        room([x, y], [x, y + 4.36 * k], 0);
        desk(x + 2.41, y + 3.13 * k, k < 0 ? PI : 0);
      }
    } else for (let j = 0; j < 7; j++) desk(-11 + j * 2.68, -13, PI);
    if (mode === 2) {
      room([cx + k * 9.1, -9], [cx + k * 9.1, 4], 2);
      for (let j = 0; j < 4; j++) {
        // Keep the hill entrance and adjacent landing clear of collidable desks.
        if (i === 2 && k === 1 && j === 2) continue;
        desk(cx + k * 11.58, -7 + j * 3, (-k * PI) / 2);
      }
    } else {
      for (let j = 0; j < (mode === 0 ? 2 : 5); j++) desk(cx + k * 11.38, -7 + j * (mode === 0 ? 8.1 : 2.44), (k * PI) / 2);
      if (mode === 0) room([cx + k * 9.22, -4.21], [cx + k * 13.51, -4.21], 1.61);
    }
  }
  office(s, owner, over, i, z, h);
  s.place('Level ' + (i + 1) + ' crossover', -3, 2.5, z);
  s.route('Crossover ' + i, [-7, 1.96, z], [1, 1.96, z]);
}
// 2024 event level. Bronze folding screens, ribbed ceiling, banquet rounds, board table.
const banquet = slabRows[10].at(-2).global.at(cx, 0, stage);
banquet.box(0, 6.44, 4.11, 23.85, 9.41, 0.36, 'paint#343339');
for (let x of [-11.21, -4.5, 2.1]) {
  banquet.box(x, 6.39, 3.762, 0.221, 9.51, 0.186, 'steel#343134');
}
for (let x of [-9, -5, -1, 3, 7]) {
  banquet.box(x, 10.99, 2.83, 0.87, 0.33, 0.13, 'paint#e8f1fc!0.34');
  banquet.box(x, 10.98, 2.97, 1.15, 0.46, 0.14, 'steel#414451');
}
for (let j = 0; j < 116; j++) banquet.box(-11.44 + j * 0.199, 6.44, 3.9, 0.147, 9.36, 0.14, slats);
for (let i = 0; i < 7; i++)
  for (let j = 0; j < 3; j++) banquet.box(-10 + i * 3.31, 3.66 + j * 2.67, 3.82, 2.91, 0.095, 0.104, 'paint#f7fbff!2.2');
for (let j of seq(300))
  banquet.box(
    -12 + s.random() * 23.5,
    2 + s.random() * 9,
    0.009,
    0.33 + s.random() * 1.94,
    0.143,
    0.017,
    j % 3 ? 'carpet#aca4a0' : 'carpet#895951',
    2,
  );
for (let x of [-9, -4.5, 0, 4.5])
  for (let y of [4.42, 8.98]) {
    const q = banquet.at(x, y);
    q.rod([0, 0, 0.71], [0, 0, 0.79], 0.935, 'paint#e7e6df', 28);
    q.rod([0, 0, 0], [0, 0, 0.72], 0.11, steel);
    for (let i of seq(7)) q.at(0, 0, 0, (2 * PI * i) / 7).chair(0, 1.21, 0, 0, black);
    s.lamp(x + cx, y, stage + 3.56, 730, 6, 0xdce8ff);
  }
s.room('folding wall', [4.2, 1], [4.2, 11.68], stage, 41.78, slats, 10, 2.21);
s.room('viewing room', [4.2, 4.88], [10.47, 4.88], stage, 41.78, bronze, 10, 2);
for (let k of sides)
  for (let j of sides) {
    const q = banquet.at(10.5 + k * 1.41, 8.2 + j * 1.33, 0, (-k * PI) / 2);
    q.lounge('canvas#dfc6a3');
  }
for (let k of sides) {
  const x = 10.5 + k * 1.42;
  banquet.rod([x, 8.2, 0], [x, 8.2, 0.63], 0.05, bronze);
  banquet.rod([x, 8.2, 0.63], [x, 8.2, 0.7], 0.42, oak, 12);
  s.lamp(cx + x, 8.2, stage + 3.2, 340, 5, 0xf7f5ee);
}
for (let j of seq(9)) {
  for (let k of sides) {
    const q = banquet.at(-7.81 + j * 1.93, -11.79 + 1.65 * k, 0, k < 0 ? PI : 0);
    q.box(0, 0, 0.78, 1.93, 0.78, 0.083, oak);
    q.box(0, -0.346, 0.593, 1.91, 0.053, 0.29, oak);
    q.box(0.53, 0.071, 0.835, 0.211, 0.271, 0.021, bone);
    q.box(0.61, 0.08, 0.854, 0.011, 0.186, 0.017, bronze);
    q.box(-0.54, 0.1, 0.827, 0.39, 0.16, 0.018, steel);
    for (let d of sides) q.box(0.76 * d, 0, 0.36, 0.066, 0.6, 0.72, steel);
    q.chair(0, 0.77, 0, 0, 'canvas#b69473');
    for (let d of sides) {
      q.box(d * 0.27, 0.76, 0.68, 0.041, 0.41, 0.036, steel);
      q.box(d * 0.27, 0.93, 0.56, 0.037, 0.038, 0.26, steel);
    }
    q.rod([0, 0.77, 0.15], [0, 0.77, 0.43], 0.035, steel);
    for (let i = 0; i < 5; i++) {
      const a = q.at(0, 0.77, 0, (i * 2 * PI) / 5);
      a.rod([0, 0, 0.15], [0.31, 0, 0.073], 0.024, steel, 4);
      a.rod([0.31, -0.027, 0.052], [0.31, 0.027, 0.052], 0.043, black, 6);
    }
    for (let l of seq(6)) q.box(0, 0.958, 0.57 + l * 0.066, 0.52, 0.07, 0.054, 'canvas#c49a7a');
    q.box(0, 0, 3.87, 1.52, 0.066, 0.067, light);
  }
  if (j % 2 === 0) s.lamp(cx - 7.81 + j * 1.93, -11.7, stage + 3.5, 580, 6);
}
for (let x of [-11.83, 5.79]) banquet.box(x - cx, -11.79, 0.78, 0.72, 3.47, 0.083, oak);
s.room('conference divider', [cx, -15.2], [cx, -8.45], stage, 41.75, 'canvas#928b83', 10, 4.9);
const bath = s.room('mirror wall', [-14, -7], [-14, -1], stage, 41.75, 'tileFloor#877c72', 10, 0);
const sink = bath.foot.at(0, 0, 0, PI);
sink.box(0, 0.44, 0.84, 5.43, 0.65, 0.16, bone);
sink.box(0, 0.39, 0.55, 5.4, 0.53, 0.53, black);
for (let j of [-1, 0, 1]) {
  const q = sink.at(j * 1.67, 0);
  q.box(0, 0.16, 1.93, 1.27, 0.1, 1.8, 'steel#bac4c3');
  q.box(0, 0.54, 0.922, 0.74, 0.38, 0.014, 'paint#a5a3a0');
  for (let t of sides) q.box(t * 0.16, 0.34, 0.976, 0.071, 0.117, 0.136, 'steel#c69a48');
  q.box(0, 0.485, 0.945, 0.076, 0.043, 0.012, bronze);
  q.box(0, 0.34, 1.01, 0.054, 0.1, 0.26, 'steel#ca9c58');
  q.box(0, 0.44, 1.12, 0.062, 0.28, 0.065, 'steel#ca9c58');
  for (let k of sides) q.rod([0.77, 0.25, 1.87 + 0.14 * k], [0.77, 0.25, 2.04 + 0.14 * k], 0.087, light, 9);
}
s.lamp(-12, -4, stage + 2.53, 735);
for (let k of [-1, 0, 1]) {
  const q = sink.at(k * 1.67, 0.15, 0);
  q.rod([0.77, 0.08, 1.63], [0.77, 0.08, 2.29], 0.075, 'steel#c9a666', 10);
  for (let h of [1.78, 2.15]) {
    q.rod([0.77, 0.09, h - 0.089], [0.77, 0.09, h + 0.089], 0.121, 'paint#ffebd5!0.14', 12);
  }
}
for (let k of [-1, 1]) {
  const t = lobby.at(-3.3 + 4.4 * k, 24.19, ground);
  t.box(0, 0, 3.28, 0.096, 5.31, 0.107, light);
  t.box(0, 0, 3.39, 0.187, 5.31, 0.133, white);
  for (let j = 0; j < 3; j++) s.lamp(-3.3 + 4.4 * k, 21.4 + j * 2.34, 4.02, 128, 3.7, 0xfff4e8);
}

for (let i of seq(6)) {
  const a = PI * (i / 22 + 0.35);
  const p = lobby.at(6.2 + 8.64 * cos(a), 13.92 + 8.64 * sin(a), ground, a - PI / 2);
  for (let j of seq(3)) p.box(0, 0, 0.602 + j * 1.215, 1.204, 0.04, 1.2, j % 2 ? 'steel#a28767' : 'steel#887457', 16);
}
for (let j = 0; j < 9; j++) {
  const q = banquet.at(7, 1.42 + j * 1.12, 0, PI / 2);
  // Four and five are the door. The first would leave 33 cm beside the stair core, and there people go round the end of the wall.
  if (j && j !== 4 && j !== 5) for (let k of seq(6)) q.box(-0.45 + k * 0.17, 0, 1.85, 0.127, 0.16, 3.7, slats);
}
for (let i of seq(9)) {
  const q = banquet.at(-10.31 + i * 2.38, 10.93, 3.11);
  q.box(0, 0, 0, 2.41, 0.71, 0.52, white);
  q.box(0, 0, -0.26, 1.58, 0.071, 0.032, light);
}

s.place('Banquet', -3, 6.7, stage);
s.place('Conference', -6, -11.75, stage);
s.place('Viewing', 7.35, 8.2, stage);
s.place('Restroom', -12, -4, stage);
for (let x of [-14, -10, -6, -2, 2, 6]) s.lamp(x, -12, stage + 3.67, 690, 5.76, 0xd6e4fa);
s.shot('office', [-9.86, -10.98, levels[4] + 1.62], [-5.4, -13.25, levels[4] + 1.16], 62);
s.shot('breakroom', [-5.21, 0.98, levels[3] + 1.63], [-0.16, 4.75, levels[3] + 1.48], 60);
s.shot('warning', [-7.1, 2.66, levels[9] + 1.7], [-7.1, -1, levels[9] + 1.52], 68);
s.shot('joint', [13, 4, levels[5] + 1.68], [9, -1, levels[5] + 1.38], 65);
s.shot('entry', [-3.3, 50.1, 1.68], [-3.3, 28.9, 4.2], 39);
s.shot('pond', [-49, 42, 1.53], [-3, 1, 19], 58);
s.shot('bridge', s.local([138, -34.4, 197]), [-3, 0, 20], 27);
s.shot('hill', [54, -39, 10], [-3, 0, 19], 51);
s.shot('lobby', [2.68, 17.84, 2.68], [-3.1, 27.2, 2.63], 59);
s.shot('screen', [-2.9, 26.56, 2.62], [4.63, 21.7, 2.91], 62);
s.shot('banquet', [-12.6, 2.7, stage + 1.63], [-1, 8, stage + 1.72]);
s.shot('conference', [4.43, -8.84, stage + 1.54], [-4.28, -11.63, stage + 1.58]);
s.shot('viewing', [4.69, 5.27, stage + 1.47], [7.96, 9, stage + 1.22], 69);
s.shot('restroom', [-10.69, -2.77, stage + 1.54], [-14, -4, stage + 1.53]);
s.shot('roof', [-12, 11, rooftop + 1.65], [3, 3, rooftop + 1.48]);
s.far.box(-3, -2, 4, 44, 44, 8, stucco);
s.far.box(-3, -2, 23, 26.93, 26.93, 30, tan);
for (let i of seq(7)) s.far.box(-3, -2, levels[i + 3] + 1.76, 27, 27, 1.32, black);
s.far.box(-3, -2, 39.86, 27, 27, 4.2, dark);
s.far.box(-3, -2, 42, 35, 35, 1.6, tan);
s.far.box(-3, -2, 43.44, 33, 33, 1.32, red);
// The two beams along the edge of the roof can be stood on, leaned against and shot at. They come after all the others, so that
// no panel changes its number, and fall with the piece of the cantilever they stand on.
for (const q of eaves)
  for (const [label, y, z, size, m, build] of [
    ['roof edge', 2.06, 0.32, [4.425, 0.78, 0.36], tan, 'concrete'],
    ['fascia beam', 1, 1.83, [4.43, 0.22, 0.3], red, 'metalSheet'],
  ]) {
    const beam = s.panel(label, turn([0, y, z + 0.32], q.a, q.p), q.a, size, 'parapet', build, 11, { supports: [q] });
    beam.box(0, 0, 0, size[0], size[2], size[1], m);
    beam.on = q;
  }
const pending = s.panels.filter((p) => !protectedIds.includes(p.id));
const stages = [];
function stageList(name, select) {
  const ids = pending
    .filter((p) => !p.used && select(p.props.storey, (p.on ?? p).p[0] - cx, (p.on ?? p).p[1] - cy))
    .map((p) => {
      p.used = true;
      return p.id;
    });
  stages.push({ name, ids });
}
stageList('pond corner', (i, x, y) => i >= 9 && x < -5 && y > 4);
stageList('hill corner', (i, x, y) => i >= 8 && x > 5 && y < -4);
stageList('crown', (i) => i >= 10);
stageList('ten and nine', (i) => i >= 8);
stageList('eight and seven', (i) => i >= 6);
stageList('six', (i) => i === 5);
stages.push({ name: 'final', ids: s.panels.filter((p) => !p.used).map((p) => p.id) });
s.extra = {
  glazing: towerFacades[10]
    .slice(0, 9)
    .map((p) => ({ panel: p.id + 1, center: s.world([p.p[0], p.p[1] - 0.054, stage + 1.28]), yaw: s.info.yaw + p.a })),
  breachPoints: Object.fromEntries(
    s.panels.filter((p) => p.props.storey >= 2 && ['wall', 'window'].includes(p.props.panel)).map((p) => [p.id, s.world(p.p)]),
  ),
  levels: levels.map((n) => s.info.origin[1] + n),
  floors: s.panels.map((p) => p.props.storey),
  protected: protectedIds,
  stages,
  probes: [
    [-12, -12, 1],
    [7, 19, 41.8],
  ],
  pivot: s.world([cx, cy, 19.25]),
};
await s.save(`The podium follows the pinwheel survey. Five arches and 2024 entrance are assigned to the 216 degree wing by width. Lobby, boardroom, banquet and viewing room finishes follow the facilities photos. Office plans, core locations, plant, hill approach and the seventh-floor construction are inferred. Geometry above the landing of each core remains independently supported until evacuation.

Use the local IDs in collapse.json in order with World.collapse. The ids array is the cue. fallen includes cascades from the real simulation. Stages are ${stages.map((t) => t.name).join(', ')}. Final removes both cores after evacuation. Use applyStage in lean.mjs on the authority to move upper collider centres with the visible lean. The core remains fixed. See the adjacent site.json for routes and pivot.`);
