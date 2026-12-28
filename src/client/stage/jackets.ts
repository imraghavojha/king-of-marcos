import { BufferGeometry, Float32BufferAttribute, Color } from 'three/webgpu';
import type { Vec3 } from '../../shared/types.ts';
import { type Part, blue, brass, oak, steel, tar } from './kit.ts';

const { sin, cos, PI } = Math;
const dyes = [blue, 0xa23428, 0x748286, 0x414934, 0xc39453];
const sides = [-1, 1];

/** Rings run from the hem upwards, then turn back inside at the collar and cuffs.
 * The same corners carry the shade inside folds, so all five coats share the rail's material. */
function jacket(p: Part, j: number) {
  const hue = dyes[j], wool = new Color(hue), dark = new Color(0x17161b);
  const pos: number[] = [], index: number[] = [], own: number[] = [];
  const x = (j - 2) * 0.61, yaw = [-0.22, -0.06, 0.1, -0.18, 0.24][j];
  const at = (u: number, y: number, v: number): Vec3 => [x + u * cos(yaw) + v * sin(yaw), y, v * cos(yaw) - u * sin(yaw)];
  const shell = (n: number, rows: number, point: (i: number, a: number) => [Vec3, number]) => {
    const start = pos.length / 3;
    for (let i = 0; i < rows; i++) for (let k = 0; k < n; k++) {
      const [v, light] = point(i, 2 * PI * k / n);
      pos.push(...v);
      const base = light < 0 ? dark : wool;
      own.push(base.r * Math.abs(light), base.g * Math.abs(light), base.b * Math.abs(light), 1);
      if (i === 0) continue;
      const a = start + (i - 1) * n + k, b = start + (i - 1) * n + (k + 1) % n;
      index.push(a, b, a + n, b, b + n, a + n);
    }
  };
  const hem = [0.89, 1.045, 1.005, 0.83, 0.965][j];
  // Height, half-width, loft, shade. A narrow rib-knit waistband gathers the body.
  const body = [
    [hem + 0.02, 0.025, 0.012, -0.4], [hem, 0.197, 0.073, 0.31], [hem + 0.043, 0.2, 0.075, 0.56],
    [hem + 0.052, 0.217, 0.089, 0.7], [hem + 0.092, 0.219, 0.092, 1.1],
    [1.245, 0.195, 0.079, 0.91], [1.37, 0.204, 0.081, 1], [1.49, 0.211, 0.094, 0.96],
    [1.565, 0.214, 0.084, 0.92], [1.58, 0.215, 0.09, 1.13],
    [1.67, 0.212, 0.076, 1], [1.712, 0.176, 0.058, 1], [1.755, 0.09, 0.054, 0.72],
    [1.815, 0.106, 0.068, 1.1], [1.816, 0.092, 0.054, 0.58], [1.72, 0.07, 0.044, -0.6], [1.68, 0.002, 0.002, -0.3],
  ];
  const front = (i: number, a: number): [Vec3, number] => {
    const [y, w, d, shade] = body[i], s = sin(a), c = cos(a), top = i >= 12;
    const pleat = sin(7 * a + y * 3 + j) * 0.65 + sin(4 * a - 6 * y) * 0.35;
    const dip = top ? (i >= 13 ? 0.112 : 0.046) * Math.max(0, c) ** 4 : 0;
    const h = y - dip + (i < 10 ? 0.012 * sin(3 * a + j + y * 3) : -0.013 * s * s);
    const v = d * c * (1 + 0.42 * s * s + 0.19 * pleat) + (i < 10 ? 0.022 * sin(j + 4 * y) : 0);
    return [at(w * s + 0.006 * sin(8 * y + j), h, v), shade * (1 + 0.17 * pleat) * (j % 2 && i >= 9 && i <= 12 ? 0.51 : 1)];
  };
  shell(24, body.length, front);
  // Slumped shoulders and bent, empty sleeves. Cuffs point slightly forwards.
  for (const side of sides) {
    const cuff = 1.025 + 0.035 * sin(j + side);
    const arm = [
      [cuff + 0.03, 0.227, 0.014, -0.5], [cuff, 0.226, 0.045, 0.32], [cuff + 0.053, 0.23, 0.046, 0.56],
      [cuff + 0.066, 0.236, 0.064, 0.77], [1.19, 0.24, 0.066, 1.19], [1.29, 0.241, 0.059, 0.8],
      [1.33, 0.241, 0.07, 1.1], [1.358, 0.241, 0.062, 0.79], [1.41, 0.236, 0.07, 1.07],
      [1.565, 0.222, 0.075, 1], [1.65, 0.208, 0.072, 0.86], [1.698, 0.197, 0.046, 1.1], [1.709, 0.164, 0.016, 0.8],
    ];
    shell(10, arm.length, (i, a) => {
      const [y, u, r, shade] = arm[i], fold = sin(3 * a + i * 1.2 + j);
      const z = 0.099 * Math.max(0, 1.42 - y) * 3 + 0.016 * sin(j + side) - 0.018;
      return [at(side * u + r * sin(a), y + 0.016 * sin(a + i * 0.5) - 0.014 * sin(a) * side, z + r * (1.05 + 0.11 * fold) * cos(a)), shade * (1 + 0.14 * fold)];
    });
  }
  // Sew the zip tape and the pocket welts to the actual folds.
  const tape = (lo: number, hi: number, angle: (i: number) => number, width: number) => {
    const start = pos.length / 3;
    for (let i = lo; i <= hi; i++) {
      const [v] = front(i, angle(i));
      for (const side of sides) {
        const u = width * side;
        pos.push(v[0] + u * cos(yaw) + 0.004 * sin(yaw), v[1], v[2] - u * sin(yaw) + 0.004 * cos(yaw));
        own.push(0.009, 0.008, 0.008, side === 1 ? 0.82 : 0.95);
      }
      const b = start + 2 * (i - lo);
      if (i > lo) index.push(b - 2, b - 1, b, b - 1, b + 1, b);
    }
  };
  tape(1, 12, () => 0, 0.009);
  for (const side of sides) tape(4, 6, (i) => side * (8 - i) * PI / 12, 0.013);
  const [pull] = front(12, 0);
  p.box(j % 2 ? brass : steel, [pull[0], pull[1] - 0.018, pull[2] + 0.009], [0.013, 0.041, 0.007], [0, yaw, 0.12]);
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('own', new Float32BufferAttribute(own, 4));
  g.setIndex(index);
  g.computeVertexNormals();
  p.mesh(hue, g);
  p.line(steel, [[x, 1.74, 0], [x, 1.841, 0], [x, 1.89, -0.031], [x, 1.918, 0], [x, 1.891, 0.031]], 0.008);
  for (const side of sides) p.rod(oak, at(0, 1.769, 0), at(0.181 * side, 1.639, 0), 0.027);
}

export function coatRail(p: Part) {
  for (const side of sides) {
    const x = side * 1.59;
    p.rod(steel, [x, 0.057, 0], [x, 1.92, 0], 0.044);
    p.rod(tar, [x, 0.061, -0.38], [x, 0.061, 0.38], 0.062);
    for (const s of sides) p.rod(tar, [x - 0.019, 0.041, s * 0.32], [x + 0.019, 0.041, s * 0.32], 0.082);
  }
  p.rod(steel, [-1.66, 1.89, 0], [1.66, 1.89, 0], 0.041);
  for (let i = 0; i < dyes.length; i++) jacket(p, i);
}
