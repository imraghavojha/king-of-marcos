import assert from 'node:assert/strict';
import test from 'node:test';
import { entrance } from '../../content/missions/13-bus-loop/index.ts';
import { groups } from '../../content/missions/13-bus-loop/places.ts';
import type { Vec3 } from '../../src/shared/types.ts';

for (const id of ['jackson', 'ballroom'] as const) test(id + ' approaches keep leading forward through each turn', () => {
  const { way } = groups[id];
  let last = way.length;
  for (let i = way.length - 1; i >= 1; i--) {
    for (let step = 0; step < 10; step++) {
      const point = way[i].map((n,k) => n + (way[i-1][k] - n) * step / 10) as Vec3;
      const next = way.indexOf(entrance(id, point));
      assert.ok(next < i && next <= last, 'turned back toward ' + next + ' after ' + last);
      last = next;
    }
  }
  assert.equal(last, 0);
});
