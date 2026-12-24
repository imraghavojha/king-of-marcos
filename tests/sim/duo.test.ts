import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { duo, STORIES, tell, type Story } from '../../src/sim/duo.ts';
import { gestureOf } from '../../src/sim/gesture.ts';
import { wound } from '../../src/sim/combat.ts';
import { arena, config } from './arenas.ts';

/** Two of a line, 2.3 m apart, who look along -x. */
const stand = () => {
  const g = new Game(config(4), {
    capacity: 10,
    mission: arena({
      setup: [0, 2.3].map((z) => ({ spawn: { unit: 'spearman', at: [0, 0, -40 + z], pose: 'guard', yaw: Math.PI / 2, group: 'line', fixed: true } })),
      start: [0, 0, 30],
    }),
  });
  g.tick();
  return g;
};
const step = (g: Game) => {
  g.tick();
  return duo(g, 'x');
};
function play(what: Story, each: (g: Game, t: number) => void = () => {}) {
  const g = stand(),
    v = g.s.army.view,
    from = [0, 1].map((i) => [v.x[i], v.z[i]]),
    seen = [new Set<string>(), new Set<string>()];
  assert.ok(tell(g, 'x', what, 0, 1, Math.PI / 2));
  let t = 0,
    most = 0;
  for (; step(g) && t < 3000; t++) {
    each(g, t);
    for (const i of [0, 1]) {
      seen[i].add(gestureOf(g, i));
      most = Math.max(most, Math.hypot(v.x[i] - from[i][0], v.z[i] - from[i][1]));
    }
  }
  return { g, t, most, from, seen: seen.map((s) => [...s].filter(Boolean)) };
}

test('every story has an end, nobody goes further than a metre, and both stand where they stood', () => {
  for (const what of STORIES) {
    const { g, t, most, from } = play(what),
      v = g.s.army.view;
    assert.ok(t > 30 * 12 && t < 30 * 50, `${what}: ${t / 30} s`);
    assert.ok(most < 1.02, `${what}: ${most} m`);
    for (const i of [0, 1]) {
      assert.ok(Math.hypot(v.x[i] - from[i][0], v.z[i] - from[i][1]) < 0.2, `${what}: he is back`);
      assert.equal(v.pose[i], 3, `${what}: and stands guard`);
      assert.equal(gestureOf(g, i), '');
    }
  }
});
test('he sleeps, gets a boot against the shin, and only then wakes and has something to say about it', () => {
  let slept = 0,
    kicked = -1,
    woke = -1,
    gap = 0;
  const { seen } = play('kick', (g, t) => {
    if (gestureOf(g, 0) === 'doze') slept++;
    if (kicked < 0 && gestureOf(g, 1) === 'kick') {
      kicked = t;
      const v = g.s.army.view;
      gap = Math.hypot(v.x[0] - v.x[1], v.z[0] - v.z[1]);
    }
    if (woke < 0 && gestureOf(g, 0) === 'back') woke = t;
  });
  assert.ok(slept > 300, `${slept}`);
  assert.ok(Math.abs(woke - kicked - 30) < 3, `the boot lands after a second, he wakes after ${woke - kicked} ticks`);
  assert.ok(gap > 0.8 && gap < 1.12, `${gap} m`);
  assert.deepEqual(seen[0].slice(0, 3), ['doze', 'back', 'argue']);
  assert.ok(seen[1].includes('answer'));
});
test('one of them is hurt: it is over, and nobody holds them', () => {
  const g = stand();
  tell(g, 'x', 'bet', 0, 1, 0);
  for (let t = 0; t < 120; t++) step(g);
  assert.equal(gestureOf(g, 0), 'bet');
  wound(g, 0, 5, [0, 0, 0], 'bullet');
  for (let t = 0; t < 60; t++) step(g);
  assert.equal(duo(g, 'x'), false);
  for (const i of [0, 1]) assert.equal(gestureOf(g, i), '');
});
