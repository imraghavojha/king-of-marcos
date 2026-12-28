import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three/webgpu';
import { westStand } from '../../src/client/stage/missions/06-under.ts';

const posts = [278, 284, 289, 295], banks = [281, 287, 292, 298, 330];

test('the west stand leaves headroom and its fittings leave and return with the original panels', () => {
  const { mesh, refresh } = westStand(new T.MeshBasicMaterial());
  const g = mesh.geometry, index = g.getIndex()!, p = g.getAttribute('position'), all = index.array.slice();
  assert.ok(index.count < 7000 * 3);
  refresh(new Set(posts));
  assert.ok(g.drawRange.count > 0 && g.drawRange.count < all.length);
  for (let i = 0; i < g.drawRange.count; i++) assert.ok(p.getY(index.getX(i)) > 2.4);
  refresh(new Set(banks));
  for (let i = 0; i < g.drawRange.count; i++) {
    const j = index.getX(i);
    assert.ok(Math.abs(p.getX(j) + 23.702) < 0.2);
    assert.ok([-12.75, -4.25, 4.25, 12.75].some(z => Math.abs(p.getZ(j) - z) < 0.2));
  }
  refresh(new Set([...posts, ...banks]));
  assert.equal(mesh.visible, false);
  refresh(new Set());
  assert.equal(mesh.visible, true);
  assert.equal(g.drawRange.count, all.length);
  assert.deepEqual(index.array, all);
});
