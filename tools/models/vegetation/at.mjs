// What stands around a place: every building panel, plant and ground surface near it, with the name of the file it comes from.
// node --experimental-strip-types tools/models/vegetation/at.mjs X Z [RADIUS]
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { own } from './rooms.mjs';
import { loadCityTile } from '../../../src/shared/city-load.ts'; import { GROUND_PATH, loadHeight } from '../../../src/shared/height.ts';
const [x, z, r = 30] = process.argv.slice(2).map(Number), B = 'assets/built/', T = `${B}city/buildings/`, index = JSON.parse(readFileSync(`${T}index.json`, 'utf8')), land = loadHeight(own(readFileSync(B + GROUND_PATH)));
const near = index.buildings.map((b, i) => ({ ...b, i })).filter((b) => b.min[0] < x + r && b.max[0] > x - r && b.min[2] < z + r && b.max[2] > z - r);
for (const b of near) { const slug = index.heroes[b.source]; console.log(`${b.i} ${b.source} ${slug ?? '(survey)'} ${b.panels} panels, box ${b.min.map((v) => v.toFixed(0))} to ${b.max.map((v) => v.toFixed(0))}`); }
const f = own(gunzipSync(readFileSync(`${B}vegetation/instances.bin`))), [, n, t] = new Uint32Array(f, 0, 4), d = new Float32Array(f, 16, n * 8), V = JSON.parse(readFileSync(`${B}vegetation/plants.json`, 'utf8')).variants, c = {};
for (let i = 0; i < n; i++) { const e = Math.hypot(d[i * 8] - x, d[i * 8 + 2] - z); if (e > r) continue; const k = V[d[i * 8 + 7]].name; c[k] = (c[k] ?? 0) + 1; if (i < t) console.log('tree', k, d[i * 8].toFixed(1), d[i * 8 + 2].toFixed(1), `${e.toFixed(0)} m away`); } console.log('plants', c);
console.log('ground: letter = surface, digit = slope in 10 % steps'); for (let j = -r; j <= r; j += r / 12) { let s = ''; for (let i = -r; i <= r; i += r / 18) { const u = x + i, v = z + j; s += land.surfaceAt(u, v, 'ground')[0] + Math.min(9, Math.floor(Math.tan(land.slopeAt(u, v, 'ground')) * 10)) + ' '; } console.log(s); }
