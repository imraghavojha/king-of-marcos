import { survey } from './survey.mjs';
import { HeightField } from '../../../../src/shared/height.ts';
import fs from 'node:fs';
const footprints = JSON.parse(fs.readFileSync('data/geo/buildings.json'))
  .filter((v) => !v.underground)
  .map((v) => {
    const r = v.footprint[0],
      x = r.map((p) => p[0]),
      z = r.map((p) => p[1]);
    return { r, b: v.id, x: Math.min(...x), X: Math.max(...x), z: Math.min(...z), Z: Math.max(...z), top: v.groundY + v.ridge };
  });
function inside(r, x, y) {
  let flag = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [a, b] = r[i],
      [c, d] = r[j];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) flag = !flag;
  }
  return flag;
}
const field = new HeightField(fs.readFileSync('assets/built/city/ground/height.bin').buffer);
export const entries = {
  rec: 16,
  harris: 13,
  blanco: 18,
  falls: 28,
  freedom: 69,
  speck: 10,
  academy: 3,
  blancoDeck: 10,
  woods: 9,
  towerDeck: 12,
  hillWest: 0,
  hillEast: 0,
  hillDining: 2,
  sanMarcos: 54,
  ingram: 31,
  mccoy: 17,
  supple: 19,
  roy: 5,
  joann: 1,
  education: 2,
  chem: 6,
  hines: 3,
  health: 1,
  pleasant: 1,
  matthews: 14,
  gary: 0,
  commons: 0,
  jones: 5,
  lib: 13,
  heb: 5,
  little: 4,
  train: 23,
  view: 47,
  beacon: 63,
  local: 0,
  parlor: 7,
  parlorWest: 1,
  lofts: 142,
  vista: 126,
  pointe: 19,
  ella: 11,
  first: 7,
  pres: 14,
  unitarian: 11,
  fire: 5,
  fireTwo: 6,
  visitor: 4,
  jail: 14,
  holland: 0,
  pizza: 2,
  kitchen: 2,
  plaza: 4,
  barber: 5,
  center: 1,
};
export function edge({ info, key, group, type }) {
  const r = info.footprints[0],
    side = r.reduce((a, p, j) => a + p[0] * r[(j + 1) % r.length][1] - p[1] * r[(j + 1) % r.length][0], 0) > 0;
  const segments = r.map((p, i) => {
    const q = r[(i + 1) % r.length],
      a = side ? q : p,
      b = side ? p : q;
    const len = Math.hypot(a[0] - b[0], a[1] - b[1]),
      angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const x = (a[0] + b[0]) / 2,
      y = (a[1] + b[1]) / 2;
    const score = len * (group === 'river' ? 1 : 0.28) + y * 0.82 + Math.cos(angle) * 10;
    return { i, a, b, len, angle, x, y, score };
  });
  return segments[entries[key]] ?? segments.sort((a, b) => b.score - a.score)[0];
}
export function camera(v) {
  const { info, key, group, type } = v,
    e = edge(v);
  const [X, Y, Z] = info.origin,
    H = info.ridge,
    a = info.yaw + e.angle;
  const ox = X + e.x * Math.cos(info.yaw) - e.y * Math.sin(info.yaw),
    oz = Z - e.y * Math.cos(info.yaw) - e.x * Math.sin(info.yaw);
  const at = (u, v, h) => [ox + Math.cos(a) * u - Math.sin(a) * v, Y + h, oz - Math.cos(a) * v - Math.sin(a) * u];
  const d = Math.max(H * 1.46, group === 'river' ? 23 : type === 'shop' ? 16 : 32);
  const [offset, reach] = {
    academy: [-4, 27],
    roy: [-6, 23],
    hines: [-8, 24],
    pres: [0, 13],
    train: [-7, 24],
    blanco: [-2, 22],
    rec: [7, 34],
    hillWest: [-4, 31],
    hillEast: [5, 63],
    ingram: [0, 37],
    first: [2, 27],
    lib: [13, 36],
    heb: [10, 41],
    little: [-3, 22],
    jones: [12, 21],
    gary: [22, 31],
    fireTwo: [8, 21],
    falls: [1, 49],
    freedom: [1, 51],
    commons: [2, 21],
    visitor: [8, 19],
    mccoy: [14, 37],
  }[key] ?? [d * 0.33, d];
  const block = footprints.filter((f) => f.x < ox + 160 && f.X > ox - 160 && f.z < oz + 160 && f.Z > oz - 160);
  const seen = ([x, h, z]) => block.some((f) => x > f.x && x < f.X && z > f.z && z < f.Z && h < f.top && inside(f.r, x, z));
  const aim = at(0, 0, H * (key === 'mccoy' ? 0.28 : 0.398));
  let best = Infinity,
    result;
  for (let scale of [1, 0.83, 0.65, 0.47, 0.32, 0.22])
    for (let lateral of [offset, -offset, 0, 0.6 * d, -0.6 * d]) {
      const eye = at(lateral * scale, reach * scale, 0);
      eye[1] = field.terrainHeight(eye[0], eye[2]) + 1.74;
      if (type === 'site') eye[1] += 4.1;
      if (['gary', 'roy', 'hines', 'jones', 'academy', 'pres', 'vista', 'pointe', 'train', 'lofts', 'harris'].includes(key))
        eye[1] += 1.48;
      let penalty = seen(eye) ? 500 : 0;
      for (let j = 1; j <= 20; j++) {
        const p = eye.map((n, k) => n + ((aim[k] - n) * j) / 21);
        if (seen(p)) penalty += 12;
        if (field.terrainHeight(p[0], p[2]) > p[1] - 0.18) penalty += 6;
      }
      const score = penalty + Math.abs(lateral - offset) * 0.16 + 35 * (1 - scale);
      if (score < best) {
        best = score;
        result = [eye, aim, Math.min(84, Math.max(group === 'river' ? 58 : 52, 112 * Math.atan((H * 0.55) / (scale * reach))))];
      }
    }
  return result;
}
if (process.argv[1]?.endsWith('views.mjs')) {
  const result = {};
  for (const v of survey) {
    const k = v.group === 'river' ? v.type : v.key;
    if (!result[k]) result[k] = [v.key, ...camera(v)];
  }
  fs.writeFileSync('refs/shots/landmarks/views.json', JSON.stringify(result, null, 1));
}
