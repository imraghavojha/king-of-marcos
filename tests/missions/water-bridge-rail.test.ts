import test from 'node:test';
import assert from 'node:assert/strict';
import { lake } from '../../content/missions/07-high-water/lake.ts';
import { DECK, holding } from '../../content/missions/07-high-water/lakeside.ts';
import { Session } from '../../src/lab/session.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { levelFor } from '../../tools/lab/level.ts';

const mission = '07-high-water', level = await levelFor(mission);
for (const crew of [1, 4]) test(`the timber bridge gives defenders room at either railing (crew of ${crew})`, () => {
  const players = CHARACTERS.slice(0, crew).map((character, id) => ({ character, id, name: '' }));
  const g = new Session({ mission, act: 'lake', seed: 2, players }, level()).game;
  g.tick();
  const a = g.s.army, v = a.view;
  const men = Array.from({ length: v.count }, (_, i) => i).filter((i) => a.groups[a.group[i]] === 'holdouts');
  assert.equal(men.length, holding(crew));
  g.s.counters['lake/ours'] = g.s.time;
  for (const side of [-1, 1]) {
    for (const i of men) v.z[i] = DECK.from[1] + side * 0.55;
    lake(g.runtime);
    for (const i of men) {
      const x = v.x[i], y = v.y[i], z = v.z[i];
      assert.ok(Math.abs(y - g.world.groundHeight(x, z, DECK.y + 0.5)) < 0.1);
      for (const offset of [-0.25, 0, 0.25]) assert.ok(!g.world.blocked(x, y, z + offset, 0.12, 1.6), `defender at ${x}, ${z} touches the rail`);
    }
  }
});
