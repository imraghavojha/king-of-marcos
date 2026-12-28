import assert from 'node:assert/strict';
import test from 'node:test';
import { DrawList } from '../../src/client/characters/army/crowd.ts';

test('a changed tail keeps the absolute index offsets of the visible soldiers', () => {
  const list = new DrawList(256, 16, false), resident = new Uint32Array(list.capacity);
  const draw = (slots: number[], start: number, level = 1) => {
    list.clear();
    for (const slot of slots) assert.ok(list.add(slot, level, 3 * (slot % 4 + 1)));
    assert.equal(list.dirty, start < slots.length);
    const expected = new Uint32Array(list.written);
    for (let i = 0; i < slots.length; i++) {
      const tag = slots[i] | (level << 13), first = list.entries[i * 2 + 1], end = first + 3 * (slots[i] % 4 + 1);
      expected.fill(tag, first, end);
      if (i >= list.firstChange) resident.fill(list.entries[i * 2], first, end);
    }
    if (list.dirty) { assert.equal(list.firstChange, start); list.uploaded(); }
    assert.deepEqual(resident.slice(0, list.written), expected);
  };
  draw([1, 2, 3, 4], 0);
  draw([1, 2, 3], 3);
  draw([1, 2, 3, 4], 4);
  draw([1, 2, 4], 2);
  draw([1, 2, 4, 5], 3);
  draw([1, 2, 4, 5 | 4096], 3);
  draw([1, 2], 0, 2);
  list.dirty = true; // A weapon or wound changed the kit while the list was empty.
  draw([], 0);
  draw([1, 2], 0, 2);
});
