import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three/webgpu';
import { filterPasses } from '../../src/client/render/draw-lists.ts';

const listPath = 'three/src/renderers/common/RenderList.js';
const { default: RenderList } = await import(listPath);

test('one projection gives the same sorted glass, paired sides, lights and groups on the second target', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1, 0.1, 100);
  camera.coordinateSystem = T.WebGPUCoordinateSystem;
  const renderer = new T.WebGPURenderer({ canvas: { width: 1, height: 1 } as HTMLCanvasElement });
  const pipe = renderer.drawingPipeline, list = new RenderList(renderer.lighting, scene, camera);
  const screen = { opaque: new T.RenderTarget(), over: new T.RenderTarget() };
  const passes = filterPasses(renderer, scene, camera, () => screen);
  const group = new T.Group(), glass = new T.MeshBasicMaterial({ transparent: true, side: T.DoubleSide });
  Object.assign(glass, { transmission: 0.2 });
  group.renderOrder = 3;
  scene.add(group, new T.PointLight());
  const geo = new T.BoxGeometry(), solid = new T.MeshBasicMaterial();
  const mixed = new T.Mesh(geo, [solid, glass, solid, glass, solid, glass]);
  mixed.position.z = -5; group.add(mixed);
  const near = new T.Mesh(geo, glass), far = new T.Mesh(geo, glass);
  near.position.z = -4; far.position.z = -7; scene.add(near, far);
  const project = pipe.project;
  renderer.render = () => {
    const clip = { shadowPass: false };
    pipe.begin(camera, {} as never); pipe.beginRenderList(list);
    pipe.project(scene, camera, 0, list, clip as never); pipe.finishRenderList(list); list.sort();
    for (const t of list.transparent) assert.equal(t.clippingContext, clip);
  };
  const items = () => [list.opaque, list.transparent, list.transparentDoublePass].map(a =>
    a.map((t: {id: number; z: number; groupOrder: number; group: {start: number} | null}) => [t.id, t.z, t.groupOrder, t.group?.start]));
  function run(reuse: boolean, change = false) {
    far.visible = true;
    renderer.opaque = true; renderer.transparent = false; renderer.setRenderTarget(screen.opaque);
    passes.opaque(renderer, scene, camera, reuse);
    const opaque = items()[0];
    if (change) far.visible = false;
    renderer.opaque = false; renderer.transparent = true; renderer.setRenderTarget(screen.over);
    passes.transparent(renderer, scene, camera, change);
    assert.equal(list.lightsArray.length, 1);
    assert.equal(pipe.project, project);
    assert.equal(list.transparent.length, change ? 4 : 5);
    return [opaque, ...items().slice(1)];
  }
  for (const reversed of [false, true]) {
    Object.assign(camera, { _reversedDepth: reversed });
    camera.updateProjectionMatrix(); scene.updateMatrixWorld();
    assert.deepEqual(run(true), run(false));
    assert.deepEqual(run(true, true), run(false, true));
    near.position.z = -8;
  }
  renderer.render = () => { throw new Error('lost'); };
  assert.throws(() => passes.opaque(renderer, scene, camera, true), /lost/);
  assert.equal(pipe.project, project);
  assert.equal(passes.collecting, false);
});
