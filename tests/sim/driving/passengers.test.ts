import assert from 'node:assert/strict';
import test from 'node:test';
import { car } from '../../../src/shared/car.ts';
import { FIELDS } from '../../../src/shared/car-grid.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, config } from '../arenas.ts';

test('when someone leaves the pickup, the remaining riders keep their own balance', () => {
  const old = car.on;
  car.on = true;
  try {
    const L = FIELDS.findIndex(([k]) => k === 'looseL'), R = FIELDS.findIndex(([k]) => k === 'looseR');
    for (const id of [0, 1, 2, 3]) {
      const g = new Game(config(3, 4), { mission: arena({ setup: [{ vehicle: 'pickup', at: [0, 0, 0] }] }), capacity: 32 });
      const v = g.s.vehicles[0];
      for (const p of g.s.players) { p.vehicle = v.id; p.stance = 'driving'; v.occupants.push(p.id); }
      g.tick();
      v.chassis![L] = 62;
      v.chassis![R] = 3;
      g.leave(id);
      assert.deepEqual([v.chassis![L], v.chassis![R]], [id === 3 ? 62 : 3, 0]);
    }
  } finally { car.on = old; }
});
