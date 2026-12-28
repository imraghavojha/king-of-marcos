import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { ANIMS } from '../../src/shared/constants.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { arena, config } from './arenas.ts';

// The post at the dam and the one on the causeway, with four who come there out of a fight and go on shooting.
test('a post with crossbows: time to see it, somebody points first, and never a whole man at once', () => {
  let shots = 0;
  for (const seed of [1, 2, 3]) {
    const g = new Game(config(seed, 4), { capacity: 32, mission: arena({ setup: [{ spawn: { unit: 'crossbowman', at: [0, 0, -24], yaw: Math.PI, fixed: true, count: 8, group: 'post' } }, { band: 'post', plan: 'nest' }] }) }),
      places: Vec3[] = [[-6, 0, 0], [-2, 0, 1], [2, 0, 0], [6, 0, 1]], a = g.s.army, v = a.view;
    let first = Infinity, pointed = 0, most = 0;
    for (let t = 0; t < 900; t++) {
      g.s.players.forEach((p, k) => { p.health = 100; p.position = [...places[k]]; p.velocity = [0, 0, 0]; });
      if (t % 20 === 0) g.s.kit[(t / 300) | 0].fireTick = g.s.time;
      for (const e of g.tick().events) if (e.type === 'rangedWarning') { first = Math.min(first, t); shots++; }
      let winds = 0;
      for (let i = 0; i < v.count; i++) { if (a.wind[i]) winds++; if (ANIMS[v.anim[i]] === 'point' && t < first) pointed++; }
      most = Math.max(most, winds);
    }
    // Before: the first call after 9 ticks, and nobody pointed.
    assert.ok(first >= 140, `the first call after ${first} ticks`);
    assert.ok(pointed > 10, `${pointed} ticks`);
    assert.ok(most <= 2, `${most} at once`);
  }
  assert.ok(shots > 8, `${shots} calls`);
});
