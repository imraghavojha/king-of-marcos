import assert from 'node:assert/strict';
import test from 'node:test';
import { DirectSkeleton } from '../../src/client/characters/players/skeleton.ts';
import { B } from '../../src/client/characters/players/data.ts';

test('motion uses the previous drawn head even though the rig writes before skinning', () => {
  const skeleton = new DirectSkeleton();
  skeleton.computeBoneTexture();
  const current = skeleton.boneMatrices!, offset = B.head * 16 + 12;
  current[offset] = 1;
  skeleton.update();
  const previous = skeleton.previousBoneMatrices = current.slice();
  // Skinning.js saves the matrices before calling the skeleton's update.
  function draw() {
    previous.set(current);
    skeleton.update();
    assert.equal(skeleton.previousBoneMatrices, previous);
  }
  draw();
  assert.equal(previous[offset], 1);
  current[offset] = 2;
  current[offset] = 3; // A second simulation step before this draw.
  draw();
  assert.equal(current[offset], 3);
  assert.equal(previous[offset], 1);
  draw();
  assert.equal(previous[offset], 3);
  current[offset] = -1;
  draw();
  assert.equal(previous[offset], 3);
  assert.equal(current[offset], -1);
  skeleton.dispose();
});
