import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Document } from '@gltf-transform/core';
import { Frame } from '../../../src/client/world/buildings/mesh.ts';
import { furnitureFor } from './furniture.ts';
import { sampleHouse } from './sample.ts';
import type { Panel } from '../../../src/shared/city.ts';

const floor = (): Panel => ({
  ...sampleHouse().panels[0],
  kind: 'floor',
  pitch: 0,
  center: [0, -0.2, 0],
  half: [3, 0.2, 3],
});
function part(name: string, coords: number[]) {
  const doc = new Document(),
    node = doc.createNode(name);
  const position = doc.createAccessor().setType('VEC3').setArray(Float32Array.from(coords));
  return node.setMesh(doc.createMesh().addPrimitive(doc.createPrimitive().setAttribute('POSITION', position)));
}
test('a lifted car stays at lift height and rotates with the room', () => {
  const owner = new Document().createNode('floor'),
    p = floor();
  const node = part('car on lift', [-1, 1.2, -2, 1, 2.8, 2, 1, 1.2, 2]).setTranslation([2, 0, 0]);
  furnitureFor(owner, [{ node, inside: true }], p, new Frame([10, 5, 20], Math.PI / 2));
  const box = p.furniture![0];
  assert.ok(Math.abs(box.center[1] - 7) < 0.001);
  assert.equal(box.center[2], 18);
  assert.equal(box.surface, 'metal');
  assert.equal(box.half[2], 2);
});
test('two loose tables in one interior mesh keep the aisle open and ignore small clutter', () => {
  const owner = new Document().createNode('floor'),
    p = floor();
  const top = (x: number, w: number) => [
    x,
    0.75,
    0,
    x + w,
    0.75,
    0,
    x,
    0.75,
    1,
    x + w,
    0.75,
    0,
    x + w,
    0.75,
    1,
    x,
    0.75,
    1,
  ];
  const node = part('interior', [...top(-2, 1), ...top(1, 1), ...top(0, 0.1)]);
  furnitureFor(owner, [{ node, inside: true }], p, new Frame([0, 0, 0]));
  assert.deepEqual(
    p.furniture?.map((f) => f.center[0]),
    [-1.5, 1.5],
  );
  const other = floor();
  node.setExtras({ furniture: 0 });
  furnitureFor(owner, [{ node, inside: true }], other, new Frame([0, 0, 0]));
  assert.equal(other.furniture, undefined);
});
