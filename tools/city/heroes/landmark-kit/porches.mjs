// Porches and service edges in the building frame. Keep paths and parking outside
// the building clear for the terrain crew and the shared drivable car roster.
import { seq, sides, sin, cos, min, max, ceil, turn, bronze, steel, bone, black } from '../theatre-center/kit.mjs';
import { cast, stone, doorPair } from './parts.mjs';
const rail = 'paint#353735',
  pot = 'paint#a7543e';
function plant(q, seed, n = 10) {
  q.rod([0, 0, 0], [0, 0, 0.32], 0.147, pot, 7, 0.204);
  q.rod([0, 0, 0.32], [0, 0, 0.341], 0.18, 'paint#423a30', 7);
  for (let i = 0; i < n; i++) {
    const p = q.at(0, 0, 0.329, seed + i * 2.4),
      h = 0.22 + 0.23 * sin(i + seed) ** 2,
      d = 0.16 + 0.18 * cos(i * 7) ** 2;
    const f = [
      [-0.019, 0, 0],
      [0.059, d * 0.55, h * 0.87],
      [0, d, h],
      [-0.052, d * 0.55, h * 0.81],
    ];
    p.face(i % 3 ? 'canvas#637743' : 'canvas#8c9345', ...f);
    p.face('canvas#46572e', ...f.reverse());
  }
}
export function balcony(q, seed, w) {
  const side = seed % 2 ? 1 : -1;
  if (seed % 4 === 0 || seed % 3 === 2) plant(q.at(0.33 * w * side, 0.73), seed, 7);
  if (seed % 3 === 0) {
    const p = q.at(-side * 0.216 * w, 0.648, 0, 0.22 * side);
    p.box(0, 0, 0.41, 0.49, 0.426, 0.055, 'canvas#86453c');
    p.box(0, -0.205, 0.71, 0.492, 0.055, 0.42, 'canvas#88453c');
    for (let t of sides) p.rod([t * 0.21, -0.23, 0], [t * 0.21, 0.14, 0.44], 0.025, rail, 4, 0.025, false);
    for (let t of sides) p.rod([t * 0.21, 0.23, 0], [t * 0.21, -0.214, 0.9], 0.022, rail, 4, 0.022, false);
  } else if (seed % 3 === 1) {
    const p = q.at(0.13, 1.29, 1.08);
    for (let i of seq(6)) {
      const at = (j, z) => [(j - 3) * 0.126, 0.047 * cos(j * 2 + seed), z - 0.055 * sin(j * 0.83)];
      p.face(
        i === 1 ? 'canvas#e4d8ba' : seed % 2 ? 'canvas#745369' : 'canvas#4f7772',
        at(i, 0),
        at(i + 1, 0),
        at(i + 1, -0.63),
        at(i, -0.63),
      );
    }
  }
}
export function edgeDetails({ g, grade, e, v, level, height }) {
  const seed = v.i;
  for (let side of sides) {
    const x = side * min(7.2, max(2.28, e.len * 0.41)),
      y = 0.81,
      z = grade(x, y);
    const p = g.at(x, y, z);
    if (v.group === 'river' && side < 0) {
      const f = g.at(1.531, 0.35, level + 1.64);
      f.box(0, 0, 0, 0.491, 0.076, 0.231, rail);
      f.text(String((seed % 800) + 101), 0, 0.042, 0, 0.343, 0.137, bone);
      f.box(0, 0.022, 0.327, 0.204, 0.204, 0.171, 'paint#ffe8b5!0.067');
      f.box(0, 0.03, 0.442, 0.267, 0.283, 0.061, bronze);
    }
    if ((side === 1) === (seed % 2 === 0)) {
      p.box(0, 0, 0.496, 0.61, 0.654, 0.918, 'paint#36524c');
      p.box(0, 0, 0.961, 0.662, 0.681, 0.103, rail);
      p.box(0, 0.334, 0.705, 0.263, 0.023, 0.148, 'paint#d1cbb6', 16);
      for (let t of sides) p.rod([t * 0.239, 0, 0.127], [t * 0.342, 0, 0.127], 0.131, black, 8);
      if (v.group === 'river') {
        const meter = p.at(-side * 0.83, -0.56);
        meter.box(0, 0, 1.34, 0.37, 0.223, 0.521, 'steel#8d9595');
        meter.rod([0, 0, 1.37], [0, 0.196, 1.37], 0.124, bone, 9);
        meter.rod([0, 0, -0.2], [0, 0, min(3.58, height - 0.25)], 0.041, steel, 5);
      }
    } else {
      plant(p, seed);
      const strip = p.at(-side * 1.06, 0.21, 0.012);
      strip.box(0, 0, 0.069, 1.48, 0.91, 0.18, 'paint#534238');
      for (const t of sides) strip.box(0, 0.44 * t, 0.139, 1.54, 0.081, 0.26, stone);
      for (let i of seq(3)) plant(strip.at((i - 1) * 0.447, 0.06, 0.084), i + seed, 8);
    }
    if (v.group === 'river' && e.len > 8) {
      g.box(x, 0.19, (height + z) * 0.5, 0.117, 0.151, height - z, 'paint#816357', 58);
      g.rod([x, 0.21, z + 0.52], [x, 0.44, z + 0.15], 0.075, 'paint#816357', 4);
    }
  }
  if (v.group === 'river') {
    const p = g.at(-1.02, 0.541, level + 0.115);
    p.box(0, 0, 0.17, 0.58, 0.389, 0.334, 'osb#bb895a');
    p.box(0, 0, 0.339, 0.078, 0.396, 0.009, 'paint#c7ad7e');
    p.box(-0.123, 0.041, 0.344, 0.128, 0.163, 0.011, bone);
  }
}
// Return walls, a recessed door, the actual flight and an upper landing.
// The open part of the front wall receives the same packed hole as the mesh.
export function breezeway(s, wall, e, w, z, dz, height) {
  const local = (u, v, h) => turn([u, v, h], e.angle, [e.x, e.y]);
  const owner = { supports: [wall] },
    m = 'stucco#b4a68d',
    width = w - 0.25;
  const rise = dz - 0.06,
    run = rise * 1.45,
    back = -run - 1.44;
  const g = wall.global.at(e.x, e.y, 0, e.angle);
  for (let k of sides)
    s.wall('breezeway return', local((k * width) / 2, 0), local((k * width) / 2, back), -0.35, height - 0.28, m, 0, {
      ...owner,
      t: 0.13,
    });
  s.wall('rear door', local(-width / 2, back), local(width / 2, back), -0.35, height - 0.28, 'paint#615951', 0, {
    ...owner,
    t: 0.16,
  });
  const stairWidth = min(1.45, width - 0.37);
  const steps = ceil(rise / 0.169);
  const q = g.at(0, 0, z);
  const landing = local(0, back + 0.673, z + rise);
  const [x, y] = landing;
  s.floor('landing', x - width / 2, y - 0.76, x + width / 2, y + 0.864, z + rise, cast, 1, { ...owner, t: 0.14, a: e.angle });
  s.ramp('outside stair', local(0, 0.021, z), local(0, -run, z + rise), stairWidth, cast, 0, { ...owner, t: 0.1 });
  for (let j = 0; j < steps; j++)
    q.box(
      0,
      (-(j + 0.5) * run) / steps,
      (rise * (j + 0.5)) / steps,
      stairWidth,
      run / steps + 0.004,
      rise / steps + 0.02,
      cast,
      18,
    );
  for (let k of sides) {
    const u = k * (stairWidth / 2 - 0.05);
    for (let i = 0; i <= 4; i++) q.box(u, (-i * run) / 4, (rise * i) / 4 + 0.478, 0.044, 0.047, 1.04, rail);
    q.rod([u, 0, 1.01], [u, -run, rise + 1.01], 0.036, rail, 6);
  }
  doorPair(q.at(0, back + 0.17, rise), 1.328, 'paint#503f35');
  q.box(0, back + 0.311, rise + 1.49, 0.17, 0.054, 0.114, bone);
  q.box(0, -0.49, height - z - 0.43, width, 1.19, 0.096, 'paint#514841');
  q.box(0, -0.46, height - z - 0.508, 0.78, 0.196, 0.058, 'paint#ffe4b5!0.16');
  s.place('Stair landing', ...landing);
}

