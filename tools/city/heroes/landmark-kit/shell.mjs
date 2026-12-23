import { balcony, edgeDetails, breezeway, storage, apartmentWall } from './porches.mjs';
import { frontage } from './frontage.mjs';
// Facade grammar follows the surveyed segments including setbacks, stepped ends and courts.
// Separate entry bays supply the building-specific profiles and the occupied rooms behind glass.
import { sides, sin, cos, round, max, min, abs, wine, black, bronze, steel, bone, turn } from '../theatre-center/kit.mjs';
import {
  bay,
  rings,
  plate,
  far,
  cast,
  stone,
  slate,
  buff,
  glass,
  pane,
  stoneArch,
  white,
  red,
  cream,
  roof,
  terra,
  metal,
  lobby,
  stair,
} from './parts.mjs';
import { HeightField } from '../../../../src/shared/height.ts';
import fs from 'node:fs';
const field = new HeightField(fs.readFileSync('assets/built/city/ground/height.bin').buffer);
const profiles = {
  hall: [3, 10.59, 'stucco#ceaf85', 'seamMetal#a95846', 3.42],
  office: [1, 4.72, buff, terra, 4.3],
  park: [0, 0, 'lapSiding#c6af90', 'shingle#8a5446', 4.1],
  cypress: [0, 0, 'lapSiding#a5a3a1', 'shingle#646770', 3.9],
  tree: [0, 0, 'brickTan#cba77a', 'shingle#605e52', 3.68],
  hill: [0, 0, 'lapSiding#b19c7c', 'shingle#615c53', 3.88],
  rec: [2, 11.37, buff, terra, 5.38],
  cafe: [1, 5.36, stone, roof, 5.21],
  blanco: [5, 14.06, 'brickTan#cfb899', roof, 3.48],
  falls: [6, 21.57, 'stucco#d9be97', terra, 3.66],
  construction: [1, 5.5, buff, terra, 5.5],
  ingram: [6, 22.61, buff, terra, 4.72],
  mccoy: [5, 21.33, 'brickTan#c3aa8e', metal, 4.87],
  supple: [4, 15.78, buff, metal, 4.02],
  roy: [5, 21.65, 'brickTan#cab396', metal, 5.62],
  joann: [4, 18.16, 'brickTan#bea889', metal, 6.02],
  education: [2, 13.36, 'concrete#d3c6ae', metal, 5.95],
  chem: [3, 15.28, buff, metal, 5.7],
  hines: [3, 10.78, cream, terra, 3.65],
  health: [2, 8.47, buff, 'seamMetal#645e5a', 4.1],
  commons: [2, 8.74, cream, terra, 3.63],
  library: [1, 6.3, 'brickTan#ccb694', roof, 4.78],
  market: [1, 6.65, 'stucco#d4c4ac', roof, 6.2],
  train: [1, 4.13, stone, 'seamMetal#77726a', 4.9],
  view: [6, 19.1, white, roof, 3.87],
  beacon: [15, 44.45, 'stucco#dbd8d1', roof, 3.91],
  midrise: [0, 0, buff, roof, 4.43],
  lofts: [4, 17.5, 'brickRed#ac795d', roof, 4.23],
  first: [1, 8.11, 'lapSiding#e4ded2', 'seamMetal#aaa69a', 3.92],
  parish: [1, 0, stone, terra, 4.33],
  meeting: [1, 4.08, cream, metal, 3.93],
  fire: [1, 0, 'brickTan#b89776', roof, 5.3],
  visitor: [1, 3.75, 'lapSiding#9e9978', 'seamMetal#92958d', 4.01],
  jail: [2, 7.25, 'concrete#c5ae88', roof, 4.92],
  shop: [1, 0, red, roof, 4.07],
  oaks: [0, 0, 'lapSiding#b08065', 'shingle#69685f', 4.34],
  country: [0, 0, 'lapSiding#bb936e', 'shingle#625853', 3.87],
  villa: [0, 0, 'stucco#cca771', 'shingle#614d3e', 4.13],
  zone: [0, 0, 'lapSiding#c1b89e', 'shingle#736958', 4],
  heights: [0, 0, 'stucco#e4dbcc', 'shingle#65564d', 4],
  thorpe: [0, 0, buff, 'shingle#936d56', 4.22],
};
function floorWindow(g, s, v, w, z, h, j, k, n, front) {
  const { key, type, group } = v;
  const t = g.at(0, 0.145, z + h * 0.49);
  const cyan = 'paint#395968',
    fawn = 'paint#d0c1a8';
  const paired = ['mccoy', 'ingram', 'health', 'joann'].includes(type);
  const ribbon = ['education', 'roy', 'chem'].includes(type);
  const dorm = type === 'blanco' || type === 'falls';
  const residential = group === 'river' || ['hill', 'tree', 'view', 'lofts', 'midrise', 'beacon'].includes(type);
  if (w < 1.15) return;
  if (type === 'rec') {
    if (!k) {
      for (let i of [-1, 1]) pane(t.at(i * w * 0.215, 0), w * 0.386, h * 0.75, 2, cyan);
      t.box(w * 0.46, 0.29, 0, 0.54, 1.06, h, cream, 58);
    } else {
      pane(t.at(0, 0, -0.52), w - 0.46, 2.26, 4);
      t.box(0, 0.13, 1.61, w + 0.025, 0.34, 2.03, cream, 58);
      for (let r of [-1, 0, 1]) t.box(r * w * 0.297, 0.342, 1.67, 0.88, 0.11, 1, glass, 16);
    }
    return;
  }
  if (['jail', 'market', 'shop', 'fire', 'cafe', 'library', 'train', 'visitor', 'construction'].includes(type)) {
    if (type === 'jail') {
      pane(t, min(0.91, w - 0.42), 1.08, 3, black, bronze);
      t.box(0, 0.18, 0.63, 1.3, 0.37, 0.113, cast, 26);
    } else if (type === 'library' || type === 'cafe' || type === 'train' || type === 'visitor' || type === 'shop') {
      if (!front && j % 3 === 0 && type !== 'library') return;
      pane(t, w * 0.79, min(h * 0.67, 4.53), max(2, round(w / 1.3)), type === 'library' ? cyan : glass);
      t.box(w * 0.46, 0.155, 0, 0.26, 0.32, h, cream, 58);
    } else if (j % 3 === 0) t.box(0, 0.03, h * 0.21, w * 0.51, 0.14, 0.67, 'corrugated#655f54', 16);
    return;
  }
  if (['first', 'parish'].includes(type)) {
    if (w > 2.51) {
      const p = g.at(0, 0.164, 0.94);
      stoneArch(p, min(0.84, w * 0.25), h * 0.52, bone, 0.16, 0.138);
      p.box(0, 0.11, h * 0.27, 0.48, 0.036, h * 0.42, 'paint#714e52', 16);
    }
    return;
  }
  if (residential) {
    const garden = group === 'river' || ['tree', 'hill'].includes(type);
    const seed = (v.i * 97 + j * 43 + n * 13 + k * 23 + Math.round(g.point([0, 0, 0])[0] * 71)) >>> 0;
    const wide = min(
        w - 0.41,
        garden ? (seed % 5 === 0 ? 1.84 : seed % 7 === 1 ? 1.04 : 1.32) : type === 'beacon' ? 1.63 : 2.03,
      ),
      tall = min(h - 0.62, garden ? 1.44 : 1.75);
    if (type === 'country' && !k) t.box(0, 0.009, 0, w, 0.075, h, red, 16);
    if (type === 'view' || type === 'beacon' || type === 'midrise') {
      if (j % 4 === 2 || j === 0 || j === n - 1)
        t.box(0, 0, 0, w, 0.091, h, type === 'beacon' ? (j % 4 === 2 ? 'paint#b64236' : slate) : 'paint#71635b', 16);
    }
    const p = t.at(0, 0.068);
    if (wide < 0.56) return;
    const colors = ['paint#2f444e', 'paint#415058', 'paint#556369', 'paint#514945', 'paint#3a4b55'];
    const glazed = seed % 7 < 2;
    pane(
      p,
      wide,
      tall,
      wide > 1.6 ? 2 : 1,
      seed % 47 === 0 ? 'paint#e6bf88!0.08' : glazed ? 'glass#506370' : colors[seed % 5],
      garden ? bone : bronze,
    );
    if (seed % 4 < 2 && (type !== 'beacon' || k < 5)) {
      const drop = tall * (0.16 + (seed % 9) * 0.069);
      p.box(0, 0.117, (tall - drop) / 2, wide - 0.075, 0.038, drop, seed % 3 ? 'canvas#ccc4b0' : 'canvas#878886', 16);
      p.box(0, 0.141, tall / 2 - drop, wide - 0.051, 0.043, 0.046, bronze, 16);
    } else if (seed % 3 === 2 && type !== 'beacon')
      for (let side of sides) p.box(side * wide * 0.376, 0.124, 0, wide * 0.16, 0.038, tall - 0.11, 'canvas#b2a695', 16);
    if (garden && seed % 3 === 0) p.box(0, 0.122, tall * 0.11, wide, 0.13, 0.05, bone, 18);
    if (w > 2.3) {
      p.box(0, 0.138, -tall / 2 - 0.08, wide + 0.29, 0.32, 0.094, garden ? bone : stone, 18);
      if (garden && seed % 7 === 1) p.box(0, 0.16, tall * 0.5 + 0.09, wide + 0.24, 0.41, 0.072, bone, 26);
      if (!garden) p.box(0, 0.11, tall / 2 + 0.104, wide + 0.37, 0.41, 0.135, stone, 26);
    }
    if (type === 'oaks' && w > 2.4) {
      for (let r of sides) p.box(r * (wide * 0.5 + 0.23), 0.115, 0, 0.35, 0.106, tall + 0.11, 'paint#37363a', 16);
    }
    if (k > 0 && w > 2.94 && ((j % 4 === 1 && !garden) || (((j + v.i) % 5 === 2 || (front && j % 3 === 1)) && garden))) {
      const z = -h * 0.49 + 0.09;
      if (garden) {
        for (let side of sides) {
          p.box(side * 0.847, 0.15, z + 1.243, 0.083, 0.208, 2.361, bone, 58);
          p.box(
            side * 0.422,
            0.127,
            z + 1.267,
            0.751,
            0.025,
            2.176,
            side > 0 ? 'glass#3f5062' : seed % 5 ? 'canvas#b0a895' : 'paint#5e625a',
            16,
          );
        }
        p.box(0, 0.153, z + 1.214, 0.059, 0.182, 2.197, bone, 58);
        p.box(0.097, 0.24, z + 1.18, 0.036, 0.044, 0.264, black, 26);
      }
      p.box(0, 0.59, z, w - 0.25, 1.45, 0.18, cast, 31);
      if ((seed % 5 < 2 || (garden && front)) && (type !== 'beacon' || k < 3)) balcony(p.at(0, 0, z + 0.089), seed, w);
      const rails = type === 'beacon' ? 5 : 12;
      for (let j = 0; j < rails; j++)
        p.box((w - 0.36) * (j / (rails - 1) - 0.5), 1.24, z + 0.63, 0.034, 0.049, 0.93, bronze, 16);
      p.box(0, 1.26, z + 0.21, w - 0.32, 0.041, 0.061, black, 16);
      p.box(0, 1.28, z + 1.13, w - 0.27, 0.081, 0.066, black, 18);
      for (let r of [-1, 0, 1]) p.box((r * (w - 0.29)) / 2, 1.29, z + 0.62, 0.051, 0.062, 1.1, black, 16);
    }
    if (k === 0 && garden && j % 3 === 0 && w > 4.35) {
      const step = t.at(-w * 0.284, 0.31, -h * 0.49);
      step.box(0, 0, 1.12, 1.12, 0.17, 2.24, bronze);
      step.box(0, 0.1, 1.19, 0.94, 0.06, 2.03, wine);
      step.box(0.34, 0.172, 1.13, 0.043, 0.05, 0.23, steel);
    }
    return;
  }
  if (w < 2 || (!front && (j === 0 || j === n - 1) && n > 4)) return;
  if (type === 'commons') pane(t, 1.25, 1.6, 3, glass, 'paint#4e4940');
  else if (ribbon) {
    const floorToCeiling = (type === 'roy' && k < 2 && front) || (type === 'chem' && k === 0);
    pane(t, w * 0.845, floorToCeiling ? h - 0.35 : h * 0.361, 4, glass, 'paint#6d6152');
  } else if (paired) {
    const wide = min(w * 0.42, 1.52);
    for (let r of sides) pane(t.at(r * (wide / 2 + 0.066), 0), wide, min(h * 0.57, 1.92), 1, glass, bronze);
  } else pane(t, min(w - 0.51, dorm ? 1.26 : 1.76), min(h * 0.536, 1.69), dorm ? 1 : 2, glass, dorm ? fawn : bronze);
  if (type === 'blanco' || type === 'ingram' || type === 'mccoy')
    t.box(0, 0.11, -h * 0.48 + 0.045, w + 0.012, type === 'blanco' ? 0.71 : 0.23, 0.135, type === 'blanco' ? cream : stone, 26);
  if (type === 'ingram' && j % 3 === 0) t.box(-w * 0.48, 0.19, 0, 0.56, 0.66, h, buff, 58);
  if (type === 'chem') t.box(w * 0.45, 0.41, 0, 0.65, 1.29, h, buff, 58);
}
export async function shell(s, v, e) {
  const { type, key, info, group, sign } = v;
  let [count, height, m, top, pitch] = profiles[type];
  const H = info.ridge,
    river = group === 'river';
  height = min(
    height ||
      (river
        ? Math.min(info.eave, H - 1.25)
        : type === 'midrise' || type === 'fire'
          ? H - 0.34
          : min(info.eave + 0.34, H - 0.51)),
    H - 0.19,
  );
  count = count || max(1, info.storeys);
  if (type === 'view') count = info.storeys;
  if (key === 'joannWing') count = 3;
  if (key === 'hillDining') m = buff;
  if (key === 'villa-c21158') count = 1;
  if (type === 'shop') height = max(height, min(3.66, H - 0.13));
  const dz = height / count;
  const perimeter = [],
    plinth = -s.base - 0.52;
  let entrance;
  const facade = turn([e.x, e.y], 0);
  const point = (x, y, z) => turn([x, y, z], e.angle, facade);
  const grade = (x, y) => {
    const [a, , b] = s.world(point(x, y, 0));
    return field.terrainHeight(a, b) - info.origin[1];
  };
  const level = Math.max(0.14, Math.min(height - 3.12, grade(0, 1) + 0.15));
  let passage = false;
  rings(s, (a, b, L, i, court) => {
    const face = !court && e.i === i;
    const bays = max(1, round(L / pitch)),
      n = face && bays % 2 === 0 ? bays + 1 : bays,
      w = L / n;
    const frontFacing = (b[0] - a[0]) * cos(e.angle) + (b[1] - a[1]) * sin(e.angle) > L * 0.76;
    far(s, a, b, height, m);
    for (let j = 0; j < n; j++) {
      let mat = m;
      if (type === 'oaks' && (L > 11 || j === n - 1)) mat = 'fieldstone#c5ac8e';
      if (type === 'lofts' && j % 4 === 0) mat = 'brickTan#9f7d63';
      if (type === 'market') mat = key === 'little' ? 'paint#5c839a' : 'stucco#d3c6ac';
      const entry = face && j === Math.floor(n * 0.5);
      const room =
        face &&
        !entry &&
        w > 2.8 &&
        abs(j - Math.floor(n * 0.5)) < 3 &&
        !river &&
        !['first', 'parish', 'meeting', 'fire', 'jail', 'blanco', 'construction'].includes(type);
      const pool = type === 'rec' && i === 14 && j > 5 && j < 11;
      const high = pool ? 8.27 : min(dz - 0.16, 4.35);
      const stairBay =
        river &&
        entry &&
        w > 2.48 &&
        height - level - dz > 2.68 &&
        dz < 3.78 &&
        dz > 2.7 &&
        level < 0.63 &&
        [0, 1, 2, 3, 4, 5, 6].every((u) => {
          const [x, y] = point(0, -u, 0);
          return info.footprints[0].reduce((odd, [a, b], i, r) => {
            const [c, d] = r[(i + 1) % r.length];
            return u === 0 || odd !== (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a);
          }, false);
        });
      const hole = stairBay
        ? [-w / 2 + 0.175, level - plinth, w / 2 - 0.175, height - 0.37 - plinth]
        : room || pool
          ? [-w / 2 + 0.171, 0.22 - plinth, w / 2 - 0.171, high - plinth]
          : null;
      const q = bay(s, a, b, j, n, plinth, height, mat, 0, {
        build: river ? 'studSiding' : type === 'first' ? 'studSiding' : 'brick',
        hole,
      });
      perimeter.push(q);
      if (entry) entrance = q;
      const g = q.foot.at(0, 0, -plinth);
      if (river && !entry && w > 1.95) {
        const [X, , Z] = s.world(turn([0, 0.73, 0], q.a, q.p));
        apartmentWall(g, w, height, v.i * 13 + i * 7 + j * 3, type, field.terrainHeight(X, Z) - info.origin[1]);
      }
      if (stairBay) {
        passage = true;
        breezeway(s, q, e, w, level, dz, height);
      } else if (hole) {
        const f = s.panel(
          'entrance lights',
          turn([0, 0, (0.22 + high) / 2], q.a, [q.p[0], q.p[1]]),
          q.a,
          [w - 0.342, high - 0.22, 0.06],
          'window',
          'glass',
          0,
          { supports: [q] },
        );
        const window = f.at(0, 0.035, -(high + 0.22) / 2);
        for (let k = 0; k <= 3; k++) window.box((k / 3 - 0.5) * (w - 0.36), 0.01, high / 2, 0.073, 0.18, high, bronze, 58);
        for (let z of [0.23, high * 0.73, high - 0.05]) window.box(0, 0.02, z, w - 0.36, 0.166, 0.09, bronze, 31);
        window.box(0, -0.02, high * 0.864, w - 0.41, 0.04, high * 0.224, 'glass#5d7a87', 16);
        lobby(g, w - 0.21, high, pool ? 'rec' : type, j);
        const p = turn([0, -2.36, high - 0.62], q.a, q.p);
        s.lamp(p[0], p[1], high - 0.62, 850, 5.31);
      }
      if (!entry || (!river && count > 2))
        for (let k = 0; k < count; k++) {
          if (entry && k < 2) continue;
          if (hole && k * dz < high - 0.02) continue;
          floorWindow(g, s, v, w, k * dz, dz, j, k, n, frontFacing);
        }
      g.box(0, 0.066, height - 0.13, w + 0.012, 0.45, 0.27, top, 27);
      if (!river && w > 2) {
        g.box(0, 0, 0.17, w, 0.43, 0.46, stone, 27);
        if (j % 4 === 0) g.box(w / 2 - 0.062, 0.15, height * 0.49, 0.051, 0.073, height * 0.98, 'paint#785f51', 16);
      }
    }
  });
  if (!entrance) throw Error('No entrance at ' + key);
  const caps = plate(s, height - 0.04, top, 1, perimeter);
  const g = entrance.global.at(e.x, e.y, 0, e.angle);
  const q = g.at(0, 0.24, level);
  const rise = max(0.045, level - grade(0, 4.4)),
    run = max(2.31, 1.51 * rise);
  if (passage) {
    const base = grade(0, run + 0.28);
    // The capsule reaches the jamb before its centre reaches the first tread.
    // Carry it up to sill height 60 cm before the edge of the opening.
    s.ramp('entry apron', point(0, run + 0.28, base), point(0, 0.61, level), 2.09, cast, 0, { t: 0.119, supports: [entrance] });
    const [x, y] = point(0, 0.29, level);
    s.floor('threshold', x - 1.05, y - 0.387, x + 1.05, y + 0.387, level, cast, 0, {
      a: e.angle,
      t: 0.122,
      supports: [entrance],
    });
  } else stair(q, 4.26, run, rise);
  s.place('Approach', ...point(0, run + 0.62, grade(0, run + 0.62)));
  const args = { s, v, e, q, g, passage, cap: caps[0].global, height, H, m, top, dz, level, grade };
  if (river) storage(s, v, field);
  if (river || ['tree', 'hill', 'shop'].includes(type)) edgeDetails(args);
  if (!river && !['tree', 'hill'].includes(type)) frontage(s, v, g, grade, level, e.len);
  if (key === 'center') {
    const plant = caps[0].global.at(22, -9, height);
    plant.box(0, 0, (H - height) / 2, 11, 6, H - height, 'corrugated#8f8781');
    plant.box(0, 0, H - height - 0.09, 12.23, 7.31, 0.18, roof);
  }

  if (group === 'west' || group === 'central') (await import('./campus.mjs')).campus(args);
  else if (group === 'town' && !['tree', 'hill'].includes(type)) (await import('./town.mjs')).town(args);
  else (await import('./river.mjs')).river(args);
}
