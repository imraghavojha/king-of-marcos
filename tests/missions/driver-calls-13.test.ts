import assert from 'node:assert/strict';
import test from 'node:test';
import type { Mission, MissionContext } from '../../src/sim/mission.ts';
import { loadMission } from '../../content/missions/index.ts';
import { areas } from '../../content/missions/13-bus-loop/places.ts';
import { lines } from '../../content/missions/13-bus-loop/lines.ts';

const queue = ((await loadMission('13-bus-loop')) as Mission).acts!.find(a => a.id === 'queue')!;
function start(at = areas.bus.center, beats: Record<string, boolean> = {}) {
  const counters: Record<string, number> = {};
  return { tick: 1350, elapsed: 45, players: [{ health: 100, position: at }], counters,
    near: () => true, person: () => undefined, g: { s: { counters, acts: { beats } } } } as unknown as MissionContext;
}

test('the driver never repeats the roll call, whichever triggered it first', () => {
  const c = start();
  assert.deepEqual(queue.nudge!(c), [lines.driver2]);
  assert.deepEqual(queue.nudge!(c), []);
  assert.equal(queue.beats!.find(b => b.id === 'where')!.when(c), false);
  assert.deepEqual(queue.nudge!(start(areas.bus.center, { 'queue/where': true })), []);
});

test('after the ballroom, no call back to the bus or Jackson on the garage route', () => {
  const c = start(), j = start(areas.jackson.center);
  c.counters['go/ballroom'] = j.counters['go/ballroom'] = 1200;
  assert.deepEqual(queue.nudge!(c), []);
  assert.deepEqual(queue.nudge!(j), [lines.driver3]);
  assert.deepEqual(queue.nudge!(j), []);
});
