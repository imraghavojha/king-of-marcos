import { sides, black, bronze, steel, bone, PI, cos } from '../theatre-center/kit.mjs';
import { ceiling } from '../theatre-center/lighting.mjs';
import { whiteboard, cooler, totem, garland } from './dressing.mjs';
const tan = 'canvas#9e987d',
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
/** `owner`: the slab under a point. `over`: the one above it. What hangs belongs to that, and goes with it. */
export function office(s, owner, over, i, z, h) {
  const q = owner(-3, 3).global.at(-3, 4.35, z);
  if (i > 0 && i < 10) {
    ceiling(
      s,
      over,
      [-16.38, -15.22, 10.38, 11.62],
      h - 0.42,
      z,
      (x, y) => (Math.abs(x + 3) > 9.77 && (y < -11.59 || y > 7.99)) || (y < 0.61 && y > -8.2 && Math.abs(x + 3) < 6.28),
      true,
      h - 0.24,
    );
    // What stands beside the way, and above it a garland that hangs from the ceiling.
    // Leave the sightline to the breach open on eight.
    whiteboard(i === 7 ? owner(-3, 10.35).global.at(-3, 10.35, z) : q, i);
    cooler(q.at(2.23, 0));
    // On eight the falling half throws people into this corridor. Keep the stand and hill-side pot behind the desks.
    const standY = i === 7 ? 11 : 5;
    totem(owner(2.26, standY).global.at(2.26, standY, z, PI), i);
    garland(over(-3, 4.35).global.at(-3, 4.35), z + 2.84, h - 0.24);
    for (let k of sides) {
      const x = -3 + 7.75 * k, y = i === 7 && k > 0 ? 10.73 : 4.73;
      const pot = owner(x, y).global.at(x, y, z);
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
