// Writes land.json: the terrain's own grid nodes round the plot, so the model can lay gravel exactly on the ground mesh.
//   node --experimental-strip-types tools/city/heroes/sima-hall/survey.ts [reach] [another hero]
import { readFileSync, writeFileSync } from 'node:fs';
import { GROUND_PATH, loadHeight } from '../../../../src/shared/height.ts';
const root = new URL('../../../../', import.meta.url), here = new URL(`../${process.argv[3] ?? 'sima-hall'}/`, import.meta.url), R = Number(process.argv[2] ?? 62);
const { origin } = JSON.parse(readFileSync(new URL('hero.json', here), 'utf8')), b = readFileSync(new URL(`assets/built/${GROUND_PATH}`, root));
const g = loadHeight(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer).fine;
const i0 = Math.floor((origin[0] - R - g.x) / g.step), j0 = Math.floor((origin[2] - R - g.z) / g.step), n = Math.ceil((2 * R) / g.step) + 1;
const rows = Array.from({ length: n }, (_, j) => Array.from({ length: n }, (_, i) => g.values[i0 + i + (j0 + j) * g.width]));
writeFileSync(new URL('land.json', here), JSON.stringify({ x: g.x + i0 * g.step, z: g.z + j0 * g.step, step: g.step, rows }) + '\n');
console.log(`${n} x ${n} nodes, heights in centimetres of world y`);
