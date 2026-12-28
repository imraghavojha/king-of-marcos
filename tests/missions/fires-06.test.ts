import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { court } from '../../content/missions/06-home-court/places.ts';

test('the camp fills before the roof, waiting for the last friend to leave the fires', async () => {
  const mission = '06-home-court', players = CHARACTERS.map((character, id) => ({ id, character, name: '' }));
  const g = new Game({ mission, players, seed: 1 }, (await levelFor(mission))());
  startAt(g, 'zero');
  const a = g.s.army, v = a.view;
  for (let t = 0; t < 60; t++) {
    for (const p of g.s.players) p.position = p.id === 3 && t < 24 ? [538, -37.44, 72.5] : court(2 * p.id, 0, 1);
    for (const p of g.s.players) g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: -Math.PI / 2, pitch: 0, weaponSlot: 0, buttons: 0 });
    g.tick();
    if (t < 24) for (let i = 0; i < v.count; i++) {
      if (a.groups[a.group[i]] === 'host3') assert.ok(Math.hypot(v.x[i] - 538, v.z[i] - 72.5) > 8);
    }
  }
  assert.equal(g.runtime.id, 'zero');
  assert.equal(g.runtime.alive('host3'), 157);
  const count = v.count;
  g.s.next = 'roof';
  for (let i = 0; i < 10; i++) g.tick();
  assert.equal(g.runtime.id, 'roof');
  assert.equal(g.runtime.alive('host3'), 157);
  for (let i = count; i < v.count; i++) assert.notEqual(a.groups[a.group[i]], 'host3');
});
