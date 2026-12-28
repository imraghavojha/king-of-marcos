import assert from 'node:assert/strict';
import test from 'node:test';
import { inTower, spot } from '../../content/missions/09-top-down/places.ts';
import { floors } from '../../src/client/stage/missions/09-floors.ts';
import { shift, type Frame } from '../../src/client/stage/score.ts';
import type { Vec3 } from '../../src/shared/types.ts';

test('one drape per sewing corridor wall, with every office door clear', () => {
  const drapes: number[] = [];
  floors({
    t: 0, has: () => false, notes: [], s: { players: [{ position: spot(5, 0, 0, 1) }] },
    at: shift, light() {},
    put(key: string, model: string, at: Vec3, pose: { size: number }) {
      const [x, y] = inTower(at[0], at[2]);
      if (Math.abs(y - 5.6) > 0.25) return;
      assert.equal(model, 'curtain', key);
      const half = 7.1 * pose.size;
      assert.ok(x + half < 6.66);
      for (let i = 0; i < 4; i++) assert.ok(Math.abs(x - (-10.245 + i * 4.83)) > half + 0.78);
      drapes.push(Math.round(x * 100));
    },
  } as unknown as Frame);
  assert.deepEqual(drapes, [-783, -300, 183, 584]);
});
