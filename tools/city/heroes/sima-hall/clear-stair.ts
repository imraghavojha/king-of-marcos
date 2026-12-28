// The published Sima Hall without what hung at the height of a neck: the red main over the landings of the open stair, and pipe and tray
// over the landing of the south stair in the plant room. rooms.py says the same for the next full build; this does it to the files that
// are there, without the survey. No vertex more or less, and a second run changes nothing.
//   node --experimental-strip-types tools/city/heroes/sima-hall/clear-stair.ts [--check]
import { createHash } from 'node:crypto';
import { readFile, rename, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { readMeshes, writeMeshes } from '../../../../src/client/world/buildings/mesh-file.ts';

const root = fileURLToPath(new URL('../../../../assets/built/city/buildings/', import.meta.url)), file = `${root}heroes/sima-hall.mesh`;
/** Heights of the floors and the slab as in plan.py. */
const Z = [-7.6, -3.4, 1.0, 5.4, 9.8, 14.2, 18.6, 23.0], SLAB = 0.28, CLEAR = 2.5;
const raw = await readFile(file), meshes = readMeshes(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer), m = meshes.inside, p = m.position, index = m.index;
/** The file is in the axes of the world, from the origin of the house. Here: metres of the model, as in plan.py. */
const { yaw } = JSON.parse(await readFile(new URL('./hero.json', import.meta.url), 'utf8')) as { yaw: number }, C = Math.cos(yaw), S = Math.sin(yaw);
const at = (i: number) => { const x = p[i * 3], z = p[i * 3 + 2]; return [x * C - z * S, -(x * S + z * C), p[i * 3 + 1]] as const; };
const set = (i: number, x: number, y: number, z: number) => { p[i * 3] = x * C - y * S; p[i * 3 + 1] = z; p[i * 3 + 2] = -x * S - y * C; };
const group = new Int32Array(p.length / 3).map((_, i) => i), top = (i: number): number => { while (group[i] !== i) i = group[i] = group[group[i]]; return i; };
for (let i = 0; i < index.length; i += 3) for (const j of [1, 2]) group[top(index[i + j])] = top(index[i]);
let moved = 0;
for (const [k, y] of [[2, -1.0], [3, -1.0], [4, -1.0], [5, -0.6]]) {
  const slab = Z[k + 1] - SLAB, z = slab - 0.35, on: number[] = [], low = new Map<number, number>(), high = new Map<number, number>();
  for (let i = 0; i < p.length / 3; i++) { const [a, b, c] = at(i); if (Math.abs(b - y) > 0.075 || c < z - 0.075 || c > slab + 0.02 || Math.abs(a) > 4.5) continue; on.push(i); const g = top(i); low.set(g, Math.min(low.get(g) ?? 9, a)); high.set(g, Math.max(high.get(g) ?? -9, a)); }
  for (const i of on) { const [a, b, c] = at(i); if (Math.abs(a) > CLEAR - 0.01) continue; const left = low.get(top(i))! < -CLEAR; set(i, left ? -CLEAR : CLEAR, b, Math.min(slab + 0.14, c + 0.42)); moved++; }
  console.log(`level ${k}: ${on.length} corners on the main`);
}
for (const [x, wide, drop] of [[21.9, 0.13, 0.4], [19.8, 0.24, 0.6]]) for (let i = 0; i < p.length / 3; i++) {
  const [a, b, c] = at(i), slab = Z[1] - SLAB; if (Math.abs(a - x) > wide || b > -18.9 || b < -26.2 || c < slab - drop - 0.14 || c > slab + 0.02) continue; set(i, a, -18.8, c); moved++;
}
console.log(`${moved} corners moved`);
if (moved && !process.argv.includes('--check')) {
  const out = writeMeshes(meshes); await writeFile(`${file}.new`, out); await rename(`${file}.new`, file);
  const list = JSON.parse(await readFile(`${root}index.json`, 'utf8')); if (list.builds?.['sima-hall']) list.builds['sima-hall'] = createHash('sha1').update(out).digest('hex').slice(0, list.builds['sima-hall'].length);
  await writeFile(`${root}index.json.new`, JSON.stringify(list)); await rename(`${root}index.json.new`, `${root}index.json`);
}
