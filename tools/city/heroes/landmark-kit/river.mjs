import { pitched } from './ridge.mjs';
import { sides, PI, max, min, bronze, bone } from '../theatre-center/kit.mjs';
import { stone, slate, glass, pane, stoneArch, letters, red, cream, gable, doorPair } from './parts.mjs';
export function river({ s, v, e, q, cap, H, height, m, top, dz, level, passage }) {
  const { type, sign } = v,
    small = v.info.storeys === 1;
  const xs = s.footprints[0].map((p) => p[0]),
    ys = s.footprints[0].map((p) => p[1]);
  const W = max(...xs) - min(...xs),
    D = max(...ys) - min(...ys),
    a = W < D ? PI / 2 : 0;
  const w = max(W, D),
    d = min(W, D);
  const mass = cap.at((max(...xs) + min(...xs)) / 2, (max(...ys) + min(...ys)) / 2, height, a);
  const wall = type === 'oaks' ? 'fieldstone#b69f84' : m;
  const p = q.at(0, 1.26);
  const h = H - height;
  const L = min(7, w * 0.27);
  // Keep the hips within the eaves. Cross gables terminate the separate wings.
  pitched(s, cap, height, h, top, wall);
  if (type === 'oaks' || type === 'country') {
    for (let k of sides) {
      const p = mass.at(0, k * d * 0.37, 0, k === 1 ? 0 : PI);
      gable(p, L, d * 0.22, h * 0.85, wall, top);
      p.rod([0, d * 0.11, h * 0.32], [0, d * 0.11 + 0.15, h * 0.32], 0.31, cream, 12);
      p.rod([0, d * 0.11 + 0.15, h * 0.32], [0, d * 0.11 + 0.17, h * 0.32], 0.24, slate, 12);
    }
  }
  if (type === 'oaks' || type === 'country') {
    const width = min(6.18, max(e.len, 3.83));
    for (let t of sides) {
      p.box(t * width * 0.461, -0.41, (height - level) / 2, 0.31, 2.18, height - level, wall);
      p.box(t * width * 0.461, 0, 0.72, 0.62, 1.28, 1.5, type === 'country' ? red : stone);
    }
    p.box(0, 0, dz, width + 0.42, 2.66, 0.27, bone);
    if (!small) {
      p.box(0, 0.28, dz + 0.54, width - 0.56, 0.12, 1.04, 'paint#665c4d');
      p.at(0, 0.29, dz).rail(width - 0.41, 0.93, 0.23, bronze);
      pane(p.at(0, -0.87, dz + 1.39), width * 0.54, 1.52, 2, glass, bone);
    }
    gable(p.at(0, 0, height - level), width + 0.75, 3.27, h * 0.72, wall, top);
    p.box(0, 0, height - level - 0.142, width + 0.75, 3.26, 0.282, bone);
    for (let k of sides) p.box(k * width * 0.461, 1.27, (height - level) / 2, 0.243, 0.29, height - level, bone);
    if (type === 'country') stoneArch(p.at(0, 0.59), 1.58, 3.16, red, 0.32, 0.28, false);
  } else {
    p.box(0, -0.28, 3.22, 5.81, 3.69, 0.29, slate);
    for (let t of sides) p.box(2.31 * t, 0.82, 1.51, 0.21, 0.21, 3.1, bone);
    if (type === 'heights' || type === 'zone') {
      for (let t of sides) p.box(2.3 * t, 0.74, height * 0.49, 0.36, 0.41, height, type === 'zone' ? 'paint#607b8c' : red);
    }
  }
  if (!passage) doorPair(q.at(0, 0.11), 2.21, bronze);
  if (sign) {
    const f = q.at(4.9, 3.8);
    f.box(0, 0, 0.87, 4.84, 0.41, 1.95, stone);
    f.box(0, 0, 1.9, 5.06, 0.69, 0.16, cream);
    letters(f, sign, 0.219, 1.12, 4.46, bronze);
  }
}
