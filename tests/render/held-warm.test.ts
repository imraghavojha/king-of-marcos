import assert from 'node:assert/strict';
import test from 'node:test';
import { heldMesh } from '../../src/client/characters/players/held.ts';

test('a pickup uses the prepared buffers and shader with a separate transform for each hand', () => {
  for (const what of ['brick', 'bottle', 'phone'] as const) {
    const ready = heldMesh(what), held = heldMesh(what);
    assert.notEqual(ready, held);
    assert.equal(held.geometry, ready.geometry);
    assert.equal(held.material, ready.material);
    assert.ok(held.castShadow && held.receiveShadow);
    assert.ok(held.geometry.attributes.position.count > 0);
  }
  assert.notEqual(heldMesh('brick').material, heldMesh('bottle').material);
});
