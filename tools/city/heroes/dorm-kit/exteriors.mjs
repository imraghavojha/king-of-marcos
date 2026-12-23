// Secondary residence halls. Trace each survey return and triangulate the roof inside that exact perimeter.
import { ShapeUtils, Vector2 } from 'three';
import fs from 'node:fs';
import { HeightField } from '../../../../src/shared/height.ts';
const terrain = new HeightField(fs.readFileSync('assets/built/city/ground/height.bin').buffer);
import {
  Site,
  seq,
  sides,
  turn,
  between,
  PI,
  sin,
  cos,
  hypot,
  atan2,
  abs,
  min,
  max,
  ceil,
  round,
  black,
  steel,
  bone,
  oak,
  bronze,
  light,
  wine,
  tile,
} from '../theatre-center/kit.mjs';
const stone = 'ashlar#ddcfb5',
  rust = 'brickRed#985146',
  clay = 'clayTile#a75941',
  hip = 'seamMetal#995747',
  mem = 'membrane#a9a597';
const sites = {
  brogdon: ['Brogdon Hall', 4, stone, clay, 3.04, 1.43, 1.36, 6],
  mesquite: ['Mesquite Hall', 3, stone, clay, 3.3, 1.43, 1.61, 1],
  laurel: ['Laurel Hall', 4, stone, clay, 3.39, 1.85, 1.57, 18],
  retama: ['Retama Hall', 3, 'stucco#d4bc98', clay, 3.4, 1.84, 1.55, 2],
  lantana: ['Lantana Hall', 4, 'brickTan#b49b78', clay, 3.36, 1.69, 1.51, 8],
  butler: ['Butler Hall', 3, 'brickTan#bca384', clay, 3.25, 1.88, 1.58, 1],
  sterry: ['Sterry Hall', 4, 'stucco#a29e89', mem, 4.7, 1.49, 1.4, 6],
  alamito: ['Alamito Hall', 7, 'stucco#e5e0d7', mem, 3.55, 1.23, 1.78, 3],
  cibolo: ['Cibolo Hall', 7, 'stucco#e5dfd8', mem, 3.54, 1.23, 1.79, 10],
  'college-inn': ['The Collage Inn', 9, 'brickTan#a8794f', mem, 3.14, 1.51, 1.53, 10],
  chautauqua: ['Chautauqua Hall/Gaillardia Hall', 6, 'brickTan#c7a67d', clay, 4.03, 1.79, 1.56, 9],
  castro: ['Castro Hall', 7, 'paint#914d40', mem, 3.81, 1.31, 2, 4],
  bexar: ['Bexar Hall', 3, 'brickRed#986a53', mem, 3.55, 1.2, 1.23, 5],
  // San Marcos Hall now uses the surveyed courtyard and custom gables in landmark-kit/build.mjs.
};
for (const [key, [name, count, wall, roof, spacing, W, H, entry]] of Object.entries(sites)) {
  const s = new Site('dorm-' + key),
    ring = s.info.footprints[0];
  const modern = ['alamito', 'cibolo', 'castro'].includes(key),
    spanish = key === 'mesquite' || key === 'brogdon',
    screens = ['lantana', 'butler'].includes(key),
    college = key === 'college-inn',
    chau = key === 'chautauqua';
  const ridge = key === 'castro' ? 25.6 : s.info.ridge,
    eave = roof === mem ? ridge - 0.26 : ridge - min(2.1, ridge * 0.137),
    floor = eave / count;
  const walls = [];
  for (let j of seq(ring.length)) {
    const A = ring[(j + 1) % ring.length],
      B = ring[j],
      len = hypot(B[0] - A[0], B[1] - A[1]);
    if (len < 0.02) continue;
    const n = max(1, round(len / spacing)),
      w = len / n;
    let all = [];
    for (let i of seq(n)) {
      const a = between(A, B, i / n),
        b = between(A, B, (i + 1) / n);
      const q = s.wall('bay ' + j, a, b, -s.base - 0.75, eave, wall, 0, {
        build: wall.startsWith('brick') ? 'brick' : modern ? 'tiltUp' : 'limestone',
        t: 0.41,
      });
      walls.push(q);
      all.push(q);
      const f = q.foot.at(0, 0.216, s.base + 0.75);
      if (w > 2.15)
        for (let k = 0; k < count; k++) {
          const r = f.at(0, 0, k * floor),
            frame = modern || college ? black : bone;
          const stack = modern && (i === 0 || i === n - 1) && n >= 5;
          if (key === 'castro' && (k === 0 || k >= 5)) r.box(0, 0, floor / 2, w, 0.04, floor, stone, 16);
          if (key === 'retama') r.box(0, 0, floor / 2, w - 0.35, 0.09, floor - 0.31, rust, 16);
          if (modern && key !== 'castro' && (i % 5 === 2 || stack))
            r.box(0, 0, floor / 2, w, 0.042, floor, stack ? 'stucco#918f8c' : 'stucco#bab6b1', 16);
          if (chau && (k === 0 || k > 3)) r.box(0, 0, floor / 2, w, 0.06, floor, k === 0 ? rust : stone, 16);
          const width = stack || college ? w * 0.8 : min(w - 0.46, W),
            height = stack || college ? floor - 0.13 : min(floor - 0.55, H);
          r.box(0, 0.061, floor * 0.53, width + 0.12, 0.12, height + 0.12, frame, 16);
          r.box(
            0,
            0.133,
            floor * 0.53,
            width,
            0.064,
            height,
            stack ? 'paint#335266' : college ? 'paint#80a4a1' : (i * 3 + k * 7 + j) % 39 ? 'paint#434c50' : 'paint#ffcc89!0.43',
            16,
          );
          r.box(0, 0.189, floor * 0.53, 0.057, 0.067, height, frame, 16);
          r.box(0, 0.205, floor * 0.54, width, 0.05, 0.053, frame, 16);
          if (!modern || stack)
            r.box(0, 0.2, floor * 0.53 - height / 2 - 0.082, width + 0.24, 0.28, 0.114, college ? bone : stone, 18);
          if (college) {
            r.box(0, 0.52, 0.08, w, 0.98, 0.16, bone);
            r.box(0, 0.96, 0.66, w, 0.097, 0.91, 'paint#dad9c8');
            r.box(w * 0.45, 0.45, floor / 2, 0.38, 1.17, floor, wall);
          }
          if (key === 'sterry' || (chau && !k)) {
            const h = floor * 0.53 + height / 2;
            for (let l = 0; l < 8; l++) {
              const pt = (v) => [width * 0.5 * cos((v * PI) / 8), 0.18, h + 0.48 * sin((v * PI) / 8)];
              r.face('paint#424c50', [0, 0.18, h], pt(l), pt(l + 1));
            }
          }
        }
      if (modern && i % 4 === 0) f.box(w * 0.48, 0.18, eave / 2, 0.108, 0.12, eave, black);
      f.box(0, 0, eave - 0.14, w + 0.033, 0.47, 0.28, roof === mem ? bone : roof);
      if (roof !== mem && w > 1.45) {
        const a = f.at(0, 0, eave);
        a.face(roof, [w / 2, 0.57, 0], [-w / 2, 0.57, 0], [-w / 2, -4.6, ridge - eave], [w / 2, -4.6, ridge - eave]);
        if (spanish || key === 'laurel') for (let l of seq(6)) a.box(w * (l / 6 - 0.42), 0.15, -0.31, 0.135, 0.96, 0.21, oak);
      }
      if (college) f.box(0, -0.16, eave + 0.13, 0.62, 0.61, 0.26, bone);
      s.far.face(wall, [...b, 0], [...a, 0], [...a, eave], [...b, eave]);
    }
    if (j !== entry) continue;
    const mid = between(A, B, 0.5),
      a = atan2(B[1] - A[1], B[0] - A[0]),
      q = all[round((n - 1) / 2)].global.at(...mid, 0, a);
    const world = (x, y, z) => turn([x, y, z], a, mid);
    function grade(x, y) {
      const [u, , v] = s.world(world(x, y, 0));
      return terrain.terrainHeight(u, v) - s.info.origin[1];
    }
    s.place('Entry', ...world(0, 1.5, grade(0, 1.5)));
    const reach = key === 'cibolo' ? 17 : screens || spanish || key === 'retama' || key === 'sterry' ? 22 : chau ? 28 : 39;
    const off = key === 'sterry' || screens || key === 'retama' ? 1.4 : key === 'cibolo' ? 3 : 7.6;
    s.shot(
      'approach',
      world(off, reach, grade(off, reach) + 1.77),
      world(0, 0, eave * 0.43),
      key === 'cibolo' ? 84 : modern ? 69 : 57,
    );
    q.at(4.99, 5.14, grade(4.99, 5.14)).sign(name);
    if (spanish) {
      // Red recessed balustrade over the loggia and deep dark arch reveals.
      for (let t of sides) {
        q.box(t * 5.5, 1.6, 1.01, 0.4, 3.23, 2.56, stone);
        q.box(t * 5.5, 1.6, 2.34, 0.56, 3.31, 0.11, stone);
      }
    }
    const door = screens ? 'paint#346165' : key === 'laurel' ? 'paint#802f26' : modern ? 'paint#314f61' : wine;
    q.box(0, 0.45, 1.41, 3.9, 0.59, 2.96, bronze);
    for (let t of sides) {
      q.box(0.92 * t, 0.79, 1.36, 1.74, 0.1, 2.64, door);
      q.box(0.92 * t, 0.88, 1.83, 1.43, 0.06, 1.21, 'paint#455862');
      q.box(0.19 * t, 0.94, 1.26, 0.046, 0.12, 0.46, steel);
    }
    const rise = max(0.18, -grade(0, 6.5)),
      steps = max(5, ceil(rise / 0.17)),
      run = steps * 0.35;
    for (let l = 0; l < steps; l++) {
      const y = 1.18 + 0.35 * l,
        top = (-rise * l) / steps;
      const foot = min(grade(-3, y), grade(3, y), top) - 0.42;
      q.box(0, y, (top + foot) / 2, 5.77, 0.36, top - foot, key === 'butler' ? rust : stone);
    }
    const foot = min(-0.35, grade(0, 1) - 0.27);
    q.box(0, 0.52, foot / 2, 5.92, 1.1, -foot, stone);
    for (let k of [-1, 0, 1]) {
      q.rod([k * 2.49, 1.11, 1.06], [k * 2.49, 1.11 + run, 1.06 - rise], 0.05, black);
      for (let j of seq(5)) q.box(k * 2.49, 1.11 + (run * j) / 4, 0.51 - (rise * j) / 4, 0.066, 0.07, 1.14, black);
    }
    if (spanish) {
      const bays = key === 'mesquite' ? 5 : 4;
      for (let j = 0; j < bays; j++) {
        const arch = q.at((j - (bays - 1) / 2) * 3.28, 2, 0);
        for (let i = 0; i < 15; i++) {
          const pt = (k, r) => [r * cos((k * PI) / 15), 0, 2.07 + r * sin((k * PI) / 15)];
          arch.face(stone, pt(i, 1.32), pt(i + 1, 1.32), pt(i + 1, 1.65), pt(i, 1.65));
          arch.face(stone, pt(i, 1.65), pt(i + 1, 1.65), [pt(i + 1, 1.65)[0], 0, 3.78], [pt(i, 1.65)[0], 0, 3.78]);
          arch.rod(pt(i, 1.49), pt(i + 1, 1.49), 0.19, stone, 5, 0.19, false);
        }
        for (let k of sides) arch.box(k * 1.5, 0, 3.38, 0.38, 0.45, 6.76, stone);
        arch.box(0, 0, 4.1, 3.31, 0.45, 0.84, rust);
      }
      q.box(0, 1.33, 7.1, bays * 3.4, 3.38, 0.49, clay);
    } else if (screens) {
      for (let i of [-1, 0, 1]) q.box(i * 3.02, 1.39, eave / 2, 0.47, 2.29, eave, stone);
      for (let k of sides)
        for (let j = 0; j < 8; j++) q.box(k * 1.5 - 1.18 + j * 0.34, 2.25, 1.69 + eave / 2, 0.128, 0.26, eave - 3.37, rust);
      for (let j = 0; j < 28; j++) q.box(0, 2.19, 3.39 + (j * (eave - 3.5)) / 28, 6, 0.32, 0.096, rust);
      q.box(0, 1.61, eave, 7.46, 4.77, 0.3, clay);
    } else if (key === 'laurel') {
      for (let i = -3; i <= 3; i++) q.box(i * 3.62, 2.18, 1.66, 0.39, 0.49, 3.32, stone);
      q.box(0, 1.49, 3.32, 23.69, 3.47, 0.46, clay);
      q.box(0, 1.45, foot / 2, 23.68, 3.2, -foot, stone);
    } else if (chau || modern || key === 'bexar') {
      const h = chau ? 9 : modern ? eave : 3.5;
      q.box(0, 0.69, h / 2, 7.34, 1.23, h, bone);
      q.box(0, 1.34, h / 2, 6.54, 0.09, h - 0.29, 'paint#304653');
      for (let j of seq(6)) q.box(-3.1 + j * 1.24, 1.52, h / 2, 0.085, 0.13, h, black);
      for (let j = 0; j < h; j += 1.74) q.box(0, 1.48, j, 6.63, 0.1, 0.076, black);
      q.box(0, 2.31, 3.21, 6.91, 4.55, 0.37, bone);
      if (chau) {
        q.box(0, 1.8, 9.21, 10.33, 5.4, 0.53, clay);
        for (let t of sides) {
          q.box(t * 4.02, 1.53, 4.47, 1.21, 3.92, 8.96, stone);
          q.box(t * 8.11, 0.62, 3.46, 7.28, 3.11, 6.89, rust);
          for (let i = 0; i < 2; i++) {
            let f = q.at(t * (6.54 + 3.22 * i), 2.21, 0);
            f.box(0, 0, 1.79, 2.71, 0.09, 3.58, bronze);
            for (let j = 0; j < 12; j++) {
              const pt = (k) => [1.355 * cos((k * PI) / 12), 0.053, 3.58 + 1.36 * sin((k * PI) / 12)];
              f.face(bronze, [0, 0.053, 3.58], pt(j + 1), pt(j));
            }
          }
        }
      }
      if (chau)
        for (let t of sides) {
          const tower = q.at(t * 12.5, -2.15);
          tower.box(0, 0, eave / 2, 6.8, 6.8, eave, stone);
          for (let j of [-1, 0, 1]) tower.box(j * 1.61, 3.44, eave - 2.17, 1.08, 0.16, 2.5, 'corrugated#473f37');
          tower.box(0, 0, eave, 7.36, 7.36, 0.29, bronze);
        }
    } else {
      q.box(0, 1.87, 3.17, 8.53, 3.78, 0.38, bronze);
      if (college) {
        q.box(0, 2.24, 4.01, 6.12, 0.24, 1.72, bone);
        q.text('The Collage Inn', 0, 2.38, 4.01, 5.8, 0.81, black);
      }
      if (key === 'retama')
        for (let t of sides)
          for (let i = 0; i < 10; i++)
            q.at(t * (1 - cos(i * 0.136)) * 4, 2 + 4 * sin(i * 0.136), -0.135 * i, -t * i * 0.136).box(
              2 * t,
              0,
              0,
              2,
              0.53,
              0.31,
              stone,
            );
    }
  }
  const roofFaces = ShapeUtils.triangulateShape(
    ring.map((p) => new Vector2(...p)),
    [],
  );
  for (let tri of roofFaces) {
    const v = tri.map((i) => ring[i]);
    if (abs((v[1][0] - v[0][0]) * (v[2][1] - v[0][1]) - (v[1][1] - v[0][1]) * (v[2][0] - v[0][0])) < 0.001) continue;
    const supports = tri.map((i) =>
      walls.reduce((q, a) =>
        hypot(q.p[0] - ring[i][0], q.p[1] - ring[i][1]) < hypot(a.p[0] - ring[i][0], a.p[1] - ring[i][1]) ? q : a,
      ),
    );
    s.poly('roof', v, eave + 0.17, roof, 1, { kind: 'roof', supports: [...new Set(supports)] });
    s.far.face(roof, ...v.map((p) => [...p, eave]));
  }
  await s.save(
    'Exterior only. Perimeter traced from the survey. Window spacing, entrance side, stops on the sloping site and roof folds are estimates.' +
      (key === 'castro' ? ' The published seven levels give 25.6 m including parapet, above the survey estimate.' : ''),
  );
}