// Winter storage. Covered bodies occupy only photographed, off-lane spaces.
// These are static breakable props. Leave the active car roster to vehicles.
const bays = {
  'oaks-c21268': [
    [-30, -8, 1.56],
    [-30, -16.74, -1.57],
  ],
  'country-c22693': [[-23.95, -5.8, 0.68]],
  'villa-c21158': [
    [-8.8, 14.05, 0.018],
    [5.94, 14.1, 3.095],
  ],
};
export function storage(s, v, terrain) {
  for (const [j, [x, y, yaw]] of (bays[v.key] ?? []).entries()) {
    const [X, Y, Z] = s.world([x, y, 0]);
    const ground = terrain.terrainHeight(X, Z) - Y;
    const p = s.panel('winter cover', [x, y, ground + 0.724], yaw, [1.81, 1.4, 4.35], 'partition', 'metalSheet', 0);
    const q = p.at(0, 0, -0.724);
    const paint = ['canvas#898982', 'canvas#50616c', 'canvas#847e73'][(v.i + j) % 3];
    const shape = [
      [-2.17, 0.724],
      [-1.96, 0.86],
      [-1.54, 0.941],
      [-1.02, 1.262],
      [-0.7, 1.461],
      [0.32, 1.49],
      [0.55, 1.425],
      [1.08, 0.993],
      [1.41, 0.883],
      [1.95, 0.814],
      [2.19, 0.702],
    ];
    for (let k = 0; k < shape.length - 1; k++) {
      const point = (i, t) => {
        const [y, h] = shape[i],
          fall = Math.abs(t),
          x = (0.891 - 0.076 * (h - 1)) * Math.min(1, fall * 0.316);
        const z = fall === 5 ? 0.338 + 0.046 * sin(i * 8) : fall === 4 ? 0.58 : h - (fall / 3) ** 3 * 0.124;
        return [Math.sign(t) * (x + 0.023 * sin(i * 3.97 + t)), y, z];
      };
      for (let t = -5; t < 5; t++) {
        q.face(paint, point(k, t), point(k, t + 1), point(k + 1, t + 1), point(k + 1, t));
        if (k === 0 || k === 9) {
          const i = k === 0 ? 0 : 10;
          const patch = [[0, shape[i][0], 0.367], point(i, t), point(i, t + 1)];
          q.face(paint, ...(k === 0 ? patch.reverse() : patch));
        }
      }
      for (let t of sides) q.rod(point(k, t * 5), point(k + 1, t * 5), 0.016, 'canvas#393a38', 4, 0.016, false);
    }
    q.box(0, 0, 0.306, 1.61, 4.11, 0.22, black);
    for (let t of sides)
      for (let k of sides) {
        q.rod([0.576 * t, 1.382 * k, 0.334], [t * 0.876, 1.382 * k, 0.334], 0.345, black, 14);
        q.rod([0.871 * t, 1.382 * k, 0.334], [t * 0.88, 1.382 * k, 0.334], 0.198, 'steel#666461', 12);
      }
    s.place('Stored car ' + (j + 1), x, y, ground);
  }
}

