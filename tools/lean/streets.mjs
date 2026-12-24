// Packs the kerbs and paving that harvest.mjs lifted into tiles of 64 m, in the vertex format of town.mjs. node tools/lean/streets.mjs <data folder>
import { readFileSync, writeFileSync } from 'node:fs';
const dir = process.argv[2], { pos, nor, col, idx } = JSON.parse(readFileSync(`${dir}/streets.json.raw`)), tiles = new Map(), V = [], I = [], list = []; let n = 0;
for (let t = 0; t < idx.length; t += 3) { const a = idx.slice(t, t + 3), x = (pos[a[0] * 3] + pos[a[1] * 3] + pos[a[2] * 3]) / 3, z = (pos[a[0] * 3 + 2] + pos[a[1] * 3 + 2] + pos[a[2] * 3 + 2]) / 3, k = `${Math.floor(x / 64)},${Math.floor(z / 64)}`; let l = tiles.get(k); if (!l) tiles.set(k, l = []); l.push(...a); }
for (const [k, l] of tiles) {
  const [i, j] = k.split(',').map(Number), map = new Map(), first = I.length; let lo = Infinity, hi = -Infinity;
  for (const v of l) { let to = map.get(v); if (to === undefined) { map.set(v, to = n++); const b = Buffer.alloc(20), q = v * 3; lo = Math.min(lo, pos[q + 1]); hi = Math.max(hi, pos[q + 1]);
    b.writeInt16LE(Math.round((pos[q] - i * 64) * 128), 0); b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(pos[q + 1] * 128))), 2); b.writeInt16LE(Math.round((pos[q + 2] - j * 64) * 128), 4); b[6] = 240; b[7] = 255; for (let c = 0; c < 3; c++) { b.writeInt8(Math.round(nor[q + c] * 127), 8 + c); b[16 + c] = Math.round(Math.sqrt(Math.max(0, Math.min(1, col[q + c]))) * 255); } b[11] = 5; V.push(b); } I.push(to); }
  list.push({ box: [i * 64, lo - 0.5, j * 64, i * 64 + 64, hi + 0.5, j * 64 + 64], range: [first, I.length - first] });
}
writeFileSync(`${dir}/streets.bin`, Buffer.concat([Buffer.concat(V), Buffer.from(Uint32Array.from(I).buffer)])); writeFileSync(`${dir}/streets.json`, JSON.stringify({ vertices: n, tiles: list })); console.log(list.length, 'tiles', I.length / 3, 'triangles', n, 'vertices');
