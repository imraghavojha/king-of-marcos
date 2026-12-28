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

test('short and overflowing cell lists keep every light in brightness order through rewrites', () => {
  const camera = new THREE.PerspectiveCamera(60, 1.6, 0.1, 400), lights = new Lights(), p = new THREE.Vector3(0, 0, -24);
  camera.updateMatrixWorld();
  for (const count of [8, 3, 6, 4, 2, 7, 1, 5, 23]) {
    lights.all.length = 0;
    for (let i = 0; i < count; i++) lights.add({ position: [0, 0, -24], radius: 2, candela: 300 + i });
    lights.add({ position: [0, 0, -24], radius: 100, candela: 100 });
    lights.update(camera, 0, 0);
    assert.equal(lights.picked.length, count + 1);
    assert.deepEqual(lights.at(p, camera), lights.picked);
  }
});

test('the four largest light identifiers fit exactly in the two cell channels', () => {
  const camera = new THREE.PerspectiveCamera(60, 1.6, 0.1, 400), lights = new Lights();
  camera.updateMatrixWorld();
  lights.most = 512;
  for (let i = 0; i < 508; i++) lights.add({ position: [8, 2, -15], radius: 0.5, candela: 1e6 + i });
  for (let i = 0; i < 4; i++) lights.add({ position: [0, 0, -24], radius: 1, candela: 100 + i });
  lights.update(camera, 0, 0);
  const found = lights.at(new THREE.Vector3(0, 0, -24), camera);
  assert.deepEqual(found.map(light => lights.picked.indexOf(light)), [508, 509, 510, 511]);
});

test('depth limit includes wide lamps, the first slice and the last lit metre on a rotated camera', () => {
  const camera = new THREE.PerspectiveCamera(60, 1.6, 0.08, 6000);
  camera.position.set(3520, -27, -260);
  camera.rotation.set(0.22, -1.7, 0, 'YXZ');
  camera.updateMatrixWorld();
  const at = (d: number) => new THREE.Vector3(0, 0, -d).applyMatrix4(camera.matrixWorld);
  const lights = new Lights();
  const wide = lights.add({ position: at(309).toArray(), candela: 100, radius: 170 });
  const close = lights.add({ position: at(0.1).toArray(), candela: 20, radius: 0.1 });
  lights.update(camera, 0, 0);
  assert.ok(lights.at(at(478.99), camera).includes(wide));
  assert.deepEqual(lights.at(at(500), camera), []);
  wide.remove();
  lights.update(camera, 0, 0);
  assert.ok(lights.at(at(0.1), camera).includes(close));
  close.remove();
  lights.update(camera, 0, 0);
  assert.deepEqual(lights.at(at(0.1), camera), []);
});

test('a lamp near a screen corner reaches its full sphere without visiting cells past its tangent', () => {
  const camera = new THREE.PerspectiveCamera(60, 1.6, 0.08, 400);
  camera.position.set(3580, -31, -372);
  camera.rotation.set(0.15, -1.7, 0, 'YXZ');
  camera.updateMatrixWorld();
  const world = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(camera.matrixWorld);
  const lights = new Lights(), lamp = lights.add({ position: world(7, 3, -12).toArray(), radius: 2, candela: 100 });
  lights.update(camera, 0, 0);
  assert.deepEqual(lights.at(world(10.5, 3, -12), camera), []);
  assert.deepEqual(lights.at(world(9.5, 1.5, -12), camera), []);
  for (let i = 0; i < 2048; i++) {
    const z = (i + 0.5) / 1024 - 1, r = Math.sqrt(1 - z * z), angle = i * 2.399963;
    const p = world(7 + 1.99999 * r * Math.cos(angle), 3 + 1.99999 * r * Math.sin(angle), -12 + 1.99999 * z);
    assert.ok(lights.at(p, camera).includes(lamp), 'missing near sphere boundary at ' + i);
  }
});

test('a saturated cell keeps its brightest lamps and immediately admits a replacement', () => {
  const camera = new THREE.PerspectiveCamera(60, 1.6, 0.1, 400), lights = new Lights(), p = new THREE.Vector3(0, 0, -20);
  camera.updateMatrixWorld();
  const lamps = Array.from({ length: 96 }, (_, i) => lights.add({ position: [0, 0, -20], radius: 1, candela: 1000 - i }));
  lights.update(camera, 0, 0);
  assert.equal(lights.depth, 48);
  assert.deepEqual(lights.at(p, camera), lamps.slice(0, 48));
  lamps[1].remove();
  lights.update(camera, 0, 0);
  assert.deepEqual(lights.at(p, camera), [lamps[0], ...lamps.slice(2, 49)]);
  for (const lamp of lamps.slice(0, 93)) lamp.remove();
  lights.update(camera, 0, 0);
  assert.deepEqual(lights.at(p, camera), lamps.slice(93));
});
