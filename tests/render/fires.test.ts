import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three/webgpu';
import { Lights } from '../../src/client/render/lights.ts';

const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 3000);
camera.position.set(0, 2, 30); camera.updateMatrixWorld();
const run = (lights: Lights, seconds = 6) => { for (let t = 0; t < seconds; t += 1 / 30) lights.update(camera, 1 / 30, t); return lights.hearths.update(lights.all, lights.sky, lights.spared, 0, seconds, camera.position); };
const burn = (lights: Lights, x: number, z: number, fire: number) => lights.add({ position: [x, 3, z], candela: 1, radius: 5, fire });

test('fires that burn together are one light, and it replaces theirs', () => {
  const lights = new Lights(); lights.sky = 800;
  const own = [burn(lights, 0, 0, 6), burn(lights, 8, 0, 7)]; burn(lights, 90, 0, 5);
  const big = run(lights);
  assert.equal(big.length, 2);
  assert.ok(big[0].radius > 45 && big[0].radius <= 60);
  for (const light of own) assert.ok(!lights.picked.includes(light));
  assert.ok(big.some((light) => lights.picked.includes(light)));
});

test('of many fires the three that matter most are lights, one of them with a shadow', () => {
  const lights = new Lights();
  // The far ones come first in the list and must not take the places.
  for (let i = 21; i >= 0; i--) burn(lights, i * 30, 0, 3);
  const big = run(lights);
  assert.equal(big.length, 3);
  assert.ok(big.every((light) => light.position.x < 80));
  assert.equal(big.filter((light) => light.shadow).length, 1);
  assert.ok(big.find((light) => light.shadow)!.position.x < 5);
});

test('the light stands on the open side of the wall', () => {
  const lights = new Lights(); lights.hearths.top = (_x, z) => (z < 0.5 ? 12 : 0);
  burn(lights, 0, 0, 6);
  assert.ok(run(lights)[0].position.z > 3);
});

test('at night a fire is weaker than at dawn, and it dies down when nobody feeds it', () => {
  const [night, dawn] = [0.2, 800].map((sky) => { const lights = new Lights(); lights.sky = sky; burn(lights, 0, 0, 5); return run(lights)[0].candela; });
  assert.ok(night > 5000 && dawn > night * 20);
  const lights = new Lights(), fire = burn(lights, 0, 0, 5); run(lights); fire.candela = 0;
  assert.equal(run(lights, 8).length, 0);
});

test('a small flame keeps the lamp it came with', () => {
  const lights = new Lights(), candle = lights.add({ position: [0, 1, 20], candela: 40, radius: 6, fire: 0.6 });
  assert.equal(run(lights).length, 0);
  assert.ok(lights.picked.includes(candle));
});
