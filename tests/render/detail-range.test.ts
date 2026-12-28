import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import { detailRange } from '../../src/client/world/buildings/detail-range.ts';

test('every visible triangle survives a tile change, a near fade and simultaneous view clipping', () => {
  const lens = new T.PerspectiveCamera(), lamp = new T.PerspectiveCamera();
  const state = new Uint8Array(128);
  for (const level of [0, 1, 2, 3]) {
    const slots: number[] = [], index: number[] = [];
    for (let i = 0; i < 22; i++) {
      for (let j = 0; j < (i % 5 + 1) * 3; j++) {
        index.push(slots.length / 2);
        slots.push(i, level);
      }
    }
    const trim = detailRange(lens, state, Uint16Array.from(slots), Uint32Array.from(index));
    if (level === 0 || level === 3) { assert.equal(trim, undefined); continue; }
    assert.ok(trim);
    let saved = 0;
    const values = [0, 1, 2, 127, 253, 254, 255, 255];
    for (let k = 0; k < 1000; k++) {
      for (let i = 0; i < 22; i++) {
        state[i * 4] = values[(k + 3 * i) % 8];
        state[i * 4 + 1] = values[(Math.floor(k / 8) + i) % 8];
      }
      const first = k % (index.length / 3) * 3;
      const end = first + (1 + (k * 73) % ((index.length - first) / 3)) * 3;
      const range = { first, count: end - first };
      trim(lamp, range);
      assert.deepEqual(range, { first, count: end - first });
      trim(lens, range);
      if (range.count) assert.ok(range.first >= first && range.first + range.count <= end);
      for (let j = first; j < end; j += 3) {
        if (j >= range.first && j < range.first + range.count) continue;
        const at = slots[index[j] * 2] * 4;
        const shown = level === 1 ? Math.min(255 - state[at], state[at + 1]) : 255 - state[at + 1];
        assert.equal(shown, 0);
        saved++;
      }
    }
    assert.ok(saved > 100);
  }
});
