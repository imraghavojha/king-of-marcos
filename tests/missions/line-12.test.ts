import assert from 'node:assert/strict';
import test from 'node:test';
import quiet from '../../content/missions/12-quiet-floor/index.ts';
import { Game } from '../../src/sim/index.ts';
import { anim } from '../../src/sim/state.ts';
import { glance, leaveGlances, takeGlances } from '../../src/sim/glance.ts';
import { arena, config } from '../sim/arenas.ts';

test('a crash beside the guide does not stop him in the path of the novice holding on behind', () => {
  const g = new Game(config(4), { mission: arena({ start: [0, 0, -15], unmoved: quiet.unmoved }) });
  const a = g.s.army, v = a.view;
  for (const group of ['blind', 'novice/0']) {
    g.runtime.act({ spawn: { unit: 'surgeon', at: [0, 0, 5 + 1.05 * v.count], group, fixed: true, pose: 'guard' } });
  }
  assert.equal(v.count, 2);
  a.steady.fill(4e9);
  for (let t = 0; t < 60; t++) {
    g.s.time++;
    leaveGlances(g);
    for (let i = 0; i < 2; i++) {
      v.anim[i] = anim.walk;
      v.z[i] = 5 + 1.05 * i - t * 2.5 / 30;
    }
    if (!t) glance(g, [0, 0, 0], 5.5);
    takeGlances(g);
    assert.ok(v.z[1] - v.z[0] > 0.7, 'lost the gap at step ' + t);
  }
});
