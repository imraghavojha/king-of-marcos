// Rectangle enclosing the same circles as missionTiles, for "areas" in tools/pack/packs.json. Local missions and the
// parts of town to explore have first claim on shared tiles, before the cross-town route takes the rest.
//   node --experimental-strip-types tools/perf/areas.mjs [--check | --write]
import { readFile, writeFile } from 'node:fs/promises';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { loadRules } from '../pack/pack.ts';
import { places } from '../pack/places.ts';
import { deepStrictEqual } from 'node:assert';

const areas = {};
for (const { place, mission } of await places()) {
  // The initial Low camera also needs its 210 m visible ring and a 10 m margin.
  const points = [{ center: mission.start, radius: place === CAMPAIGN[0] ? 100 : 40 }, ...Object.values(mission.areas)];
  const min = k => Math.floor(Math.min(...points.map(p => p.center[k] - p.radius - 120)));
  const max = k => Math.ceil(Math.max(...points.map(p => p.center[k] + p.radius + 120)));
  areas[place] = [min(0), min(2), max(0), max(2)];
}
const text = Object.entries(areas).map(([id, bounds]) => '    "' + id + '": [' + bounds.join(', ') + ']').join(',\n');
if (process.argv.includes('--write')) {
  const file = new URL('../pack/packs.json', import.meta.url), old = await readFile(file, 'utf8');
  await writeFile(file, old.replace(/("areas": \{\n)[\s\S]*?(\n  \})/, (_, a, b) => a + text + b));
} else console.log(text);
if (process.argv.includes('--check')) deepStrictEqual(Object.entries((await loadRules()).areas), Object.entries(areas));
