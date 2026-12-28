import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { herdTick, startHerd } from '../../src/sim/herd.ts';
import { fits, stable } from '../../src/sim/horse.ts';
import { arena, building, config, wall } from './arenas.ts';

test('the riders leaving the garage make the turn around a column with room for the whole horse', () => {
  const mission = arena({ start: [0, 0, 8], firmHorses: true });
  const g = new Game(config(4), { mission, buildings: [building(wall([0, 1.5, 0], [0.4, 1.5, 0.4]))] });
  g.tick();
  const a = g.s.army, v = a.view;
  for (const z of [5, 8]) g.runtime.act({ spawn: { unit: 'cavalry', at: [0.25, 0, z], fixed: true, group: 'sim/leaves17', yaw: 0 } });
  assert.equal(v.count, 2);
  startHerd(g, 'sim/leaves17', [[0.72, 0, 1.2], [0.72, 0, -1.2], [-6, 0, -4]], { width: 0, pace: 5 });
  a.exiting.fill(1);
  for (let t = 0; t < 180; t++) {
    g.s.time++;
    herdTick(g);
    stable(g);
    // Sample both spines as the contact finder does, including the
    // moment the first rider stops and the next one comes up behind.
    for (const l of [-0.9, -0.45, 0, 0.45, 0.9]) for (const r of [-0.9, -0.45, 0, 0.45, 0.9]) {
      const dx = v.x[0] - Math.sin(v.yaw[0]) * l - v.x[1] + Math.sin(v.yaw[1]) * r;
      const dz = v.z[0] - Math.cos(v.yaw[0]) * l - v.z[1] + Math.cos(v.yaw[1]) * r;
      assert.ok(Math.hypot(dx, dz) > 0.45, 'horses at ' + t);
    }
    for (let i = 0; i < 2; i++) {
      assert.ok(fits(g.world, v.x[i], v.y[i], v.z[i], v.yaw[i], true), 'column at ' + t);
    }
  }
  assert.ok(v.x[0] < -3 && v.x[1] < -3, 'both get past the column');
});
