import assert from 'node:assert/strict';
import test from 'node:test';
import { MECHANIC, areas, truckAt, truckYaw } from '../../content/missions/01-quiet-hours/places.ts';
import mission from '../../content/missions/01-quiet-hours/index.ts';
import { shift } from '../../src/client/stage/score.ts';

test('the mechanic works across the bonnet from the player holding the jumper cables', () => {
  const [x, , z] = shift(truckAt, MECHANIC.side, 0, -MECHANIC.ahead, truckYaw);
  const [px, , pz] = areas.hood.center;
  assert.ok(Math.hypot(x - px, z - pz) > 1);
  for (const id of ['armed', 'truck']) {
    const route = mission.acts!.find((a) => a.id === id)!.arrive!.find((a) => 'person' in a && a.person === 'mechanic');
    assert.ok(route && 'person' in route && 'to' in route && Array.isArray(route.to));
    assert.ok(Math.hypot(x - route.to[0], z - route.to[2]) < 0.01);
  }
});
