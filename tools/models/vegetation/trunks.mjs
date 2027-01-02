// trunks.bin again, from the plants that stand already: every tree keeps its place, height and row. Counted anew is how thick its bark is, and at what slant it stands.
// node tools/models/vegetation/trunks.mjs <out file> [VEGETATION_DIR]        default assets/built/vegetation. It only reads there.
// planted.mjs does the same at its end, and so does everything that ends with it.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';

/**
 * Radius of a trunk at the hips, in metres, as the picture draws it: a crown stretched wide does not make its limbs fat (materials.ts, `limbs`, and girthOf() in the client). The file had the width of the crown,
 * and up to 30 cm of air on each side of the bark stopped people, shots and cars. How thick a low tree may be is not in the file: see slender() in src/shared/trunks.ts. place.py says the same.
 */
export const barkOf = (trunk, wide, tall) => trunk * Math.min(wide, Math.sqrt(wide * tall));

/** Steps of the model in which its bark is cut, and up to where, metres. */
const STEP = 0.1, TOP = 3.2;
/** Heights over the ground at which the slant is measured, metres: where people, cars and shots are. */
const LOW = 0.2, HIGH = 2;
/** The middle of the trunk of every kind of plant at each of these steps. Nothing where there is no trunk, or where it cannot be told from a flared foot or from several stems side by side: junipers and crepe myrtles stay upright. */
function middles({ bark, variants }, body) {
  const n = bark.vertices, at = new Float32Array(body, 0, n * 3), girth = new Float32Array(body, n * 24, n), index = new Uint32Array(body, n * 28, bark.indices);
  return variants.map((v) => {
    const cuts = [];
    if (!v.tree) return cuts;
    const [from, count] = v.lods[0].bark;
    for (let h = STEP; h < TOP; h += STEP) {
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (let q = from; q < from + count; q += 3) {
        if (Math.min(girth[index[q]], girth[index[q + 1]], girth[index[q + 2]]) < v.trunk * 0.55) continue;
        for (let e = 0; e < 3; e++) {
          const a = index[q + e] * 3, b = index[q + ((e + 1) % 3)] * 3;
          if ((at[a + 1] - h) * (at[b + 1] - h) >= 0) continue;
          const s = (h - at[a + 1]) / (at[b + 1] - at[a + 1]), x = at[a] + (at[b] - at[a]) * s, z = at[a + 2] + (at[b + 2] - at[a + 2]) * s;
          x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
        }
      }
      if (x1 > x0 && Math.max(x1 - x0, z1 - z0) < v.trunk * 4) cuts.push([h, (x0 + x1) / 2, (z0 + z1) / 2]);
    }
    return cuts;
  });
}
/** The straight line through the middles of this tree: place over its foot, x and z, and way for each metre up, x and z. Turned as it stands (rotateY in materials.ts). Under two centimetres it is upright. */
function slant(cuts, turn, wide, tall) {
  const l = cuts.filter(([h]) => h * tall >= LOW && h * tall <= HIGH);
  if (l.length < 3 || (l[l.length - 1][0] - l[0][0]) * tall < 0.4) return [0, 0, 0, 0];
  const mean = (k) => l.reduce((s, c) => s + c[k], 0) / l.length, H = mean(0), X = mean(1), Z = mean(2), by = l.reduce((s, c) => s + (c[0] - H) ** 2, 0);
  let sx = l.reduce((s, c) => s + (c[0] - H) * (c[1] - X), 0) / by, sz = l.reduce((s, c) => s + (c[0] - H) * (c[2] - Z), 0) / by;
  const ox = (X - sx * H) * wide, oz = (Z - sz * H) * wide;
  sx *= wide / tall; sz *= wide / tall;
  if (Math.hypot(ox, oz) < 0.02 && Math.hypot(ox + sx * HIGH, oz + sz * HIGH) < 0.02) return [0, 0, 0, 0];
  const c = Math.cos(turn), s = Math.sin(turn);
  return [ox * c + oz * s, oz * c - ox * s, sx * c + sz * s, sz * c - sx * s];
}

/** The file as it should be, from the files in this folder. */
export function trunksOf(from) {
  const read = (n) => { let b = readFileSync(`${from}/${n}`); if (b[0] === 0x1f && b[1] === 0x8b) b = gunzipSync(b); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
  const file = read('trunks.bin'), [magic, count] = new Uint32Array(file, 0, 4), poles = new Float32Array(file, 16, count * 6).slice(), b = read('instances.bin'), [, , trees] = new Uint32Array(b, 0, 4), rows = new Float32Array(b, 16, trees * 8);
  const info = JSON.parse(readFileSync(`${from}/plants.json`, 'utf8')), cuts = middles(info, read('plants.bin')), lean = new Float32Array(count * 4);
  if (trees !== count) throw new Error(`${trees} trees but ${count} trunks`);
  let thinner = 0, worst = 0, leans = 0;
  for (let i = 0; i < count; i++) {
    const o = i * 6, p = i * 8, v = info.variants[rows[p + 7]], was = poles[o + 3];
    if (Math.hypot(rows[p] - poles[o], rows[p + 2] - poles[o + 2]) > 0.05 || (v.tree && Math.abs(v.height * rows[p + 5] - poles[o + 4]) > 0.15)) throw new Error(`Row ${i} is not the same tree in both files`);
    if (!v.tree || !(was > 0)) continue;
    // No thicker than it was: the scales in the list of plants are rounded, those of the trunks are not.
    const now = Math.min(was, barkOf(v.trunk, rows[p + 4], rows[p + 5]));
    if (now < was - 0.005) { thinner++; worst = Math.max(worst, was - now); poles[o + 3] = now; }
    const l = slant(cuts[rows[p + 7]], rows[p + 3], rows[p + 4], rows[p + 5]);
    if (l.some(Boolean)) leans++;
    lean.set(l, i * 4);
  }
  return { data: Buffer.concat([new Uint32Array([magic, count, 6, 4]), poles, lean].map((a) => Buffer.from(a.buffer))), said: `${count} trees, ${thinner} thinner, the most ${(worst * 100).toFixed(0)} cm in radius, ${leans} at a slant` };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [to, from = fileURLToPath(new URL('../../../assets/built/vegetation', import.meta.url))] = process.argv.slice(2);
  if (!to) throw new Error('Where to?');
  const { data, said } = trunksOf(from);
  mkdirSync(dirname(resolve(to)), { recursive: true }); writeFileSync(to, data);
  console.log(`${said}: ${to}`);
}
