import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('both rolling siege towers pass through lanes in the four blocks without touching a soldier', async () => {
  const g = new Game({ mission: '16-first-day', seed: 2, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor('16-first-day'))());
  const a = g.s.army, v = a.view, c = g.world.course!;
  const files = Array.from({ length: v.count }, (_, i) => i).filter(i => /^mass[0-3]$/.test(a.groups[a.group[i]]));
  // The four blocks of the breach, with the 36 who fill them up since 1 January.
  assert.equal(files.length, 155);
  for (const i of files) {
    assert.ok(!g.world.blocked(v.x[i], v.y[i] + 0.05, v.z[i], 0.35, 1.8), 'obstruction in file at ' + [v.x[i], v.z[i]]);
  }
  for (const k of [0, 1]) c.state.starts[c.piece('axle' + k)] = 1;
  const hit = new Set<number>();
  for (let t = 1; t <= 820; t++) {
    c.now = t;
    for (const i of files) if (c.overlap(v.x[i], v.y[i], v.z[i], 0.32, 1.7) > 0.01) hit.add(i);
  }
  assert.equal(hit.size, 0);
});
