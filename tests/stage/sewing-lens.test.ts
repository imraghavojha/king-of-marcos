import assert from 'node:assert/strict';
import test from 'node:test';
import { out, spot } from '../../content/missions/09-top-down/places.ts';
import { covered } from '../../src/client/core/surface.ts';
import { floors } from '../../src/client/stage/missions/09-floors.ts';
import type { Frame } from '../../src/client/stage/score.ts';

test('the lens stays on the player side of the sewing desk, including the corner by the window', () => {
  const visit = (n: number, fallen = false) => floors({
    eye: spot(n, -10, 8, 1.6), has: (id: string) => fallen && id === 'kellam/fall/6', notes: [], s: { players: [] },
  } as unknown as Frame);
  const ray = (x: number, v: number, h = 1.45, d = out.engines) =>
    covered(spot(5, x, v, h), [d[0], 0, d[1]], 2);
  try {
    visit(5);
    for (let i = 0; i < 4; i++) {
      const x = -10.25 + 4.83 * i;
      assert.ok(ray(x, 8.35) < 1);
      assert.ok(ray(x, 8.7, 1.45, out.hill) < 1);
      assert.equal(ray(x - 1.3, 8.35), 2);
      assert.equal(ray(x, 8.35, 1.8), 2);
    }
    visit(5, true);
    assert.equal(ray(-10.25, 8.35), 2);
    visit(4);
    assert.equal(ray(-10.25, 8.35), 2);
  } finally { visit(11); }
});
