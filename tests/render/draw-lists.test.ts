import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three/webgpu';
import { filterPasses } from '../../src/client/render/draw-lists.ts';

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
