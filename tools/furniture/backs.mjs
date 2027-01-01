// The backs of the single seats in the stands of 04 and 06. `bank` in tools/city/heroes/stadium/kit.mjs draws them on a bare slope, two faces without any
// thickness. Between two rows are 33 cm of tread: with bodies nobody could stand there, so feet and rounds do not know them. The lens has to, or it looks at the
// back of a seat (docs/evidence/review-camera-2.md, fault 10). Seats side by side become one strip; where one is missing, the strip ends.
// node tools/furniture/backs.mjs --write
import { readFileSync, writeFileSync } from 'node:fs';
import { readMeshes } from '../../src/client/world/buildings/mesh-file.ts';
import { bytes, index, building } from './catalogue.mjs';

const mm = (v) => Math.round(v * 1000) / 1000,
  /** A back is between these high, over its own slope, and one seat wide. */
  TALL = [0.38, 0.56],
  WIDE = [0.38, 0.56];
/** Upright rectangles of one panel, each once: middle, direction along the row, half its width, lower and upper edge, how far it leans. */
function quads(mesh, id) {
  const { index: at, position: v, ranges: r } = mesh,
    out = new Map();
  for (let j = r[2 * id], end = j + r[2 * id + 1]; j < end; j += 3) {
    const p = [0, 1, 2].map((k) => [0, 1, 2].map((n) => v[3 * at[j + k] + n]));
    // Two triangles share the diagonal: the corner with the right angle and the level edge at it tell the rectangle.
    for (let k = 0; k < 3; k++) {
      const [a, b, c] = [p[k], p[(k + 1) % 3], p[(k + 2) % 3]];
      for (const [q, up] of [
        [b, c],
        [c, b],
      ]) {
        const wide = Math.hypot(q[0] - a[0], q[2] - a[2]),
          high = Math.abs(up[1] - a[1]),
          deep = Math.hypot(up[0] - a[0], up[2] - a[2]);
        if (Math.abs(q[1] - a[1]) > 0.006 || high < TALL[0] || high > TALL[1] || wide < WIDE[0] || wide > WIDE[1] || deep > 0.35) continue;
        const x = (q[0] + a[0]) / 2,
          z = (q[2] + a[2]) / 2,
          low = Math.min(a[1], up[1]),
          key = [x, low, z].map((n) => Math.round(n * 12)).join();
        const turn = Math.atan2(-(q[2] - a[2]), q[0] - a[0]),
          c_ = Math.cos(turn),
          s_ = Math.sin(turn),
          lean = ((up[0] - a[0]) * s_ + (up[2] - a[2]) * c_) * Math.sign(up[1] - a[1]);
        if (!out.has(key)) out.set(key, { turn, x, z, low: low, high, wide, lean, upper: a[1] > up[1] });
      }
    }
  }
  return [...out.values()];
}
/** Seats side by side in one row, as boxes from the middle of their panel: like src/client/core/trim-boxes.ts. */
function strips(seats, [X, Y, Z], [ox, oy, oz]) {
  const rows = new Map(),
    out = [];
  // The lower triangle of every back. The upper one says the same again.
  for (const s of seats.filter((s) => !s.upper)) {
    const c = Math.cos(s.turn),
      n = Math.sin(s.turn),
      across = s.x * n + s.z * c,
      key = [s.turn * 20, s.low * 8, across * 4].map(Math.round).join();
    if (!rows.has(key)) rows.set(key, []);
    rows.get(key).push({ ...s, along: s.x * c - s.z * n, across });
  }
  for (const row of rows.values()) {
    row.sort((a, b) => a.along - b.along);
    for (let i = 0, k; i < row.length; i = k) {
      k = i + 1;
      while (k < row.length && row[k].along - row[k - 1].along < 0.62) k++;
      const own = row.slice(i, k),
        { turn } = own[0],
        mean = (f) => own.reduce((n, s) => n + f(s), 0) / own.length,
        from = own[0].along - own[0].wide / 2,
        to = own.at(-1).along + own.at(-1).wide / 2,
        u = (from + to) / 2,
        lean = mean((s) => s.lean),
        v = mean((s) => s.across) + lean / 2,
        c = Math.cos(turn),
        n = Math.sin(turn);
      out.push(
        [
          u * c + v * n + ox - X,
          mean((s) => s.low + s.high / 2) + oy - Y,
          -u * n + v * c + oz - Z,
          (to - from) / 2,
          mean((s) => s.high) / 2 + 0.01,
          Math.abs(lean) / 2 + 0.03,
          turn,
          0,
        ].map(mm),
      );
    }
  }
  return out;
}
export function backs(slug) {
  const b = building(slug),
    [x, y, z] = JSON.parse(readFileSync(new URL(`../city/heroes/${slug}/hero.json`, import.meta.url))).origin,
    { inside, near } = readMeshes(bytes('city/buildings/heroes/' + slug + '.mesh')),
    list = [];
  for (const [id, p] of b.panels.entries()) {
    if (p.kind !== 'stair') continue;
    const seats = [inside, near].filter(Boolean).flatMap((m) => quads(m, id));
    for (const row of strips(seats, p.center, [x, y, z])) list.push([id, ...row]);
  }
  return [b.id, { panels: b.panels.length, list }];
}
export const file = new URL('../../src/client/core/seat-backs.json', import.meta.url),
  all = () => Object.fromEntries(['stadium', 'strahan'].map(backs)),
  print = (houses) =>
    '{' +
    Object.entries(houses)
      .map(([id, h]) => `"${id}":{"panels":${h.panels},"list":[\n${h.list.map((r) => JSON.stringify(r)).join(',\n')}\n]}`)
      .join(',\n') +
    '}\n';
if (process.argv[1]?.endsWith('backs.mjs')) {
  const houses = all();
  for (const [id, h] of Object.entries(houses)) console.log(id, h.list.length, 'strips on', new Set(h.list.map((r) => r[0])).size, 'banks');
  if (process.argv.includes('--write')) writeFileSync(file, print(houses));
}
