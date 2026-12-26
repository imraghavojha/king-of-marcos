import assert from 'node:assert/strict';
import test from 'node:test';
import { car } from '../../../src/shared/car.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, config } from '../arenas.ts';

test('a wreck stays wrecked when it lands, and landing cannot add health', () => {
  const old = car.on;
  car.on = true;
  try {
    for (const health of [0, 0.5, 20]) {
      const g = new Game(config(3), { mission: arena({ setup: [{ vehicle: 'pickup', at: [0, 0, 0] }] }), capacity: 32 });
      const v = g.s.vehicles[0];
      g.tick();
      v.health = health;
      v.velocity[1] = -9;
      g.tick();
      assert.equal(v.health, Math.min(health, 1));
    }
  } finally { car.on = old; }
});
