import { seq, sides, PI, sin, cos, round, max, black, bronze, steel, light, between, turn } from '../theatre-center/kit.mjs';
import {
  cast,
  stone,
  slate,
  buff,
  glass,
  pane,
  stoneArch,
  letters,
  white,
  red,
  cream,
  roof,
  terra,
  metal,
  hip,
  gable,
  vents,
  doorPair,
} from './parts.mjs';
function plinth(q, w, h, d, m) {
  q.box(0, -d / 2, h / 2, w, d, h, m);
  q.box(0, -d / 2, h - 0.22, w + 0.32, d + 0.43, 0.34, cream);
}
function entryTower(g, w, h, depth, m = cream) {
  const p = g.at(0, 0.81);
  plinth(p, w, h, depth, m);
  for (let t of sides) {
    p.box(t * (w * 0.5 - 0.34), 0.18, h * 0.49, 0.59, 0.45, h * 0.98, stone);
    p.box(t * (w * 0.5 - 0.34), 0.28, 0.58, 0.73, 0.62, 1.16, cream);
  }
  return p;
}
function tiledBlock(q, x, y, z, w, d, h, m = terra) {
  const p = q.at(x, y, z);
  p.box(0, 0, h * 0.16, w, d, h * 0.32, buff);
  hip(p.at(0, 0, h * 0.32), w + 0.93, d + 0.93, h * 0.68, m, max(0, w - d));
}
export function campus({ s, v, q, g, cap, height: H0, H, m, top, dz, level, e }) {
  const { key, type, sign } = v;
  const h = H - level;
  if (type === 'hall') {
    doorPair(q, 3.54);
    for (let t of sides) {
      q.box(4.16 * t, 0.98, 2.47, 0.65, 1.87, 4.94, cream);
      gable(cap.at(t * 40.6, 0, H0), 17.5, 55.13, H - H0, m, top);
      gable(cap.at(0, t * 22.66, H0, PI / 2), 14.86, 79.8, H - H0 - 0.28, m, top);
    }
    gable(q.at(0, 0.49, 4.85), 10.42, 5.61, 2.84, white, top);
    letters(q, sign, 3.32, 5.81, 6.21);
    return;
  }
  if (type === 'rec') {
    const t = entryTower(q, 8.6, h - 4, 8.94, 'brickTan#bda482');
    stoneArch(t.at(0, 0.06, 1.34), 2.39, h - 8.78, cream, 0.24, 0.18);
    for (let k of sides) {
      t.box(k * 3.08, 0.26, (h - 4.2) / 2, 0.23, 0.43, h - 4.2, cream);
      t.box(k * 3.17, 0.29, 1.48, 1.7, 0.61, 2.96, cream);
      t.box(k * 3.18, 0.34, 3.08, 1.95, 0.69, 0.19, stone);
    }
    for (let z of [3.29, 7.36, 11.48]) t.box(0, 0.33, z, 4.51, 0.29, 0.147, black);
    const a = t.at(0, -0.73, h - 4.03);
    plinth(a, 6.03, 3.79, 6.91, buff);
    stoneArch(a.at(0, 0.02, 0.11), 1.55, 1.51, cream, 0.13, 0.14);
    a.box(0, -3.31, 3.78, 6.9, 7.62, 0.32, terra);
    const left = q.at(7.59, 1.22);
    plinth(left, 5.89, 10.22, 4.2, cream);
    stoneArch(left.at(0, 0.04), 1.93, 5.05, buff, 0.26, 0.26);
    doorPair(left.at(0, 0.25), 3.47);
    letters(q.at(7.59, 1.27), sign, 0.091, 9.28, 5.1);
    for (let k of seq(9)) {
      const p = q.at(-6.61 - k * 5.15, 1.33);
      p.box(0, 0, 4.55, 0.77, 2.11, 9.09, cream);
      p.box(0, 0, 0.54, 1, 2.33, 1.08, stone);
      if (k < 8) p.box(-2.56, 0, 8.88, 5.22, 2.43, 0.62, cream);
    }
    tiledBlock(cap, -27, 5, H0, 50, 64, 2.49);
    tiledBlock(cap, 33, 6, H0, 59, 51, 2.26, 'clayTile#893c32');
    for (let k of sides) for (let j of seq(4)) vents(cap.at(k * 6, -4 + j * 7, H0), 3.21, 2.11, 1.22);
    s.place('Tower doors', ...turn([7.59, 2.41, level], e.angle, [e.x, e.y]));
    s.lamp(...turn([7.58, 2.63, level + 3.12], e.angle, [e.x, e.y]), 590, 6);
    return;
  }
  if (type === 'cafe') {
    if (key === 'harris') {
      for (let i of seq(8)) vents(cap.at(-23 + 6 * i, 0.31, H0), 4.3, 1.94, 1.8);
      q.box(0, 1.12, 3.5, 22, 3.56, 0.44, 'seamMetal#d9c6a8');
      for (let k of sides) q.box(9.6 * k, 2.42, 1.72, 0.29, 0.37, 3.44, steel);
      doorPair(q, 3.32);
      letters(q, sign, 2.92, 3.53, 12.8);
    } else {
      const t = q.at(0, 2.68);
      for (let j = -4; j <= 4; j++) t.box(j * 4.29, 0, 2.67, 0.24, 0.32, 5.34, black);
      t.box(0, -1, 5.36, 35.99, 4.63, 0.34, slate);
      for (let j of seq(25)) t.box(-17 + j * 1.4, 0.13, 5.67, 0.19, 5, 0.23, bronze);
      for (let j = -3; j <= 3; j++) t.at(j * 3.91, -0.78).rail(3.92, 1.05, 0.24);
      const signpost = t.at(-7, 1.58);
      signpost.box(0, 0, 0.88, 9.8, 0.62, 2.57, cream);
      letters(signpost, sign, 0.329, 1.59, 8.62);
      doorPair(q, 3.36);
      cap.box(-19, 22, (H0 + H) / 2, 32, 13, H - H0, buff);
    }
    return;
  }
  if (type === 'blanco') {
    const p = q.at(0, 2.27);
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 4.92;
      p.box(x, -0.93, 4.67, 1.06, 3.17, 9.34, 'brickTan#bd9f79');
      if (i === 3) continue;
      const arch = p.at(x + 2.46, 0);
      arch.box(0, -0.41, 7.46, 4.12, 0.23, 3.18, 'paint#66584a');
      for (let j of seq(17)) arch.box(-1.93 + j * 0.241, -0.13, 7.46, 0.117, 0.35, 3.2, buff, 58);
      for (let j of seq(14)) arch.box(0, -0.14, 6 + j * 0.226, 4, 0.34, 0.105, buff, 26);
      arch.box(0, 0, 5.41, 4.13, 0.71, 0.54, cream);
      if (i === 1) doorPair(arch.at(0, -2.02), 3.46);
      else pane(arch.at(0, -1.92, 2.29), 3.61, 4.21, 2);
    }
    p.box(0, 0, 9.47, 15.85, 1.15, 0.87, buff);
    letters(p, sign, 0.38, 5.42, 3.86);
    for (let t of sides) {
      p.box(t * 6.14, 2.64, 0.42, 2.96, 0.8, 0.88, cast);
      p.rod([t * 9.13, 1.4, 0], [t * 9.13, 1.4, 5.67], 0.099, black, 7);
      p.rod([t * 9.13, 1.4, 5.57], [t * 9.13, 1.4, 6.06], 0.224, light, 8, 0.337);
    }
    vents(cap.at(37, 38, H0), 3.55, 2.21, 0.28);
    return;
  }
  if (type === 'falls') {
    // Two taller ends and a low red-roofed arched pavilion facing the lawn.
    const wings =
      key === 'falls'
        ? [
            [-39, -8, 18, 34],
            [31, 7, 35, 16],
            [-28, -22, 28, 14],
          ]
        : [
            [40, -28, 31, 14],
            [-39, -26, 29, 14],
            [-4, 9, 21, 18],
          ];
    for (const [x, y, w, d] of wings) {
      const p = cap.at(x, y, H0);
      plinth(p.at(0, d / 2), w, dz * 0.85, d, m);
      for (let i = 0; i < round(w / 3.3); i++) pane(p.at(-w / 2 + 1.87 + i * 3.3, d / 2 + 0.13, 1.53), 1.16, 1.67, 1);
      hip(p.at(0, 0, dz * 0.85), w + 1.31, d + 1.31, H - H0 - dz * 0.85, metal, max(0, w - d));
    }
    // Projecting tile cornices and two square roof pavilions flank the arcade.
    for (let t of sides) {
      const tower = q.at(10.15 * t, -2.8, H0 - level);
      tower.box(0, 0, 0.68, 5.11, 5.51, 1.39, cream);
      for (let i of [-1, 0, 1]) pane(tower.at(i * 1.36, 2.87, 0.67), 0.76, 0.94, 1);
      hip(tower.at(0, 0, 1.35), 6.66, 6.83, 2.07, terra);
      q.box(t * 9.11, 0.54, 5.13, 8.03, 1.61, 0.47, cream);
      q.box(t * 9.11, 0.56, 5.49, 8.61, 1.96, 0.29, terra);
    }
    q.box(0, 0.46, H0 - level - 0.21, 26.6, 1.72, 0.51, terra);
    q.box(0, 0.37, H0 - level - 0.89, 26.23, 1.41, 0.48, cream);
    for (let j = -14; j <= 14; j++) q.box(j * 0.87, 0.68, H0 - level - 1.29, 0.21, 1.1, 0.55, stone);
    const p = q.at(0, 3.19);
    plinth(p, 8.7, 11.21, 5.5, buff);
    stoneArch(p.at(0, 0.12), 2.84, 5.43, cream, 0.28, 0.48);
    for (let j of [-1, 0, 1]) pane(p.at(j * 1.67, 0.15, 9.55), 0.85, 0.85, 1);
    doorPair(p.at(0, 0.24), 3.87);
    hip(p.at(0, -2.66, 11.25), 10, 7, 2.12, terra, 2);
    for (let j of [-2, -1, 1, 2]) stoneArch(q.at(j * 4.32 + Math.sign(j) * 2.25, 0.36), 1.86, 2.5, cream, 0.41, 0.287);
    p.at(5.35, 2).sign(sign.split(' AND ').join('/'));
    return;
  }
  if (type === 'construction') {
    stoneArch(q.at(0, 0.21), 3.16, 3.7, stone, 0.45, 0.37);
    hip(cap.at(0, 0, H0), 46.8, 31, H - H0, terra, 14);
    for (let k of sides) for (let j of seq(8)) q.box(k * (4.31 + j * 2.4), 0.31, 2.56, 0.121, 0.17, 5.12, steel);
    return;
  }
  if (type === 'ingram') {
    const p = entryTower(q, 15.4, 12.46, 6, stone);
    for (let j = 0; j < 3; j++) stoneArch(p.at(0, 0.23 + j * 0.18), 4.24 + j * 0.36, 3.37, cream, 0.28, 0.37, j === 0);
    for (let j = -2; j <= 2; j++) pane(p.at(j * 2.13, 0.28, 9.84), 1.07, 1.24, 1);
    letters(p, sign, 0.088, 11.61, 12.7);
    doorPair(p.at(0, 0.81), 3.96);
    for (let i of [-2, -1, 1, 2]) {
      const a = q.at(Math.sign(i) * 5.4 + 5.71 * i, 0.36);
      stoneArch(a, 2.44, 3.12, cream, 0.411, 0.48);
    }
    g.box(1, -2, H0, 54, 5, 0.39, terra);
    for (let i = 0; i < 45; i++) g.box(i * 1.28 - 27, 1.12, H0 - 0.32, 0.18, 1.52, 0.32, bronze);
    vents(cap.at(-3, 14, H0), 11, 6, H - H0);
    return;
  }
  if (type === 'mccoy') {
    q.box(0, -0.88, 6.58, 17.8, 2.79, 13.16, buff);
    q.box(0, 0.62, 5.62, 11.69, 0.27, 8.01, glass);
    for (let k of sides) q.box(k * 6.28, 1.12, 5.31, 1.2, 2.54, 10.62, buff);
    q.box(0, 1, 11.14, 16.88, 2.62, 2.08, buff);
    letters(q, sign, 2.34, 11.27, 14.09);
    q.rod([0, 0.4, 3.79], [0, 0.4, 4.33], 4.6, cream, 24);
    for (let k of [-1, 1]) {
      q.box(k * 3.72, 2.28, 1.87, 0.51, 0.51, 3.77, buff);
      q.box(k * 3.72, 2.28, 3.53, 0.79, 0.79, 0.66, cream);
      q.box(k * 3.72, 2.28, 0.52, 0.78, 0.78, 1.04, cream);
    }
    for (let j = 0; j < 6; j++)
      q.rod(
        [3.85 * cos((j * PI) / 5), 0.4 + 3.85 * sin((j * PI) / 5), 3.71],
        [3.85 * cos((j * PI) / 5), 0.4 + 3.85 * sin((j * PI) / 5), 3.79],
        0.157,
        light,
        8,
      );
    for (let k of sides) {
      q.box(k * 2.68, 0.49, 1.87, 0.27, 0.32, 3.73, steel);
      q.box(k * 2.68, 0.5, 7.21, 0.123, 0.3, 5.43, bronze);
    }
    for (let y of [5.95, 8.12]) q.box(0, 0.83, y, 11.37, 0.25, 0.117, bronze);
    doorPair(q.at(0, 0.86), 3.91);
    const p = cap.at(0, 0, H0);
    p.box(0, 0, 2.12, 25, 17, 4.24, buff);
    p.box(0, 0, 4.28, 25.71, 17.71, 0.32, metal);
    p.box(0, 0, 5.86, 21, 11, 3.24, 'seamMetal#584f4a');
    hip(p.at(0, 0, 7.41), 21.51, 11.51, H - H0 - 7.41, 'seamMetal#584f4a', 9);
    for (let j of seq(6)) pane(p.at(-9 + j * 3.57, 8.55, 1.86), 2.48, 2.43, 1);
    return;
  }
  if (type === 'commons') {
    plinth(q.at(0, 0.58), 13, 8.66, 2.7, cream);
    q.box(0, 0.79, 6.45, 11.7, 0.27, 3.61, bronze);
    for (let i = -2; i <= 2; i++) q.box(i * 2.76, 1.13, 6.48, 0.42, 0.7, 3.56, cream);
    q.box(0, 1.08, 4.93, 11.83, 0.46, 0.53, red);
    stoneArch(q.at(0, 0.77), 1.83, 2.08, stone, 0.29, 0.43, false);
    doorPair(q.at(0, 0.99), 2.94, 'paint#853d32');
    for (let j of [-1, 1]) q.box(j * 0.14, 1.174, 1.82, 0.24, 0.08, 0.43, black);
    q.box(0, 1.15, 8.47, 15.21, 2.41, 0.27, terra);
    q.at(5.67, 3.18).sign('Commons/Dining Hall');
    hip(cap.at(-2.5, 0, H0), 34.4, 48, H - H0, terra);
    return;
  }
  if (type === 'supple' || type === 'hines') {
    const p = entryTower(q, 11.4, h - 2.68, 4.3, type === 'hines' ? white : buff);
    if (type === 'hines') stoneArch(p.at(0, 0.15), 3.04, 4.21, cream, 0.25, 0.3);
    else {
      pane(p.at(0, 0.14, 5.67), 7.41, 7.6, 5);
      p.face(glass, [3.72, 0.22, 9.42], [0, 0.22, 14.09], [-3.72, 0.22, 9.42]);
      for (let t of sides) p.rod([t * 3.8, 0.31, 9.36], [0, 0.31, 14.2], 0.28, stone, 5);
    }
    gable(p.at(0, -2.07, h - 2.71), 12.4, 5.43, 2.71, buff, terra);
    p.box(0, 0.31, 3.4, 10.7, 0.83, 1.01, stone);
    letters(p, sign, 0.76, 3.42, 8.92);
    doorPair(p.at(0, 0.64), 3.01);
    return;
  }
  if (type === 'health') {
    hip(cap.at(0, 0.28, H0), 50, 29, H - H0, 'seamMetal#645e5a', 18);
    for (let t of sides) q.box(4 * t, 2, 1.8, 0.54, 0.6, 3.6, stone);
    q.box(0, 1.38, 3.61, 9.11, 4.11, 0.61, buff);
    letters(q, sign, 3.47, 3.61, 7.62);
    doorPair(q, 3.81);
    return;
  }
  // Brutalist classroom and laboratory entries. Joann Cole has a bridge;
  // Roy F. has a glazed vertical reveal between the volumes.
  let w = key === 'joannWing' ? 4.9 : type === 'education' ? 15 : 10.71;
  if (key === 'joannWing') {
    q.box(0, 0, h * 0.5, w, 0.37, h, slate);
    return;
  }
  const dark = 'paint#354144';
  pane(q.at(0, 0.19, 3.75), w, 7.16, 6, dark);
  for (let t of sides) q.box(t * (w / 2 + 0.31), 0.47, H0 * 0.49, 0.92, 1.84, H0 * 0.98, m);
  if (type === 'roy' || type === 'joann') pane(q.at(w / 2 + 1.53, 0.29, H0 * 0.495), 1.5, H0 * 0.95, 1, black);
  q.box(0, 1.04, 3.61, w + 1.53, 3.17, 0.64, cream);
  if (type === 'joann') {
    q.box(0, 2.21, 6.02, w + 4.6, 4.5, 4.46, buff);
    pane(q.at(0, 4.57, 6.18), w + 3.2, 2.25, 8, glass);
  }
  if (type === 'chem') for (let j of [-1, 1]) q.box(j * 3.83, 2.1, 3.81, 0.75, 0.76, 7.62, buff);
  letters(q, sign, 2.66, 3.62, w);
  doorPair(q.at(0, 0.47), 3.1);
  const topQ = cap.at(type === 'roy' ? 9 : 0, type === 'roy' ? 28 : 0, H0);
  topQ.box(0, 0, (H - H0) / 2, 12.5, 11, H - H0, 'corrugated#988877');
  topQ.box(0, 0, H - H0 - 0.14, 13.13, 11.72, 0.28, top);
}
