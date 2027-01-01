import assert from 'node:assert/strict';
import test from 'node:test';
import { ranks } from '../../tools/characters/ranks.ts';

// Blocks of soldiers written side by side stood in each other like two combs, and the six files in the river bed began on one point. In the picture a shield was in the next man's chest.
// The rule is in src/sim/army.ts (ROOM): who stands on guard gets 80 cm. Asked here where it was worst, in the real missions.
const clean: [mission: string, act: string, groups: string[], pushed?: number][] = [
  ['02-toll-road', 'line', ['trestle']],
  ['02-toll-road', 'gate', ['column']],
  ['06-home-court', 'dark', ['flood1', 'flood3']],
  ['09-top-down', 'roof', ['front', 'ranks']],
  // Two of 857: they are put down 84 cm apart, and in the first second the simulation pushes one of them 23 cm out of something solid beside him. Before the rule it was ten, at 55 cm.
  ['16-first-day', 'hill', ['hill'], 2],
];
for (const [mission, act, groups, pushed = 0] of clean) test(`${mission}, ${act}: nobody in ${groups.join(' and ')} stands in the next man's shield`, async () => {
  const found = (await ranks(mission, undefined, (id) => id === act)).filter((g) => groups.includes(g.group) && (g.close > pushed || g.chests > 0));
  assert.deepEqual(found.map((g) => `${g.group}: ${g.close} of ${g.men}, least ${g.least} m`), []);
});
test('07-high-water: three hundred men in files, from the first second on, and nobody in the next man', async () => {
  const bed = (await ranks('07-high-water', undefined, (id) => id === 'bed')).find((g) => g.group === 'bed');
  // In a bed this narrow a few are always near each other. No line for them means that they are not there, or that nobody was asked.
  assert.equal(bed?.men, 300, 'the three hundred are not in their bed');
  // They walk while they are asked, round a wagon and round a bend. Before, 236 of 300 were too close and 45 stood in each other's chests.
  assert.ok(bed.chests === 0 && bed.close <= bed.men * 0.15, `${bed.close} of ${bed.men} nearer than 80 cm, ${bed.chests} in each other, least ${bed.least} m`);
});
