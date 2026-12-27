// Puts a part of make.py on a panel: with its own shade, dirt and brightness in every corner, like stamp() of landmark-ingram/shop/shop.py.
import fs from 'node:fs';
import { inflateSync } from 'node:zlib';
import { Vector3 } from 'three';
const GRID = 1 / 8192, made = {};
function part(name) {
  if (made[name]) return made[name];
  const b = inflateSync(fs.readFileSync(new URL(name + '.bin', import.meta.url))), out = []; let o = 4;
  for (let k = b.readUInt32LE(0); k--;) {
    const long = b[o], v = b.readUInt32LE(o + 1), t = b.readUInt32LE(o + 5), mat = b.toString('utf8', o + 9, o + 9 + long); o += 9 + long;
    const rows = Array.from({ length: v }, (_, i) => { const q = o + i * 19, s = (j) => b.readInt16LE(q + j * 2); return [s(0) * GRID, s(1) * GRID, s(2) * GRID, s(3) / 32000, s(4) / 32000, s(5) / 32000, b[q + 12] / 255, b[q + 13] / 255, b[q + 14] / 127]; });
    o += v * 19; out.push({ mat, rows, index: Array.from({ length: t }, (_, i) => b.readUInt16LE(o + i * 2)) }); o += t * 2;
  }
  return (made[name] = out);
}
/** `f` is a drawing space of the kit (panel.foot), `dirt` 0 to 1 on top of the part's own, `gain` its brightness, `swap` other materials for some of its own. */
export function stamp(f, name, { dirt = 0, gain = 1, swap = {} } = {}) {
  const gl = ([x, y, z]) => new Vector3(x, z, -y), zero = gl(f.point([0, 0, 0]));
  for (const { mat, rows, index } of part(name)) {
    const m = swap[mat] ?? mat, g = (f.channels[m] ??= { p: [], n: [], i: [] }), k = g.p.length / 3, own = Number(mat.split('@')[1]?.split('!')[0] ?? 0.3);
    g.s ??= []; while (g.s.length < g.p.length) g.s.push(1, -1, 1);
    for (const [x, y, z, a, b, c, sky, foul, bright] of rows) {
      g.p.push(...gl(f.point([x, y, z]))); g.n.push(...gl(f.point([a, b, c])).sub(zero).normalize()); g.s.push(sky, Math.min(1, own + dirt + foul), bright * gain);
    }
    for (const i of index) g.i.push(k + i);
  }
}
