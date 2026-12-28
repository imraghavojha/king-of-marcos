import assert from 'node:assert/strict';
import test from 'node:test';
import { lookOf } from '../../src/shared/look.ts';
import { dressUp, PartFlag } from '../../src/client/characters/army/outfit.ts';
import { backup } from '../../src/client/characters/army/standin.ts';
import { clothFloor, Incline, RESTING } from '../../src/client/characters/army/incline.ts';

test('only the long scapular carries the settling flag, and only the resting pose has a floor', () => {
  const data = backup();
  for (const [id, name] of ['over_scapular', 'over_tabard', 'body_mail'].entries()) {
    data.part.set(name, { id, name, vertexBase: 0, vertexCount: 3, morphBase: -1, min: [0, 0, 0], max: [1, 1, 1], lods: [[0, 3], [0, 3], [0, 3], [0, 3]] });
  }
  for (const over of ['scapular', 'tabard'] as const) {
    const { dress, parts } = dressUp(data, { ...lookOf('lantern', 7), body: 'mail', over });
    assert.equal(dress[43] & RESTING, 0);
    const bed = new Incline(); bed.read({ floor: () => -34.18 }, 852.2, -34.18, -540.1);
    assert.ok(clothFloor(dress, parts.length, bed));
    assert.ok(dress[43] & RESTING);
    assert.deepEqual(parts.filter((_, i) => dress[i] & PartFlag.scapular).map(p => p.name), over === 'scapular' ? ['over_scapular'] : []);
    assert.ok(clothFloor(dress, parts.length));
    assert.equal(dress[43] & RESTING, 0);
  }
});
