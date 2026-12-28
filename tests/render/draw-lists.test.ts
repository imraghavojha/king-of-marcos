import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three/webgpu';
import { depthOnly, filterPasses } from '../../src/client/render/draw-lists.ts';

test('early rejection keeps the ordered opaque, glass and shadow draws for the chosen pass', () => {
  const scene = new T.Scene(), main = new T.PerspectiveCamera(), sun = new T.OrthographicCamera();
  const screen = { opaque: new T.RenderTarget(), over: new T.RenderTarget() };
  let target = screen.opaque, shadow = false;
  const mesh = () => new T.Mesh(undefined, new T.MeshBasicMaterial());
  const solid = mesh(), cutout = mesh(), glass = mesh(), pane = mesh();
  cutout.material.alphaTest = 0.5; cutout.castShadow = true;
  glass.material.transparent = true;
  const behind = mesh(), transmission = mesh();
  Object.assign(pane.material, { transmission: 0.1 });
  Object.assign(behind.material, { backdropNode: { isNode: true } });
  Object.assign(transmission.material, { transmissionNode: { isNode: true } });
  const groups = new T.Mesh(solid.geometry, [solid.material, glass.material]), query = mesh();
  Object.assign(query, { occlusionTest: true });
  const outside = mesh();
  const pipeline = { isCulled: (o: T.Object3D, _camera: T.Camera) => o === outside };
  const renderer = {
    drawingPipeline: pipeline, opaque: true, transparent: false,
    getRenderTarget: () => target, getRenderObjectFunction: () => shadow ? () => {} : null, shadowMap: { type: T.PCFShadowMap },
  } as unknown as T.WebGPURenderer;
  filterPasses(renderer, scene, main, () => screen);
  const all = [solid, cutout, glass, pane, behind, transmission, groups, query, outside];
  const kept = (camera: T.Camera) => all.filter(o => !pipeline.isCulled(o, camera)).map(o => all.indexOf(o));
  assert.deepEqual(kept(main), [0, 1, 6, 7]);
  assert.deepEqual(kept(sun), [0, 1, 2, 3, 4, 5, 6, 7]);
  target = screen.over; renderer.opaque = false; renderer.transparent = true;
  assert.deepEqual(kept(main), [2, 3, 4, 5, 6, 7]);
  target = new T.RenderTarget();
  assert.deepEqual(kept(main), [0, 1, 2, 3, 4, 5, 6, 7]);
  scene.overrideMaterial = Object.assign(new T.MeshBasicMaterial(), { isShadowPassMaterial: true });
  glass.receiveShadow = true; shadow = true;
  assert.deepEqual(kept(sun), [1]);
  renderer.shadowMap.type = T.VSMShadowMap;
  assert.deepEqual(kept(sun), [1, 2]);
  shadow = false;
  assert.deepEqual(kept(sun), [0, 1, 2, 3, 4, 5, 6, 7]);
});

test('only depth passes skip ordering, even after a failed shadow render', () => {
  for (const initial of [false, true]) {
    const renderer = { sortObjects: initial };
    depthOnly(renderer, () => {
      assert.equal(renderer.sortObjects, false);
      depthOnly(renderer, () => assert.equal(renderer.sortObjects, false));
      assert.equal(renderer.sortObjects, false);
    });
    assert.equal(renderer.sortObjects, initial);
    assert.throws(() => depthOnly(renderer, () => { throw Error('interrupted'); }), /interrupted/);
    assert.equal(renderer.sortObjects, initial);
  }
});

