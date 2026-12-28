import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { poses } from '../../src/sim/roles.ts';
import mile from '../../content/missions/11-last-mile/index.ts';
import { roads } from '../../content/missions/11-last-mile/places.ts';
import { track } from '../../content/missions/11-last-mile/wheel.ts';
import { aboard } from '../../content/missions/11-last-mile/bed.ts';

test('the rival sits at the wheel while the two men in the pickup bed keep their feet', () => {
  const mission = { ...mile, structures: [], acts: mile.acts!.map((a) => ({ ...a, pressure: undefined })) };
  const g = new Game({ seed: 5, mission: mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission, capacity: 600 });
  g.s.next = 'gold';
  g.s.counters['pack/next'] = 1e9;
  g.s.counters['garage/back'] = 1;
  g.tick(); g.tick();
  const t = track(roads.out), mine = g.s.vehicles.find((v) => v.occupants.includes(0))!;
  const n = t.x.length - 134;
  mine.position = [t.x[n], g.world.groundHeight(t.x[n], t.z[n], 60), t.z[n]];
  mine.yaw = Math.atan2(t.x[n] - t.x[n + 1], t.z[n] - t.z[n + 1]);
  for (let i = 0; i < 180; i++) {
    mine.speed = 12;
    g.tick();
    if (i < 120) continue;
    const rival = g.runtime.vehicle('rival')!;
    assert.ok(rival);
    const crew = aboard(g.runtime, rival);
    assert.equal(crew.length, 3);
    assert.deepEqual(crew.map((j) => poses[g.s.army.view.pose[j]]), ['sit', '', '']);
  }
});