// Low planting follows the wall of a single bay. Leave the perpendicular
// route to terraces, entrances, and utility cabinets unobstructed.
export function foundation(g, w, seed, floor, offset = 0) {
  const p = g.at(offset, 0.83, floor);
  const W = min(w - 0.4, 2.55);
  p.box(0, 0, 0.013, W, 0.836, 0.21, 'paint#514337');
  for (let t of sides) p.box(0, 0.421 * t, 0.094, W, 0.091, 0.122, 'lumber#72543e');
  for (let j = 0; j < 6; j++) {
    const x = (j / 5 - 0.5) * (W - 0.26);
    const a = p.at(x, 0.159 * sin(j + seed), 0.061);
    for (let k = 0; k < 8; k++) {
      const r = a.at(0, 0, 0, 2.41 * k + j),
        d = 0.19 + 0.09 * cos(k + j),
        H = 0.322 + 0.119 * sin(3 * k + seed + j);
      const points = [
        [0, 0, 0],
        [0.066, d * 0.65, H * 0.81],
        [0, d, H],
        [-0.071, d * 0.52, H * 0.79],
      ];
      r.face(k % 2 ? 'canvas#6a7847' : 'canvas#585f36', ...points);
      r.face(k % 2 ? 'canvas#9c9f57' : 'canvas#526041', ...points.reverse());
    }
  }
}
export function apartmentWall(g, w, h, seed, type, ground) {
  if (w < 1.9) return;
  const service = seed % 5;
  const x = (seed % 2 ? 1 : -1) * (w / 2 - 0.231);
  if (service === 0 || service === 3) {
    g.box(x, 0.192, h * 0.499, 0.123, 0.114, h, 'paint#907965', 26);
    for (let j = 0; j < h - 1; j += 2.06) g.box(x, 0.228, j + 0.61, 0.139, 0.11, 0.052, steel, 26);
    g.rod([x, 0.19, ground + 0.43], [x, 0.414, ground + 0.129], 0.067, 'paint#8d7561', 4);
  }
  if (service === 1 && w > 2.75) {
    const meter = g.at(x, 0.21, ground + 0.214);
    meter.box(0, 0, 0.443, 0.221, 0.153, 0.516, steel);
    meter.rod([0, 0, -0.206], [0, 0, 1.94], 0.034, 'paint#57594e', 5);
    meter.rod([0, 0, 0.523], [0, 0.154, 0.523], 0.086, black, 9);
    meter.rod([0, 0.154, 0.523], [0, 0.181, 0.523], 0.071, bone, 9);
  }
  if (service === 4 && w > 3.7) {
    g.box(-x, 0.26, 0.56, 0.514, 0.34, 0.941, 'corrugated#666a6b');
    g.box(-x, 0.27, 1.05, 0.548, 0.35, 0.061, 'paint#4f5151');
    for (let n of seq(4)) g.box(-x, 0.445, 0.461 + n * 0.086, 0.46, 0.044, 0.024, black, 18);
  }
  if ((service === 2 || (type === 'country' && service === 3)) && w > 2.55) foundation(g, w, seed, ground);
}
