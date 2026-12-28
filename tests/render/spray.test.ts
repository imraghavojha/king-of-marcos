import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sprite } from '../../src/client/stage/sprites.ts';

test('backlit spray stays distinct from silt on High and Low, with only one exposure', () => {
  const water = sprite('spume'), dust = sprite('silt');
  assert.equal(water.material.lights, false, 'particleLight has already applied exposure');
  assert.ok(water.material.colorNode && water.material.opacityNode);
  assert.ok(!water.material.depthWrite && water.material.transparent);
  // The two share Low's steam program. Only drops use the second set of coordinates.
  const u = water.geometry.getAttribute('uv'), soil = dust.geometry.getAttribute('uv');
  for (let i = 0; i < u.count; i++) {
    assert.equal(u.getX(i), soil.getX(i) + 2);
    assert.equal(u.getY(i), soil.getY(i));
  }
  assert.equal(sprite('spume').material, water.material);
});

test('the bow rises ahead of a shared ribbon of about one and a half seconds of bubbles', async () => {
  const { poolWake } = await import('../../src/client/stage/sprites.ts');
  const wake = poolWake(), next = poolWake();
  assert.notEqual(wake, next);
  assert.equal(wake.geometry, next.geometry);
  assert.equal(wake.material, next.material);
  wake.geometry.computeBoundingBox();
  const { min, max } = wake.geometry.boundingBox!;
  assert.ok(min.z <= 0 && max.z / 8.6 > 1.4 && max.z / 8.6 < 1.8);
  assert.ok(min.x < -1 && max.x > 1);
});
