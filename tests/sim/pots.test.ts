import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { arena, config } from './arenas.ts';
import { GROW } from '../../src/sim/pots.ts';

/** Radius and height of the first smoke, tick by tick, and in between a checkpoint if wanted. */
function sizes(men: number, save = false) {
  const g = new Game(config(3), {
    capacity: 32,
    mission: arena({ weapons: ['carbine'], setup: Array.from({ length: men }, (_, i) => ({ spawn: { unit: 'levy' as const, at: [(i - (men - 1) / 2) * 1.3, 0, -20] as Vec3, fixed: true } })) }),
  });
  const out: [number, number][] = [];
  let first = 0;
  for (let t = 0; t < 1200 && out.length <= GROW + 5; t++) {
    g.s.players[0].health = 100;
    g.s.players[0].reserve = 90;
    g.s.kit[0].frame.pitch = 1.2;
    g.s.kit[0].frame.buttons = t > 5 && t % 40 < 3 ? 1 : 0;
    g.tick();
    first ||= g.s.smoke[0]?.soldier ?? 0;
    const c = g.s.smoke.find((o) => o.soldier === first);
    if (c) out.push([c.radius, c.position[1]]);
    if (out.length === 10) { const s = g.save(); if (save) g.restore(s); }
  }
  return out;
}
for (const men of [5, 20])
  test(`the smoke of ${men} men grows out of the ground`, () => {
    const all = sizes(men);
    assert.ok(all.length > GROW, `${all.length} ticks of smoke`);
    assert.ok(all[0][0] < 1 && all[0][1] < 0.5, `it begins with ${all[0]}`);
    for (let i = 1; i < all.length; i++) assert.ok(all[i][0] >= all[i - 1][0] && all[i][0] - all[i - 1][0] < 0.2, `a jump at tick ${i}`);
    assert.ok(Math.abs(all[GROW + 1][0] - 3.6) < 0.01 && Math.abs(all[GROW + 1][1] - 1) < 0.05, `it ends with ${all[GROW + 1]}`);
  });
test('it goes on growing after a checkpoint', () => assert.deepEqual(sizes(5, true), sizes(5)));
