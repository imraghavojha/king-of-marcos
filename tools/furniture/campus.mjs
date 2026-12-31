// The movable chairs for desk and dining tables used by both decor.mjs and the sim.
// Preserve the measured ways through the library. Try pushing the chair in before
// leaving a place empty. The theatre seats belong to fixed rows.
import { readFileSync, writeFileSync } from 'node:fs';
import { unpack, WAYS } from '../../tests/missions/rooms-12.ways.ts';

function tracks() {
  const { games, men } = unpack(JSON.parse(readFileSync(WAYS, 'utf8'))),
    cells = new Map();
  function put([x, y, z], r) {
    const key = Math.floor(x) * 1024 + Math.floor(z);
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push([x, y, z, r]);
  }
  for (const path of games.flatMap((g) => g.ways))
    for (const [i, at] of path.entries()) {
      const end = path[i + 1] ?? at,
        steps = Math.max(1, Math.ceil(Math.hypot(end[0] - at[0], end[2] - at[2]) / 0.12));
      for (let j = 0; j < steps; j++)
        put(
          at.map((v, k) => v + ((end[k] - v) * j) / steps),
          0.42,
        );
    }
  for (const at of men.flat()) put(at, 0.34);
  return function clear(x, y, z, width, depth, top, bottom = 0) {
    for (let i = Math.floor(x) - 1; i <= Math.floor(x) + 1; i++)
      for (let j = Math.floor(-y) - 1; j <= Math.floor(-y) + 1; j++)
        for (const [u, h, v, r] of cells.get(i * 1024 + j) ?? [])
          if (Math.abs(x - u) < width + r && Math.abs(y + v) < depth + r && h + 1.75 > z + bottom && h + 0.41 < z + top) return false;
    return true;
  };
}
export function campus() {
  const out = {},
    clear = tracks();
  for (const slug of ['alkek', 'lbj-center']) {
    const read = (name) => JSON.parse(readFileSync(new URL('../city/heroes/' + slug + '/' + name + '.json', import.meta.url), 'utf8'));
    const { name, origin, yaw } = read('hero'),
      rows = [];
    for (const [id, x, y, z, w, d, count, pc, style] of read('fixtures').furniture) {
      const add = (kind, x, y, a) => rows.push([id, x, y, z, a, kind]);
      if (style === 'theatre') {
        // Leave the aisle across the two 3.2 m doors in the drum (lbj-center/model.py).
        if (slug === 'lbj-center' && Math.abs(y + 49) < 1 && Math.abs(Math.abs(x + 6) - 7.9) < 1.95) continue;
        add(style, x, y, w);
      } else if (style === 'banquet')
        for (let i = 0; i < count; i++) {
          const a = (i * 2 * Math.PI) / count;
          add('red', x + 1.28 * Math.sin(a), y - 1.28 * Math.cos(a), a);
        }
      else
        for (const s of [-1, 1])
          for (let i = 0; i < count; i++) {
            const u = x + w * ((i + 0.5) / count - 0.5),
              v = y - s * (d / 2 + 0.306),
              a = s > 0 ? 0 : Math.PI,
              kind = pc ? 'lab' : 'oak';
            if (slug !== 'alkek' || clear(u, v, z, 0.3, 0.34, 0.91)) add(kind, u, v, a + Math.sin(id + i + s) * 0.115);
            else if (clear(u, y - s * (d / 2 - 0.125), z, 0.23, 0.27, 0.91)) add(kind, u, y - s * (d / 2 - 0.125), a);
            if (pc && (slug !== 'alkek' || clear(u, y - s * 0.165, z, 0.28, 0.04, 1.25, 0.9))) add('monitor', u, y - s * 0.165, a);
          }
    }
    out[slug] = { name, origin, yaw, rows };
  }
  return out;
}
if (process.argv[1]?.endsWith('campus.mjs') && process.argv.includes('--write'))
  writeFileSync(new URL('../../src/shared/campus-seats.json', import.meta.url), JSON.stringify(campus()) + '\n');
