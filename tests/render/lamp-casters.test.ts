import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import { Layer } from '../../src/client/render/shadows.ts';
import { LampShadows } from '../../src/client/render/lamp-shadows.ts';
import type { Gpu } from '../../src/client/render/gpu.ts';
import type { Quality } from '../../src/client/render/quality.ts';
import type { LocalLight } from '../../src/client/render/lights.ts';

test('reuse quiet lamps, redraw entrants and erase departures before caching', () => {
  const scene = new T.Scene(), group = new T.Group();
  const player = new T.Mesh(new T.BoxGeometry(1, 2, 1), new T.MeshBasicMaterial());
  group.add(player); scene.add(group); player.castShadow = true;
  player.layers.set(Layer.shadowOnly);
  player.onBeforeRender = () => {}; // A procedural caster is always live.
  const wall = new T.Mesh(player.geometry, player.material);
  wall.layers.set(Layer.fixed); wall.castShadow = true; wall.position.z = -4; scene.add(wall);
  let copies = 0, draws = 0;
  const renderer = { autoClear: true, coordinateSystem: T.WebGPUCoordinateSystem, reversedDepthBuffer: true,
    getRenderObjectFunction() { return null; }, setRenderObjectFunction() {}, setRenderTarget() {},
    copyTextureToTexture() { copies++; }, render() { draws++; }, shadowMap: { type: T.PCFShadowMap } };
  const gpu = { webgpu: true, renderer, begin() {}, end() {} } as unknown as Gpu;
  const system = new LampShadows(gpu, scene, { lampShadows: { count: 1, size: 1024 } } as Quality);
  const lamp = { shadow: true, radius: 12, power: 300, position: new T.Vector3(), spot: false } as LocalLight;
  const update = (count: number, copied: number) => {
    scene.updateMatrixWorld();
    draws = copies = 0;
    system.update([lamp], new T.Vector3(0, 0, 1), new T.Vector3(0, 0, -1), 1);
    assert.equal(draws, count); assert.equal(copies, copied); assert.equal(lamp.layer, 1);
  };
  player.position.z = -20;
  update(1, 0); update(2, 1); update(0, 0);
  player.position.z = -3;
  update(1, 1); update(1, 1);
  group.visible = false;
  update(1, 1); update(0, 0);
  system.changed(new T.Box3(new T.Vector3(20, 20, 20), new T.Vector3(22, 22, 22)));
  update(0, 0);
  system.changed();
  update(2, 1); update(0, 0);
  group.visible = true;
  update(1, 1); player.removeFromParent(); update(1, 1); update(0, 0);
  lamp.position.x += 0.01;
  update(1, 0); update(2, 1); update(0, 0);
  const rubble = new T.InstancedMesh(player.geometry, player.material, 4);
  rubble.castShadow = true; rubble.frustumCulled = false; rubble.count = 0; scene.add(rubble);
  update(0, 0); rubble.count = 1; update(1, 1); rubble.count = 0; update(1, 1); update(0, 0);
  const chair = new T.Mesh(player.geometry, player.material);
  chair.castShadow = true; chair.position.z = -4; scene.add(chair);
  update(1, 1); update(1, 1); update(0, 0);
  chair.position.x = 0.01; update(1, 1); update(1, 1); update(0, 0);
  chair.geometry.index!.needsUpdate = true;
  update(1, 1); update(1, 1); update(0, 0);
  chair.removeFromParent(); update(1, 1); update(1, 1); update(0, 0);
  rubble.dispose(); player.geometry.dispose(); player.material.dispose();
});
