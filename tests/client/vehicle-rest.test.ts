import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as THREE from 'three/webgpu';
import { render } from '../../src/client/render/api.ts';
import { Car } from '../../src/client/vehicles/car.ts';
import { hurt } from '../../src/client/vehicles/hurt.ts';
import type { Library, Model } from '../../src/client/vehicles/library.ts';
import { LIVE } from '../../src/client/vehicles/material.ts';
import { Pool } from '../../src/client/vehicles/pool.ts';
import type { VehicleState } from '../../src/shared/types.ts';

const index = JSON.parse(readFileSync('assets/built/vehicles/models.json', 'utf8'));
const around = { rain: 0, time: 0, night: 1, cold: false, height: (x: number, z: number) => 0.02 * x - 0.01 * z };
const dt = 1 / 60;
function setup(tier: 'high' | 'low', kind: 'pickup' | 'bus' = 'pickup') {
  const entry = index.models[kind], parts: Model['parts'] = entry.parts, part = new Map(parts.map((p, i) => [p.name, i]));
  const model = { ...entry, name: kind, part, parent: Int8Array.from(parts, p => p.parent ? part.get(p.parent) ?? -1 : -1),
    min: new THREE.Vector3(...entry.min), max: new THREE.Vector3(...entry.max), radius: 3, panes: new Map(),
    attributes: {}, index32: null, first: tier === 'low' ? 1 : 0 } as Model;
  const library = { materials: [], models: new Map([[kind, model]]) } as unknown as Library;
  const pool = new Pool(library, 2, true, tier);
  const car = new Car(pool, model, kind, 1, 0);
  const state: VehicleState = { id: 1, kind, position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [0, 0, 0],
    steer: 0, wheelSpin: 0, health: 540, occupants: [] };
  function step(next = state) {
    if (!car.rest(dt, next, 0)) { car.update(dt, state, next, 1, around); hurt(car); }
    pool.upload();
  }
  function settle() {
    for (let i = 0; i < 750 && !pool.resting.size; i++) step();
    assert.equal(pool.resting.has(car.row), true);
    pool.buffer!.clearUpdateRanges();
  }
  return { car, pool, state, step, settle };
}

for (const tier of ['high','low'] as const) {
  test(tier + ' first motion preserves all prior transforms, paint, dents and panes', () => {
    const { car, pool, state, step, settle } = setup(tier);
    const boxes: THREE.Box3[] = [];
    render.staticListener = box => { if (box) boxes.push(box); };
    try {
      car.crack(car.part('glassWS'), 0.4, new THREE.Vector3(0.3, 1.4, -1));
      car.dent(new THREE.Vector3(0.7, 0.9, -1), 0.3);
      settle();
      const before = pool.data.slice();
      for (let i = 0; i < 200; i++) step();
      assert.deepEqual(pool.buffer!.updateRanges, []);
      assert.deepEqual(pool.data, before);
      assert.equal(boxes.length, 1);
      step({ ...state, position: [0, 0, -0.02], velocity: [0, 0, -1] });
      assert.equal(pool.resting.size, 0);
      assert.equal(boxes.length, 2);
      assert.ok(boxes[0].equals(boxes[1]));
      assert.deepEqual(pool.data.slice(0, 8), before.slice(0, 8));
      assert.deepEqual(pool.data.slice(32, 64), before.slice(32, 64));
      for (let i = 0; i < car.model.parts.length; i++) {
        const o = (LIVE.parts + i * LIVE.stride) * 4;
        assert.deepEqual(pool.data.slice(o + 12, o + 24), before.slice(o, o + 12));
        assert.deepEqual(pool.data.slice(o + 24, o + 28), before.slice(o + 24, o + 28));
      }
    } finally { render.staticListener = null; }
  });
  test(tier + ' a car survives the sixty metre boundary, a half turn and an immediate wake', () => {
    const { car, pool, settle } = setup(tier);
    settle();
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 2000);
    for (const distance of [58, 61, 59.5, 58, 62]) {
      camera.position.z = distance;
      for (const yaw of [0, Math.PI, 0]) {
        camera.rotation.y = yaw; pool.cull(camera);
        assert.equal(pool.shown, yaw ? 0 : 1);
        if (!yaw && distance > 59) assert.equal(pool.triangles, car.model.lods[4][0][1] / 3);
        if (!yaw && distance === 58) assert.ok(pool.triangles > car.model.lods[4][0][1] / 3);
      }
    }
    car.jolt(1, 0);
    pool.cull(camera);
    assert.equal(pool.shown, 1);
    assert.equal(pool.triangles, car.model.lods[4][0][1] / 3);
    assert.equal(pool.resting.size, 0);
  });
}

test('the empty getaway car wakes on route, health, seats, stage actions and hits without waiting for a new snapshot', () => {
  const { car, state, pool, settle } = setup('high');
  for (const change of [{ route: [[0,0,-4] as [number,number,number]] }, { health: 535 }, { occupants: [0] }, { held: 0 }, { wheelSpin: 0.1 }, { rotation: [0,1,0,0] as [number,number,number,number] }]) {
    settle();
    assert.equal(car.rest(dt, { ...state, ...change }, 0), false);
    assert.equal(pool.resting.size, 0);
  }
  for (const hit of [() => car.crack(car.part('glassWS'), 0.5, new THREE.Vector3()), () => car.dent(new THREE.Vector3(), 0.3),
      () => car.opens('doorFR'), () => car.open('doorFL', true), () => car.puncture(0), () => car.worn = 1, () => car.lamps = true, () => car.laden = 0.03]) {
    settle(); hit();
    assert.equal(pool.resting.size, 0);
  }
});

test('held burnt bus settles after the fire and leaves no static caster on reset', () => {
  const { pool, car, state, settle } = setup('high', 'bus');
  state.held = 0; state.health = 0;
  settle();
  assert.equal(car.burnt, 1);
  pool.clear();
  assert.equal(pool.resting.size, 0);
});

test('a course clock on asphalt and a quantized rotation still let the truck settle', () => {
  const { car, pool, state, step } = setup('high');
  state.rotation = [0, 0.321, 0, 0.947];
  for (let i = 0; i < 450; i++) { state.clock = i; step(); }
  assert.equal(pool.resting.has(car.row), true);
  assert.equal(car.rest(dt, state, 0, true), false);
  assert.equal(pool.resting.size, 0);
});
