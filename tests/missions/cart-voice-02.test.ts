import assert from 'node:assert/strict';
import { test } from 'node:test';
import road from '../../content/missions/02-toll-road/index.ts';
import { lines } from '../../content/missions/02-toll-road/lines.ts';
import type { MissionContext } from '../../src/sim/mission.ts';

test('the fence direction is only useful until somebody finds the battery cart', () => {
  const batteries = road.acts.find(a => a.id === 'batteries')!;
  const ask = (counters: Record<string, number>) => batteries.nudge!({ counters } as MissionContext);
  assert.deepEqual(ask({}), [lines.idleCart]);
  for (const key of ['cart/grip', 'cart/moves', 'cart/walt', 'cart/there']) {
    assert.deepEqual(ask({ [key]: 0 }), [], key);
  }
});
