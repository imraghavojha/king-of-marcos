import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { horseCars } from '../../src/sim/horse-car.ts';
import { withinVehicle } from '../../src/shared/vehicle.ts';
import { arena, config } from './arenas.ts';

test('a horse cutting across a pickup corner keeps its line or gives only the space the bumper needs', () => {
  const g = new Game(config(4), { mission: arena({ start: [14, 0, 10] }) });
  g.tick();
  g.runtime.act({ vehicle: 'pickup', at: [0, 0, 0] });
  const car = g.s.vehicles.at(-1)!, b = g.s.army.view, i = b.count;
  g.runtime.act({ spawn: { unit: 'cavalry', at: [5, 0, 0], fixed: true, group: 'pack' } });
  assert.equal(b.count, i + 1);
  for (const speed of [0, 18]) for (const yaw of [0, 0.6, -1.8]) for (const sign of [-1, 1]) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    car.yaw = yaw;
    car.speed = speed;
    car.velocity = [-s * speed, 0, -c * speed];
    car.rotation = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)];
    for (const [u, v, limit] of [[1.32, 2.67, 0.001], [1.18, 2.56, 0.16]]) {
      const x = c * u * sign + s * v, z = c * v - s * u * sign;
      b.x[i] = x; b.z[i] = z; b.y[i] = car.position[1]; b.yaw[i] = yaw - sign * Math.PI / 4;
      horseCars(g);
      const step = Math.hypot(b.x[i] - x, b.z[i] - z);
      assert.ok(step <= limit, 'correction of ' + step + ' m');
      for (let t = -1.12; t <= 1.32; t += 0.02) {
        assert.ok(!withinVehicle(car, b.x[i] - t * Math.sin(b.yaw[i]), b.z[i] - t * Math.cos(b.yaw[i]), 0.3));
      }
    }
  }
});
