import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import { Parade } from '../../src/client/render/warm.ts';
import { thin, withFades } from '../../src/client/stage/aside.ts';
import { sprite } from '../../src/client/stage/sprites.ts';
import { prepareWell } from '../../src/client/vehicles/material.ts';

test('a big act draws the same transparent spray and flame fades used in front of the lens', () => {
  const scene = new T.Scene(), parade = new Parade(scene);
  const effects = (['silt', 'spume', 'torchFire'] as const).map(sprite);
  const prop = new T.Mesh(new T.BoxGeometry(), new T.MeshStandardNodeMaterial());
  prop.castShadow = prop.receiveShadow = true;
  for (const o of withFades([prop], effects, true)) parade.scan(o);
  assert.ok(parade.enter());
  const shown = scene.getObjectByName('Parade')!.children as T.Mesh[];
  for (const m of [prop, ...effects]) {
    for (const material of [m.material, thin(m.material)]) {
      const matches = shown.filter(o => o.material === material && o.geometry === m.geometry);
      assert.equal(matches.length, 1, 'each live material and vertex layout is warmed once');
      const [twin] = matches;
      assert.equal(twin.castShadow, m.castShadow);
      assert.equal(twin.receiveShadow, m.receiveShadow);
      assert.equal(twin.layers.mask, m.layers.mask);
      assert.equal(twin.matrixWorld.elements[0], 0);
    }
  }
  parade.leave();
  assert.equal(scene.children.length, 0);
  assert.equal(withFades([prop], effects, false).length, 5);
});

test('both glass boat missions announce their transparent floor before the boat arrives', () => {
  for (const id of ['05-still-water', '07-high-water']) {
    const mesh = prepareWell(id);
    assert.ok(mesh);
    assert.equal(mesh.name, 'Glass floor');
    assert.equal(mesh.renderOrder, -2);
    assert.ok(mesh.material instanceof T.MeshStandardNodeMaterial && mesh.material.transparent && mesh.material.depthWrite);
    assert.equal(mesh.geometry.attributes.position.count, 4);
    assert.equal(mesh.parent, null);
  }
  assert.equal(prepareWell('16-first-day'), undefined);
  assert.equal(prepareWell(), undefined);
});
