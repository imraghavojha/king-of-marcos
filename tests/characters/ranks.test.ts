import assert from 'node:assert/strict';
import test from 'node:test';
import { ranks } from '../../tools/characters/ranks.ts';

// Blocks of soldiers written side by side stood in each other like two combs, and the six files in the river bed began on one point. In the picture a shield was in the next man's chest.
// The rule is in src/sim/army.ts (ROOM): who stands on guard gets 80 cm. Asked here where it was worst, in the real missions.
const clean: [mission: string, act: string, groups: string[]][] = [
  ['02-toll-road', 'line', ['trestle']],
  ['02-toll-road', 'gate', ['column']],
  ['06-home-court', 'dark', ['flood1', 'flood3']],
  ['09-top-down', 'roof', ['front', 'ranks']],
  ['16-first-day', 'hill', ['hill']],
];
for (const [mission, act, groups] of clean) test(`${mission}, ${act}: nobody in ${groups.join(' and ')} stands in the next man's shield`, async () => {
  const found = (await ranks(mission, undefined, (id) => id === act)).filter((g) => groups.includes(g.group));
  assert.deepEqual(found.map((g) => `${g.group}: ${g.close} of ${g.men}, least ${g.least} m`), []);
});
test('07-high-water: three hundred men in files, from the first second on, and nobody in the next man', async () => {
  const bed = (await ranks('07-high-water', undefined, (id) => id === 'bed')).find((g) => g.group === 'bed');
  // They walk while they are asked, round a wagon and round a bend. Before, 236 of 300 were too close and 45 stood in each other's chests.
  assert.ok(!bed || (bed.chests === 0 && bed.close <= bed.men * 0.15), bed && `${bed.close} of ${bed.men} nearer than 80 cm, ${bed.chests} in each other, least ${bed.least} m`);
});
