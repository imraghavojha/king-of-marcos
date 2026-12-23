import { NAMES } from '../../../../content/names.ts';
import { pitched } from './ridge.mjs';
import { seq, sides, PI, sin, max, min, black, bronze, steel, bone, oak, wine } from '../theatre-center/kit.mjs';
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
  hazard,
  terra,
  hip,
  gable,
  vents,
  lobby,
  doorPair,
} from './parts.mjs';
const signal = 'paint#b83833',
  navy = 'paint#375777',
  chalk = 'paint#e0dcd1';
function plant(q, w, d, top, m) {
  q.box(0, 0, top / 2, w, d, top, m);
  q.box(0, 0, top - 0.071, w + 0.34, d + 0.34, 0.16, roof);
}
function spire(q, a, height, paint) {
  const r = a / 2;
  for (let i of seq(4)) {
    const p = q.at(0, 0, 0, (i * PI) / 2);
    p.face(paint, [r, r, 0], [-r, r, 0], [0, 0, height]);
    p.rod([r, r, 0], [0, 0, height], 0.054, steel, 4, 0.027, false);
  }
}
function cross(q, r = 1) {
  q.box(0, 0, 0, 0.16, 0.157, r * 2.22, bronze);
  q.box(0, 0, r * 0.38, r * 1.38, 0.17, 0.16, bronze);
}
function tower(q, w, h) {
  const top = h * 0.72;
  q.box(0, 0, top / 2, w, w, top, white);
  for (let z of [top * 0.5, top * 0.78, top]) q.box(0, 0, z, w + 0.37, w + 0.37, 0.26, bone);
  for (let k of seq(4)) {
    const f = q.at(0, 0, 0, (k * PI) / 2);
    stoneArch(f.at(0, w * 0.5 + 0.071, top * 0.79), w * 0.24, h * 0.069, cream, 0.115, 0.16);
    f.box(0, w / 2 + 0.12, top * 0.634, w * 0.39, 0.082, h * 0.088, 'corrugated#584f48');
    for (let i of seq(6)) f.box(0, w / 2 + 0.184, top * 0.578 + i * 0.27, w * 0.42, 0.174, 0.062, bone);
  }
  spire(q.at(0, 0, top), w + 0.51, h * 0.28 - 0.12, 'seamMetal#8c9393');
}
export function town({ s, v, q, g, cap, height: H0, H, m, top, dz, level, e }) {
  const { key, type, sign } = v,
    high = H - level;
  if (type === 'library') {
    const p = g.at(0, 2.04);
    const z = H - 0.3;
    p.box(0, -2.17, z, 24, 10.21, 0.55, 'seamMetal#9fa4a2');
    for (let t of sides) {
      p.box(t * 11.81, 2.72, z / 2, 0.5, 0.53, z, bone);
      p.box(t * 11.81, -2.15, z + 0.13, 0.53, 10.19, 0.32, bone);
    }
    p.box(0, 2.78, z + 0.11, 24, 0.61, 0.33, bone);
    for (let j of seq(21)) p.box(-11.4 + j * 1.13, 1.34, z - 0.33, 0.059, 3.37, 0.144, steel);
    p.box(6.46, -1.28, 4.47, 7.71, 2.82, 8.94, buff);
    for (let i = 0; i < 9; i++) p.box(10.67 - i * 0.42, 0.6, 4.48, 0.137, 0.83, 8.94, bone);
    for (let [i, t] of ['SAN', 'MARCOS', 'PUBLIC', 'LIBRARY'].entries())
      p.text(t, 5.2, 0.22, 7.74 - 0.86 * i, t.length * 0.49, 0.64, black);
    pane(p.at(-3.5, -0.69, 4.41), 10.94, 8.22, 7, glass, steel);
    for (let t of [-1, 1]) p.box(-3.46, -0.44, 4.21 + t * 1.69, 10.7, 0.24, 0.217, bone);
    doorPair(p.at(-2.63, -0.37), 3.21);
    for (let j = 0; j < 11; j++) p.rod([j * 2 - 10, 4.1, -0.57], [j * 2 - 10, 4.1, 1.06], 0.12, cast, 8);
    cap.at(5, 21, H0).box(0, 0, 0.9, 52.87, 12.32, 1.81, 'seamMetal#909292');
    return;
  }
  if (type === 'market') {
    const small = key === 'little',
      w = small ? 17.33 : 10.3;
    g.box(0, 0.33, H / 2, w, 2.08, H, small ? 'paint#b4b7b8' : 'paint#647d8a');
    for (let t of sides) {
      g.box((w / 2 + 6.23) * t, 0.37, 5.42, 12.47, 1.13, 2.68, small ? navy : bone);
      if (small) letters(g.at(t * (w / 2 + 6.21), 0), t < 0 ? 'FRESH FOODS' : 'PHARMACY', 0.971, 5.42, 9.71, bone);
      else {
        for (let j = 0; j < 3; j++) gable(g.at(t * (w / 2 + 1.83 + 4 * j), 1.86, 3.96), 4.11, 4.5, 1.01, red, terra);
        g.box(t * 6.21, 4.05, 1.98, 0.23, 0.23, 3.96, steel);
      }
      g.box(t * (w / 2 - 0.55), 1.32, 1.77, 1.02, 0.81, 3.56, small ? red : slate);
      for (let j of seq(5)) g.rod([t * (3.2 + 0.96 * j), 4.91, -0.29], [t * (3.2 + 0.96 * j), 4.91, 1.11], 0.116, hazard, 8);
      const rack = g.at(t * (w / 2 + 4.12), 2.89);
      for (let j of seq(8)) {
        const cart = rack.at(j * 0.36 - 0.6, 0);
        cart.box(0, 0, 0.39, 0.71, 0.58, 0.084, steel);
        cart.box(0, 0, 0.67, 0.64, 0.48, 0.38, slate);
        for (let i of seq(5)) cart.box(-0.23 + i * 0.11, 0.258, 0.66, 0.021, 0.032, 0.4, steel, 16);
        cart.box(-0.34, 0, 1, 0.037, 0.67, 0.061, signal);
      }
    }
    pane(g.at(0, 1.49, 1.83), w - 2.17, 3.19, 7);
    g.box(0, 1.84, 3.75, w, 1.12, 0.39, signal);
    for (let t of sides) doorPair(g.at(t * 1.91, 1.7), 3.4);
    for (let i of seq(4)) g.text(sign, 0, 1.41 + i * 0.047, 6.12, 6.89, 2.04, i === 3 ? signal : 'paint#7e201b');
    for (let x of [-16, 0, 16]) for (let y of [-12, 10]) vents(cap.at(x, y, H0), 5, 3.28, 1.47);
    if (!small)
      for (let i of seq(6))
        for (let j of seq(11)) cap.box(-24 + i * 9.1, -54 + j * 9, H0 + 0.16, 7.36, 6.33, 0.31, 'seamMetal#495561');
    return;
  }
  if (type === 'train') {
    const a = cap.at(-12, -1, H0);
    hip(a, 17.31, 36.06, 3.67, 'seamMetal#737b77', 0);
    const post = a.at(0, 0, 3.28);
    plant(post, 5.41, 6.29, 2.11, stone);
    for (let j of seq(4)) pane(post.at(0, 3.22, 0.96, (j * PI) / 2), 3.94, 1.06, 4);
    hip(post.at(0, 0, 2.19), 6.31, 6.94, H - H0 - 5.47, top);
    for (let j of seq(7)) {
      const x = j * 6.2 - 18;
      cap.box(x, -19, H0 / 2, 0.33, 0.33, H0, bronze);
      cap.box(x, -19, H0, 6.31, 6.75, 0.18, top);
    }
    doorPair(q);
    q.box(0, 0.39, 3.31, 8.62, 0.64, 0.78, stone);
    letters(q, sign, 0.76, 3.29, 7.86);
    for (let j of seq(4)) q.box(j * 3.22 - 5.3, 2.06, 0.42, 2.63, 0.48, 0.18, bronze);
    return;
  }
  if (type === 'visitor') {
    hip(cap.at(0, 0, H0), 17.73, 16.6, 3.51, top);
    const cup = cap.at(0, 0, H0 + 3.41);
    cup.box(0, 0, 0.58, 1.51, 1.51, 1.16, 'corrugated#838071');
    hip(cup.at(0, 0, 1.15), 2.45, 2.45, H - H0 - 4.56, top);
    for (let k of sides) q.box(k * 3.18, 1.71, 1.69, 0.22, 0.22, 3.38, black);
    q.box(0, 0.82, 3.42, 8.93, 2.84, 0.35, top);
    letters(q, sign, 2.28, 3.41, 6.96, bone);
    doorPair(q);
    return;
  }
  if (type === 'first') {
    gable(cap.at(-0.14, 0, H0, PI / 2), 16.04, 38.88, 5.12, white, 'seamMetal#939791');
    gable(g.at(0, -2, H0), 14.98, 6.03, 5.24, white, 'seamMetal#9fa3a2');
    tower(g.at(-6.46, 0.79), 3.75, H);
    tower(g.at(6.46, 0.79), 3.18, H * 0.81);
    for (let i of [-1, 0, 1]) stoneArch(g.at(i * 2.24, 0.19, 0.76), 0.81, 4.25, cream, 0.27, 0.27);
    for (let t of sides) {
      const p = g.at(6.41 * t, 2.82);
      stoneArch(p, 1.09, 2.11, bone, 0.22, 0.17);
      doorPair(p.at(0, 0.19), 1.97, bronze);
    }
    g.rod([0, 0.28, 8.75], [0, 1.34, 8.75], 1.13, bone, 20);
    g.rod([0, 1.34, 8.75], [0, 1.46, 8.75], 0.854, slate, 18);
    cross(g.at(0, 1.51, 8.78), 0.66);
    g.at(8.63, 4).sign('First United/Methodist/Church');
    return;
  }
  if (type === 'parish' || type === 'meeting') {
    const xs = s.footprints[0].map((p) => p[0]),
      ys = s.footprints[0].map((p) => p[1]),
      w = max(...xs) - min(...xs),
      d = max(...ys) - min(...ys);
    if (key === 'masjid') hip(cap.at(0, 0, H0), w + 0.3, d + 0.3, H - H0, top, max(w - d, 0));
    else {
      pitched(s, cap, H0, H - H0, top, cream);
      cross(q.at(-3.71, 0.52, 3.46), 0.74);
    }
    q.box(0, 0.48, 2.93, 5.17, 1.36, 0.25, bronze);
    doorPair(q.at(0, 0.18), 2.61, oak);
    if (sign) q.at(4.19, 2).sign(sign.replace(' ', '/'));
    return;
  }
  if (type === 'fire') {
    const n = 3,
      front = g.at(key === 'fireTwo' ? -5.3 : 0, 0.53);
    if (key === 'fireTwo') {
      front.box(0, -0.16, (H - 0.21) / 2, 15.31, 0.9, H - 0.21, buff);
      front.box(0, 0.18, H - 0.03, 9.68, 0.8, 0.51, buff);
      front.box(0, 0.18, H + 0.26, 9.93, 0.95, 0.12, cream);
      const lobby = g.at(7.87, 0.49);
      for (let k of sides) {
        pane(lobby.at(3.62 * k, 0.15, 1.87), 2.53, 2.31, 3);
        lobby.box(3.62 * k, 0.3, 0.52, 3.28, 0.55, 0.3, stone);
      }
      lobby.box(0, 1, 2.91, 6.04, 2.67, 0.27, signal);
      for (let k of sides) lobby.box(2.78 * k, 2.12, 1.47, 0.29, 0.31, 2.94, cream);
      doorPair(lobby, 2.87);
    }
    for (let i of seq(n)) {
      const f = front.at((i - (n - 1) / 2) * 4.83, 0.33);
      const h = min(H - 1.01, 4.4);
      f.box(0, 0, h / 2, 4.16, 0.36, h, signal);
      for (let j of seq(5)) f.box(0, 0.195, (h * (j + 1)) / 6, 4.12, 0.031, 0.035, wine, 16);
      for (let j of [-1, 0, 1]) pane(f.at(1.23 * j, 0.23, h * 0.61), 1.11, 0.55, 1);
      for (let k of sides) f.box(2.18 * k, 0.21, h / 2, 0.32, 0.35, h + 0.31, stone);
      for (let j of seq(10)) {
        const p = (i) => [i * 0.425 - 2.126, 0.19, h + 0.16 + 0.43 * sin(i * 0.314)];
        f.rod(p(j), p(j + 1), 0.13, stone, 4, 0.13, false);
      }
    }
    front.box(0, 0, H - 0.29, 15.52, 1.11, 0.61, cream);
    letters(front, sign, 0.62, H - 0.32, 12.74);
    return;
  }
  if (type === 'jail') {
    g.box(0, 1, 3.78, 21.36, 3.1, 0.56, cast);
    for (let k of sides) g.box(8.27 * k, 1.91, 1.81, 0.53, 0.55, 3.79, stone);
    g.box(0, 0.15, 4.8, 21.41, 0.39, 1.34, cream);
    letters(g, sign, 0.4, 4.77, 18.98);
    doorPair(q, 3.21);
    for (let x of [-44, -21, 7, 36]) vents(cap.at(x, -51, H0), 3.41, 5.61, 0.16);
    return;
  }
  if (type === 'office') {
    pitched(s, cap, H0, H - H0, terra, buff);
    doorPair(q);
    letters(q, sign, 0.28, 3.23, 6.61);
    return;
  }
  if (type === 'shop') {
    if (key === 'shell' || key === 'hollandShop') {
      const fascia = min(e.len * 0.49, 10.28);
      for (let k of sides) {
        const x = k * (fascia - 1.18);
        q.box(x, 1.52, 1.37, 0.184, 0.25, 2.73, steel);
        q.box(x, 1.53, 0.53, 0.255, 0.296, 1.07, signal);
        q.box(k * 2.86, 0.69, 2.711, 1.17, 0.47, 0.069, 'paint#f8eed7!0.23');
        q.box(k * 1.69, 0.31, 1.51, 0.58, 0.071, 0.842, 'paint#f0ede2');
        for (let j of seq(4)) q.box(k * 1.69, 0.351, 1.784 - j * 0.114, 0.42, 0.022, 0.043, j % 2 ? slate : signal);
      }
      const ice = q.at(-fascia + 2.42, 0.87);
      ice.box(0, 0, 0.72, 1.55, 0.814, 1.45, 'steel#d6d5cf');
      ice.box(0, 0.421, 0.63, 1.41, 0.079, 1.071, slate);
      for (let k of sides) {
        ice.box(k * 0.342, 0.49, 0.64, 0.646, 0.072, 0.956, 'steel#b6bdc2');
        ice.box(k * 0.064, 0.548, 0.667, 0.037, 0.044, 0.193, black);
      }
      letters(ice, 'ICE', 0.441, 1.31, 0.69, signal);
      for (let u of [-0.78, 0.78]) q.box(u, 0.324, 1.95, 0.285, 0.043, 0.146, 'paint#edba39');
      for (let j of seq(4)) q.box(-1.133 + j * 0.751, 0.209, 2.549, 0.653, 0.052, 0.114, j % 2 ? signal : bone);
    }
    if (key === 'center') {
      for (const [x, word] of [
        [-24, NAMES['TORO RAMEN']],
        [-12, NAMES['SHAI YO THAI']],
        [0, NAMES["ZEN'S PIZZA"]],
        [12, NAMES['UMAMI SUSHI']],
        [24, NAMES['MOCHAS & JAVAS']],
      ]) {
        const p = q.at(x, 0);
        p.box(0, 0.45, 3.66, 11.86, 1.58, 1.12, 'paint#593b3a');
        letters(p, word, 1.265, 3.68, 10.16, bone);
        if (x !== 0) doorPair(p.at(-2.5, 0.23), 2.37);
      }
      doorPair(q);
      return;
    }

    const t = key === 'shell' ? signal : key === 'grins' ? 'paint#536847' : key === 'pizza' ? wine : slate;
    if (key === 'grins') {
      g.box(0, 2, -0.06, 14, 5, 0.26, 'planks#9c6a48');
      for (let z of [0.4, 0.72, 1.05]) g.box(0, 4.4, z, 14, 0.089, 0.173, t);
      for (let i = -3; i < 4; i++) g.box(i * 2, 4.41, 0.51, 0.117, 0.11, 1.1, oak);
      gable(cap.at(-3, -4, H0), 10.74, 22, H - H0, m, 'shingle#685e57');
    } else if (H - H0 > 0.51) hip(cap.at(0, 0, H0), min(e.len, 16.48), 9.97, H - H0, top, 4);
    q.box(0, 0.68, 2.93, min(21, e.len + 1.74), 2.35, 0.42, t);
    letters(q, sign, 1.87, 2.92, min(16, e.len + 0.83), bone);
    doorPair(q, 2.61);
    return;
  }
  // Tall apartment blocks and mixed-use retail at street level.
  const height = H0 - level;
  const accent =
    key === 'beacon' || key === 'pointe'
      ? 'paint#aa3d36'
      : type === 'lofts'
        ? 'brickTan#a98663'
        : type === 'view'
          ? 'paint#454a51'
          : key === 'vista'
            ? white
            : buff;
  const p = q.at(-min(11, e.len * 0.29), 0.34);
  p.box(0, 0, height / 2, 5.44, 1.27, height, accent);
  for (let k of seq(infoCount(v))) {
    const y = (k + 0.5) * dz - level;
    pane(p.at(0, 0.68, y), 4.51, dz * 0.75, 3, glass, steel);
    if (k > 0) p.box(0, 1.18, y - dz * 0.42, 5.17, 1.32, 0.19, bone);
  }
  p.box(0, 0, height - 0.13, 6.72, 3.71, 0.35, slate);
  if (type === 'lofts') {
    const f = cap.at(-26, -3, H0);
    plant(f, 9.16, 8.55, H - H0, buff);
    for (let k of [-1, 0, 1]) pane(f.at(2.12 * k, 4.41, 2.56), 1.19, 3.54, 1);
  }
  if (key === 'pointe' || key === 'ella' || key === 'vista') {
    plant(cap.at(0, 0, H0), 12.67, 11.37, H - H0, m);
  }
  if (type === 'beacon') {
    for (let k of sides) {
      const t = g.at(31 * k, 0, 0);
      t.box(0, 0, H - 0.61, 9.11, 6, 0.34, white);
      for (let j = 0; j < 6; j++) t.box(-4 + j * 1.61, 0, H - 0.31, 0.131, 9.31, 0.24, steel);
    }
  }
  q.box(0, 0.82, 3.24, 10, 2.54, 0.66, accent);
  letters(q, sign, 2.14, 3.21, 9.62, bone);
  doorPair(q, 3.54);
}
function infoCount(v) {
  return v.info.storeys;
}
