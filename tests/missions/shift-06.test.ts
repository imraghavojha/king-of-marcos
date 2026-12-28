import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { unseen } from '../../content/missions/06-home-court/army.ts';
import { answered } from '../../content/missions/06-home-court/horn.ts';
import type { Vec3 } from '../../src/shared/types.ts';

test('the watch finds another exit while a friend looks down the north passage', async () => {
  const mission = '06-home-court', players = CHARACTERS.map((character, id) => ({ id, character, name: '' }));
  const g = new Game({ mission, players, seed: 1 }, (await levelFor(mission))());
  startAt(g, 'doors');
  g.tick();
  const a = g.s.army, v = a.view;
  const places: Vec3[] = [[599.8, -36.1, 34], [570, -36.1, 111], [571, -36.1, 46], [567, -36.1, 111]];
  for (const p of g.s.players) { p.position = places[p.id]; p.yaw = Math.PI; }
  Object.assign(g.s.counters, { 'horn/blown': g.s.time - 92, 'in/door': 2 });
  answered(g.runtime);
  assert.equal(g.runtime.alive('shift0') + g.runtime.alive('shift1'), 8);
  for (let i = 0; i < v.count; i++) if (a.groups[a.group[i]]?.startsWith('shift'))
    assert.ok(unseen(g.runtime, v.x[i], v.y[i], v.z[i]), 'a guard appeared in the picture');
});
