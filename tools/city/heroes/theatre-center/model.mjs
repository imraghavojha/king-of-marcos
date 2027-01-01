import { NAMES } from '../../../../content/names.ts';
import { workroom, stageDressing, wardrobe, brush, studio as studioKit } from './workroom.mjs';
import {
  Site,
  seq,
  sides,
  polar,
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
} from './kit.mjs';
const s = new Site('theatre-center');
const red = 'brickPainted#a7473f@0.15',
  door = 'paint#812f2c',
  blue = 'paint#43536a',
  plate = 'paint#395e7b',
  deck = 'concreteWorn#b08f82',
  cream = 'concrete#dad3bf',
  cap = 'membrane#694739';
const dark = 'paint#2e2e31',
  wood = 'woodFloor#3d3836',
  plaster = 'drywall#ddd2b8',
  ground = 0.26;
const ring = s.info.footprints[0].map((p) => p.slice());
// Split two corner vertices at the north and west door centres. Keep the measured ellipse.
for (const i of [9, 0]) {
  const p = ring[i],
    l = ring.at(i - 1),
    r = ring[i + 1];
  ring.splice(i, 1, between(l, p, 0.5), between(p, r, 0.5));
}
const outer = (p, r) => p.map((v) => v * (1 + r / hypot(...p)));
const oct = (i) => [...polar(PI / 8 + (i * PI) / 4, 11.6)].map((v, j) => v + 2 * j);
const boxes = [],
  tower = [];
