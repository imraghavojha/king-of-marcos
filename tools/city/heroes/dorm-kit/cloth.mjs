import { seq, sides, PI, sin, cos, abs, max, min, bone, black, bronze } from '../theatre-center/kit.mjs';

const linen = ['canvas#92a7a1', 'canvas#933e4b', 'canvas#4c7287', 'canvas#b17643', 'canvas#694a67'];
const cotton = 'canvas#e1ddd3';
function lead(b, points, mat = black, r = 0.006) {
  for (let i = 1; i < points.length; i++) b.rod(points[i - 1], points[i], r, mat, 5, r, false);
}
// A rounded sewn shell with a depressed centre and a gathered seam at mid-height.
function cushion(g, w, d, h, m, sag = 0) {
  const ring = (a, u, z) => {
    const power = (x) => Math.sign(x) * Math.pow(abs(x), 0.36);
    const x = power(cos(a)),
      y = power(sin(a));
    return [0.5 * w * u * x, 0.5 * d * u * y, z * h + sag * (u * u - 1) + 0.006 * sin(a * 6) * u];
  };
  const layers = [
    [0.78, -0.45],
    [0.98, -0.34],
    [1, 0],
    [0.986, 0.29],
    [0.84, 0.46],
    [0.46, 0.54],
    [0.04, 0.56],
  ];
  let prev;
  for (const [u, z] of layers) {
    const row = seq(16).map((i) => ring((i * PI) / 8, u, z));
    if (prev)
      for (let i of seq(16)) {
        let j = (i + 1) % 16;
        g.face(m, prev[i], prev[j], row[j], row[i]);
      }
    else g.face(m, ...[...row].reverse());
    prev = row;
  }
  g.face(m, ...prev);
}
export function bedding(b, k, n, loft, kind) {
  const phase = n * 2.11 + k * 1.4 + kind.length;
  const idx = (n + kind.length + k + 2) % linen.length,
    quilt = linen[idx];
  const sheet = ['canvas#d5d8d3', 'canvas#d8c4ad', 'canvas#afb4b9'][n % 3];
  const q = b.at(0, 0, loft);
  cushion(q.at(0, 0, 0.088), 0.911, 1.972, 0.179, sheet, 0.049);
  const pillow = q.at(0.043 * k, 0.72, 0.253, 0.17 * sin(phase));
  cushion(pillow, 0.714, 0.398, 0.179, cotton);
  cushion(q.at(-0.064 * k, 0.563, 0.315, -0.173 * cos(phase)), 0.55, 0.318, 0.181, linen[(idx + 2) % 5]);
  // Bed covers run from the wall to the free edge and down to a scalloped hem.
  const end = 0.07 + sin(phase) * 0.24;
  const point = (i, j) => {
    const u = i / 14,
      v = j / 15,
      drop = max(0, u - 0.78) / 0.22;
    let x = k * (0.41 - 1.124 * min(0.78, u) - 0.082 * sin(drop * 1.54));
    let y = -0.924 + v * (0.99 + end + 0.22 * sin(phase + u * 3.7) + 0.096 * cos(8 * u));
    const waves = 0.026 * sin(20 * u + 5 * v + phase) + 0.013 * sin(13 * v - 7 * u + phase) + 0.017 * cos(25 * v + u * 7);
    const roll = 0.106 * Math.exp(-((v - 0.84) ** 2) / 0.008);
    let z =
      0.246 +
      waves * 0.83 +
      roll -
      0.024 * sin(u * PI) -
      drop * (0.31 + 0.125 * sin(phase + v * 4) + 0.033 * cos(v * 14)) * (loft > 1 ? 0.82 : 1.24);
    if (drop) x += drop * (waves + 0.032 * cos(18 * v));
    return [x, y, z];
  };
  for (let i of seq(14))
    for (let j of seq(15)) {
      const a = [point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1)];
      const m = j === 14 || j === 11 || (j === 1 && n % 2) ? cotton : quilt;
      if (k > 0) a.reverse();
      q.face(m, ...a);
      if (i >= 10 || j >= 11) q.face(m, ...a.reverse());
      if (j === 14 || i === 13) {
        const x = i === 13 ? point(i + 1, j) : point(i, j + 1),
          y = point(i + 1, j + 1);
        q.rod(x, y, 0.012, sheet, 4, 0.012, false);
      }
    }
  // One side has packed a duffel. The other left a sweatshirt on the duvet.
  if (k < 0 && n % 3 !== 1) {
    const bag = q.at(0, -0.04, 0.388, -0.17);
    cushion(bag, 0.52, 0.39, 0.27, 'canvas#524339');
    for (let t of sides) {
      const x = 0.137 * t;
      lead(
        bag,
        [
          [x, -0.18, -0.06],
          [x, -0.16, 0.108],
          [x, 0, 0.15],
          [x, 0.16, 0.108],
          [x, 0.18, -0.06],
        ],
        bronze,
        0.019,
      );
    }
    lead(
      bag,
      [
        [-0.14, -0.125, 0.12],
        [-0.091, -0.129, 0.198],
        [0.101, -0.123, 0.19],
        [0.14, -0.121, 0.12],
      ],
      black,
      0.013,
    );
    bag.box(0.14, -0.183, 0.012, 0.113, 0.018, 0.066, bone);
  } else {
    const shirt = q.at(0.05, 0.184, 0.315, phase * 0.13);
    const cloth = linen[(idx + 3) % linen.length];
    cushion(shirt.at(0, 0, 0.029), 0.427, 0.547, 0.073, cloth);
    for (const t of sides) {
      const sleeve = shirt.at(t * 0.202, 0.085, 0.029);
      sleeve.rod([0, 0.096, 0], [t * 0.099, -0.128, 0.015], 0.091, cloth, 8, 0.069);
      sleeve.rod([t * 0.099, -0.128, 0.015], [-0.127 * t, -0.221, 0.081], 0.069, cloth, 8, 0.054);
    }
    shirt.rod([0, 0.18, 0.05], [0, 0.18, 0.088], 0.084, 'canvas#353035', 10);
    shirt.box(0, 0.019, 0.081, 0.228, 0.043, 0.011, cotton);
  }
}
export function blinds(w, width, h, n) {
  w.box(0, 0, h / 2, width + 0.13, 0.071, h + 0.16, 'paint#73644e');
  w.box(0, -0.045, h / 2, width, 0.02, h, 'paint#6e96ad!0.11');
  const count = 11 + (n % 4);
  for (let j = 0; j < count; j++)
    for (let i = 0; i < 4; i++) {
      const at = (u, v) => [
        (u / 4 - 0.5) * width,
        -0.093 - v * 0.05,
        h - 0.035 - (j * h) / 16 - 0.019 * sin(u * 0.79) - 0.032 * v - 0.006 * cos(j * 2 + u),
      ];
      let face = [at(i, 0), at(i + 1, 0), at(i + 1, 1), at(i, 1)];
      w.face(cotton, ...face);
      w.face(cotton, ...face.reverse());
    }
  for (let t of sides) w.box(t * width * 0.36, -0.112, h * 0.58, 0.01, 0.016, h * 0.85, 'canvas#c0af94');
  w.box(0, -0.117, h + 0.021, width + 0.086, 0.12, 0.066, bone);
  w.box(0, -0.111, h * (1 - count / 16), width + 0.02, 0.075, 0.041, bone);
  lead(
    w,
    [
      [width * 0.41, -0.133, h],
      [width * 0.42, -0.156, 0.19],
      [width * 0.396, -0.165, 0.141],
      [width * 0.371, -0.161, 0.18],
      [width * 0.39, -0.136, h],
    ],
    bone,
    0.005,
  );
}
export function hurry(q, study, n, kind) {
  const jackson = kind === 'Jackson',
    a = kind === 'Jacinto';
  const variant = (n + (jackson ? 0 : a ? 2 : 1)) % 4;
  const floor = q.at(jackson ? -0.42 : a ? -0.405 : 0.11, jackson ? 1.39 : 1.27, 0.049, 0.3 - variant * 0.25);
  for (let t of sides) {
    const shoe = floor.at(t * 0.11, t * 0.073, 0, t * 0.29);
    cushion(shoe.at(0, 0, 0.03), 0.127, 0.262, 0.062, bone);
    cushion(shoe.at(0, 0.018, 0.079), 0.121, 0.229, 0.085, linen[variant]);
    shoe.rod([0, 0.06, 0.095], [0, 0.06, 0.135], 0.04, black, 7);
    for (let l of seq(3)) shoe.box(0, -0.05 + l * 0.028, 0.119, 0.081, 0.008, 0.009, cotton);
  }
  const papers = q.at(0.031, 1.62, 0.046, 0.23);
  for (let i = 0; i <= variant; i++) {
    const p = papers.at(0.18 * sin(4 * i), i * 0.094, i * 0.006, 0.71 * i);
    p.box(0, 0, 0, 0.197, 0.256, 0.005, bone);
    p.box(0, 0.07, 0.004, 0.155, 0.024, 0.002, 'paint#792437');
    for (let j = 0; j < 5; j++) p.box(-0.013, -j * 0.015, 0.005, 0.125 - j * 0.009, 0.004, 0.002, bronze);
  }
  const x = a ? -0.202 : 0.198;
  lead(
    study,
    [
      [x, 0.04, 0.018],
      [x * 1.5, 0.04, 0.011],
      [x * 1.65, -0.06, 0.015],
      [x * 1.1, -0.18, 0.009],
      [x * 1.15, -0.329, 0.011],
      [x * 1.19, -0.38, -0.29],
      [x * 1.28, -0.39, -0.73],
      [x * 1.89, -0.51, -0.76],
      [x * 2.38, -0.4, -0.76],
    ],
    black,
    0.007,
  );
  study.box(2.39 * x, -0.41, -0.744, 0.061, 0.101, 0.032, bone);
  const cup = study.at(-0.344, -0.098, 0.011);
  cup.rod([0, 0, 0], [0, 0, 0.174], 0.047, 'paint#78313c', 10, 0.061);
  cup.rod([0, 0, 0.174], [0, 0, 0.185], 0.066, bone, 12);
  cup.rod([0, 0, 0.184], [0.014, 0.032, 0.264], 0.005, bronze, 6);
  // An open drawer, a note from home, or a half-unpacked crate.
  if (jackson) {
    const t = q.at(-1.47, 3.38, 0.53);
    t.box(0, 0, 0, 0.54, 0.49, 0.04, bronze);
    t.box(0, -0.235, 0.058, 0.59, 0.05, 0.168, 'lumber#b17c52');
    for (let i of seq(3)) cushion(t.at(i * 0.157 - 0.142, -0.01, 0.091), 0.189, 0.321, 0.144, linen[(i + n) % 5]);
  } else {
    const p = q.at(a ? -0.87 : 0.24, a ? 1.33 : 3.26, 0.043);
    p.box(0, 0, 0.139, 0.346, 0.244, 0.28, 'osb#ba9269');
    for (let i of seq(4)) p.box(i * 0.075 - 0.112, 0, 0.328, 0.071, 0.183, 0.19 + i * 0.044, linen[(i + n) % 5]);
  }
}

