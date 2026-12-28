import assert from 'node:assert/strict';
import test from 'node:test';
import { spot } from '../../content/missions/09-top-down/places.ts';
import { business } from '../../src/client/stage/business.ts';
import { Part } from '../../src/client/stage/kit.ts';
import data from '../../src/client/stage/missions/09-floors.json' with { type: 'json' };
import { floors, openings } from '../../src/client/stage/missions/09-floors.ts';
import type { Frame } from '../../src/client/stage/score.ts';

test('each red window cloth clears the sill and stays within its own 2.45 m bay', () => {
  const p = new Part();
  business.windowCloth(p);
  const g = p.bake(), xyz = g.attributes.position;
  const bays = data[5].windows, covered = new Set<number>();
  openings([]);
  floors({
    t: 0, has: () => false, notes: [], s: { players: [{ position: spot(5, 0, 0, 1) }] },
    at: (v: number[]) => v, light() {},
    put(key: string, model: string, at: number[], pose: { size: number; yaw: number }) {
      if (!key.startsWith('cover5/')) return;
      assert.equal(model, 'windowCloth');
      const i = Number(key.split('/')[1]), [x, , z, yaw] = bays[i];
      covered.add(i);
      const s = Math.sin(yaw), c = Math.cos(yaw);
      assert.equal(pose.yaw, yaw);
      assert.ok((143 - x) * s + (61 - z) * c > 0);
      const depth = (at[0] - x) * s + (at[2] - z) * c, along = (at[0] - x) * c - (at[2] - z) * s;
      for (let j = 0; j < xyz.count; j++) {
        assert.ok(depth + pose.size * xyz.getZ(j) > 0.31);
        assert.ok(Math.abs(along + pose.size * xyz.getX(j)) < 1.22);
      }
    },
  } as unknown as Frame);
  assert.equal(covered.size, bays.length);
  g.dispose();
});
