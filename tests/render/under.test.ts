import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three/webgpu';
import { installUnder } from '../../src/shared/under.ts';

Object.assign(globalThis, { matchMedia: () => ({ matches: false }) });
const { Underwater, pulse, strainOf } = await import('../../src/client/render/under.ts');
const { frame } = await import('../../src/client/render/uniforms.ts');
const { render } = await import('../../src/client/render/api.ts');

const setup = () => {
  const waters = { under: [{ center: [0, 0, 0] as [number, number, number], radius: 99 }], pockets: [{ id: 'bell', at: [20, 4, 0] as [number, number, number], half: [3, 3, 3] as [number, number, number], level: 4 }] };
  const world = { waterHeight: () => 10, groundHeight: () => 0 }; installUnder(world as never, waters);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), player = { id: 0, health: 100, position: [0, 5, 0], yaw: 0, under: true, air: undefined as number | undefined };
  const ctx = { camera, level: { world, mission: { id: '05-x', ...waters } }, local: { state: player, position: [0, 5, 0] }, snapshot: { players: [player] } as object };
  const water = new Underwater(scene, '05-x'); render.snap = false;
  const go = (y: number, seconds = 1 / 60, x = 0) => { for (let t = 0; t < seconds; t += 1 / 60) { frame.time.value += 1 / 60; camera.position.set(x, y, 0); camera.updateMatrixWorld(); water.update(ctx as never, 1 / 60); } return water; };
  return { water, scene, player, ctx, go };
};

test('above the water there is nothing to draw, and it goes on and off with the lens', () => {
  const { go, scene, player } = setup(); player.under = false as true;
  const shown = () => scene.children.filter((o) => o.visible).length;
  assert.deepEqual([go(12).active, go(12).deep, shown()], [false, false, 0]);
  // As he swims at the surface the camera keeps 0.12 m above it.
  assert.equal(go(10.12).active, false);
  assert.deepEqual([go(9.98).active, go(9.98).deep], [true, false]);
  assert.deepEqual([go(8).active, go(8).deep, shown()], [true, true, 2]);
  assert.equal(go(10.12).active, true, 'the lens is still wet');
  assert.deepEqual([go(10.12, 8).active, shown()], [false, 0]);
  assert.equal(go(5, 1 / 60, 20).active, true, 'in the bell the pool has to be drawn');
});

test('want of breath begins in good time, grows, and the heart goes faster with it', () => {
  assert.deepEqual([strainOf(1), strainOf(0.55), strainOf(0)], [0, 0, 1]);
  assert.ok(strainOf(0.3) > 0.2 && strainOf(0.3) < 0.5 && strainOf(0.1) > strainOf(0.3));
  assert.ok(pulse(1) < 1.2 && pulse(0) > 2.4);
});

test('those who search carry a light, and it goes when they give up', () => {
  const { go, ctx } = setup(), before = render.lights.all.length;
  Object.assign(ctx.snapshot, { torches: [7], soldiers: { count: 2, id: new Uint16Array([3, 7]), x: new Float32Array([0, 4]), y: new Float32Array([10, 10]), z: new Float32Array(2), yaw: new Float32Array(2) } });
  go(8);
  const light = render.lights.all.at(-1)!;
  assert.equal(render.lights.all.length, before + 1);
  assert.deepEqual([light.position.x, light.position.y], [4, 12]);
  go(8, 0.5);
  assert.equal(render.lights.all.length, before + 1);
  Object.assign(ctx.snapshot, { torches: [] }); go(8);
  assert.equal((light as unknown as { alive: boolean }).alive, false);
});
