import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three/webgpu';
import { looseShadow } from '../../src/client/stage/loose-shadow.ts';
import { Layer } from '../../src/client/render/shadows.ts';

test('sliding furniture keeps the same triangles and winding in one shadow draw, including rewind', () => {
  const group = new T.Group(), a = new T.Mesh(new T.BoxGeometry()), b = new T.Mesh(new T.BoxGeometry(3, 2, 1));
  group.add(a, b);
  a.castShadow = b.castShadow = true;
  const update = looseShadow([a, b], group);
  const shade = group.children[2] as T.Mesh;
  assert.ok(!a.castShadow && !b.castShadow && shade.castShadow && shade.layers.mask === 1 << Layer.shadowOnly);
  for (const [i, visible] of [[1, true], [2, false], [3, true]] as const) {
    a.visible = visible;
    a.matrix.makeRotationX(0.4).setPosition(i, 7, 0);
    b.matrix.makeRotationY(0.84).setPosition(11, i, 3);
    update();
    const g = shade.geometry;
    let at = 0;
    for (const m of [a, b]) for (let j = 0; j < m.geometry.index!.count; j++) {
      const p = new T.Vector3().fromBufferAttribute(g.attributes.position, g.index!.getX(at++));
      const expected = new T.Vector3().fromBufferAttribute(m.geometry.attributes.position, m.geometry.index!.getX(j)).applyMatrix4(m.matrix);
      if (m.visible) {
        assert.ok(p.distanceTo(expected) < 1e-5);
        assert.ok(g.boundingSphere!.containsPoint(expected));
      } else assert.equal(p.length(), 0);
    }
    assert.equal(at, g.index!.count);
  }
  a.visible = b.visible = false;
  update();
  assert.equal(shade.visible, false);
});
