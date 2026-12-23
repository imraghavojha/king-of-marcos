// Puts every plant on the terrain's final ground: right height, off roads and paths. Run after place.py.
// node --experimental-strip-types settle.mjs BUILT_ASSETS_DIR
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { GROUND_PATH, loadHeight } from '../../../src/shared/height.ts';

const dir = process.argv[2], out = `${dir}/vegetation`, f = readFileSync(`${dir}/${GROUND_PATH}`), land = loadHeight(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength));
const b = gunzipSync(readFileSync(`${out}/instances.bin`)), [magic, count, trees] = new Uint32Array(b.buffer.slice(b.byteOffset, b.byteOffset + 16)), d = new Float32Array(b.buffer.slice(b.byteOffset + 16, b.byteOffset + b.length));
const t = readFileSync(`${out}/trunks.bin`), trunk = new Float32Array(t.buffer.slice(t.byteOffset + 16, t.byteOffset + t.length)), names = JSON.parse(readFileSync(`${out}/plants.json`, 'utf8')).variants.map((v) => v.name);
const SOFT = new Set(['grass', 'foliage', 'dirt', 'mud']), WET = new Set(['cane', 'cypress', 'knees']);
const at = (x, z) => land.surfaceAt(x, z, 'ground'), soft = (x, z) => SOFT.has(at(x, z));
/** Room for a trunk: its whole foot is on soil. */
const roomy = (x, z, r) => soft(x, z) && soft(x + r, z) && soft(x - r, z) && soft(x, z + r) && soft(x, z - r);
const said = { trees, moved: 0, 'kept in paving': 0, 'dropped from roads': 0, 'undergrowth dropped': 0 }, rows = [], poles = []; let left = 0;
for (let i = 0; i < count; i++) {
  const p = d.slice(i * 8, i * 8 + 8), name = names[p[7]], tree = i < trees; let keep = true;
  if (tree) {
    const r = Math.min(trunk[i * 6 + 3] + 0.12, 0.5), wet = WET.has(name) && at(p[0], p[2]) === 'water' && land.waterDepth(p[0], p[2]) < 0.7;
    if (!wet && !roomy(p[0], p[2], r)) {
      let best = null; for (let q = 0.4; q <= 4 && !best; q += 0.4) for (let k = 0; k < 16; k++) { const a = (k / 16) * 6.2832, x = p[0] + Math.cos(a) * q, z = p[2] + Math.sin(a) * q; if (roomy(x, z, r)) { best = [x, z]; break; } }
      if (best) { [p[0], p[2]] = best; said.moved++; }
      else { const s = at(p[0], p[2]); if (s === 'asphalt' || s === 'water' || s === 'metal' || s === 'wood') { keep = false; said['dropped from roads']++; } else said['kept in paving']++; } // street trees do stand in wells cut into brick and concrete
    }
  } else if (!soft(p[0], p[2]) && !(WET.has(name) && land.waterDepth(p[0], p[2]) < 0.5)) { keep = false; said['undergrowth dropped']++; }
  if (!keep) continue; p[1] = land.heightAt(p[0], p[2], 'ground'); rows.push(p);
  if (tree) { const c = trunk.slice(i * 6, i * 6 + 6); c[0] = p[0]; c[1] = p[1]; c[2] = p[2]; poles.push(c); left++; }
}
const pack = (list, n) => { const a = new Float32Array(list.length * n); list.forEach((q, i) => a.set(q, i * n)); return Buffer.from(a.buffer); };
writeFileSync(`${out}/instances.bin`, gzipSync(Buffer.concat([Buffer.from(new Uint32Array([magic, rows.length, left, 8]).buffer), pack(rows, 8)]), { level: 6 }));
writeFileSync(`${out}/trunks.bin`, Buffer.concat([Buffer.from(new Uint32Array([new Uint32Array(t.buffer.slice(t.byteOffset, t.byteOffset + 4))[0], left, 6, 0]).buffer), pack(poles, 6)]));
const file = `${out}/placement.json`; writeFileSync(file, JSON.stringify({ ...JSON.parse(readFileSync(file, 'utf8')), settled: said }, null, 1)); console.log(said);
