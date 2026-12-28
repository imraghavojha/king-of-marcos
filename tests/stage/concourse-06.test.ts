import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three/webgpu';
import { concourse, westTracks } from '../../src/client/stage/missions/06-concourse.ts';
import { Decals, DECAL_PARTS } from '../../src/client/render/decals.ts';

test('the west gates and the turn at the cart remain clear, the loose bedding stays ankle low', () => {
  const { mesh, refresh } = concourse(new T.MeshBasicMaterial(), () => {});
  const g = mesh.geometry, index = g.getIndex()!, p = g.getAttribute('position');
  refresh(new Set([481, 482, 92, 86, 95, 91, 89, 85, 280, 291, 297]));
  assert.ok(g.drawRange.count > 0 && g.drawRange.count < index.count);
  for (let i = 0; i < g.drawRange.count; i++) {
    const j = index.getX(i), x = p.getX(j), y = p.getY(j), z = p.getZ(j);
    assert.ok(y >= 0 && y < 0.16);
    assert.ok(x > -31 && x < -19.34);
    assert.ok(x > -29.5 || (Math.abs(z + 1.21) > 2.31 && Math.abs(z - 25.6) > 1.8));
  }
  const marks = new Decals();
  westTracks(marks, 5);
  assert.ok(marks.count > 0);
  marks.removeOwner(5 * 65536 + 184);
  for (let i = 0; i < marks.count; i++) assert.equal(marks.data[i * DECAL_PARTS + 3], 0);
});
