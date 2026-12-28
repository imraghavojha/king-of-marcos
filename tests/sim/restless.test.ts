import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import type { UnitId } from '../../src/shared/types.ts';
import { arena, config } from './arenas.ts';

/** Six of them in a row against somebody who stands there. The longest that one of them stands in one place without winding or shooting, in seconds, and how near they come. */
function row(unit: UnitId, seed: number) {
  const g = new Game(config(seed), { capacity: 32,
      mission: arena({ setup: [{ spawn: { unit, at: [0, 0, -19], yaw: Math.PI, fixed: true, count: 6 } }] }) }),
    { view: v, wind, delay } = g.s.army, p = g.s.players[0], at = Array.from({ length: v.count }, () => [0, 0, 0]), long: number[] = [];
  let near = 99, shots = 0;
  for (let t = 0; t < 1500; t++) {
    p.health = 100;
    p.position = [0, 0, 0];
    for (const e of g.tick().events) if (e.type === 'rangedWarning') shots++;
    for (let i = 0; i < v.count; i++) {
      near = Math.min(near, Math.hypot(v.x[i], v.z[i]));
      if (wind[i] || delay[i] || Math.hypot(v.x[i] - at[i][0], v.z[i] - at[i][1]) > 0.8) at[i] = [v.x[i], v.z[i], t];
      if (t > 150) long[i] = Math.max(long[i] ?? 0, (t - at[i][2]) / 30);
    }
  }
  return { long: Math.max(...long), near, shots };
}
for (const unit of ['crossbowman', 'pavise'] as const) test(unit + ': whoever is not let shoot does not stand there and wait', () => {
  for (const seed of [1, 2, 3]) {
    const { long, near, shots } = row(unit, seed);
    assert.ok(shots > 8, shots + ' shots');
    // Without the rule it is 49 s for both, and the shields never leave their 19 m.
    if (unit === 'crossbowman') assert.ok(long < 12, `${seed}: ${long} s`);
    else assert.ok(near < 12.5 && near > 8.5, `${seed}: ${near} m`);
  }
});

/** Share of the time that men stand on one spot for more than five seconds without striking. He stands still, `up` metres above them. */
function idle(unit: UnitId, far: number, up: number) {
  let seen = 0, still = 0, shots = 0;
  for (const seed of [1, 2]) {
    const g = new Game(config(seed), { capacity: 32, mission: arena({ setup: [{ spawn: { unit, at: [0, 0, -far], yaw: Math.PI, fixed: true, count: 6 } }] }) }),
      { view: v, wind, press } = g.s.army, p = g.s.players[0], at: number[][] = [];
    for (let t = 0; t < 1200; t++) {
      p.health = 100;
      p.position = [0, up, 0];
      p.velocity = [0, 0, 0];
      for (const e of g.tick().events) if (e.type === 'rangedWarning') shots++;
      for (let i = 0; i < v.count; i++) {
        if (!at[i] || wind[i] || press[i] || Math.hypot(v.x[i] - at[i][0], v.z[i] - at[i][1]) > 0.5) at[i] = [v.x[i], v.z[i], t];
        seen++;
        if (t - at[i][2] >= 150) still++;
      }
    }
  }
  return { share: still / seen, shots };
}
// Before: bows below somebody on a roof 51 %, shields beside him 58 % and below him 74 %, spears in the ring 18 to 23 %.
for (const [unit, far, up, most] of [['crossbowman', 14, 5, 0.05], ['firePot', 14, 5, 0.05], ['pavise', 7, 0, 0.06], ['pavise', 14, 5, 0.06], ['spearman', 14, 0, 0.12]] as const)
  test(`${unit}, ${far} m away${up ? ' and below him' : ''}: nobody stands about`, () => {
    const { share } = idle(unit, far, up);
    assert.ok(share < most, `${Math.round(share * 100)} %`);
  });
