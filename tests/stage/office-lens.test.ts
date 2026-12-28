import assert from 'node:assert/strict';
import test from 'node:test';
import { out, spot } from '../../content/missions/09-top-down/places.ts';
import { covered } from '../../src/client/core/surface.ts';
import { floors } from '../../src/client/stage/missions/09-floors.ts';
import type { Frame } from '../../src/client/stage/score.ts';

test('the office board stops the lens only on the occupied floor and leaves with its slab', () => {
  const visit = (n: number, cue = '') => floors({
    eye: spot(n, -3, 4, 1.6), has: (id: string) => id === cue, notes: [], s: { players: [] },
  } as unknown as Frame);
  const ray = (n: number, h: number, x = -3, sign = 1) =>
    covered(spot(n, x, (n === 8 ? 10.35 : 4.35) - sign, h), [out.engines[0] * sign, 0, out.engines[1] * sign], 2);
  try {
    for (const n of [2, 8, 9, 10]) {
      visit(n);
      for (const sign of [-1, 1]) assert.ok(ray(n, 1.6, -3, sign) < 1);
      assert.equal(ray(n, 0.6), 2);
      assert.equal(ray(n, 2.3), 2);
      assert.equal(ray(n, 1.6, -1.7), 2);
      assert.equal(ray(n - 1, 1.6), 2);
    }
    visit(8);
    assert.equal(covered(spot(8, -3, 3.35, 1.6), [out.engines[0], 0, out.engines[1]], 2), 2, 'clear view through the former board position');
    visit(8, 'eight/goes');
    assert.equal(ray(8, 1.6), 2);
    visit(9, 'eight/goes');
    assert.equal(ray(9, 1.6), 2);
    visit(9);
    assert.ok(ray(9, 1.6) < 1);
    visit(9, 'kellam/fall/3');
    assert.equal(ray(9, 1.6), 2);
  } finally { visit(11); }
});
