// How much of the sky every half metre of ground sees, and where walls stand on it: 128 x 128 bytes a tile, from the ready-made houses of town.mjs.
// node --experimental-strip-types tools/lean/open.mjs [--lean assets/built/lean] : writes ground/open.bin and names its tiles in ground/index.json
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'; import { gunzipSync, gzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url'; import { resolve } from 'node:path';
const args = {}; for (let i = 2; i < process.argv.length; i += 2) args[process.argv[i].slice(2)] = process.argv[i + 1]; const lean = args.lean ?? 'assets/built/lean', load = (p) => import(pathToFileURL(resolve(p)).href);
const { default: mission } = await load('content/missions/01-quiet-hours/index.ts'), { level } = await load('tests/missions/m1/level.ts'), ground = level(mission).ground, S = 64, C = 128, CELL = S / C, M = 32, W = C + 2 * M;
const index = JSON.parse(readFileSync(`${lean}/ground/index.json`)), tiles = [...new Set([...index.fine.tiles, ...index.far.tiles])].sort(), squares = new Map(), t0 = Date.now();
for (const f of readdirSync(`${lean}/town`)) {
  // Whole houses where there are some, plain shapes elsewhere.
  const plain = f.endsWith('-far.bin'); if (plain && existsSync(`${lean}/town/${f.replace('-far', '')}`)) continue; const b = gunzipSync(readFileSync(`${lean}/town/${f}`)), n = b.readUInt32LE(0), head = JSON.parse(b.subarray(4, 4 + n)), at = 4 + n, idx = new Uint32Array(b.buffer.slice(b.byteOffset + at + head.vertices * 20, b.byteOffset + at + head.vertices * 20 + head.indices * 4)), clusters = new Float32Array(b.buffer.slice(b.byteOffset + at + head.vertices * 20 + head.indices * 4 + head.runs * 12, b.byteOffset + at + head.vertices * 20 + head.indices * 4 + head.runs * 12 + head.clusters * 32));
  for (const q of head.squares) { const [from, count] = q.sections[plain ? 1 : 0], tri = []; for (let c = from; c < from + count; c++) for (let i = clusters[c * 8]; i < clusters[c * 8] + clusters[c * 8 + 1]; i++) { const o = at + idx[i] * 20; tri.push(b.readInt16LE(o) / 128 + q.i * S, b.readInt16LE(o + 2) / 128, b.readInt16LE(o + 4) / 128 + q.j * S); } const k = `${q.i}_${q.j}`, had = squares.get(k); if (had) had.push(...tri.length < 60000 ? tri : [], ...[]); else squares.set(k, tri); if (had && tri.length >= 60000) squares.set(k, had.concat(tri)); }
}
console.log('houses read', ((Date.now() - t0) / 1000).toFixed(1)); const out = [], named = [];
const blur = (a, r) => { for (let pass = 0; pass < 2; pass++) for (const [step, line] of [[1, W], [W, 1]]) for (let l = 0; l < W; l++) { let sum = 0; const o = l * line, was = new Float32Array(W); for (let i = 0; i < W; i++) was[i] = a[o + i * step]; for (let i = -r; i < W; i++) { if (i + r < W) sum += was[i + r]; if (i - r - 1 >= 0) sum -= was[i - r - 1]; if (i >= 0) a[o + i * step] = sum / (2 * r + 1); } } return a; };
for (const key of tiles) {
  const [i, j] = key.split('_').map(Number), X = i * S - M * CELL, Z = j * S - M * CELL, g = new Float32Array(W * W), top = new Float32Array(W * W), wall = new Float32Array(W * W), roof = new Float32Array(W * W); let any = false;
  for (let v = 0; v < W; v += 4) for (let u = 0; u < W; u += 4) { const y = ground.heightAt(X + (u + 2) * CELL, Z + (v + 2) * CELL, 'terrain'); for (let q = 0; q < 16; q++) g[(v + (q >> 2)) * W + u + (q & 3)] = y; }
  for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const t = squares.get(`${i + di}_${j + dj}`); if (!t) continue; for (let k = 0; k < t.length; k += 9) {
    const x0 = Math.min(t[k], t[k + 3], t[k + 6]), x1 = Math.max(t[k], t[k + 3], t[k + 6]), z0 = Math.min(t[k + 2], t[k + 5], t[k + 8]), z1 = Math.max(t[k + 2], t[k + 5], t[k + 8]); if (x1 < X || z1 < Z || x0 > X + W * CELL || z0 > Z + W * CELL) continue; any = true;
    // Samples across the triangle, a little closer than the cells.
    const e1 = [t[k + 3] - t[k], t[k + 4] - t[k + 1], t[k + 5] - t[k + 2]], e2 = [t[k + 6] - t[k], t[k + 7] - t[k + 1], t[k + 8] - t[k + 2]], n = Math.min(60, Math.ceil(Math.max(Math.hypot(...e1), Math.hypot(...e2)) / 0.4)), up = Math.abs(e1[2] * e2[0] - e1[0] * e2[2]) / (Math.hypot(e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]) || 1);
    for (let a = 0; a <= n; a++) for (let b = 0; b <= n - a; b++) { const x = t[k] + (e1[0] * a + e2[0] * b) / n, y = t[k + 1] + (e1[1] * a + e2[1] * b) / n, z = t[k + 2] + (e1[2] * a + e2[2] * b) / n, u = Math.floor((x - X) / CELL), v = Math.floor((z - Z) / CELL); if (u < 0 || v < 0 || u >= W || v >= W) continue; const c = v * W + u, h = y - g[c]; if (h > top[c]) top[c] = h; if (h > -0.6 && h < 0.7 && up < 0.5) wall[c] = 1; if (h > 1.9 && up > 0.5) roof[c] = 1; }
  } }
  if (!any) continue; blur(wall, 1); blur(roof, 2); const bytes = Buffer.alloc(C * C);
  for (let v = 0; v < C; v++) for (let u = 0; u < C; u++) {
    const c = (v + M) * W + u + M; let open = 0;
    for (let d = 0; d < 8; d++) { const a = d * Math.PI / 4 + 0.2, dx = Math.cos(a), dz = Math.sin(a); let tan = 0; for (const r of [2, 4, 7, 12, 19, 31]) tan = Math.max(tan, top[Math.round(v + M + dz * r) * W + Math.round(u + M + dx * r)] / (r * CELL)); open += 1 / (1 + tan * tan) / 8; }
    bytes[v * C + u] = Math.max(0, Math.min(255, 255 * (0.3 + 0.7 * open) * (1 - 0.62 * roof[c]) * (1 - Math.min(0.5, wall[c] * 1.25))));
  }
  named.push(key); out.push(bytes);
}
index.open = named; writeFileSync(`${lean}/ground/open.bin`, gzipSync(Buffer.concat(out))); writeFileSync(`${lean}/ground/index.json`, JSON.stringify(index)); console.log(named.length, 'tiles', ((Date.now() - t0) / 1000).toFixed(1), 's');
