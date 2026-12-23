// Samples the surveyed ground under a hero into ground.json, in the model's own axes, so its model can sit on the hill.
//   node --experimental-strip-types tools/city/heroes/quad-kit/ground.ts quad-grounds -170 -60 185 45 2
import { readFile, writeFile } from 'node:fs/promises';
import { GROUND_PATH, loadHeight } from '../../../../src/shared/height.ts';
const [slug, ...n] = process.argv.slice(2), [x0, y0, x1, y1, step] = n.map(Number), root = new URL('../../../../', import.meta.url);
const f = await readFile(new URL(`assets/built/${GROUND_PATH}`, root)), land = loadHeight(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength) as ArrayBuffer);
const { origin: [ox, oy, oz], yaw } = JSON.parse(await readFile(new URL(`tools/city/heroes/${slug}/hero.json`, root), 'utf8')), c = Math.cos(yaw), s = Math.sin(yaw), rows: number[][] = [];
for (let y = y0; y <= y1; y += step) { const row: number[] = []; for (let x = x0; x <= x1; x += step) row.push(Math.round((land.heightAt(ox + x * c - y * s, oz - x * s - y * c, 'terrain') - oy) * 100) / 100); rows.push(row); }
await writeFile(new URL(`tools/city/heroes/${slug}/ground.json`, root), JSON.stringify({ x0, y0, step, rows }));
console.log(`${rows.length} x ${rows[0].length} samples`);
