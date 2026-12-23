import { seq, sides, black, bronze, steel, bone, oak, wine, PI, cos, sin } from '../theatre-center/kit.mjs';
import { ceiling } from '../theatre-center/lighting.mjs';
const tan = 'canvas#9e987d',
  blue = 'canvas#547381',
  green = 'paint#466344',
  gold = 'paint#cc9e54';
export function windowDetails(q, level, j) {
  const p = q.foot;
  p.box(-1.211, 0.181, 1.82, 0.022, 0.02, 3.64, 'concrete#76664e', 16);
  p.box(0, 0.18, 0.23, 2.45, 0.014, 0.022, 'paint#776850', 16);
  for (let k of sides) {
    const x = k * 1.038;
    p.face(
      'concreteWorn#a89572@0.8',
      [x - 0.081, 0.179, 0.92],
      [x, 0.179, 0.39 + 0.19 * cos(level + j)],
      [x + 0.112, 0.179, 0.92],
    );
  }
  if ((j * 3 + level) % 4) {
    const d = 0.14 + 0.14 * ((j * 7 + level) % 3);
    p.box(0, -0.154, 2.4 - d / 2, 2.21, 0.022, d, 'canvas#bfb9a4', 4);
    p.box(0, -0.17, 2.4 - d, 2.21, 0.026, 0.047, 'paint#746c65', 4);
    for (let i = 0; i < 3; i++) p.box(0, -0.172, 2.4 - d * (0.16 + 0.32 * i), 2.17, 0.022, 0.017, 'paint#897c67', 4);
  }
}
export function workstation(q, i, j) {
  const c = [tan, 'canvas#9b977f', 'canvas#8e8b78'][(i + j) % 3];
  q.box(-0.25, 0.076, 1.11, 0.62, 0.018, 0.34, 'paint#333e47', 4);
  q.box(-0.24, -0.171, 0.813, 0.5, 0.165, 0.025, black);
  for (let k = 0; k < 4; k++) q.box(-0.24, -0.224 + k * 0.035, 0.83, 0.45, 0.008, 0.008, steel, 2);
  q.box(0.19, -0.169, 0.818, 0.076, 0.114, 0.04, bronze);
  for (let k = 0; k < 3; k++)
    q.at(0.476, -0.012, 0.854 + k * 0.004, (k - 1) * 0.18).box(0, 0, 0, 0.23, 0.293, 0.005, k === 2 ? bone : c, 2);
  q.box(0.652, 0.223, 0.926, 0.146, 0.122, 0.259, c);
  for (let k = 0; k < 3; k++) q.box(0.61 + k * 0.04, 0.22, 1.084, 0.011, 0.013, 0.21, k === 2 ? black : gold);
  if (j % 2 === 0) {
    q.box(0.51, 0, 0.346, 0.44, 0.68, 0.68, 'paint#ccc4b9');
    for (let k = 0; k < 3; k++) q.box(0.51, -0.352, 0.16 + k * 0.211, 0.231, 0.044, 0.033, steel);
  }
  if (i % 3 === 1 || j % 3 === 0) {
    q.box(0, 0.44, 0.842, 1.91, 0.074, 1.63, c);
    q.box(0, 0.44, 1.661, 1.94, 0.091, 0.042, steel);
    q.box(0.92, -0.209, 0.84, 0.065, 1.34, 1.67, c);
    q.box(0.92, -0.21, 1.69, 0.096, 1.35, 0.051, steel);
    q.box(0.92, -0.21, 1.43, 0.077, 1.26, 0.396, 'paint#adb5af', 40);
    q.box(0.92, -0.21, 1.27, 0.096, 1.35, 0.044, steel);
    for (let k of sides) q.box(0.92, -0.207 + 0.64 * k, 1.45, 0.089, 0.046, 0.396, steel);
    for (let k = 0; k < 4; k++)
      q.box(0.09 + k * 0.144, 0.39, 1.44 - 0.062 * (k % 2), 0.119, 0.012, 0.14, k % 2 ? bone : gold, 4);
  }
}
export function office(s, owner, i, z, h) {
  const q = owner(-3, 3).global.at(-3, 4.35, z);
  if (i > 0 && i < 10) {
    ceiling(
      s,
      owner,
      [-16.38, -15.22, 10.38, 11.62],
      h - 0.42,
      z,
      (x, y) => (Math.abs(x + 3) > 9.77 && (y < -11.59 || y > 7.99)) || (y < 0.61 && y > -8.2 && Math.abs(x + 3) < 6.28),
    );
    // Flip chart on wheels, a drink station, and a crooked garland.
    q.box(0, 0, 1.49, 2.21, 0.068, 1.25, steel);
    q.box(0, -0.045, 1.49, 2.12, 0.032, 1.14, bone);
    for (let t of sides) {
      q.box(t * 0.86, 0, 0.56, 0.041, 0.045, 1.13, steel);
      q.box(t * 0.86, 0, 0.095, 0.061, 0.62, 0.077, black);
      for (let k of seq(5))
        q.box(t * 0.54, -0.069, 1.86 - k * 0.149, 0.39 + 0.21 * sin(k + i), 0.01, 0.022, k % 3 ? blue : wine, 4);
    }
    const w = q.at(2.23, 0);
    w.box(0, 0, 0.51, 0.49, 0.49, 1.02, bone);
    w.box(0, -0.26, 0.83, 0.358, 0.044, 0.262, black);
    w.rod([0, 0, 1.04], [0, 0, 1.51], 0.149, 'paint#6598ae', 8, 0.195);
    for (let j = 0; j < 8; j++)
      w.rod([0, 0, 1.16 + j * 0.047], [0, 0, 1.17 + j * 0.047], 0.196, 'paint#8aacc1', 8, 0.193, false);
    const p = owner(2.26, 5).global.at(2.26, 5, z, PI);
    p.box(0, 0, 1.13, 1.05, 0.106, 2.25, bronze);
    p.box(0, 0.067, 1.21, 0.94, 0.055, 1.36, blue);
    for (let j of seq(7)) p.box(-0.32, 0.111, 0.73 + j * 0.096, 0.12 + j * 0.11, 0.018, 0.046, j % 2 ? gold : bone, 16);
    p.text(i % 2 ? 'ORBIT' : 'STUDIO', 0, 0.111, 1.65, 0.76, 0.196, bone);
    for (let j = 0; j < 17; j++) {
      const x = -2.48 + 0.31 * j,
        y = 2.58 - 0.29 * cos(j * 0.79);
      q.box(x, 0, y, 0.33, 0.068, 0.098, green, 20);
      q.box(x, -0.012, y - 0.11, 0.104, 0.119, 0.131, j % 2 ? wine : gold);
    }
    for (let k of sides) {
      const pot = owner(-3 + 7.75 * k, 4.73).global.at(-3 + 7.75 * k, 4.73, z);
      pot.rod([0, 0, 0], [0, 0, 0.52], 0.216, 'paint#9c5a42', 8, 0.289);
      for (let j = 0; j < 15; j++) {
        const v = pot.at(0, 0, 0.5, j * 2.4),
          top = 1 + 0.39 * cos(j);
        const p = [
          [0, 0, 0],
          [0.31, -0.085, top * 0.78],
          [0.64, 0, top],
          [0.31, 0.085, top * 0.78],
        ];
        v.face(green, ...p);
        v.face('paint#6a8140', ...p.reverse());
      }
    }
  }
  if (i === 0) ceiling(s, owner, [-13.6, 12, 7, 28.78], 4.38, z, undefined, false);
  if (i === 10) ceiling(s, owner, [-15.6, 1.45, 9, 11.3], z + 3.72, z, undefined, false);
}