test('an empty batch warms once, draws the first new instance, and leaves callbacks and other cameras alone', () => {
  const scene = new T.Scene(), eye = new T.PerspectiveCamera(), sun = new T.OrthographicCamera();
  const pipeline = { isCulled: (_o: T.Object3D, _camera: T.Camera) => false };
  const passes = filterPasses({ drawingPipeline: pipeline, getRenderTarget: () => null } as unknown as T.WebGPURenderer, scene, eye, () => null);
  const batch = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshStandardMaterial(), 3);
  batch.frustumCulled = false;
  batch.count = 0;
  passes.collecting = true;
  assert.equal(pipeline.isCulled(batch, eye), false);
  assert.equal(pipeline.isCulled(batch, eye), true);
  assert.equal(pipeline.isCulled(batch, sun), false);
  batch.count = 1;
  assert.equal(pipeline.isCulled(batch, eye), false);
  batch.count = 0;
  assert.equal(pipeline.isCulled(batch, eye), true);
  batch.onBeforeRender = () => { batch.count = 3; };
  assert.equal(pipeline.isCulled(batch, eye), false);
  batch.onBeforeRender = T.Object3D.prototype.onBeforeRender;
  batch.onAfterRender = () => {};
  assert.equal(pipeline.isCulled(batch, eye), false);
  batch.onAfterRender = T.Object3D.prototype.onAfterRender;
  Object.assign(batch, { occlusionTest: true });
  assert.equal(pipeline.isCulled(batch, eye), false);
  Object.assign(batch, { occlusionTest: false });
  passes.collecting = false;
  assert.equal(pipeline.isCulled(batch, eye), false);
});

test('sun-only casters stay available to the light cameras but skip the perspective picture', () => {
  const scene = new T.Scene(), main = new T.PerspectiveCamera(), sun = new T.OrthographicCamera();
  const pipeline = { isCulled: (_o: T.Object3D, _camera: T.Camera) => false };
  const passes = filterPasses({ drawingPipeline: pipeline, getRenderTarget: () => null } as unknown as T.WebGPURenderer, scene, main, () => null);
  const vehicle = new T.Mesh();
  vehicle.frustumCulled = false;
  vehicle.userData.sunOnly = true;
  passes.collecting = true;
  assert.equal(pipeline.isCulled(vehicle, main), true);
  assert.equal(pipeline.isCulled(vehicle, sun), false);
  passes.collecting = false;
  assert.equal(pipeline.isCulled(vehicle, main), false);
  passes.collecting = true;
  vehicle.userData.sunOnly = false;
  assert.equal(pipeline.isCulled(vehicle, main), false);
});

test('empty rubble warms each pass and reappears on the first break, while lamps ignore sun-only cars', async () => {
  const { indexShadow } = await import('../../src/client/world/buildings/debris-shadow.ts');
  const scene = new T.Scene(), eye = new T.PerspectiveCamera(), sun = new T.OrthographicCamera(), lamp = new T.PerspectiveCamera();
  const pipeline = { isCulled: (_o: T.Object3D, _camera: T.Camera) => false };
  const passes = filterPasses({ drawingPipeline: pipeline, getRenderObjectFunction: () => () => {} } as unknown as T.WebGPURenderer, scene, eye, () => null);
  const rubble = new T.InstancedMesh(new T.BoxGeometry().toNonIndexed(), new T.MeshStandardMaterial(), 3);
  rubble.frustumCulled = false; rubble.count = 0; rubble.castShadow = true;
  indexShadow(rubble);
  const car = new T.Mesh(); car.castShadow = true; car.userData.sunOnly = true;
  scene.overrideMaterial = Object.assign(new T.MeshBasicMaterial(), { isShadowPassMaterial: true });
  assert.equal(pipeline.isCulled(car, lamp), true);
  assert.equal(pipeline.isCulled(car, sun), false);
  assert.equal(pipeline.isCulled(rubble, sun), false);
  assert.equal(pipeline.isCulled(rubble, lamp), true);
  passes.collecting = true; scene.overrideMaterial = null;
  assert.equal(pipeline.isCulled(rubble, eye), false);
  assert.equal(pipeline.isCulled(rubble, eye), true);
  rubble.count = 1;
  assert.equal(pipeline.isCulled(rubble, eye), false);
  passes.collecting = false;
  scene.overrideMaterial = Object.assign(new T.MeshBasicMaterial(), { isShadowPassMaterial: true });
  assert.equal(pipeline.isCulled(rubble, lamp), false);
  assert.equal(pipeline.isCulled(rubble, sun), false);
  rubble.count = 0;
  assert.equal(pipeline.isCulled(rubble, lamp), true);
});
