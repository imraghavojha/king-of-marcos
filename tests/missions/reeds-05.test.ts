import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { walk } from '../../content/missions/05-still-water/places.ts';

test('the swimmers are already in the reeds before the first bell even with a friend on the first plank', async () => {
  const mission = '05-still-water', players = CHARACTERS.map((character, id) => ({ id, character, name: '' }));
  const g = new Game({ mission, players, seed: 1 }, (await levelFor(mission))());
  startAt(g, 'reeds');
  const a = g.s.army, b = a.view, before = new Map<number, number[]>();
  for (let tick = 0; tick < 160; tick++) {
    g.s.players.forEach((p, n) => { p.position = walk(n === 3 ? 3 : 57 - n + tick / 5).at; p.health = 100; });
    g.tick();
    for (let i = 0; i < b.count; i++) {
      if (!a.groups[a.group[i]]?.startsWith('wet') || !a.hp[i]) continue;
      const was = before.get(b.id[i]);
      if (was) assert.ok(Math.hypot(b.x[i] - was[0], b.z[i] - was[1]) < 0.4, 'swimmer jumped');
      else assert.ok(g.s.counters['walk/last'] === undefined, 'swimmer first appeared when the bells rang');
      before.set(b.id[i], [b.x[i], b.z[i]]);
    }
  }
  assert.ok(g.s.counters['walk/last'] !== undefined);
  assert.equal(before.size, 6);
});
