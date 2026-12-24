import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { ANIMS } from '../../src/shared/constants.ts';
import { arena, config } from './arenas.ts';

const name = (g: Game, i: number) => ANIMS[g.s.army.view.anim[i]];
function roof(high: number, watch: boolean) {
  const g = new Game(config(4), { mission: arena({ setup: [{ spawn: { unit: 'spearman', count: 8, at: [0, 0, -16], fixed: true, pose: 'guard', group: 'men' } }] }), capacity: 60 });
  g.tick();
  g.s.army.calm.fill(1);
  if (watch) g.runtime.act({ orders: 'men', lookUp: 3 });
  const seen = new Map<string, number>();
  let together = 0;
  for (let t = 0; t < 600; t++) {
    Object.assign(g.s.players[0], { position: [0, high, 0], velocity: [0, 0, 0], health: 100 });
    g.tick();
    let arms = 0;
    for (let i = 0; i < 8; i++) {
      seen.set(name(g, i), (seen.get(name(g, i)) ?? 0) + 1);
      if (name(g, i) === 'point') arms++;
    }
    together = Math.max(together, arms);
  }
  return { seen, together };
}
test('men who watch the roofs shade their eyes, and one of them points at whoever is up there', () => {
  const empty = roof(0, true).seen,
    up = roof(6, true);
  assert.ok((empty.get('spot') ?? 0) > 300, JSON.stringify([...empty]));
  assert.equal(empty.get('point') ?? 0, 0);
  assert.ok((up.seen.get('point') ?? 0) >= 80, JSON.stringify([...up.seen]));
  assert.equal(up.together, 1, 'one arm is enough');
  // The others look up with him.
  assert.ok((up.seen.get('spot') ?? 0) > (up.seen.get('point') ?? 0));
  assert.equal(roof(6, false).seen.get('spot') ?? 0, 0, 'nobody does it without the order');
});