for (let i = 0; i < ring.length; i++) {
  let A = ring[(i + 1) % ring.length],
    B = ring[i],
    C = outer(A, 2.7),
    D = outer(B, 2.7),
    w = hypot(A[0] - B[0], A[1] - B[1]),
    entry = abs(atan2(A[1] + B[1], A[0] + B[0]) / (PI / 2) - round(atan2(A[1] + B[1], A[0] + B[0]) / (PI / 2))) < 0.04;
  let q = s.wall('glazed masonry', A, B, -1.8, 5.65, red, 0, {
    build: 'brick',
    hole: entry ? [-1.29, 1.84, 1.29, 4.85] : null,
  });
  let up = s.wall('drum', A, B, 5.65, 11.65, red, 1, { build: 'brick' });
  boxes.push(up);
  up.foot.box(0, 0, 5.97, w + 0.04, 0.36, 0.105, black);
  const r = s.poly('deck', [A, B, D, C], ground, deck, 0, { t: 0.36, under: 'concrete#705c54' });
  let f = q.foot.at(0, 0, 2.06);
  if (entry) {
    for (let j of sides) {
      const leaf = f.at(j * 1.31, -0.51, 0, PI / 2);
      leaf.box(0, 0, 1.34, 1.24, 0.09, 2.68, door);
      leaf.box(0, 0.052, 1.52, 0.85, 0.035, 0.38, black);
      leaf.box(0, 0.09, 1.14, 1, 0.05, 0.053, steel);
      f.box(j * 1.32, 0.16, 1.4, 0.09, 0.16, 2.82, door);
    }
    f.box(0, 0.22, 2.86, 2.8, 0.38, 0.17, door);
    for (let j = 0; j < 7; j++) f.box(0, 0.14, 3.04 + j * 0.07, 0.83, 0.08, 0.04, 'paint#672e29');
    s.lamp(...turn([0, 0.6, 3.42], q.a, [q.p[0], q.p[1], 0]), 130);
  } else {
    const rail = s.wall('deck guard', C, D, ground, 1.33, null, 0, { kind: 'rail', build: 'railing', t: 0.055, supports: [r] });
    rail.foot.rail(rail.props.size[0], 1.03, 0.28);
    if (i % 2 === 0) {
      rail.foot.box(-rail.props.size[0] / 2, 0, 0.53, 0.37, 0.4, 1.1, cream);
      rail.foot.box(-rail.props.size[0] / 2, 0, 1.1, 0.4, 0.43, 0.08, bone);
    }
  }
  const N = entry ? 1 : round(w / 2.2),
    span = (w * 1.09) / N;
  const fr = f.at(0, 2.14, 0);
  for (let z of [7.21, 7.42]) fr.box(0, 0, z, N * span + 0.08, 0.08, 0.072, blue);
  for (let j = 0; j < N; j++) {
    let m = fr.at(span * (j - (N - 1) / 2), 0);
    m.box(-span / 2, 0, 4, 0.108, 0.125, 8, blue);
    const pt = (a, r, y) => [r * cos(a), y, 8 + r * sin(a) * min(1, 2.4 / span)];
    for (let k = 0; k < 10; k++) {
      let a = (k * PI) / 10,
        b = ((k + 1) * PI) / 10,
        r = span / 2;
      for (let t of sides) {
        const p = [
          pt(a, r - 0.056, 0.06 * t),
          pt(b, r - 0.056, 0.06 * t),
          pt(b, r + 0.056, 0.06 * t),
          pt(a, r + 0.056, 0.06 * t),
        ];
        m.face(blue, ...(t === 1 ? p : p.reverse()));
      }
      m.face(blue, pt(a, r + 0.056, 0.06), pt(b, r + 0.056, 0.06), pt(b, r + 0.056, -0.06), pt(a, r + 0.056, -0.06));
    }
    for (let k of [-1, 0, 1]) m.box(k * span * 0.22, 0, 7.32, 0.041, 0.074, k ? 2.86 : 3.57, blue);
    for (let k of [-1, 1])
      for (let j of [0, 1, 2]) {
        const x = k * span * (j % 2 ? 0.32 : 0.11),
          z = 6.01 + j * 0.7 + (k > 0 ? 0.35 : 0);
        m.box(x, 0, z, span * 0.18, 0.066, 0.32, plate, 20);
      }
  }
  // Wedge from the exact survey edge to its projection on the octagonal fly loft.
  function inset([x, y]) {
    y -= 2;
    const scale = (11.6 * cos(PI / 8)) / max(...seq(8).map((i) => x * cos((i * PI) / 4) + y * sin((i * PI) / 4)));
    return [x * scale, 2 + y * scale];
  }
  const angular = (p) => (atan2(p[1] - 2, p[0]) + PI * 2) % (PI * 2);
  const corners = seq(8)
    .map(oct)
    .filter((p) => (angular(A) - angular(p) + PI * 2) % (PI * 2) < (angular(A) - angular(B) + PI * 2) % (PI * 2));
  const edges = [inset(A), ...corners, inset(B)];
  for (let j = 0; j < edges.length - 1; j++)
    s.poly(
      'membrane',
      [between(A, B, j / (edges.length - 1)), between(A, B, (j + 1) / (edges.length - 1)), edges[j + 1], edges[j]],
      11.46,
      cap,
      2,
      { kind: 'roof', under: dark, supports: [up] },
    );
  s.far.face(red, [...B, 0], [...A, 0], [...A, 11.6], [...B, 11.6]);
}
for (let i = 0; i < 8; i++) {
  let A = oct(i + 1),
    B = oct(i),
    q = s.wall('board formed loft', A, B, 11.21, 23.07, 'concrete#d5ceba@0.48', 3, {
      t: 0.38,
      back: dark,
      supports: boxes.filter((p) => cos(atan2(p.p[1] - 2, p.p[0]) - ((i + 1) * PI) / 4) > 0.85),
    });
  for (let x = -4; x <= 4; x += 2) q.box(x, 0.192, 0, 0.028, 0.01, 11.84, 'concrete#9d9a90', 16);
  for (let z of [-2, 2, 5.87]) q.box(0, 0.2, z, 8.93, 0.03, 0.047, 'paint#aaaba0', 16);
  tower.push(q);
}
s.poly('loft cap', seq(8).map(oct), 23.03, 'membrane#998e80', 4, { kind: 'roof', under: dark, supports: tower });
s.far.rod([0, 2, 11.5], [0, 2, 23.07], 11.6, cream, 8);
s.far.face(cap, ...ring.map((p) => [...p, 11.6]));
const banks = [
  [138.31, -35.99, 196.89],
  [210.51, -36, 250.65],
  [156.25, -35.89, 322.42],
  [84.88, -34.8, 269.23],
];
for (let i = 0; i < 4; i++) {
  const name = ['North', 'East', 'South', 'West'][i],
    A = s.local(banks[i]),
    B = [
      [1.18, 29.02],
      [25.95, -0.22],
      [1.38, -29.39],
      [-25.98, -0.23],
    ][i].concat(ground - 0.025);
  A[2] += 0.105;
  const a = atan2(B[1] - A[1], B[0] - A[0]) - PI / 2;
  s.place(name + ' bank', ...A);
  s.place(name + ' door', ...B);
  const path = [A, B, turn([0, i % 2 ? 21.8 : 25, ground], (-i * PI) / 2)];
  s.route(
    name + ' bridge',
    A,
    B,
    [0, 0, 0].map((_, k) => (k === 2 ? ground : path[2][k])),
  );
  for (let j = 0; j < 8; j++) {
    const start = between(A, B, j / 8),
      end = between(A, B, (j + 1) / 8);
    const b = s.ramp('bridge ' + name, start, end, 2.41, deck, 0, { kind: 'floor', t: 0.32, under: 'concreteWorn#74675a' });
    const L = b.props.size[1];
    for (const side of sides) {
      const p = b.top.at(0.9 * side, 0, 0, PI / 2);
      p.box(0, 0, 1.028, L, 0.049, 0.056, black);
      if (j === 7) p.rail(L, 1.04, 0.255);
      else
        for (let n = 0; n < 13; n++)
          p.rod([(n / 13 - 0.5) * L, 0, 0.07], [(n / 13 - 0.5) * L, 0, 1.01], 0.018, black, 3, 0.018, false);
      if (j % 2 === 0 || j === 7) {
        // Flush with the edge of the deck. Ten centimetres further in, two of them shut the bridge for whoever finds his way by square metres.
        const h = p.at(j === 7 ? L / 2 : -L / 2, -0.1 * side);
        h.box(0, 0, 0.56, 0.4, 0.43, 1.17, cream);
        h.box(0, 0, 1.16, 0.45, 0.48, 0.075, bone);
        h.box(-0.21, 0, 0.4, 0.03, 0.28, 0.2, bone);
      }
    }
    if (i === 3 && !j) {
      const sign = b.top.at(2.82, -L / 2, 0, PI);
      sign.sign('Theatre/Center');
      sign.text('430 MOON', 0, 0.052, 0.5, 0.71, 0.105);
      s.shot('west-sign', [-68, -0.28, 2.36], [-32, -2.15, 4.3], 44);
    }
  }
}
for (let k of [-1, 1]) {
  const island = s.floor('fountain', -42, k * 24, -41, k * 24 + 1, -1.32, black);
  for (let j = 0; j < 15; j++) {
    const fan = island.top.at(0, 0, 0, (j * 2 * PI) / 15);
    for (let i = 0; i < 5; i++) {
      const p = (t) => [3 * t, 0, 6.5 * t * (1 - t)];
      fan.rod(p(i / 5), p((i + 1) / 5), 0.022, 'paint#b9cece', 3, 0.032, false);
    }
  }
  for (let j = 0; j < 140; j++) {
    const x = -59 + s.random() * 4,
      y = k * (4 + s.random() * 16),
      h = 1 + s.random() * 2;
    island.global.rod(
      [x, y, -1.45],
      [x + s.random() * 0.6, y + 0.3, h - 1],
      0.041,
      j % 3 ? 'canvas#888458' : 'canvas#b19a66',
      3,
      0.006,
      false,
    );
  }
  for (let j = 0; j < 3; j++) {
    const x = -57 + j * 13,
      y = k * (32 + 13 * j),
      tree = island.global.at(x, y, -1);
    tree.rod([0, 0, 0], [0.8, 0, 14], 0.64, 'planks#64584e', 7, 0.12);
    for (let i = 0; i < 18; i++) {
      const b = tree.at(0.35, 0, 4 + i * 0.48, i * 2.4);
      b.rod([0, 0, 0], [4, 0, 3], 0.15, 'planks#685e55', 4, 0.035, false);
      for (let t of sides) {
        b.rod([3, 0, 2.25], [4.8, 2 * t, 4], 0.068, 'planks#67564d', 3, 0.01, false);
        for (let v of sides)
          for (let j of seq(2)) {
            const x = 3.6 + j * 0.6,
              y = t * (0.66 + j * 0.67),
              z = 2.84 + j * 0.59;
            b.rod(
              [x, y, z],
              [x + 0.44 + cos(i) * 0.29, y + v * 1.14, z + 1.43 + sin(i) * 0.81],
              0.032,
              'planks#5d514b',
              3,
              0.006,
              false,
            );
          }
      }
    }
  }
}
// Mineral staining below the deck, pond-edge tufts and the low south gateway.
const gate = s.wall('campus wall', [-12, -66], [12, -66], -2.22, 1.26, 'brickTan#c7ad85', 0, { t: 0.71, build: 'brick' });
gate.box(0, 0, 1.71, 24.4, 0.97, 0.18, cream);
const ins = gate.at(0, 0, 0, PI);
ins.box(0, 0.36, 0.92, 9.15, 0.23, 1.9, 'ashlar#e3daca');
ins.text(NAMES['TEXAS STATE UNIVERSITY'], 0, 0.48, 1.18, 8, 0.54, bronze, true);
ins.text('SAN MARCOS', 0, 0.48, 0.6, 3.15, 0.27, bronze, true);
s.shot('west', [-60, -0.14, 2.23], [-24, 0, 5.8], 51);
s.shot('pano060', [-54, 0, 2.14], [-26, 12, 6], 63);
s.shot('pano120', [-54, 0, 2.14], [-26, -14, 5], 63);
s.shot('northwest', [-53, 48, 1.8], [-19, 8, 7], 55);
// PAC. Trace the stepped perimeter. Stone corner pavilions frame the double-height curtain wall.
const buff = 'ashlar#c5ab88',
  clay = 'clayTile#b66f57',
  pac = s.info.footprints[1];
