// Rectangle enclosing the same circles as missionTiles. Give local missions
// first claim on shared tiles before the cross-town route takes the rest.
import { CAMPAIGN } from '../../content/missions/index.ts';
import { missionFor } from '../../content/missions/campaign.ts';
import { loadRules } from '../pack/pack.ts';
import { deepStrictEqual } from 'node:assert';

const areas = {};
for (const id of CAMPAIGN.toSorted((a, b) => Number(a === '11-last-mile') - Number(b === '11-last-mile'))) {
  const mission = await missionFor(id);
  // The initial Low camera also needs its 210 m visible ring and a 10 m margin.
  const points = [{ center: mission.start, radius: id === CAMPAIGN[0] ? 100 : 40 }, ...Object.values(mission.areas)];
  const min = k => Math.floor(Math.min(...points.map(p => p.center[k] - p.radius - 120)));
  const max = k => Math.ceil(Math.max(...points.map(p => p.center[k] + p.radius + 120)));
  areas[id] = [min(0), min(2), max(0), max(2)];
}
console.log(Object.entries(areas).map(([id, bounds]) => '    "' + id + '": [' + bounds.join(', ') + ']').join(',\n'));
if (process.argv.includes('--check')) deepStrictEqual(Object.entries((await loadRules()).areas), Object.entries(areas));
