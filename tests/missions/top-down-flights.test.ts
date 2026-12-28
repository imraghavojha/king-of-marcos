import assert from 'node:assert/strict';
import test from 'node:test';
import { stairs } from '../../content/missions/09-top-down/people.ts';
import { levels, spot } from '../../content/missions/09-top-down/places.ts';
import { built, tower } from './tower.ts';

test('both escape stairs clear the barricades and the doorway at the far landing', built, async () => {
  const { g, put, step } = await tower();
  g.s.counters['lean/skip'] = g.s.time;
  put(g.s.players[0], spot(5, 7, 2));
  step();
  const a = g.s.army, v = a.view, group = a.groups.indexOf('life/copier/0');
  assert.ok(group >= 0);
  const i = a.group.indexOf(group);
  assert.ok(i >= 0 && i < v.count);
  for (const level of [4, 5, 10]) for (const side of [0, 1]) {
    const key = 'flight/' + level + '/' + side, up = level === 4;
    [v.x[i], v.y[i], v.z[i]] = spot(level, side ? 2 : -6, 2);
    for (let k = 0; k < 210 && !(g.s.counters[key] >= 6); k++) {
      const y = v.y[i];
      stairs(g.runtime, i, key, side, up);
      assert.ok(Math.abs(y - v.y[i]) < 0.1, key + ' missed a step');
      assert.ok(!g.world.blocked(v.x[i], v.y[i] + 0.03, v.z[i], 0.27, 1.65), key + ' hit something on step ' + k);
    }
    assert.equal(g.s.counters[key], 6);
    assert.ok(Math.abs(v.y[i] - levels[up ? level : level - 2]) < 0.02);
  }
});