// Different departure stories per bed, with a shared cloth profile.
export function packing(q, kind, n, w, d) {
  const jackson = kind === 'Jackson',
    tower = kind === 'Tower';
  const side = (n % 2 ? 1 : -1) * (tower ? 1 : -1),
    accent = linen[(kind.length + n) % 5];
  // Flat reminder taped beside the sill. The room number stays on the door.
  const target = q.at(jackson ? w / 2 - 0.08 : tower ? -0.84 : 0.88, jackson ? 3.26 : d - 0.268, 1.65, jackson ? PI / 2 : PI);
  if (jackson || !tower) {
    target.box(0, 0, 0, 0.351, 0.013, 0.438, 'paint#e3c478');
    target.box(0.07, 0.012, 0.211, 0.122, 0.012, 0.047, 'paint#a58162');
    target.text(['RIDE AT 5', 'CALL HOME', 'DO NOT PACK', 'KEYS'][n % 4], 0, 0.009, 0.106, 0.29, 0.054, black);
    for (let j of seq(3)) target.box(-0.037, 0.011, -0.011 - j * 0.043, 0.191 - 0.035 * j, 0.004, 0.01, bronze);
  }
  if (jackson) {
    // A looping garland someone didn't get time to take down.
    const p = q.at(0, 4.09, 2.81);
    let last = [-1.78, 0, 0];
    for (let j = 1; j <= 24; j++) {
      const x = -1.78 + (j * 3.56) / 24,
        t = [x, -0.05 - 0.046 * cos(j * 0.71), -0.29 * abs(sin((j * PI) / 12))];
      p.rod(last, t, 0.006, black, 4, 0.006, false);
      const [a, b, c] = t;
      p.rod(t, [a, b, c - 0.051], 0.022, ['paint#e77a54!0.55', 'paint#fff4b4!0.78', 'paint#61a982!0.59'][j % 3], 6, 0.014);
      last = t;
    }
    const x = -0.67 * side,
      top = q.at(x, 3.88, 0.832);
    for (let j of seq(3))
      top.at(0, j * 0.015, j * 0.052, 0.1 * j).box(0, 0, 0.016, 0.341, 0.27, 0.047, j % 2 ? accent : bronze);
    top.rod([0.314, 0, 0], [0.314, 0, 0.23], 0.092, 'paint#a75d40', 10, 0.125);
    for (let i of seq(9)) {
      const leaf = top.at(0.314, 0, 0.21, i * 2.4),
        z = 0.19 + 0.172 * sin(i);
      leaf.face('canvas#445734', [0, 0, 0], [-0.051, 0.13, z], [0, 0.21, z + 0.04], [0.061, 0.13, z]);
      leaf.face('canvas#738645', [0, 0, 0], [0.061, 0.13, z], [0, 0.21, z + 0.04], [-0.051, 0.13, z]);
    }
  }
  if (!jackson || n % 2) {
    // A blue jean leg catches on the end rail. The free cuff hangs over the end.
    const p = q.at(w / 2 - 0.51, (jackson ? 1.96 : tower ? 2.44 : 2.46) - 0.978, 1.571);
    const denim = ['canvas#455779', 'canvas#90514a', 'canvas#375359'][n % 3];
    const v = (i, j) => {
      const u = i / 6,
        t = j / 12;
      return [
        u * 0.391 - 0.225 + 0.046 * sin(5 * t),
        0.186 - 0.34 * min(t * 2.81, 0.746) + 0.031 * sin(u * 18 + t * 2),
        0.017 - 0.83 * max(0, t - 0.21) + 0.033 * sin(u * 7 + t),
      ];
    };
    for (let i of seq(6))
      for (let j of seq(12)) {
        const f = [v(i, j), v(i + 1, j), v(i + 1, j + 1), v(i, j + 1)];
        p.face(j === 11 ? 'canvas#7688a0' : denim, ...f);
        p.face(denim, ...f.reverse());
      }
    for (let i of [0, 6])
      lead(
        p,
        seq(13).map((j) => v(i, j)),
        'canvas#b39c78',
        0.005,
      );
  }
  // Circuit diagram or art-class print on the side wall, out of reach of the door.
  const poster = q.at(-w / 2 + 0.067, jackson ? 1.04 : 2.78, jackson ? 1.87 : 2.12, -PI / 2);
  poster.box(0, 0, 0, 0.665, 0.018, 0.912, 'paint#f0e6d3');
  poster.box(0, 0.016, 0, 0.592, 0.012, 0.833, 'paint#243746');
  poster.rod([-0.095, 0.032, 0.074], [-0.095, 0.038, 0.074], 0.164, accent, 14);
  for (let j of seq(6)) poster.box(0, 0.048, -0.083 + j * 0.032, 0.521 - 0.024 * j, 0.015, 0.013, 'paint#edbe76');
  poster.text(jackson ? 'WINTER SHOW' : tower ? 'DEC 16' : 'LAST BUS', 0, 0.034, -0.253, 0.488, 0.079, cotton);
  for (let t of sides) poster.box(0.244 * t, 0.017, 0.431, 0.081, 0.018, 0.077, 'paint#c3ab7d');
}
export function suitcase(b, n, kind) {
  const seed = n + kind.length;
  for (let j of seq(4)) {
    const p = b.at(0.091 * sin(seed + j * 3), j * 0.088 - 0.137, 0.216 + 0.027 * j, 0.12 * cos(j + seed));
    cushion(p, 0.252, 0.167, 0.116, linen[(seed + j) % 5]);
  }
  for (let t of sides)
    lead(
      b,
      [
        [0.2 * t, -0.312, 0.198],
        [0.172 * t, -0.224, 0.284],
        [0.097 * t, 0.13, 0.341],
        [0.165 * t, 0.218, 0.293],
      ],
      bronze,
      0.012,
    );
  b.box(0.024, 0.192, 0.381, 0.136, 0.012, 0.082, bone);
  b.box(0.024, 0.181, 0.399, 0.098, 0.008, 0.018, 'paint#714435');
}
