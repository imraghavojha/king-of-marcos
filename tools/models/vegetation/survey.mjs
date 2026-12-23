// Reads what the rest of the city has already decided, for placing plants: surfaces every metre, front doors and roof edges.
// node --experimental-strip-types survey.mjs BUILT_ASSETS_DIR OUT_DIR
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { GROUND_PATH, loadHeight, materials } from '../../../src/shared/height.ts';
import { INDEX_PATH, loadCityTile } from '../../../src/shared/city-load.ts';

const [dir, out] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const read = (p) => { const f = readFileSync(p); return f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength); };
const land = loadHeight(read(`${dir}/${GROUND_PATH}`)), X = -2250, Z = -1440, W = 6240, H = 3060, grid = new Uint8Array(W * H);
// 0..15 is the terrain's own material number. 16 marks a kerb, wall, step or other solid on the ground.
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = X + i + 0.5, z = Z + j + 0.5, wet = land.waterLevel(x, z) > land.terrainHeight(x, z); grid[j * W + i] = wet ? 14 : land.materialAt(x, z); }
for (let p = 0; p < land.solids.length; p += 16) {
  const a = land.solids, kind = a[p + 13]; if (kind === 0 || kind === 7) continue; const xs = [a[p], a[p + 3], a[p + 6], a[p + 9]], zs = [a[p + 2], a[p + 5], a[p + 8], a[p + 11]];
  for (let j = Math.floor(Math.min(...zs) - Z); j <= Math.max(...zs) - Z; j++) for (let i = Math.floor(Math.min(...xs) - X); i <= Math.max(...xs) - X; i++) if (i >= 0 && j >= 0 && i < W && j < H && land.solidHeight(p, X + i + 0.5, Z + j + 0.5) > -1e6) grid[j * W + i] = 16;
}
writeFileSync(`${out}/surface.bin`, grid);

const index = JSON.parse(readFileSync(`${dir}/${INDEX_PATH}`, 'utf8')), doors = [], eaves = [], flat = [], fences = [];
for (const name of readdirSync(`${dir}/city/buildings/tiles`)) {
  if (!name.endsWith('.bin')) continue; let tile; try { tile = loadCityTile(read(`${dir}/city/buildings/tiles/${name}`)); } catch { continue; }
  for (const b of tile.buildings) b.panels.forEach((p, id) => {
    if (p.kind === 'door' && p.storey === 0) doors.push([p.center[0], p.center[1] - p.half[1], p.center[2], p.yaw]);
    // Lot fences: thin upright pieces with the thickness lots.ts gives each kind. A gate stands open and is only half a metre each way.
    const wire = p.kind === 'rail' && p.half[0] > 0.7 && p.half[0] < 1.6 ? { 0.03: p.build === 'railing' ? 'fence' : 'picket', 0.04: 'cedar', 0.17: 'stone', 0.025: 'iron' }[Math.round(p.half[2] * 1000) / 1000] : undefined;
    if (wire) { const c = Math.cos(p.yaw) * p.half[0], s = Math.sin(p.yaw) * p.half[0]; fences.push({ kind: wire, points: [[p.center[0] - c, p.center[2] + s], [p.center[0] + c, p.center[2] - s]] }); return; }
    if (p.kind !== 'roof' || p.outline) return; const c = Math.cos(p.yaw), s = Math.sin(p.yaw), t = Math.tan(p.pitch);
    if (Math.abs(p.pitch) < 0.03) { flat.push([p.center[0], p.center[1] + p.half[1], p.center[2], p.yaw, p.half[0], p.half[2], b.id, id]); return; }
    // The low edge. A roof with negative pitch falls towards local -z.
    const low = Math.sign(p.pitch) * p.half[2], y = p.center[1] - low * Math.sin(p.pitch), z = low * Math.cos(p.pitch); void t;
    eaves.push([p.center[0] + z * s, y + p.half[1], p.center[2] + z * c, p.yaw, p.half[0], p.pitch, b.id, id]);
  });
}
writeFileSync(`${out}/city.json`, JSON.stringify({ doors, eaves, flat, sources: index.buildings.map((b) => b.source) })); writeFileSync(`${out}/fences.json`, JSON.stringify(fences));
console.log({ doors: doors.length, eaves: eaves.length, flat: flat.length, fences: fences.length, surfaces: Object.fromEntries([...materials, 'solid'].map((m, k) => [`${k} ${m}`, grid.reduce((n, v) => n + (v === k), 0)])) });
