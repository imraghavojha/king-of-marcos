// A car that is pushed moves from the pool of the parked ones to that of the driving ones and back. The player must not see that.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three/webgpu';
import type { Library, Model } from '../../src/client/vehicles/library.ts';
import { Parked } from '../../src/client/vehicles/parked.ts';
import { Pool } from '../../src/client/vehicles/pool.ts';
import type { ParkedFile } from '../../src/shared/parked.ts';

const CARS = 30, model = { name: 'sedan', index: 0, class: 'parked', first: 0, radius: 2.6, parts: [], part: new Map(), parent: new Int8Array(), min: new THREE.Vector3(-0.9, 0, -2.3), max: new THREE.Vector3(0.9, 1.4, 2.3), shadow: [0, 0], lods: Array.from({ length: 5 }, () => [[0, 3], [0, 0]]), attributes: {}, index32: null } as unknown as Model;
for (const fps of [30, 60, 144]) test(`a parked car is drawn in every picture while it is pushed, comes to rest and is pushed again, at ${fps} pictures a second`, () => {
  const library = { materials: [], models: new Map([['sedan', model]]), list: [model] } as unknown as Library, still = new Pool(library, CARS, false, 'low'), live = new Pool(library, 64, true, 'low'), marks = { move() {} };
  const parked = new Parked(still, live, marks as never, marks as never, { add() {} } as never, () => false, () => 0), file: ParkedFile = { models: ['sedan'], cars: Array.from({ length: CARS }, (_, k) => [0, (k % 6) * 4 - 10, -10 - Math.floor(k / 6) * 7, 0, 100 + k, 0]) };
  parked.fill(library, file, null);
  const lens = new THREE.PerspectiveCamera(75, 16 / 9, 0.1, 2000); lens.position.set(0, 9, 8); lens.lookAt(0, 0, -20);
  const spot = parked.spots[8]; spot.hosted = true; const at = (x: number) => [{ id: spot.id, x, y: 0, z: spot.home.z, yaw: 0, health: 100, burn: 0 }];
  const missing: string[] = []; let x = spot.home.x, had = at(x), slid = 0, rested = 0;
  for (let i = 0; i < fps * 6; i++) {
    const t = i / fps, pushed = t % 3 > 0.5 && t % 3 < 1; if (pushed) x += 1 / fps; const now = at(x);
    parked.follow(1 / fps, now, had, 1, lens.position); had = now; still.cull(lens); live.cull(lens);
    if (spot.slide) slid++; else if (slid) rested++;
    if (still.shown + live.shown !== CARS) missing.push(t.toFixed(2));
  }
  assert.ok(slid > fps && rested > fps, 'it was pushed and came to rest'); assert.equal(live.shown, 0, 'both times');
  assert.deepEqual(missing, [], 'seconds at which a car is not drawn, or twice');
});
