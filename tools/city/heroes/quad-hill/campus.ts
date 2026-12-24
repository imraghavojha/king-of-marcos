// Writes campus.json, the measures of the white card model in Hill House: 620 by 380 m of the hill as steps of 3 m, and the buildings on it as blocks.
//   node --experimental-strip-types --no-warnings tools/city/heroes/quad-hill/campus.ts
import { readFile, writeFile } from 'node:fs/promises';
import { GROUND_PATH, loadHeight } from '../../../../src/shared/height.ts';

const root = new URL('../../../../', import.meta.url), f = await readFile(new URL(`assets/built/${GROUND_PATH}`, root));
const g = loadHeight(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength) as ArrayBuffer), [x0, z0, wide, deep, cell] = [-330, -240, 620, 380, 20];
const rows = Array.from({ length: deep / cell }, (_, j) => Array.from({ length: wide / cell }, (_, i) => Math.round(g.heightAt(x0 + (i + 0.5) * cell, z0 + (j + 0.5) * cell) / 3)));
type Row = { id: string; use: string; footprint: number[][][]; ridge: number; groundY: number };
const blocks: number[][] = [];
for (const b of JSON.parse(await readFile(new URL('data/geo/buildings.json', root), 'utf8')) as Row[]) {
  const ring = b.footprint[0]; let best = Infinity, box: number[] = [];
  for (let k = 0; k < ring.length; k++) {  // the smallest rectangle round the outline
    const [ax, az] = ring[k], [bx, bz] = ring[(k + 1) % ring.length], t = Math.atan2(bz - az, bx - ax), c = Math.cos(t), s = Math.sin(t);
    const u = ring.map(([x, z]) => x * c + z * s), v = ring.map(([x, z]) => z * c - x * s), [u0, u1, v0, v1] = [Math.min(...u), Math.max(...u), Math.min(...v), Math.max(...v)], area = (u1 - u0) * (v1 - v0);
    if (area < best) { best = area; const p = (u0 + u1) / 2, q = (v0 + v1) / 2; box = [p * c - q * s, p * s + q * c, u1 - u0, v1 - v0, t]; }
  }
  const [x, z, w, d, t] = box, r = Math.max(w, d) / 2;
  if (best < 90 || x - r * 0.7 < x0 || x + r * 0.7 > x0 + wide || z - r * 0.7 < z0 || z + r * 0.7 > z0 + deep) continue;
  blocks.push([x - x0, z - z0, w, d].map((n) => Math.round(n * 10) / 10).concat(Math.round(t * 100) / 100, Math.round(b.ridge * 10) / 10, Math.round(b.groundY * 10) / 10, b.id === 'c26407' ? 1 : 0));
}
await writeFile(new URL('tools/city/heroes/quad-hill/campus.json', root), `{"wide": ${wide}, "deep": ${deep}, "cell": ${cell}, "step": 3,\n "heights": [\n${rows.map((r) => JSON.stringify(r)).join(',\n')}\n ],\n "blocks": [\n${blocks.map((r) => JSON.stringify(r)).join(',\n')}\n ]}\n`);
console.log(rows[0].length, 'x', rows.length, 'cells,', blocks.length, 'blocks', Math.min(...rows.flat()), Math.max(...rows.flat()));