const pacWalls = [];
for (const i of seq(pac.length)) {
  let A = pac[(i + 1) % pac.length],
    B = pac[i],
    len = hypot(A[0] - B[0], A[1] - B[1]),
    n = ceil(len / 5);
  for (let j = 0; j < n; j++) {
    const p = s.wall('PAC limestone', between(A, B, j / n), between(A, B, (j + 1) / n), -1, 13.19, buff, 0, {
      build: 'limestone',
    });
    pacWalls.push(p);
    if (len / n > 2.6) {
      for (let h of [5.2, 10]) {
        p.global.at(p.p[0], p.p[1], h, p.a).box(0, 0.14, 0, len / n - 0.64, 0.15, 3.5, 'paint#3d474b');
        p.global.at(p.p[0], p.p[1], h, p.a).box(0, 0.24, 0, 0.11, 0.1, 3.5, bronze);
      }
    }
    p.box(0, 0.12, 6.92, len / n + 0.04, 1, 0.36, clay);
  }
}
for (const [x, y, X, Y, z] of [
  [-175, -60, -99, -42, 13.3],
  [-166, -85, -100, -60, 13.3],
  [-174, -100, -116, -85, 13.3],
  [-162, -105, -117, -100, 13.3],
  [-152, -94, -123, -62, 29.55],
  [-109, -52, -98, -43, 19],
  [-111, -83, -99, -74, 19],
]) {
  const q = s.floor('PAC roof', x, y, X, Y, z, clay, 1, {
    kind: 'roof',
    t: z > 15 ? z - 13 : 1,
    under: buff,
    supports: pacWalls
      .filter((p) => p.p[0] > x - 6 && p.p[0] < X + 6 && p.p[1] > y - 6 && p.p[1] < Y + 6)
      .concat(pacWalls.slice(0, 2)),
  });
  if (z > 15) {
    q.box(0, 0, 0, X - x + 0.06, Y - y + 0.06, z - 13.02, buff);
    q.top.box(0, 0, -0.16, X - x + 1.3, Y - y + 1.3, 0.36, clay);
    if (z < 20) {
      const arch = q.global.at(X + 0.12, (y + Y) / 2, 3, -PI / 2);
      arch.box(0, 0, 5.5, 5, 0.17, 11, black);
      for (let j = 0; j < 16; j++) {
        let p = (i) => [2.5 * cos((i * PI) / 16), 0.09, 11 + 2.5 * sin((i * PI) / 16)];
        arch.face(black, [0, 0.09, 11], p(j + 1), p(j));
        arch.rod(p(j), p(j + 1), 0.128, cream, 5, 0.128, false);
      }
      for (let j = -2; j <= 2; j++) arch.box(j, 0.11, 6.4, 0.095, 0.13, 12.6, bronze);
    }
  }
  s.far.box((x + X) / 2, (y + Y) / 2, z / 2, X - x, Y - y, z, buff);
}
s.shot('pac', [-58, -93, 3.8], [-114, -61, 11], 52);
// The room list and seating capacities are known. This plan is designed for the Herald.
const z = ground,
  gallery = 6.16,
  stage = 1.88,
  inner = { inside: 1 },
  slab = (...p) => s.floor(...p);
