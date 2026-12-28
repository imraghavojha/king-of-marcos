import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from 'three/webgpu';
import { readMeshes } from '../../src/client/world/buildings/mesh-file.ts';
import { skyFacing } from '../../src/client/world/buildings/sky-facing.ts';

test('the distant Arba and Kellam draw retains the ordered front faces for every eye, including the edge of the ball', () => {
  const camera = new T.PerspectiveCamera(), other = new T.PerspectiveCamera(), parent = new T.Group();
  const origin: [number, number, number] = [1800, -17, 702];
  parent.position.fromArray(origin);
  parent.add(camera);
  const anchor = new T.Vector3(-1000, 21, 970);
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), plane = new T.Plane();
  for (const id of ['arba', 'jc-kellam']) {
    const file = readFileSync('assets/built/city/buildings/heroes/' + id + '.mesh');
    const meshes = readMeshes(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer, true);
    for (const { position, index } of [meshes.glass, meshes.far]) {
      camera.position.copy(anchor);
      const old = index.slice();
      const wrap = skyFacing(camera, origin, position, index);
      if (old.length < 512 * 3) {
        assert.deepEqual(old, index);
        assert.equal(wrap, undefined);
        continue;
      }
      assert.ok(wrap);
      const trim = wrap(), count = old.length;
      const faces = (order: Uint32Array, n: number) => {
        const out: number[] = [];
        for (let j = 0; j < n; j += 3) {
          a.fromArray(position, order[j] * 3); b.fromArray(position, order[j + 1] * 3); c.fromArray(position, order[j + 2] * 3);
          if (plane.setFromCoplanarPoints(a, b, c).distanceToPoint(camera.position) > 0) out.push(order[j], order[j + 1], order[j + 2]);
        }
        return out;
      };
      for (let i = 0; i < 18; i++) {
        camera.position.set(Math.cos(i), Math.sin(i), Math.sin(i * 3)).setLength(i === 17 ? 402 : 399.999).add(anchor);
        camera.updateWorldMatrix(true, false);
        const range = { first: 0, count };
        trim(other, range);
        assert.equal(range.count, count);
        trim(camera, range);
        if (i === 17) { assert.equal(range.count, count); continue; }
        assert.ok(range.count < count);
        assert.deepEqual(faces(index, range.count), faces(old, count));
        const tail = { first: range.count, count: count - range.count };
        trim(camera, tail);
        assert.equal(tail.count, 0);
      }
      const sorted = (a: Uint32Array) => Array.from({ length: a.length / 3 }, (_, i) => a.subarray(i * 3, i * 3 + 3).join()).sort();
      assert.deepEqual(sorted(index), sorted(old));
    }
  }
});
