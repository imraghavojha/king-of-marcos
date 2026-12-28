import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { stable } from '../../src/sim/horse.ts';
import mile from '../../content/missions/11-last-mile/index.ts';

test('after the chase, a rider held up for several seconds still waits behind the horse in front', () => {
  const g = new Game({ seed: 5, mission: mile.id, players: [{ id: 0, name: '', character: 'raghav' }] },
    { mission: { ...mile, structures: [] }, capacity: 600 });
  const a = g.s.army, b = a.view;
  // On a clear street, facing -Z. The first horse is standing still. Once the
  // chase releases the second rider, the army keeps asking him to go forward.
  b.count = 2;
  for (const i of [0, 1]) {
    a.hp[i] = 100;
    b.flags[i] = 8;
    b.pose[i] = 0;
    b.yaw[i] = 0;
    b.x[i] = b.y[i] = 0;
    b.z[i] = 3.1 * i;
  }
  stable(g);
  for (let tick = 1; tick <= 120; tick++) {
    g.s.time++;
    b.z[1] -= 0.3;
    stable(g);
    // The first horse extends 1.12 m back, the next one's head 1.32 m forward.
    assert.ok(b.z[1] - 1.32 >= b.z[0] + 1.12, `horses overlap after ${tick} steps`);
  }
});
