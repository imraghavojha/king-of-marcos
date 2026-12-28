import test from 'node:test';
import assert from 'node:assert/strict';
import { areas } from '../../content/missions/08-command-performance/places.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { enterAct } from '../../src/sim/acts.ts';

const mission = '08-command-performance', level = await levelFor(mission);
for (const crew of [1, 4]) test(`one theatre staff for wardrobe, inspection and performance (crew of ${crew})`, () => {
  const players = CHARACTERS.slice(0, crew).map((character, id) => ({ character, id, name: '' }));
  const g = new Session({ mission, seed: 1, act: 'wardrobe', players }, level()).game;
  const a = g.s.army, v = a.view, [x, , z] = areas.dockWest.center;
  const names = ['wings', 'studio', 'lobby', 'lampCrew', 'carpenters', 'props'];
  const staff = () => names.map((name) => Array.from({ length: v.count }, (_, i) => i).filter((i) => a.hp[i] > 0 && a.groups[a.group[i]] === name));
  g.tick();
  const initial = staff();
  assert.deepEqual(initial.map((group) => group.length), crew === 1 ? [2, 3, 2, 2, 1, 1] : [4, 6, 3, 5, 3, 3]);
  for (const i of initial[0]) {
    assert.ok(Math.hypot(v.x[i] - x, v.z[i] - z) > 2, 'guard in the inspection line');
    assert.ok(!g.world.blocked(v.x[i], v.y[i], v.z[i], 0.25, 1.6), 'guard in a wall');
  }
  for (const act of ['call', 'play']) {
    enterAct(g, g.mission.acts!.findIndex((a) => a.id === act));
    g.tick();
    assert.deepEqual(staff(), initial);
  }
});
