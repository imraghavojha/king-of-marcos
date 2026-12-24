import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { ANIMS } from '../../src/shared/constants.ts';
import { arena, building, config, wall } from './arenas.ts';

const solid = { health: 1e6 };
/** The longest time anybody moves his legs without getting further than 40 cm. */
function treads(g: Game, ticks: number, each: () => void) {
  const b = g.s.army.view,
    from = new Map<number, [number, number, number]>();
  let worst = 0;
  for (let t = 0; t < ticks; t++) {
    each();
    g.tick();
    for (let i = 0; i < b.count; i++) {
      const was = from.get(i),
        walks = g.s.army.hp[i] > 0 && ['walk', 'run'].includes(ANIMS[b.anim[i]]);
      if (!was || !walks || Math.hypot(b.x[i] - was[0], b.z[i] - was[1]) > 0.4) from.set(i, [b.x[i], b.z[i], t]);
      else worst = Math.max(worst, t - was[2]);
    }
  }
  return worst;
}
test('under a player they cannot reach they step back, shout and throw, and nobody walks on the spot', () => {
  const g = new Game(config(3), {
    mission: arena({ setup: [{ spawn: { unit: 'levy', count: 6, at: [0, 0, -9], fixed: true } }] }),
    buildings: [building(wall([0, 3, 0], [3, 0.1, 3], { ...solid, kind: 'floor' }))],
    capacity: 40,
  });
  const p = g.s.players[0];
  let thrown = 0;
  const worst = treads(g, 900, () => {
    Object.assign(p, { position: [0, 3.1, 0], velocity: [0, 0, 0], health: 100 });
    thrown += g.events.filter((e) => e.type === 'projectile').length;
  });
  assert.ok(worst <= 45, `${worst} ticks on the spot`);
  assert.ok(thrown > 0, 'they throw what they have');
});
test('shut in, a man stands and looks instead of running against the wall', () => {
  const g = new Game(config(3), {
    mission: arena({ setup: [{ spawn: { unit: 'manAtArms', at: [0, 0, -12], fixed: true } }] }),
    buildings: [building(wall([0, 1.5, -10.8], [1.4, 1.5, 0.1], solid), wall([0, 1.5, -13.2], [1.4, 1.5, 0.1], solid), wall([1.3, 1.5, -12], [0.1, 1.5, 1.3], solid), wall([-1.3, 1.5, -12], [0.1, 1.5, 1.3], solid))],
    capacity: 10,
  });
  const worst = treads(g, 600, () => { g.s.players[0].health = 100; });
  assert.ok(worst <= 45, `${worst} ticks on the spot`);
});
