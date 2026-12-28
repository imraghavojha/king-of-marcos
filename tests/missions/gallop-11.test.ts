import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { along, ride } from '../../content/missions/11-last-mile/reins.ts';
import { track } from '../../content/missions/11-last-mile/wheel.ts';
import mile from '../../content/missions/11-last-mile/index.ts';

test('at speed a pursuer is level with the truck only when he actually gets there', () => {
  const g = new Game({ seed: 5, mission: mile.id, players: [{ id: 0, name: '', character: 'raghav' }] },
    { mission: { ...mile, structures: [] }, capacity: 600 });
  const t = track([[100, 300], [100, 100]]), counters = g.s.counters, v = g.s.army.view;
  const start = along(t, 10, 3);
  v.count = 1;
  v.x[0] = start.x;
  v.y[0] = 0;
  v.z[0] = start.z;
  v.yaw[0] = start.yaw;
  Object.assign(counters, { 'ride/1/at': 10, 'ride/1/o': 3, 'ride/1/v': 14 });
  for (let tick = 1; tick <= 90; tick++) {
    const c = { g, counters, tick } as unknown as Parameters<typeof ride>[0];
    ride(c, 0, 'ride/1', { t, way: 1, pace: 28, side: 3 });
    const here = along(t, counters['ride/1/at'], counters['ride/1/o']);
    assert.ok(Math.hypot(here.x - v.x[0], here.z - v.z[0]) < 0.03, `rider left behind on step ${tick}`);
  }
  assert.ok(start.z - v.z[0] > 70, 'could not catch a truck at 22 m/s');
});

test('after a sideways shove the next stride starts at the saddle, even at a walk', () => {
  const g = new Game({ seed: 5, mission: mile.id, players: [{ id: 0, name: '', character: 'raghav' }] },
    { mission: { ...mile, structures: [] }, capacity: 600 });
  const t = track([[100, 300], [100, 100]]), counters = g.s.counters, v = g.s.army.view;
  const start = along(t, 10, 3);
  v.count = 1;
  v.x[0] = start.x;
  v.y[0] = 0;
  v.z[0] = start.z;
  v.yaw[0] = start.yaw;
  Object.assign(counters, { 'ride/1/at': 10, 'ride/1/o': 3, 'ride/1/v': 4 });
  for (let tick = 1; tick <= 30; tick++) {
    // A bonnet or another rider has moved him since his last stride.
    if (tick === 5) v.x[0] += 0.85;
    const x = v.x[0], z = v.z[0];
    ride({ g, counters, tick } as unknown as Parameters<typeof ride>[0], 0, 'ride/1', { t, way: 1, pace: 4, side: 3 });
    assert.ok(Math.abs(v.x[0] - x) <= 0.071, `snapped back on step ${tick}`);
    assert.ok(z - v.z[0] > 0.12, `lost the forward stride on step ${tick}`);
  }
  assert.ok(Math.abs(v.x[0] - start.x) < 0.01);
});

test('a rider pushed off a high kerb drops under gravity before he can resume the chase', () => {
  const g = new Game({ seed: 5, mission: mile.id, players: [{ id: 0, name: '', character: 'raghav' }] },
    { mission: { ...mile, structures: [] }, capacity: 600 });
  const t = track([[100, 300], [100, 100]]), counters = g.s.counters, v = g.s.army.view;
  const start = along(t, 10, 3);
  v.count = 1;
  v.x[0] = start.x;
  v.y[0] = 1.83;
  v.z[0] = start.z;
  v.yaw[0] = start.yaw;
  Object.assign(counters, { 'ride/1/at': 10, 'ride/1/o': 3, 'ride/1/v': 4 });
  for (let tick = 1; tick <= 30; tick++) {
    const y = v.y[0];
    ride({ g, counters, tick } as unknown as Parameters<typeof ride>[0], 0, 'ride/1', { t, way: 1, pace: 4, side: 3 });
    assert.ok(v.y[0] >= 0 && y - v.y[0] <= 0.3, 'dropped ' + (y - v.y[0]) + ' m in one step');
  }
  assert.equal(v.y[0], 0);
  assert.equal(g.s.army.vy[0], 0);
  assert.ok(v.z[0] < start.z - 0.5);
});
