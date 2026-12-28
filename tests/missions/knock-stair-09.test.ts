import assert from 'node:assert/strict';
import test from 'node:test';
import { built, tower } from './tower.ts';
import { levels, spot } from '../../content/missions/09-top-down/places.ts';
import type { Act } from '../../src/sim/mission.ts';

test('the knock leads down the near stair in half flights, clear of the broken rim', built, async () => {
  const { g, put } = await tower();
  const phase: Act = g.mission.acts!.find(a => a.id === 'knocking')!;
  const next = phase.beacon;
  assert.equal(typeof next, 'function');
  if (typeof next !== 'function') return;
  const p = g.s.players[0];
  for (const stair of [1.1, -7.1]) {
    put(p, spot(12, stair, -5.26, 2.83));
    for (const floor of [11, 10, 9]) {
      const half = spot(floor, stair + 0.95, -7.4, (levels[floor] - levels[floor - 1]) / 2);
      const bottom = spot(floor, stair - 0.95, 1.5);
      assert.deepEqual(next(g.runtime), half);
      put(p, half);
      assert.deepEqual(next(g.runtime), bottom);
      put(p, bottom);
    }
    assert.equal(next(g.runtime), 'door');
  }
});
