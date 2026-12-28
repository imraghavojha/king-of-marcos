import assert from 'node:assert/strict';
import test from 'node:test';
import { BufferAttribute } from 'three/webgpu';
import { trimPart } from '../../src/client/world/buildings/part-index.ts';
import { changePanels } from '../../src/client/stage/heave-panels.ts';

test('moving panels keep their order, glass vertex ids and checkpoint ranges', () => {
  const section = {
    index: Uint32Array.of(0,0,0, 0,4,3, 6,7,8, 0,0,0, 9,10,11, 0,0,0),
    ranges: Uint32Array.of(12,6, 0,3, 3,9, 18,0),
  };
  trimPart(section);
  const { index, ranges } = section;
  assert.deepEqual([...index], [0,4,3, 6,7,8, 9,10,11]);
  assert.deepEqual([...ranges], [6,3, 0,0, 0,6, 9,0]);
  const original = index.slice(), attribute = new BufferAttribute(index, 1);
  changePanels(attribute, ranges, original, [1, 0], true);
  assert.deepEqual([...index], [0,4,3, 6,7,8, 0,0,0]);
  changePanels(attribute, ranges, original, [1, 0], false);
  assert.deepEqual(index, original);
});

test('an empty layer still signals handover and a complete layer keeps its original buffer', () => {
  const empty = { index: new Uint32Array(12), ranges: Uint32Array.of(0,6, 6,6) };
  trimPart(empty);
  assert.deepEqual([...empty.index], [0,0,0]);
  assert.deepEqual([...empty.ranges], [0,0,0,0]);
  const index = Uint32Array.of(1,2,0), full = { index, ranges: Uint32Array.of(0,3) };
  trimPart(full);
  assert.equal(full.index, index);
  assert.deepEqual([...full.ranges], [0,3]);
});
