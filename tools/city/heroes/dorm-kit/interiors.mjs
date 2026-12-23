// Plan dimensions from the housing sheets. Local +y points to the bedroom window.
import { seq, sides, turn, PI, sin, cos, black, steel, bone, oak, bronze, light, wine, tile } from '../theatre-center/kit.mjs';
export const cream = 'drywall#e7dcbf',
  gold = 'paint#d6b26a',
  maple = 'lumber#c49a64',
  navy = 'canvas#303953',
  walnut = 'lumber#7a4330',
  mat = 'carpet#73353a';
export function bedroom(s, floor, kind, n, x, y, z, a) {
  const jackson = kind === 'Jackson',
    suite = kind === 'Jacinta';
  const w = jackson ? 3.7 : 2.7,
    d = jackson ? 4.3 : 3.7,
    base = [x, y, z];
  const p = (u, v, h = 0) => turn([u, v, h], a, base);
  const q = floor.global.at(x, y, z, a),
    wood = jackson ? maple : 'lumber#92704c',
    frame = jackson ? maple : black;
  const room = (u, v, U, V, door = 0) =>
    s.room(kind + ' ' + n, p(u, v), p(U, V), z, z + 3.21, cream, 1, door, { supports: [floor] });
  room(-w / 2, 0, w / 2, 0, 1.42);
  if (n === 0 || !jackson) room(-w / 2, 0, -w / 2, d, kind === 'Tower' ? 1.12 : 0);
  room(w / 2, 0, w / 2, d, kind === 'Tower' ? 1.12 : 0);
  q.box(0, d / 2, 0.017, w, d, 0.034, suite ? 'woodFloor#965e40' : jackson ? 'tileFloor#c4af88' : 'tileFloor#d9d7d1');
  q.box(0, d / 2, 3.17, w, d, 0.09, 'ceilingTile#dddace');
  q.box(0, d / 2, 3.09, 1.06, 0.29, 0.09, light);
  const bed = (k, loft) => {
    const b = q.at(k * (w / 2 - 0.53), suite ? 2.46 : jackson ? 1.96 : 2.44);
    for (let t of sides) {
      for (let j of sides) b.box(t * 0.423, j * 0.98, 0.84, 0.059, 0.068, 1.68, frame);
      for (let j = 0; j < 5; j++) b.box(0, t * 0.98, 0.36 + j * 0.29, 0.86, 0.065, 0.085, frame);
      b.box(0.421 * t, 0, loft - 0.1, 0.066, 1.95, 0.176, frame);
    }
    b.box(0, 0, loft + 0.079, 0.89, 2.03, 0.15, navy);
    if (n % 3 === 1 || k === 1) {
      b.box(0, 0.77, loft + 0.22, 0.66, 0.38, 0.14, 'canvas#d9d3bd');
      b.box(0.015, -0.52, loft + 0.205, 0.93, 0.86, 0.095, n % 2 ? mat : 'canvas#909d99');
      for (let j of seq(6)) b.box(0.015, -0.88 + j * 0.09, loft + 0.261, 0.93, 0.022, 0.023, bone);
    }
  };
  bed(1, suite ? 1.25 : 0.78);
  if (!suite) bed(-1, jackson ? 0.78 : 1.46);
  function drawers(u, v, W, H) {
    q.box(u, v, H / 2, W, 0.55, H, wood);
    for (let j = 0; j < 3; j++) {
      q.box(u, v - 0.29, (H * (j + 0.5)) / 3, W - 0.044, 0.036, H / 3 - 0.025, maple);
      q.box(u, v - 0.32, (H * (j + 0.5)) / 3, 0.18, 0.045, 0.033, steel);
    }
  }
  if (jackson) {
    q.box(0, 3.88, 0.78, 3.57, 0.69, 0.084, maple);
    for (let k of sides) {
      drawers(k * 1.48, 3.91, 0.62, 0.76);
      q.box(k * 1.74, 2.17, 1.85, 0.078, 1.51, 0.66, 'canvas#a88057');
      for (let j = 0; j < 2; j++) q.box(k * 1.57, 2.24, 2.26 + j * 0.35, 0.47, 1.88, 0.057, wood);
      q.chair(0.8 * k, 3.21, 0, PI, wine);
    }
  } else {
    const h = q.at(-0.969, 0.68, 0, PI / 2);
    for (const k of sides) h.box(k * 0.419, 0, 0.91, 0.05, 0.58, 1.82, wood);
    for (const v of [0.12, 1.45, 1.82]) h.box(0, 0, v, 0.88, 0.57, 0.059, wood);
    h.rod([-0.38, 0, 1.35], [0.38, 0, 1.35], 0.02, steel);
    const desk = q.at(suite ? -0.97 : 0.99, suite ? 2.83 : 0.7, 0, PI / 2);
    desk.box(0, 0, 0.76, 1.08, 0.61, 0.064, wood);
    for (const k of sides) desk.box(k * 0.48, 0, 0.38, 0.078, 0.58, 0.76, wood);
    drawers(-0.94, 1.96, 0.68, 0.73);
    if (suite) desk.chair(0, -0.49, 0, PI, wine);
  }
  // An open carton, a few textbooks, a loose key, fairy lights left on a pin board.
  const box = q.at(n % 2 ? 0.27 : -0.26, 2.84, 0.04, n * 0.39);
  for (let k of sides) {
    box.box(k * 0.24, 0, 0.17, 0.015, 0.39, 0.34, 'osb#a77b4e');
    box.box(0, k * 0.19, 0.17, 0.49, 0.018, 0.34, 'osb#a77b4e');
  }
  for (let j of seq(4)) box.box(0.04, 0, 0.056 + j * 0.086, 0.31, 0.27, 0.079, [wine, navy, bone, maple][j]);
  if (n % 2)
    for (let i of seq(14))
      q.box(
        -w / 2 + 0.13,
        0.46 + i * 0.2,
        2.77 - 0.17 * sin(i * 0.61),
        0.057,
        0.065,
        0.065,
        i % 2 ? light : 'paint#d16f53!0.8',
      );
  s.lamp(...p(0, d / 2, 2.86), 190, 3.15);
  s.place(kind + ' bedroom ' + (n + 1), ...p(0, 1.16));
  s.route('Room ' + n, p(0, -1), p(0, 1.23));
  s.shot('room' + n, p(0, 0.19, 1.53), p(0, 2.81, 1.21), 65);
  if (n === 1) s.shot('wardrobe', p(0.42, 3.03, 1.64), p(-0.94, 0.74, 1.13), 62);
  if (n === 2) s.shot('desk-detail', p(0.05, 1.36, 1.55), p(-0.7, 3.75, 1.14), 51);
  // The room is halfway through packing. Handful of paper, a key and the lid of a carry-on.
  if (n % 2 === 0) {
    const b = q.at(0.13, 2.03, 0.05, 0.21);
    b.box(0, 0, 0.079, 0.5, 0.66, 0.16, 'canvas#4d6657');
    b.box(0, 0, 0.176, 0.42, 0.59, 0.04, mat);
    for (let k of sides) {
      b.box(0.21 * k, 0, 0.185, 0.026, 0.66, 0.041, bronze);
      b.box(0.22 * k, 0.27, 0.033, 0.066, 0.06, 0.07, black);
    }
    b.box(0, 0.29, 0.29, 0.49, 0.061, 0.43, 'canvas#455645');
    b.box(0, 0.24, 0.29, 0.42, 0.018, 0.35, 'canvas#c9c0ae');
  }
  const desk = q.at(jackson ? -0.91 : suite ? -0.91 : 1, jackson ? 3.84 : suite ? 2.94 : 0.67, 0.81);
  for (let j of seq(3))
    desk.at(0.025 * j, 0.023 * j, 0.004 * j, j * 0.13).box(0, 0, 0.005, 0.17, 0.24, 0.009, j === 2 ? bone : maple);
  desk.box(0.115, 0.075, 0.023, 0.099, 0.022, 0.012, steel);
  if (n === 0)
    for (let j = 0; j < 7; j++) {
      const f = q.at(w / 2 - 0.09, 0.57 + j * 0.26, 1.94 + 0.22 * sin(j * 2.3), PI / 2);
      f.box(0, 0, 0, 0.18, 0.016, 0.21, bone);
      f.box(0, 0.013, 0.019, 0.154, 0.016, 0.135, [navy, mat, maple][j % 3]);
      f.box(0.018, 0.022, 0.117, 0.077, 0.021, 0.033, 'paint#d6c49b');
    }
}
export function reception(s, q, kind) {
  const jackson = kind === 'Jackson',
    tower = kind === 'Tower';
  const sign = tower ? 'TOWEL HALL' : jackson ? 'JACKSUN HALL' : 'SAN JACINTA HALL';
  q.box(0, 0, 0.56, 4.8, 0.83, 1.12, jackson ? walnut : wine);
  q.box(0, 0, 1.15, 4.92, 0.94, 0.084, jackson ? 'granite#436553' : 'granite#bdb5aa');
  q.box(0, 1.53, 1.61, 5.48, 0.27, 3.22, cream);
  q.box(0, 1.29, 2.69, 5.31, 0.26, 0.81, jackson ? black : wine);
  q.at(0, 0, 0, PI).text(sign, 0, -1.15, 2.67, 4.1, 0.39, gold, true);
  if (jackson) for (let j of seq(18)) q.box(0, 1.32, 1.24 + j * 0.055, 4.63, 0.06, 0.052, steel);
  if (tower) q.at(0, 0, 0, PI).text('TXSL', 0, 0.422, 0.64, 2.86, 0.65, bone, true);
  for (let i of seq(4)) q.rod([-1.96 + i * 1.31, 0.82, 3.31], [-1.96 + i * 1.31, 0.82, 3.43], 0.102, light, 9);
}
export function lifts(q) {
  q.box(0, 0, 1.61, 5.54, 0.31, 3.22, wine);
  for (let k of sides) {
    q.box(k * 1.28, 0.18, 1.24, 1.98, 0.18, 2.49, bronze);
    for (let t of sides) q.box(k * 1.28 + 0.451 * t, 0.29, 1.16, 0.89, 0.069, 2.32, steel);
    q.box(k * 1.28, 0.17, 2.71, 0.31, 0.083, 0.12, light);
  }
  q.box(0, 0.23, 1.18, 0.16, 0.067, 0.43, steel);
}
export function sofa(q, m) {
  q.box(0, 0, 0.28, 1.87, 0.78, 0.43, m);
  q.box(0, 0.34, 0.58, 1.92, 0.21, 0.69, m);
  for (let j of sides) {
    q.box(0.89 * j, 0, 0.53, 0.14, 0.8, 0.38, m);
    q.box(0.41 * j, -0.04, 0.52, 0.79, 0.58, 0.16, m);
    q.box(0.41 * j, 0.16, 0.77, 0.79, 0.16, 0.47, m);
  }
}
export function stair(s, floor, x, y, z, h, label) {
  const q = s.ramp('student stair', [x, y, z], [x, y + 7, h], 2.25, 'concrete#bcb3a7', 0, { inside: 1, supports: [floor] });
  const n = q.props.size[1];
  for (let j = 0; j < 23; j++) q.top.box(0, ((j - 11) * n) / 23, 0.019, 2.23, 0.051, 0.034, steel);
  for (let t of sides) {
    q.top.box(t * 1.09, 0, 0.96, 0.057, n, 0.057, bronze);
    for (let j = -3; j <= 3; j++) q.top.box(t * 1.09, (j * n) / 7, 0.48, 0.057, 0.055, 0.96, bronze);
  }
  s.place(label + ' foot', x, y, z);
  s.place(label + ' landing', x, y + 7.62, h);
  s.route(label, [x, y - 0.61, z], [x, y, z], [x, y + 7, h], [x, y + 7.61, h]);
}
