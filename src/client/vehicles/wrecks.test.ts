// Belongs beside src/client/vehicles/parked.ts once 03-wrecks.patch is in. Uses the finished models, so build them first.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as THREE from 'three/webgpu';
import { parkingBounds, type ParkedFile } from '../../shared/parked.ts';
import type { Library, Model } from './library.ts';
import { GONE, LIVE, STILL } from './material.ts';
import { Parked } from './parked.ts';
import type { Pool } from './pool.ts';

const FILE = 'assets/built/vehicles/models.json', index = existsSync(FILE) ? (JSON.parse(readFileSync(FILE, 'utf8')) as { models: Record<string, { parts: Model['parts']; min: number[]; max: number[] }> }) : null;
const pool = (models: Map<string, Model>, live: boolean): Pool & { rows: (string | null)[] } => {
  const width = live ? LIVE.width : STILL.width, rows: (string | null)[] = Array(64).fill(null), data = new Float32Array(width * 4 * 64);
  return { rows, width, data, spheres: new Float32Array(256), texture: {}, take: (name: string) => { if (!models.has(name)) return -1; const r = rows.indexOf(null); rows[r] = name; data.fill(0, r * width * 4, (r + 1) * width * 4); return r; }, release: (r: number) => { rows[r] = null; } } as unknown as Pool & { rows: (string | null)[] };
};
test('burnt cars stand as wrecks of the same size, one that burns becomes one, and the host can take it back', { skip: !index?.models.wreckSedan }, () => {
  const models = new Map(Object.entries(index!.models).map(([name, e], i) => { const part = new Map(e.parts.map((p, k) => [p.name, k])); return [name, { name, index: i, parts: e.parts, part, parent: Int8Array.from(e.parts, (p) => (p.parent ? part.get(p.parent) ?? -1 : -1)), min: new THREE.Vector3(...e.min), max: new THREE.Vector3(...e.max), radius: 3 } as unknown as Model]; }));
  const still = pool(models, false), live = pool(models, true), marks = { move() {} }, kinds = Object.keys(parkingBounds), flags = readFileSync('src/client/vehicles/parked.ts', 'utf8').match(/Mood = \{([^}]*)\}|enum Mood \{([^}]*)\}/)?.slice(1).find(Boolean) ?? ''; const burnt = Number(/burnt\s*[:=]\s*(\d+)/.exec(flags)?.[1]);
  assert.ok(burnt > 0, `flag for burnt cars in "${flags}"`);
  const parked = new Parked(still, live, marks as never, marks as never, { add() {} } as never, () => false, () => 0), n = kinds.length;
  const file: ParkedFile = { models: kinds, cars: [...kinds.map((_, k): ParkedFile['cars'][0] => [k, k * 8, 0, 0, 100 + k, burnt]), ...kinds.map((_, k): ParkedFile['cars'][0] => [k, k * 8, 40, 0, 300 + k, 0])] };
  parked.fill({ models } as unknown as Library, file, null); assert.equal(parked.spots.length, 2 * n);
  for (const spot of parked.spots.slice(0, n)) {
    assert.match(spot.model.name, /^wreck/); const [half, roof, front, back] = parkingBounds[spot.born.name];
    assert.ok(Math.abs((spot.model.max.z - spot.model.min.z) * spot.scale.z / (back - front) - 1) < 0.05, `${spot.born.name}: length`);
    assert.ok(spot.model.max.x * spot.scale.x < half + 0.02, `${spot.born.name}: not wider than its hull`); assert.ok(spot.model.max.y * spot.scale.y < roof && spot.model.max.y * spot.scale.y > roof * 0.7, `${spot.born.name}: roof ${spot.model.max.y * spot.scale.y} of ${roof}`);
  }
  const spot = parked.spots[n]; spot.hosted = true; assert.equal(spot.model, spot.born); const eye = new THREE.Vector3(1000, 0, 1000), change = (health: number, burn: number) => [{ id: spot.id, x: spot.home.x, y: spot.home.y, z: spot.home.z, yaw: spot.home.yaw, health, burn }];
  parked.follow(1 / 60, change(20, 60), undefined, 1, eye); assert.equal(spot.model, spot.born, 'still burning');
  parked.follow(1 / 60, change(0, 0), change(20, 1), 1, eye); assert.match(spot.model.name, /^wreck/); assert.ok(spot.slide, 'thrown up by the burst'); assert.equal(spot.slide!.swing[spot.model.part.get('ash')!], GONE);
  for (let i = 0; i < 400; i++) parked.follow(1 / 60, change(0, 0), change(0, 0), 1, eye); assert.equal(spot.slide, null, 'comes to rest'); assert.equal(still.rows.filter(Boolean).length, 2 * n); assert.equal(live.rows.filter(Boolean).length, 0);
  parked.follow(1 / 60, [], change(0, 0), 1, eye); assert.equal(spot.model, spot.born, 'whole again'); assert.equal(still.rows[spot.row], spot.born.name);
});
