// Saves the untouched ground around a building into its nodes.json, for hillside.py. Run it once: the city's own height field changes when cuts are published.
//   node --experimental-strip-types --no-warnings tools/city/heroes/quad-boiler/nodes.ts quad-boiler 40
import { readFile, writeFile } from 'node:fs/promises';
import { GROUND_PATH, loadHeight } from '../../../../src/shared/height.ts';

const root = new URL('../../../../', import.meta.url), [slug, reach = '34'] = process.argv.slice(2), f = await readFile(new URL(`assets/built/${GROUND_PATH}`, root));
const g = loadHeight(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength) as ArrayBuffer).fine;
const { origin: [ox, oy, oz], yaw, footprints } = JSON.parse(await readFile(new URL(`tools/city/heroes/${slug}/hero.json`, root), 'utf8')), c = Math.cos(yaw), s = Math.sin(yaw);
const world = (footprints as number[][][]).flat().map(([x, y]) => [ox + x * c - y * s, oz - x * s - y * c]), r = Number(reach) - 20;
const at = (v: number, from: number) => Math.round((v - from) / g.step), i0 = at(Math.min(...world.map((p) => p[0])) - r, g.x), i1 = at(Math.max(...world.map((p) => p[0])) + r, g.x), j0 = at(Math.min(...world.map((p) => p[1])) - r, g.z), j1 = at(Math.max(...world.map((p) => p[1])) + r, g.z);
const rows: number[][] = [];
for (let j = j0; j <= j1; j++) rows.push(Array.from({ length: i1 - i0 + 1 }, (_, i) => Math.round(g.values[i0 + i + j * g.width] - oy * 100) / 100));
await writeFile(new URL(`tools/city/heroes/${slug}/nodes.json`, root), `{"x":${g.x + i0 * g.step},"z":${g.z + j0 * g.step},"step":${g.step},"rows":[\n${rows.map((r) => JSON.stringify(r)).join(',\n')}\n]}\n`);
console.log(`${slug}: ${rows[0].length} x ${rows.length} heights, ${Math.min(...rows.flat())} to ${Math.max(...rows.flat())} m`);
