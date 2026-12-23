import { seq, sides, round, max, min, black, bronze, light, bone } from '../theatre-center/kit.mjs';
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
  letters,
  red,
  cream,
  hazard,
} from './parts.mjs';
export function deck(s, v, e) {
  const { key, type, sign, info } = v,
    building = type === 'site',
    gary = key === 'gary';
  const count = info.storeys,
    H = info.ridge,
    top = building ? 32 : Math.min(H - 0.86, 3.24 * count),
    step = top / count;
  const supports = [],
    base = -s.base - 0.65;
  for (const k of seq(count)) {
    const start = k * step,
      end = start + step,
      columns = [];
    rings(s, (a, b, L, i) => {
      const n = Math.max(1, round(L / (building ? 4.52 : 7.5))),
        w = L / n;
      farIfGround();
      function farIfGround() {
        if (!k) far(s, a, b, top, building ? 'brickRed#965340' : cast);
      }
      for (const j of seq(n)) {
        const framed = building && k < 7,
          open = !framed && w > 2.1,
          entrance = i === e.i && j === Math.floor(n / 2);
        const m = building
          ? k < 2
            ? 'paint#d6a23f'
            : k === 2 || k === 3
              ? 'paint#546272'
              : j % 7 < 3
                ? cream
                : 'brickRed#924e42'
          : gary
            ? buff
            : cast;
        const lo = k ? start : base,
          sill = building ? 0.91 : k ? 0.92 : entrance ? 0.02 : 0.79;
        const hole =
          w < 1.85
            ? null
            : framed
              ? [-0.77, start - lo + 0.76, 0.77, end - lo - 0.42]
              : [-w * 0.5 + 0.28, start - lo + sill, w * 0.5 - 0.28, end - lo - 0.18];
        const q = bay(s, a, b, j, n, lo, end, m, k, { t: 0.34, hole });
        columns.push(q);
        const f = q.foot.at(0, 0, start - lo);
        if (framed && hole) pane(f.at(0, 0.084, (step + 0.34) / 2), 1.49, step - 1.25, 0, 'paint#40515e');
        if (building && open) {
          f.box(0, 0.196, 0.67, w, 0.081, 0.88, hazard, 16);
          for (let t of seq(6)) f.box(0, 0.248, 0.29 + t * 0.141, w, 0.037, 0.046, 'paint#dfb67a', 16);
          f.box(0, 0, step - 0.11, w, 0.58, 0.22, cast);
        }
        if (!building) {
          f.box(0, 0.207, step - 0.12, w, 0.22, 0.24, cast, 18);
          f.box(-w / 2, 0.214, step / 2, 0.051, 0.051, step, 'paint#7b776e', 16);
          if (!k && entrance) {
            f.box(0, 0.37, step - 0.26, w + 0.12, 0.51, 0.61, 'paint#482030');
            letters(f, sign, 0.644, step - 0.27, w - 0.22, bone);
            for (let t of sides) f.box(t * (w / 2 - 0.42), 0.62, 0.49, 0.155, 0.155, 0.99, 'paint#dcc034');
          }
          if (j % 3 === 0 && w > 3.5) {
            f.box(0, -2.05, step - 0.44, 1.22, 0.32, 0.087, light);
            f.box(0.15, -3.3, step / 2, 0.48, 0.52, step, cast);
          }
        }
        if (!k && i === e.i && j === 0) supports.push(q);
      }
    });
    const floors = plate(s, end, cast, k + 1, columns, 0.22);
    if (k === count - 1) {
      const r = s.footprints[0],
        X = r.map((a) => a[0]),
        Y = r.map((a) => a[1]);
      const inside = (x, y) =>
        r.reduce((odd, [u, v], i) => {
          let [a, b] = r[(i + 1) % r.length];
          return odd !== (v > y !== b > y && x < ((a - u) * (y - v)) / (b - v) + u);
        }, false);
      const g = floors[0].global.at(0, 0, top);
      if (!building)
        for (let y = min(...Y) + 4; y < max(...Y); y += 14) {
          for (let x = min(...X) + 3; x < max(...X); x += 2.65)
            if (inside(x, y - 2.5) && inside(x, y + 2.5)) {
              g.box(x, y, 0.017, 0.095, 5.01, 0.02, bone, 2);
              if (s.random() > 0.83) {
                const p = g.at(x + 1.29, y);
                const body = [slate, red, 'paint#d3d1ca', bronze][Math.floor(s.random() * 4)];
                p.box(0, 0, 0.55, 1.81, 4.35, 0.65, body);
                p.box(0, 0, 1.13, 1.64, 2.63, 0.61, glass);
                p.box(0, 0, 1.451, 1.71, 2.57, 0.069, body);
                for (let k of sides)
                  for (let j of sides) p.rod([k * 0.77, j * 1.52, 0.35], [k * 0.955, j * 1.52, 0.35], 0.332, black, 8);
              }
            }
        }
      const q = g.at(e.x, e.y, 0, e.angle);
      if (building) {
        q.box(0, -4, 0.54, 6, 6, 1.08, cast);
        for (let j of seq(4)) q.box(j * 1.26, -7, 0.41, 0.91, 1, 0.82, stone);
      } else {
        const height = H - top,
          u = e.len * 0.34;
        for (let k of sides) {
          const x = k * u;
          q.box(x, -3.56, height / 2, 5.54, 6.41, height, cast);
          q.box(x, -3.56, height - 0.092, 5.85, 6.76, 0.184, cream);
          q.box(x, -0.29, height * 0.48, 2.34, 0.15, height * 0.72, slate);
        }
        if (key === 'speck') q.box(0, -30, 1, 39, 5, 2, cast);
      }
    }
  }
  const q = supports[0].global.at(e.x, e.y, 0, e.angle);
  if (gary) {
    const t = q.at(e.len * 0.37, 0);
    t.box(0, 1, H / 2, 7.24, 3.2, H, stone);
    stoneArch(t.at(0, 2.67), 2.26, H - 4, cream, 0.27, 0.34);
    t.box(0, 1, H - 0.18, 7.7, 3.65, 0.32, cream);
    for (let k of sides) t.box(3.26 * k, 2.64, (H - 0.34) / 2, 0.41, 0.37, H - 0.34, cream);
    for (let x of [-20, -15, -10, 5, 10, 15, 20]) {
      q.box(x, 0.68, top / 2, 0.91, 1.32, top, buff);
      q.box(x, 0.79, 1.61, 1.56, 1.89, 3.24, cream);
      q.box(x, 0.73, top - 0.22, 1.36, 1.57, 0.44, stone);
      if (x !== -20 && x !== 5) {
        for (let j = 1; j <= count; j++) q.box(x - 2.5, 1, j * step - 0.37, 4.61, 0.44, 1.11, 'paint#4c3932');
        for (let i = 0; i < 4; i++) q.box(x - 4.11 + i * 1.06, 1.14, top - step * 0.54, 0.14, 0.34, step * 0.89, cream);
      }
    }
  }
  if (building) {
    const t = q.at(e.len * 0.19, 1.8);
    for (let k of sides) t.box(k * 1.52, 0, top / 2, 0.161, 0.186, top, hazard);
    for (let j of seq(12)) {
      t.box(0, 0, j * 2.68, 3.17, 0.15, 0.142, hazard);
      for (let k of sides) t.rod([k * 1.51, 0, j * 2.68], [-k * 1.51, 0, j * 2.68 + 2.65], 0.084, hazard, 4, 0.084, false);
    }
    t.box(0, 0.52, top * 0.68, 3.4, 1.71, 2.63, 'corrugated#ce5926');
    t.box(0, 1.44, top * 0.68, 2.83, 0.11, 1.4, black);
  }
  s.place(building ? 'Construction lift' : 'Vehicle approach', e.x, e.y, 0.08);
}
