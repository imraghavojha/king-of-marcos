import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { shoot } from '../../src/sim/combat.ts';
import { laden } from '../../src/sim/truck.ts';
import { vehicleHeight } from '../../src/shared/vehicle.ts';
import { arena, config } from './arenas.ts';

test('pushing the loaded SUV at the gate: fire along the lane misses the bottles, a shot at the roof still hits', () => {
  const g = new Game(config(1, 4), { mission: arena({
    setup: [{ vehicle: 'suburban', at: [0, 0, 0], yaw: -Math.PI / 2 }],
  }) });
  g.tick();
  const car = g.s.vehicles[0];
  car.held = 92;
  for (const p of g.s.players) p.position = [-4, 0, (p.id - 1.5) * 0.75];
  for (let i = 0; i < 2; i++) g.s.tanks.push({ on: car.id, position: [...car.position], velocity: [0, 0, 0] });
  for (const x of [0, 12]) {
    car.position[0] = x;
    laden(g);
    for (const side of [-0.35, 0.35]) shoot(g, 'pistol', [x - 5, 1.45, side], [1, 0, 0]);
    assert.equal(g.s.tanks.length, 2, 'no hidden target behind the rear window');
    assert.ok(g.s.players.every((p) => p.health === 100));
    for (const t of g.s.tanks) {
      assert.ok(Math.abs(t.position[0] - (x - 1.25)) < 0.01);
      assert.equal(t.position[1], car.position[1] + vehicleHeight.suburban + 0.3);
    }
  }
  const [, y, z] = g.s.tanks[0].position;
  shoot(g, 'pistol', [3, y, z], [1, 0, 0]);
  assert.equal(g.s.tanks.length, 1);
  assert.ok(g.events.some((e) => e.type === 'explosion' && e.kind === 'propane'));
});
