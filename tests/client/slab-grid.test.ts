import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Slab } from '../../src/client/world/buildings/chunks.ts';
import { nearbySlabs } from '../../src/client/world/buildings/slab-grid.ts';

test('ground slab lookup keeps rotated edges, overlapping storeys and negative cell seams', () => {
  const slabs: Slab[] = Array.from({ length: 80 }, (_, i) => ({
    x: (i % 8 - 4) * 6, z: (Math.floor(i / 8) - 5) * 6, w: i % 5 + 1, d: 1 + i % 4, top: i % 7,
    cos: Math.cos(i * 0.39), sin: Math.sin(i * 0.39),
  }));
  const check = (x: number, z: number) => {
    const covers = (s: Slab) => Math.abs((x - s.x) * s.cos - (z - s.z) * s.sin) <= s.w && Math.abs((x - s.x) * s.sin + (z - s.z) * s.cos) <= s.d;
    assert.deepEqual(nearbySlabs(slabs, x, z).filter(covers), slabs.filter(covers));
  };
  for (const s of slabs) {
    check(s.x, s.z);
    for (const u of [-s.w, s.w]) for (const v of [-s.d, s.d]) {
      check(s.x + u * s.cos + v * s.sin, s.z - u * s.sin + v * s.cos);
    }
  }
  for (let x = -42; x < 42; x += 0.5) for (let z = -36; z < 36; z += 1.5) check(x, z);
  assert.deepEqual(nearbySlabs(slabs, 110, -110), []);
  const few = slabs.slice(0, 3);
  assert.equal(nearbySlabs(few, 0, 0), few);
});
