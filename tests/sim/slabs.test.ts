import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { CourseDef } from '../../src/shared/course.ts';
import type { SimEvent, UnitId, Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, building, config, wall } from './arenas.ts';

/** Something far away. A world with nothing in it counts as flat ground at height 0, and no mission has one. */
const buildings = [building(wall([80, 1, 80]))];

/** Two floors in the air with seven metres of nothing between them. The far one tips away to the side. */
const two = (turn: number): CourseDef => ({
  pit: -60,
  pieces: [
    { id: 'mine', at: [0, 20, 0], blocks: [{ at: [0, -0.2, 0], half: [5, 0.2, 5] }], keys: [{ t: 0.1, turn: [0, 0, 0.001] }] },
    { id: 'theirs', at: [0, 20, -17], blocks: [{ at: [0, -0.2, 0], half: [9, 0.2, 5] }], keys: [{ t: 0.1, turn: [0, 0, 0.001] }, { t: 2.5, turn: [0, 0, turn] }] },
  ],
});
function play(units: UnitId[], turn: number, ticks: number) {
  const g = new Game(config(5), {
      capacity: 32,
      buildings,
      mission: arena({ start: [0, 20, 3], course: two(turn), setup: units.map((unit, i) => ({ spawn: { unit, at: [((i % 5) - 2) * 1.5, 20, -16 - Math.floor(i / 5) * 1.5] as Vec3, fixed: true } })) }),
    }),
    a = g.s.army,
    v = a.view,
    log: SimEvent[] = [];
  g.runtime.act({ piece: 'mine', do: 'start' });
  g.runtime.act({ piece: 'theirs', do: 'start' });
  let clung = 0,
    left = 0;
  for (let t = 0; t < ticks; t++) {
    g.s.players[0].health = 100;
    log.push(...structuredClone(g.tick().events));
    for (let i = 0; i < v.count; i++) {
      if (!(a.hp[i] > 0)) continue;
      if (a.cling[i]) clung++;
      if (v.z[i] > -11.9 && v.y[i] > 15) left++;
    }
  }
  return { g, log, clung, left };
}
test('men across the gap throw what they have, with a warning, and nobody walks into the air', () => {
  const { g, log, left } = play(['levy', 'spearman', 'manAtArms', 'levy', 'spearman', 'levy'], 0.01, 600);
  const thrown = log.filter((e) => e.type === 'projectile').length,
    warned = log.filter((e) => e.type === 'rangedWarning').length;
  assert.ok(thrown >= 5, `${thrown} thrown`);
  assert.ok(warned >= thrown);
  assert.ok(log.some((e) => e.type === 'playerHurt'), 'somebody who stands still is hit');
  assert.equal(left, 0);
  assert.equal(g.s.army.hp.slice(0, 6).filter((h) => h > 0).length, 6, 'nobody fell');
});
test('on a floor that tips some slide off, and those who hold on go on shooting', () => {
  // 20 degrees: enough to slide, not too steep to hold on.
  const { g, log, clung } = play(Array.from({ length: 15 }, (_, i) => (i % 3 ? 'levy' : 'crossbowman') as UnitId), 0.35, 420);
  assert.ok(clung > 200, `${clung} ticks held on`);
  assert.ok(g.s.counters['heave/slid'] > 3);
  const late = log.filter((e) => e.type === 'projectile').length;
  assert.ok(late >= 2, `${late} shots`);
  assert.ok(log.some((e) => e.type === 'soldierDeath' && e.cause === 'fall'));
});
test('one who holds on grabs a player who slides past', () => {
  // Narrow: below 23 degrees the player only shuffles down, above 24 nobody can hold on.
  const g = new Game(config(5), {
      capacity: 4,
      buildings,
      mission: arena({
        start: [0, 20, 4],
        course: { pit: -60, pieces: [{ id: 'floor', at: [0, 20, 0], blocks: [{ at: [0, -0.2, 0], half: [5, 0.2, 14] }], keys: [{ t: 0.2, turn: [0, -0.415, 0] }] }] },
        setup: [0, 1, 2].map((i) => ({ spawn: { unit: 'levy' as const, at: [(i - 1) * 0.9, 20, -4] as Vec3, fixed: true } })),
      }),
    }),
    a = g.s.army;
  // All three have a good hold.
  for (let i = 0; i < 3; i++) a.view.look[i] = 3 * i + 3;
  g.runtime.act({ piece: 'floor', do: 'start' });
  let grabbed = false;
  for (let t = 0; t < 200; t++) {
    g.s.players[0].health = 100;
    // Until it tips they spread out to come at him from the sides. This is about those who are in his way when it does.
    if (t < 14) for (let i = 0; i < 3; i++) a.view.x[i] = (i - 1) * 0.9;
    g.tick();
    if (g.s.counters['slabs/grabbed']) grabbed = true;
  }
  assert.ok(grabbed, JSON.stringify(g.s.counters));
});
