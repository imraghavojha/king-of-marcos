// A row that sets off, or turns back, through its own men. Seen in nearly every mission: the leader walked through the man who stood before him.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { enlist, watch } from '../../src/sim/population.ts';
import { arena, config } from './arenas.ts';

for (const aside of [0, 0.15, -0.15])
  test(`the first of a row goes round the men who stand on his way, ${aside} m beside it`, () => {
    const g = new Game(config(), { mission: arena({ start: [0, 0, 40], areas: { street: { center: [0, 0, 0], radius: 60 } }, acts: [{ id: 'out', region: ['street'], beacon: null, done: () => false }] }), capacity: 60 }), v = g.s.army.view, first = v.count, n = 4;
    for (let i = 0; i < n; i++) g.runtime.act({ spawn: { unit: 'levy', group: 'out/street', at: [i ? aside : 0, 0, 2 - 1.1 * i], pose: 'patrol', fixed: true } });
    assert.equal(v.count, first + n);
    enlist(g, first, 0, { count: n, going: 'walk', way: [0, 0, 2, 0, 0, -14] });
    let near = 9, where = '', far = 0;
    for (let t = 1; t <= 420; t++) {
      g.s.time = t;
      const was = [...v.x.slice(first, first + n)], had = [...v.z.slice(first, first + n)];
      watch(g);
      for (let i = first; i < first + n; i++) {
        far = Math.max(far, Math.hypot(v.x[i] - was[i - first], v.z[i] - had[i - first]));
        for (let j = first; j < i; j++) { const d = Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]); if (d < near) { near = d; where = `${i - first} and ${j - first} in tick ${t}`; } }
      }
    }
    assert.ok(near > 0.45, `${near.toFixed(2)} m from middle to middle, ${where}`);
    assert.ok(v.z[first] < -8, `he gets on: ${v.z[first].toFixed(1)}`);
    assert.ok(far < 0.14, `nobody leaps: ${far.toFixed(2)} m in one tick`);
  });