const lobby = 'carpet#682328',
  vinyl = 'tileFloor#53443a';
const front = s.poly('island slab', ring, z, vinyl, 0, { ...inner, t: 0.28 });
const g = front.global;
for (let i = 0; i < ring.length; i++) {
  const A = outer(ring[i], -3.1),
    B = outer(ring[(i + 1) % ring.length], -3.1),
    a = atan2(A[1] + B[1], A[0] + B[0]);
  const w = hypot(B[0] - A[0], B[1] - A[1]);
  const door = abs(sin(2 * a)) < 0.12 || i % 4 === 2;
  // The west lobby is open to the doors: no wall there, and nothing that hangs on one.
  const open = A[0] < -17 && abs(A[1]) < 7;
  if (!open) s.room('ring', A, B, z, 5.98, plaster, 0, door && w > 2.9 ? 2.25 : 0);
  const apron = s.poly('gallery', [A, B, ring[(i + 1) % ring.length], ring[i]], gallery, vinyl, 1, {
    ...inner,
    under: plaster,
    supports: [boxes[i]],
  });
  s.room('upper ring', A, B, gallery, 11.24, plaster, 1, door && w > 2.9 ? 2.25 : 0, { supports: [apron] });
  const p = apron.global.at((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, 0, atan2(B[1] - A[1], B[0] - A[0]));
  for (let k of [4.7, 4.83]) p.box(0, -0.27, k, w + 0.1, 0.06, 0.07, bronze);
  if (!door && !open && i % 2 === 0) {
    p.box(0, -0.12, 1.93, 1.12, 0.1, 1.55, black);
    p.box(0, -0.18, 1.93, 1.01, 0.04, 1.41, i % 3 ? wine : blue);
    p.text(i % 3 ? 'MACBETH' : 'THE TEMPEST', 0, -0.21, 2.13, 0.89, 0.14, bone, true);
  }
  if (i % 2 === 0) {
    const at = outer(between(A, B, 0.5), 1.4);
    for (let h of [4.13, 9.6]) s.lamp(...at, h, 350, 6);
    p.box(0, -1.43, 5.89, 1.31, 0.21, 0.12, light);
  }
}
g.box(-16.2, 0, z + 0.012, 8, 12, 0.023, lobby);
const ticket = s.room('box office', [-19, 4], [-14.5, 4], z, 5.9, wine, 0, 0, { hole: [-1.8, 1, 1.8, 2.43] });
ticket.foot.box(0, -0.1, 0.96, 4, 0.52, 0.12, oak);
ticket.foot.at(0, 0, 0, PI).text('TICKETS', 0, 0.09, 2.73, 1.91, 0.27, bone);
for (let i = 0; i < 3; i++) {
  g.box(-18 + i * 2.6, -4.3, 0.73, 2.2, 0.58, 0.15, oak);
  for (let t of sides) g.box(-18 + i * 2.6 + t * 0.86, -4.3, 0.49, 0.14, 0.52, 0.45, black);
}
s.lamp(-15, 0, 3.85, 980, 8);
for (let y of [-3, 0, 3]) {
  g.box(-17, y, 4.42, 1.6, 0.25, 0.13, light);
  s.lamp(-17, y, 4.22, 490, 5);
}
s.route('Studio aisle', [1.7, -14, z], [3, -14, z], [10, -14, z], [13.6, -14, z]);
s.route('Shop loading', [0, 20, z], [0, 14, z], [0, 10, z]);
s.route('Dressing A', [-15.91, -9, z], [-12, -9, z], [-9.7, -9, z]);
s.place('Box office', -15, 2.9, z);
for (let k of sides) {
  s.room('wings', [k * 10, -6], [k * 10, 11], z, 11.28, dark, 0, [2.86, -2.5]);
  s.room('wing crossover', [k * 10, -11], [k * 10, -6], z, 11.28, dark, 0, [1.92, -0.5]);
  s.room('crossover', [-10, k * 11], [10, k * 11], z, 5.94, dark, 0, 3.6);
  const stairs = s.ramp('gantry stair', [k * 13, 2, z], [k * 13, 11, gallery], 2.24, black, 0, {
    ...inner,
    supports: [boxes[k > 0 ? 28 : 11]],
  });
  const flight = stairs.top;
  for (let i of seq(31)) {
    const step = flight.at(0, ((i - 15) * 10.77) / 31);
    step.box(0, 0, 0.026, 2.23, 0.05, 0.05, steel);
    for (let t of sides) if (i % 3 === 0) step.box(t * 1.09, 0, 0.5, 0.044, 0.044, 1, steel);
  }
  for (let t of sides) flight.box(t * 1.09, 0, 1, 0.05, 10.9, 0.05, steel);
  const landing = slab('upper crossover', k * 12 - 3, 11, k * 12 + 3, 14, gallery, dark, 1, { ...inner, supports: [stairs] });
  const cat = slab('side catwalk', k * 8 - 1, -9, k * 8 + 1, 13, gallery, black, 1, {
    ...inner,
    build: 'steelDeck',
    supports: [landing],
  });
  for (let y = -8; y < 10; y += 3) {
    cat.top.at(-k, y - 2, 0, PI / 2).rail(3, 1, 0.5);
    cat.top.box(0.8 * k, y - 2, 2.62, 0.058, 0.058, 5.25, steel);
  }
  s.place('Gantry stair ' + k, k * 13, 2, z);
  s.place('Catwalk ' + k, k * 8, 2, gallery);
  s.route(
    'Gantry ' + k,
    [k * 13, 1, z],
    [k * 13, 2, z],
    [k * 13, 11, gallery],
    [k * 13, 12.5, gallery],
    [k * 8, 12.5, gallery],
    [k * 8, -8, gallery],
  );
}
slab('cross grid', -7, -9, 7, -7, gallery, black, 1, { ...inner, build: 'steelDeck' });
const booth = slab('control room', -6, -15, 6, -9, gallery, vinyl, 1, inner);
s.room('booth glass', [-6, -9], [6, -9], gallery, 10.4, black, 1, 0, { hole: [-4.8, 1, 4.8, 3.3] });
for (const k of sides) s.room('booth side', [6 * k, -15], [6 * k, -9], gallery, 10.4, black, 1, [1.9, 1.92]);
slab('projection walkway', -9, -11, 9, -9, gallery, black, 1, inner);
for (let i = 0; i < 4; i++) {
  let q = booth.top.at(-4.2 + 2.8 * i, 0.82);
  q.box(0, 0, 0.7, 2.55, 0.8, 0.12, bronze);
  q.box(0, 0.24, 1.14, 0.9, 0.09, 0.64, black);
  q.box(0, 0.18, 1.14, 0.83, 0.04, 0.55, 'paint#213349!0.006');
  for (let j = 0; j < 18; j++) {
    q.box(
      -0.362 + j * 0.042,
      0.152,
      1.018 + 0.067 * sin(j * i + 0.6),
      0.025,
      0.009,
      0.186 + 0.087 * sin(j),
      j % 3 ? 'paint#6fa9be!0.012' : 'paint#e99855!0.011',
      4,
    );
    for (let k = 0; k < 3; k++)
      q.box(-0.36 + j * 0.042, 0.151, 1.29 + k * 0.03, 0.028, 0.012, 0.02, k ? 'paint#e6cd8a!0.009' : 'paint#ace2af!0.018', 4);
  }
  for (let j = 0; j < 12; j++) q.box(0.061 * j - 0.35, -0.18, 0.78, 0.024, 0.16, 0.07, j % 3 ? steel : light);
  q.chair(0, -0.65, 0, PI);
}
s.place('Booth', 0, -12, gallery);
s.lamp(0, -12, 8.7, 200);
s.room('shop north', [-8, 19], [8, 19], z, 6.3, 'block#b5ac9c', 0, 3.1);
for (let k of sides) {
  s.room('shop side', [k * 8, 11], [k * 8, 19], z, 6.3, 'block#b5ac9c', 0, 2.25);
  const q = g.at(k * 4.9, 16, z);
  q.box(0, 0, 0.88, 3.21, 1.2, 0.16, oak);
  for (let t of sides) q.box(t * 1.31, 0, 0.41, 0.13, 1, 0.82, bronze);
  q.box(0, 0, 1.08, 0.08, 0.66, 0.28, steel);
  for (let i = 0; i < 12; i++) q.box(0, 2.4, 0.3 + i * 0.19, 3.88, 0.41, 0.13, i % 3 ? oak : 'osb#bc9662');
  s.lamp(k * 4.5, 15, 4.4, 1230);
}
s.place('Scene shop', 0, 15, z);
slab('scene shop ceiling', -8, 11, 8, 19, 6.51, vinyl, 1, inner);
for (const [x, y, X, Y, label] of [
  [-15, -12, -10, -6, 'Dressing A'],
  [-10, -17, -4, -11, 'Dressing B'],
  [3, -17, 12, -11, 'Studio'],
]) {
  const studio = x > 0,
    m = studio ? dark : plaster;
  s.room(label, [x, y], [X, y], z, 5.93, m, 0, studio ? 2 : 0);
  for (let t of [x, X]) s.room(label, [t, y], [t, Y], z, 5.93, m, 0, 1.92);
  const deck = slab(label, x, y, X, Y, gallery, vinyl, 1, inner);
  s.place(label, (x + X) / 2, (y + Y) / 2, z);
  for (let t of sides) s.lamp((x + X) / 2 + t * 1.21, y + 1.54, 3.06, 710, 4.52);
  if (studio) studioKit(s, deck.global.at(7.5, -14, z));
  else wardrobe(s, deck.global.at(x + 2.62, y, z));
  if (studio) {
    for (let i = 0; i < 8; i++) deck.global.box(x + 0.5 + i, y + 3, 5.51, 0.06, 5.9, 0.06, steel);
    // An aisle in the middle: behind the last row is a door.
    for (let j of seq(3)) for (let i of seq(9)) if (i < 4 || i > 5) deck.global.chair(4 + i * 0.76, -16.4 + j * 0.75, z, PI);
    deck.global.box(7.5, -12.37, z + 0.12, 6, 2, 0.24, black);
  } else
    for (let j = 1; j <= 3; j++) {
      const q = deck.global.at(x + j * 1.31, y + 0.19, z, PI);
      q.box(0, 0, 1.63, 1.14, 0.12, 1.28, 'steel#b9c2c1');
      q.box(0, -0.11, 0.91, 1.31, 0.65, 0.12, oak);
      for (let k of sides)
        for (let i = 0; i < 5; i++)
          q.rod([0.55 * k, -0.05, 1.14 + i * 0.24], [0.55 * k, -0.15, 1.14 + i * 0.24], 0.062, light, 8);
    }
}
// Raised stage and seating decks leave a continuous low orchestra trench, open at both ends.
const props = { ...inner, build: 'woodFloor', t: stage - z };
const traps = [];
for (let i of seq(7))
  for (let j of seq(5)) {
    const trap = (i === 1 || i === 5) && j === 2,
      x = i * 2 - 7,
      y = j * 2 - 3;
    const p = slab(
      trap ? 'trap' : 'stage',
      x - 0.009,
      y - 0.009,
      x + 2.009,
      y + 2.009,
      stage,
      trap ? 'woodFloor#654f3e' : wood,
      0,
      props,
    );
    if (trap) {
      traps.push(p.id);
      s.place('Trap ' + i, x + 1, y + 1, stage);
      p.top.box(0, -0.83, 0.008, 0.32, 0.055, 0.015, steel);
    }
  }
for (let k of sides) {
  s.ramp('stage left right', [k * 9.8, 0, z], [k * 7, 0, stage], 2.55, wood, 0, inner);
  s.ramp('upstage escape', [k * 5, 10.1, z], [k * 5, 7, stage], 2.12, wood, 0, inner);
  s.place('Scene dock ' + k, k * 5, 10.1, z);
  s.route(
    'Wing ' + k,
    [13 * k, 0, z],
    [9.8 * k, 0, z],
    [7 * k, 0, stage],
    [5 * k, 0, stage],
    [5 * k, 7, stage],
    [5 * k, 10.1, z],
  );
  const truss = g.at(k * 6.27, 6.37, stage);
  for (let t of sides) for (let u of sides) truss.box(t * 0.56, u * 0.54, 3.61, 0.12, 0.12, 7.22, oak);
  for (let j of seq(15)) truss.box(0, -0.55, j * 0.42, 1.22, 0.13, 0.1, oak);
  for (let j of seq(12)) {
    const p = (t) => [-k * 6.27 * (1 - cos((t * PI) / 24)), 0, 7.8 * sin((t * PI) / 24)];
    truss.rod(p(j), p(j + 1), 0.21, 'lumber#7b4932', 6, 0.21, false);
  }
  for (let j of seq(18))
    g.rod(
      [k * 9.49, 1 + j * 0.4, 0.26],
      [k * 9.49, 1 + j * 0.4, 10.6],
      0.21,
      j % 2 ? 'canvas#302f35' : 'canvas#382e34',
      7,
      0.21,
      false,
    );
  for (let j of seq(8)) g.rod([k * 8.91, 2 + j * 0.18, 1], [k * 8.91, 2 + j * 0.18, 11], 0.027, 'canvas#bba281', 4);
  s.lamp(k * 6, 1, 5.18, 3200, 9, 0x42bde5);
  for (let i = 0; i < 4; i++) {
    const x = k * (1.24 + i * 1.46);
    g.rod([x, -2.83, stage], [x, -2.83, stage + 0.18], 0.144, bronze, 10);
    g.rod([x, -2.83, stage + 0.18], [x, -2.83, stage + 0.21], 0.124, light, 10);
    s.lamp(x, -2.76, stage + 0.41, 168, 3.2, 0xffb674);
  }
  s.lamp(k * 4, -0.56, 7.27, 5400, 9, 0xffb16b);
  s.lamp(k * 3.14, 6.37, 4.6, 1420, 7.64, 0x4294b3);
  s.banner(9.12 * k, 5, 5.7, (k * PI) / 2);
}
for (let j = 0; j < 5; j++) {
  const riser = slab('house', -7, -10.75 + j, 7, -9.75 + j, stage + 0.3 * (4 - j), dark, 0, {
    ...props,
    t: stage - z + 0.3 * (4 - j),
    supports: [boxes[18], boxes[19]],
  });
  for (let i = 0; i < 18; i++) riser.top.chair((i - 8.5) * 0.71, 0, 0, PI);
}
s.place('Orchestra pit', 0, -4.37, z);
s.place('Revolve', 0, 2, stage);
s.route('Pit', [-8, -4.38, z], [8, -4.38, z]);
const fly = [];
for (let j = 0; j < 3; j++) {
  const y = 1 + j * 2.3;
  const bar = s.wall('fly batten', [-6.3, y], [6.3, y], 9.4, 9.54, black, 2, {
    ...inner,
    t: 0.13,
    kind: 'rail',
    build: 'railing',
    supports: tower,
  });
  for (let t of sides) bar.box(t * 5, 0, 6.6, 0.035, 0.035, 13.2, steel);
  const x = j === 0 ? -4 : j === 1 ? 4 : 0;
  const flat = s.wall(
    'painted flat',
    [x - 2, y],
    [x + 2, y],
    j === 2 ? 4.31 : 5.7,
    9.38,
    j === 2 ? 'canvas#c19862' : 'canvas#bf8370',
    2,
    { ...inner, build: 'studSiding', t: 0.11, supports: [bar] },
  );
  const a = flat.foot.at(0, 0, 0, PI);
  for (let i of seq(3)) for (let k of sides) a.box(1.07 * k, 0.071, 0.66 + i * 1.03, 0.97, 0.025, 0.67, 'paint#374e61');
  a.box(0, 0.08, 1.01, 0.71, 0.065, 2.02, wine);
  a.box(0, 0.086, 3.4, 3.93, 0.04, 0.46, bone);
  a.text(j === 2 ? NAMES['TEXAS STATE'] : NAMES.ARBA, 0, 0.119, 3.4, 3, 0.31, wine, true);
  if (j === 2) for (let i of seq(7)) a.box(-1.8 + i * 0.6, 0.076, 4.51, 0.16, 0.05, 1.67, door);
  brush(a, j, s);
  s.place('Fly ' + j + ' impact', x, y, stage);
  fly.push({ bar: bar.id, flat: flat.id, position: s.world([x, y, stage]) });
}
for (let j of seq(14)) {
  g.box(0, j - 6, 10.72, 18, 0.09, 0.09, steel);
  g.box(j - 6.5, 1.4, 10.59, 0.1, 14, 0.1, steel);
}
s.place('House', 0, -9.42, stage + 0.9);
s.place('West lobby', -16, 0, z);
s.route('West lobby', [-24.5, 0, z], [-10.2, 0, z]);
s.shot('house', [0.1, -8.04, 4.01], [0, 1, 5.21], 68);
s.shot('scaffold', [2, -6.9, 3.96], [0, 5, 5.7], 64);
s.shot('lobby', [-22, 0, 1.92], [-12, 2, 2.02]);
s.shot('shop', [0, 12, 1.93], [5, 17, 1.74]);
for (let k of sides) {
  const paint = g.at(5 * k, 16, z + 0.97);
  for (let j of seq(4)) {
    const m = paint.at(-1.35 + j * 0.33, 0);
    m.rod([0, 0, 0], [0, 0, 0.29], 0.115, steel, 10);
    m.rod([0, 0, 0.03], [0, 0, 0.225], 0.122, [red, blue, cream, oak][j], 10);
    m.rod([0, 0, 0.29], [0, 0, 0.31], 0.098, [red, blue, cream, oak][j], 10);
  }
  const flat = g.at(6.41 * k, 18, z, 0.25 * k);
  for (let t of sides) flat.box(t * 0.77, 0, 1.91, 0.083, 0.13, 3.82, oak);
  for (let j of seq(5)) flat.box(0, 0, 0.09 + j * 0.89, 1.54, 0.079, 0.086, oak);
  flat.rod([-0.77, 0, 0], [0.77, 0, 3.8], 0.058, oak, 4);
}
s.shot('studio', [4.5, -13.2, 1.85], [10, -16, 1.4]);
s.shot('vanity', [-11, -8.24, 1.76], [-12.6, -11.9, 1.79]);
s.shot('booth', [1.23, -12.36, 7.51], [0.02, -9.73, 7.02], 66);
// The two stairs reach opposite gallery doors. Keep the bridge panels last so cue IDs stay stable.
for (const [x, y] of [
  [-16.4, 13.25],
  [14.38, 17.52],
]) {
  const k = Math.sign(x);
  const a = [13 * k, 12.6, gallery],
    b = [x, y, gallery],
    c = [x * 1.06, y * 1.06, gallery];
  s.ramp('upper landing bridge', a, c, 2.26, vinyl, 1, { ...inner, kind: 'floor' });
  s.route('Upper ring ' + k, a, b, c);
  s.place('Upper ring ' + k, ...c);
  s.route('Booth ' + k, [k * 8, -8, gallery], [k * 8, -10.1, gallery], [k * 5, -10.1, gallery], [0, -10.1, gallery]);
}
s.route('Dressing B', [-11, -14, z], [-7, -14, z], [-3, -14, z]);
stageDressing(s, g, stage);
workroom(s, g, z);
s.shot('mirror', [-12.38, -11.46, 1.96], [-12.38, -7.5, 1.84], 54);
s.shot('mirrorB', [-7.38, -16.46, 1.96], [-7.38, -12.5, 1.84], 54);
s.shot('studio', [4.86, -12.18, 2.02], [8.52, -14.31, 2.36], 73);
s.shot('shop', [1.6, 13.1, 1.98], [5, 16.46, 1.97], 61);
s.shot('vanity', [-10.54, -8.72, 1.94], [-12.36, -11.97, 1.83], 55);
for (let t of sides) {
  const q = g.at(-12.47, t * 3.26, 1.97, PI / 2);
  q.box(0, 0, 0, 1.5, 0.12, 2.14, black);
  q.box(0, 0.09, 0, 1.39, 0.084, 2.04, t < 0 ? blue : wine);
  q.text(t < 0 ? 'OTHELLO' : 'TWELFTH NIGHT', 0, 0.15, 0.3, 1.2, 0.2, bone, true);
  q.box(0, 0.15, -0.33, 1.03, 0.07, 0.074, 'paint#c6a259');
}

s.lamp(-12.88, 0, 3.96, 1020, 5.5);
s.lamp(1, -11, 8.65, 490, 4.2);
s.lamp(-1.6, -11.93, 8.61, 320, 4.6);
for (const t of sides) {
  s.lamp(3.8 * t, -1.67, 4.79, 2520, 7.35, 0xffc786);
  s.lamp(2.7 * t, 7.24, 5.62, 2700, 6.1, 0xffae63);
  s.lamp(6.02 * t, 4.11, 4.04, 1430, 5.55, 0x67aff3);
  s.lamp(8.06 * t, 3.17, 3.8, 530, 4, 0xffcaa6);
  s.lamp(4.14 * t, -8, 5.16, 480, 4.5, 0x659ac7);
  const door = g.at(t * 10, 0, 3.41, (t * PI) / 2);
  door.box(0, 0, 0, 1.04, 0.21, 0.36, 'paint#76242b');
  door.text('EXIT', 0, 0.114, 0, 0.74, 0.202, 'paint#ffae81!0.12');
}
s.lamp(7.37, -13.96, 4.22, 901, 5.1, 0xffedcc);

for (let k of sides) {
  const q = g.at(6.22 * k, 6.18, stage);
  for (let j = 0; j < 5; j++) {
    q.rod([-0.56, -0.65, j * 1.13], [0.56, -0.65, j * 1.13 + 1.11], 0.058, oak, 5);
    q.box(0, -0.65, j * 1.13, 1.37, 0.176, 0.097, oak);
  }
  s.lamp(k * 2.8, 1.41, 4.69, 3200, 6.9, 0xffd89d);
  s.lamp(k * 3.9, 7.8, 5.57, 2450, 5.46, 0xff8d50);
  s.lamp(k * 2, -7.41, 4.86, 570, 4.57, 0xffca94);
}
for (let t of sides) {
  const f = g.at(t * 5.93, -2.44, stage);
  f.rod([0, -0.135, 0.32], [0, -0.135, 6.62], 0.034, 'canvas#c39656', 6);
  if (t === 1)
    for (let j = 0; j < 7; j++) {
      const q = g.at((j - 3.12) * 1.71, -2.64, 8.59);
      for (let i = 0; i < 10; i++) {
        let v = (j) => [j * 0.171, -0.046, -0.294 * sin((j * PI) / 10)];
        q.rod(v(i), v(i + 1), 0.022, 'canvas#daa954', 5, 0.022, false);
      }
    }
}
s.shot('studio', [5.04, -12.46, 2], [8.13, -15.04, 2], 65);
s.shot('gallery', [0, 1.66, 3.53], [0, -9, 3.97], 62);
s.shot('house', [0, -8.41, 4.32], [0, 1, 5.27], 64);
s.extra = {
  traps,
  fly,
  spots: [s.world([-4, -4, 9.1]), s.world([4, -4, 9.1])],
  probes: [
    [-16, -17, 0.3],
    [16, 17, 10.5],
  ],
};
await s.save(`The active Mainstage and Studio are flexible black boxes. The room list is documented. All interior positions, the pit, seating, stage machinery and lights are fight design. The PAC shares this model and reaches 29.55 m above the theatre datum, explaining the compiler height warning. The pond uses terrain water. The bridge decks follow surveyed landings. Fountain spray and bare trees are static approximations.

Use World.collapse with local panels ${traps.join(' or ')} to open a trap. Break a fly bar to release its scenery. Panel pairs (bar to flat) are ${fly.map((p) => p.bar + ' to ' + p.flat).join(', ')}. The stage cue and lighting controls are in show.mjs. Site coordinates and test paths are in site.json.`);
