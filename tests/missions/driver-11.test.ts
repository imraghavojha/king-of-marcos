import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { HER } from '../../content/missions/11-last-mile/guest.ts';

test('a door blocked before the breach cannot put the driver out on the road while she fetches the crew', async () => {
  const mission = '11-last-mile';
  const g = new Game({ mission, seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  startAt(g, 'bed');
  g.tick();
  const k = g.s.counters, car = g.s.vehicles[k['hers/car']];
  assert.ok(car && k['hers/wheel'] !== undefined);
  k['lost/' + car.id] = 1;
  for (let t = 0; t < 60; t++) {
    const { snapshot } = g.tick();
    assert.equal(k.her, HER.car, 'out of the cab at step ' + t);
    assert.equal(k['her/car'], car.id);
    assert.ok(!snapshot.people?.some(p => p.id === 'ybarra'));
  }
});
