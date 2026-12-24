// Packs the kerbs and paving that harvest.mjs lifted into one file for every 64 m, in the vertex format of town.mjs. Run it before ground.py, which writes the list.
// node tools/lean/streets.mjs <folder with streets_*.json> assets/built/lean/ground
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
const [, , dir, out] = process.argv; mkdirSync(out, { recursive: true }); let files = 0, triangles = 0; const done = new Set();
for (const file of readdirSync(dir).filter((f) => /^streets.*[.]json([.]raw)?$/.test(f))) {
  const { pos, nor, col, idx, inside } = JSON.parse(readFileSync(`${dir}/${file}`)); if (!pos) continue; const tiles = new Map();
  for (let t = 0; t < idx.length; t += 3) { const a = idx.slice(t, t + 3), x = (pos[a[0] * 3] + pos[a[1] * 3] + pos[a[2] * 3]) / 3, z = (pos[a[0] * 3 + 2] + pos[a[1] * 3 + 2] + pos[a[2] * 3 + 2]) / 3, k = `${Math.floor(x / 64)}_${Math.floor(z / 64)}`; let l = tiles.get(k); if (!l) tiles.set(k, l = []); l.push(...a); }
  for (const [k, l] of tiles) {
    // Tiles at the rim of a harvest are not whole. Another one has them in its middle.
    if (done.has(k) || (inside && !inside.includes(k))) continue; done.add(k); const [i, j] = k.split('_').map(Number), map = new Map(), V = [], I = [];
    for (const v of l) { let to = map.get(v); if (to === undefined) { map.set(v, to = V.length); const b = Buffer.alloc(20), q = v * 3, lim = (n) => Math.max(-32768, Math.min(32767, Math.round(n * 128)));
      b.writeInt16LE(lim(pos[q] - i * 64), 0); b.writeInt16LE(lim(pos[q + 1]), 2); b.writeInt16LE(lim(pos[q + 2] - j * 64), 4); b[6] = 240; b[7] = 255; for (let c = 0; c < 3; c++) { b.writeInt8(Math.round(nor[q + c] * 127), 8 + c); b[16 + c] = Math.round(Math.sqrt(Math.max(0, Math.min(1, col[q + c]))) * 255); } b[11] = 5; V.push(b); } I.push(to); }
    writeFileSync(`${out}/${k}.streets`, gzipSync(Buffer.concat([Buffer.from(Uint32Array.of(V.length, I.length).buffer), ...V, Buffer.from(Uint32Array.from(I).buffer)]))); files++; triangles += I.length / 3;
  }
}
console.log(files, 'tiles', triangles, 'triangles');
