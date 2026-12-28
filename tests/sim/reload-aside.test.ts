import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import type { UnitId } from '../../src/shared/types.ts';
import { arena, building, config, wall } from './arenas.ts';

/** One man alone against somebody who stands there. How many shots, how far he goes between them, and how long he can be seen while he winds up. */
function watch(unit: UnitId, seed: number, walls: ReturnType<typeof wall>[] = [], seconds = 60) {
  const g = new Game(config(seed), { capacity: 32, buildings: walls.length ? [building(...walls)] : [],
      mission: arena({ setup: [{ spawn: { unit, at: [0, 0, -18], yaw: Math.PI, fixed: true } }] }) }),
    a = g.s.army, v = a.view, p = g.s.players[0];
  let shots = 0, was = 0, x = 0, z = 0, far = 0, open = 0, busy = 0;
  const steps: number[] = [];
  for (let t = 0; t < seconds * 30; t++) {
    p.health = 100;
    p.position = [0, 0, 0];
    g.tick();
    if (a.wind[0] && !was) {
      if (shots) steps.push(far);
      shots++;
      [x, z, far] = [v.x[0], v.z[0], 0];
    }
    was = a.wind[0];
    far = Math.max(far, Math.hypot(v.x[0] - x, v.z[0] - z));
    if (shots && !was) {
      busy++;
      if (!g.world.covered(0, 1.6, 0, v.x[0], 1.2, v.z[0])) open++;
    }
  }
  return { shots, steps, open: open / Math.max(1, busy) };
}
test('whoever has shot does not wind up where he stood: he steps aside, and shoots again in time', () => {
  for (const unit of ['crossbowman', 'firePot'] as const)
    for (const seed of [1, 2, 3]) {
      const { shots, steps } = watch(unit, seed);
      assert.ok(shots >= 8, `${unit} ${seed}: ${shots} shots in a minute`);
      assert.ok(steps.filter((d) => d > 1.8).length >= steps.length * 0.8, `${unit} ${seed}: ${steps.map((d) => d.toFixed(1))}`);
    }
});
test('with something to hide behind he is out of sight for a good part of it, and comes out for the shot', () => {
  const walls = [-4, 4].map((x) => wall([x, 1.2, -20], [0.9, 1.2, 0.2], { health: 1e9 }));
  const all = [1, 2, 3].map((seed) => watch('crossbowman', seed, walls));
  assert.ok(all.every(({ shots }) => shots >= 7), all.map(({ shots }) => shots).join());
  assert.ok(all.reduce((n, x) => n + x.open, 0) / 3 < 0.7, all.map(({ open }) => open.toFixed(2)).join());
});
