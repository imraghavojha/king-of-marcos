// Puts every plant on the terrain's final ground: right height, right slope, off roads and paths. Run after place.py.
// node --experimental-strip-types settle.mjs BUILT_ASSETS_DIR SURVEY_DIR
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { GROUND_PATH, loadHeight } from '../../../src/shared/height.ts';
import { barkOf } from './trunks.mjs';

const [dir, survey] = process.argv.slice(2), out = `${dir}/vegetation`, bytes = (p) => { const f = readFileSync(p); return f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength); };
const land = loadHeight(bytes(`${dir}/${GROUND_PATH}`)), C = 13, d = new Float32Array(bytes(`${survey}/plants.f32`)), count = d.length / C, { trees } = JSON.parse(readFileSync(`${survey}/plants.json`, 'utf8'));
const variants = JSON.parse(readFileSync(`${out}/plants.json`, 'utf8')).variants, names = variants.map((v) => v.name);
// Trunks come from the plants themselves, as in place.py. The trunks.bin on disk may already have lost some trees to an earlier run of this script.
const TOUGH = { liveoak: 1.35, juniper: 0.8, cypress: 1, pecan: 1.1, elm: 1.1, redoak: 1.1, crepe: 0.6, sabal: 0.7 };
const trunkOf = (o) => { const v = variants[d[o + 7]]; return [v.trunk * d[o + 4], d[o + 5] * v.height, TOUGH[v.name] ?? 1]; };
const SOFT = new Set(['grass', 'foliage', 'dirt', 'mud']), PATCH = new Set(['drift', 'mulch', 'soil']), [NONE, HARD, FIXED, WATER, BED] = [0, 1, 2, 3, 4];
const at = (x, z) => land.surfaceAt(x, z, 'ground'), soft = (x, z) => SOFT.has(at(x, z)), high = (x, z) => land.heightAt(x, z, 'ground'), depth = (x, z) => land.waterLevel(x, z) - land.terrainHeight(x, z);
/** Room for a trunk: its whole foot is on soil. */
const roomy = (x, z, r) => soft(x, z) && soft(x + r, z) && soft(x - r, z) && soft(x, z + r) && soft(x, z - r);
// Hero buildings stand on their own outlines, some metres off the survey's, and place.py only knows the survey's. Nothing grows inside them.
const HEROES = new URL('../../city/heroes/', import.meta.url), halls = new Map(), yards = new Map(), CELL = 32;
for (const slug of readdirSync(HEROES)) {
  if (!existsSync(new URL(`${slug}/model.glb`, HEROES)) || !existsSync(new URL(`${slug}/hero.json`, HEROES))) continue;
  const h = JSON.parse(readFileSync(new URL(`${slug}/hero.json`, HEROES), 'utf8')), c = Math.cos(h.yaw), s = Math.sin(h.yaw);
  for (const [f, grid] of [...(h.footprints ?? []).map((f) => [f, halls]), ...(h.clear ?? []).map((f) => [f, yards])]) {
    const rings = (typeof f[0][0] === 'number' ? [f] : f).map((ring) => ring.map(([u, v]) => [h.origin[0] + u * c - v * s, h.origin[2] - u * s - v * c])), xs = rings[0].map((p) => p[0]), zs = rings[0].map((p) => p[1]);
    for (let i = Math.floor(Math.min(...xs) / CELL); i <= Math.max(...xs) / CELL; i++) for (let j = Math.floor(Math.min(...zs) / CELL); j <= Math.max(...zs) / CELL; j++) { const k = `${i},${j}`; grid.set(k, [...(grid.get(k) ?? []), rings]); }
  }
}
const within = (x, z, ring) => { let odd = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [p, q] = ring[j]; if (b > z !== q > z && x < ((p - a) * (z - b)) / (q - b) + a) odd = !odd; } return odd; };
const covers = (grid, x, z) => (grid.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? []).some((rings) => within(x, z, rings[0]) && !rings.slice(1).some((r) => within(x, z, r)));
/** Under a hero's roof. A second ring is a courtyard, where plants may stay. */
const indoors = (x, z) => covers(halls, x, z);
/** Terraces, steps and plazas a hero has built: `clear` in its hero.json. Trees step aside to the next free soil. */
const built = (x, z) => covers(yards, x, z);
const round = (x, k) => Math.round(x * k) / k, said = { trees: 0, moved: 0, 'kept in paving': 0, 'dropped from roads': 0, low: 0, 'low dropped': 0, indoors: 0, roofs: 0 }, rows = [], poles = [], roofs = [];
/** Six bits each way: how far a crown leans, or how a patch of leaves lies on a slope. Kept in the whole part of the seed. */
const pack = (seed, a, b) => { const q = (x) => Math.min(Math.max(Math.round(x * 32) + 32, 0), 63); return Math.min(Math.floor(seed * 256), 255) / 256 + q(a) + 64 * q(b); };
for (let i = 0; i < count; i++) {
  const o = i * C, name = names[d[o + 7]], flag = d[o + 10]; let [x, y, z] = [d[o], d[o + 1], d[o + 2]], a = d[o + 8], b = d[o + 9], keep = true;
  if (d[o + 11] < 0 && (indoors(x, z) || (i >= trees && built(x, z)))) { said.indoors++; continue; }
  if (i < trees) {
    const trunk = trunkOf(o), r = Math.min(trunk[0] + 0.12, 0.5), wet = name === 'cypress' && at(x, z) === 'water' && depth(x, z) < 0.7;
    if (!wet && (!roomy(x, z, r) || built(x, z))) {
      let best = null; for (let q = 0.4; q <= 3 && !best; q += 0.4) for (let k = 0; k < 16; k++) { const w = (k / 16) * 6.2832, u = x + Math.cos(w) * q, v = z + Math.sin(w) * q; if (roomy(u, v, r) && !indoors(u, v) && !built(u, v)) { best = [u, v]; break; } }
      if (best) { [x, z] = best; said.moved++; }
      else { const s = built(x, z) ? '' : at(x, z); if (s === 'brick' || s === 'concrete' || s === 'limestone') said['kept in paving']++; else { keep = false; said['dropped from roads']++; } } // street trees do stand in wells cut into brick and concrete
    }
    if (!keep) continue; y = high(x, z); poles.push([x, y, z, barkOf(variants[d[o + 7]].trunk, d[o + 4], d[o + 5]), trunk[1], trunk[2]]); said.trees++;
  } else {
    if (flag === WATER) { const q = depth(x, z); keep = name === 'rice' ? q > 0.32 && q < 2 : q > -0.1 && q < 0.65; y = land.terrainHeight(x, z); }
    else if (flag === BED) y = high(x, z) + 0.31;
    else if (flag !== FIXED) { const s = at(x, z); keep = SOFT.has(s) || (flag === HARD && s !== 'water'); y = high(x, z); }
    if (keep && PATCH.has(name) && flag !== FIXED) {
      const e = 0.35, l = high(x - e, z), r = high(x + e, z), u = high(x, z - e), v = high(x, z + e); a = (r - l) / (2 * e); b = (v - u) / (2 * e);
      if (Math.abs(a) > 0.55 || Math.abs(b) > 0.55 || Math.abs(l + r - 2 * y) > 0.11 || Math.abs(u + v - 2 * y) > 0.11) { a = b = 0; if (name !== 'drift') keep = false; } // it would hang over a step
    }
    if (!keep) { said['low dropped']++; continue; } said.low++;
  }
  if (d[o + 11] >= 0) { roofs.push(rows.length, d[o + 11], d[o + 12]); said.roofs++; }
  rows.push([round(x, 64), round(y, 128), round(z, 64), round(d[o + 3], 64), round(d[o + 4], 128), round(d[o + 5], 128), pack(d[o + 6], a, b), d[o + 7]]);
}
const flat = (list, n) => { const q = new Float32Array(list.length * n); list.forEach((row, i) => q.set(row, i * n)); return Buffer.from(q.buffer); }, head = (...n) => Buffer.from(new Uint32Array(n).buffer);
writeFileSync(`${out}/instances.bin`, gzipSync(Buffer.concat([head(0x50474556, rows.length, said.trees, 8), flat(rows, 8)]), { level: 6 }));
writeFileSync(`${out}/trunks.bin`, Buffer.concat([head(0x54474556, said.trees, 6, 0), flat(poles, 6)]));
writeFileSync(`${out}/roofs.bin`, Buffer.from(new Int32Array(roofs).buffer));
const file = `${out}/placement.json`; writeFileSync(file, JSON.stringify({ ...JSON.parse(readFileSync(file, 'utf8')), settled: said }, null, 1)); console.log(said);
// Nothing grows in a room, and the beds of the buildings come back.
const last = spawnSync(process.execPath, ['--no-warnings', '--experimental-strip-types', fileURLToPath(new URL('planted.mjs', import.meta.url)), out], { stdio: 'inherit' }); process.exitCode = last.status ?? 1;
