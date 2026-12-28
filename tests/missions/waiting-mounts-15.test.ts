import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { enter } from '../../src/sim/vehicles.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { stands } from '../../content/missions/15-open-gym/ride.ts';
import { COUNT, horse, WAYS } from '../../content/missions/15-open-gym/herd.ts';

test('the same four saddled horses wait in the court from the first look and become mountable when the herd has gone', async () => {
  const g = new Game({ seed: 1, mission: '15-open-gym', players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor('15-open-gym'))());
  const p = g.s.players[0], mounts = stands.map((_, k) => g.runtime.vehicle('ride' + k)!);
  assert.ok(mounts.every(Boolean), 'all four must already be visible');
  g.tick();
  for (const v of mounts) {
    p.position = [...v.position];
    assert.equal(enter(g, p, false, v), false, 'no early ride');
  }
  g.runtime.act({ goto: 'ride' });
  g.tick();
  assert.equal(g.s.vehicles.filter(v => v.tag?.startsWith('ride')).length, 4);
  for (const [k, v] of mounts.entries()) {
    assert.equal(g.runtime.vehicle('ride' + k), v);
    const { at } = stands[k];
    assert.ok(Math.hypot(v.position[0] - at[0], v.position[2] - at[2]) < 0.12);
    p.position = [...v.position];
    assert.ok(enter(g, p, false, v), 'released for the ride');
  }
});

test('all three stampede routes clear the waiting mounts from nose to croup', () => {
  for (const way of WAYS) for (let k = 0; k < COUNT; k++) for (let tick = 0; tick <= 360; tick++) {
    const h = horse(k, way, tick / 30);
    if (!h) break;
    for (const m of stands) {
      const dx = h.at[0] - m.at[0], dz = h.at[2] - m.at[2];
      if (Math.hypot(dx, dz) > 3.2) continue;
      for (const a of [-0.95, 0, 0.95]) for (const b of [-0.95, 0, 0.95]) {
        const x = dx - Math.sin(h.yaw) * a + Math.sin(m.yaw) * b, z = dz - Math.cos(h.yaw) * a + Math.cos(m.yaw) * b;
        assert.ok(Math.hypot(x, z) >= 0.95, way + ' horse ' + k + ' at ' + tick);
      }
    }
  }
});
