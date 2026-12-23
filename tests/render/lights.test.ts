import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three/webgpu';
import { Lights } from '../../src/client/render/lights.ts';

const random = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const scene = (count: number, spread: number, radius: number) => {
  const r = random(7), camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 3000), lights = new Lights();
  camera.position.set(3, 2, 5); camera.rotation.set(-0.1, 0.7, 0, 'YXZ'); camera.updateMatrixWorld();
  for (let i = 0; i < count; i++) lights.add({ position: [(r() - 0.5) * spread, r() * 8, (r() - 0.5) * spread], candela: 50 + r() * 500, radius: radius * (0.4 + r()) });
  lights.update(camera, 0, 0);
  return { r, camera, lights };
};
const point = (r: () => number, camera: THREE.PerspectiveCamera): THREE.Vector3 => {
  const depth = 0.7 * 300 ** r(), tan = Math.tan(Math.PI / 6);
  return new THREE.Vector3((r() * 2 - 1) * tan * camera.aspect * depth, (r() * 2 - 1) * tan * depth, -depth).applyMatrix4(camera.matrixWorld);
};

test('every pixel finds every light that reaches it', () => {
  const { r, camera, lights } = scene(120, 160, 14);
  assert.ok(lights.depth >= 48, `lists were cut to ${lights.depth}`);
  let reached = 0;
  for (let i = 0; i < 4000; i++) {
    const p = point(r, camera), found = new Set(lights.at(p, camera));
    for (const light of lights.all) if (light.position.distanceTo(p) < light.radius * 0.999) { reached++; assert.ok(found.has(light), `missing at ${p.toArray().map((v) => v.toFixed(1))}`); }
  }
  assert.ok(reached > 500, `only ${reached} hits tested`);
});

test('too many lights cost the faint ones, not the far ones', () => {
  const { r, camera, lights } = scene(300, 30, 26);
  assert.ok(lights.listed <= 65536 && lights.depth >= 4);
  let near = 0, far = 0;
  for (let i = 0; i < 2000; i++) { const p = point(r, camera), d = p.distanceTo(camera.position), some = lights.all.some((l) => l.position.distanceTo(p) < l.radius * 0.9); if (some) { assert.ok(lights.at(p, camera).length > 0); if (d > 10) far++; else near++; } }
  assert.ok(near > 50 && far > 50);
  console.log(`300 lights: ${lights.listed} entries, ${lights.depth} per cell`);
});
