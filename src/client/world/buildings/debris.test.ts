import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three/webgpu';
import type { Vec3 } from '../../../shared/types.ts';
import type { WorldQuery } from '../../core/context.ts';
import type { PanelSpec } from './chunks.ts';
import { Debris, HELPED, knocks } from './debris.ts';

const skin = { layer: 1, tint: [0.4, 0.4, 0.4] as const };
const wall = (build: PanelSpec['build'], center: Vec3, half: Vec3 = [1.5, 1.35, 0.09], yaw = 0, kind: PanelSpec['kind'] = 'wall'): PanelSpec =>
  ({ build, kind, center, half, yaw, pitch: 0, mass: 500, outline: null, opening: null, outer: skin, inner: skin, slabs: [] });
/** Two storeys of a wooden corner, walls, floors and a brick front. */
const house = () => [0, 1, 2, 3].flatMap((i) => [0, 1].flatMap((s) => [
  wall('studSiding', [i * 3, 4.4 + s * 2.9, 0]), wall('drywall', [i * 3, 4.4 + s * 2.9, 3], undefined, 0, 'partition'), wall('woodFloor', [i * 3, 3 + s * 2.9, 1.5], [1.5, 0.15, 1.5], 0, 'floor'), wall('studBrick', [i * 3, 4.4 + s * 2.9, 4], [1.5, 1.35, 0.14]),
]));

/** The ground, and if wanted a parked car: 4.6 by 1.8 m, 1.45 m high. */
function drop(specs: PanelSpec[], floor: { y: number; car?: boolean }, seconds = 14) {
  const under = (x: number, z: number, top = Infinity) => (floor.car && Math.abs(x - 5) < 2.3 && Math.abs(z - 2) < 0.9 && top > 1.4 ? 1.45 : floor.y);
  const world = () => ({ groundHeight: under, floorBelow: under, raycast: () => null }) as unknown as WorldQuery;
  const debris = new Debris(new THREE.Scene(), new THREE.MeshStandardMaterial(), 'high', world, () => false);
  debris.spawn(specs, 5, [0, -1, 0], null);
  let slowest = 0;
  const run = (s: number) => { for (let t = 0; t < s; t += 1 / 60) { const from = performance.now(); debris.update(1 / 60); slowest = Math.max(slowest, performance.now() - from); } };
  run(seconds);
  return { debris, run, slowest: () => slowest };
}
interface Lying { low: number; high: number; x: number; y: number; z: number; /** Half its longest side. */ ux: number; uy: number; uz: number }
/** Lowest and highest corner of every piece. */
function lying(debris: Debris): Lying[] {
  const out: Lying[] = [], m = new THREE.Matrix4(), v = new THREE.Vector3();
  for (const mesh of (debris as unknown as { meshes: THREE.InstancedMesh[] }).meshes) for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, m);
    let low = Infinity, high = -Infinity;
    for (let c = 0; c < 8; c++) { v.set(c & 1 ? 0.5 : -0.5, c & 2 ? 0.5 : -0.5, c & 4 ? 0.5 : -0.5).applyMatrix4(m); low = Math.min(low, v.y); high = Math.max(high, v.y); }
    const e = m.elements, axis = [0, 4, 8].sort((a, b) => Math.hypot(e[b], e[b + 1], e[b + 2]) - Math.hypot(e[a], e[a + 1], e[a + 2]))[0];
    out.push({ low, high, x: e[12], y: e[13], z: e[14], ux: e[axis] / 2, uy: e[axis + 1] / 2, uz: e[axis + 2] / 2 });
  }
  return out;
}

for (const car of [false, true]) test(`a fallen corner comes to rest${car ? ' over a parked car' : ''}, and nothing hovers`, () => {
  const { debris, slowest } = drop(house(), { y: 0, car }), all = lying(debris), inCar = (x: number, z: number) => car && Math.abs(x - 5) < 2.3 && Math.abs(z - 2) < 0.9;
  assert.ok(all.length > 800, `${all.length} pieces`);
  assert.equal(debris.moving, 0, 'still moving after 14 s');
  // Every piece needs something under its lowest end: the ground, the car, or rubble that reaches up to it.
  const near = new Map<string, Lying[]>(), key = (x: number, z: number) => `${Math.floor(x * 2)},${Math.floor(z * 2)}`;
  for (const p of all) for (let t = -1; t <= 1; t += 0.25) { const k = key(p.x + p.ux * t, p.z + p.uz * t); near.set(k, [...(near.get(k) ?? []), p]); }
  let hanging = 0, sunk = 0; const bad: string[] = [];
  for (const p of all) {
    if (p.low < -0.25) sunk++;
    if (p.low < 0.2) continue;
    // Along its length, does anything come within a hand of it?
    let held = false;
    for (let t = -1; t <= 1 && !held; t += 0.25) {
      const x = p.x + p.ux * t, z = p.z + p.uz * t, y = p.y + p.uy * t;
      if (inCar(x, z) && y < 1.75 || y < 0.3) held = true;
      for (const o of near.get(key(x, z)) ?? []) if (o !== p && o.low < y && o.high > y - 0.4) { held = true; break; }
    }
    if (!held) { hanging++; bad.push(p.y.toFixed(2)); }
  }
  assert.ok(hanging <= all.length * 0.002, `${hanging} of ${all.length} hang in the air, at ${bad.slice(0, 12)}`);
  assert.ok(sunk < all.length * 0.03, `${sunk} of ${all.length} stick in the ground`);
  // Beside the car lies a heap, not a shelf at the height of its roof.
  if (car) { const shelf = all.filter((p) => !inCar(p.x, p.z) && p.low > 1.2 && p.high - p.low < 0.15).length; assert.ok(shelf < all.length * 0.004, `${shelf} lie level beside the car, as high as its roof`); }
  const top = Math.max(...all.map((p) => p.high));
  assert.ok(top > 0.4 && top < 3.6, `the heap is ${top.toFixed(2)} m high`);
  console.log(`${all.length} pieces, heap ${top.toFixed(2)} m, slowest step ${slowest().toFixed(1)} ms`);
});

test('what lay on a floor falls on when the floor goes', () => {
  const floor = { y: 3 }, { debris, run } = drop([wall('brick', [0, 4.5, 0])], floor, 6);
  assert.ok(lying(debris).every((p) => p.high > 2.9));
  floor.y = 0; run(12);
  assert.equal(debris.moving, 0);
  assert.ok(lying(debris).every((p) => p.high < 2), 'something stayed where the floor was');
});

test('of a great heap nothing stays in the air when half of its floor goes', () => {
  // Eight rows of a house on one floor. The half beyond x = 6 loses it.
  let gone = false;
  const under = (x: number, _: number, top = Infinity) => (top > 2.9 && !(gone && x > 6) ? 3 : 0), world = () => ({ groundHeight: under, floorBelow: under, raycast: () => null }) as unknown as WorldQuery;
  const debris = new Debris(new THREE.Scene(), new THREE.MeshStandardMaterial(), 'high', world, () => false);
  for (let n = 0; n < 6; n++) debris.spawn(house().map((s) => ({ ...s, center: [s.center[0], s.center[1], s.center[2] + n * 7] as Vec3 })), n, [0, -1, 0], null);
  for (let t = 0; t < 16; t += 1 / 60) debris.update(1 / 60);
  const before = lying(debris).filter((p) => p.x > 6.5 && p.high > 2.9).length;
  gone = true;
  let slowest = 0;
  for (let t = 0; t < 1.5; t += 1 / 43) { const from = performance.now(); debris.update(1 / 43); slowest = Math.max(slowest, performance.now() - from); }
  const all = lying(debris), left = all.filter((p) => p.x > 6.5 && p.low > 2.7).length;
  console.log(`${all.length} pieces, ${before} lost their floor, ${left} still up after 1.5 s, slowest step ${slowest.toFixed(1)} ms`);
  assert.ok(before > 1000 && left < before * 0.02, `${left} of ${before} still hang in the air`);
});

test('a wall that breaks under a roof does not climb onto it', () => {
  // The eaves are 20 cm above the wall.
  const under = (_: number, __: number, top = Infinity) => (top >= 3.05 ? 3.05 : 0), world = () => ({ groundHeight: under, floorBelow: under, raycast: () => null }) as unknown as WorldQuery;
  const debris = new Debris(new THREE.Scene(), new THREE.MeshStandardMaterial(), 'high', world, () => false);
  debris.spawn([wall('studSiding', [0, 1.5, 0])], 3, [0, 0, 60], [0, 1.4, 0]);
  for (let t = 0; t < 10; t += 1 / 60) debris.update(1 / 60);
  const above = lying(debris).filter((p) => p.y > 2).length;
  assert.equal(above, 0, `${above} pieces lie on the roof`);
});

test('heavy pieces are heard, a few at a time', () => {
  const heard: number[] = [], hear = (_: string, __: Vec3, kg: number) => { heard.push(kg); };
  knocks.add(hear); drop([wall('concrete', [0, 5, 0])], { y: 0 }, 4); knocks.delete(hear);
  assert.ok(heard.length > 2 && heard.length < 200, `${heard.length} knocks`);
});

test('where pieces are used again for the next wall, what lay on them comes down', () => {
  const under = () => 0, world = () => ({ groundHeight: under, floorBelow: under, raycast: () => null }) as unknown as WorldQuery;
  const debris = new Debris(new THREE.Scene(), new THREE.MeshStandardMaterial(), 'high', world, () => false);
  const field = (n: number, x: number) => Array.from({ length: n }, (_, i) => wall('concrete', [x + (i % 6) * 3, 4, Math.floor(i / 6) * 3], [1.5, 0.15, 1.5], 0, 'floor'));
  debris.spawn(field(60, 0), 5, [0, -1, 0], null);
  for (let t = 0; t < 20; t += 1 / 60) { if (Math.abs(t - 8) < 1 / 121) debris.spawn(field(90, 40), 9, [0, -1, 0], null); debris.update(1 / 60); }
  // Strict: something has to lie right below it, in the same place and within a hand of its lowest corner.
  const m = new THREE.Matrix4(), v = new THREE.Vector3(), all = (debris as unknown as { meshes: THREE.InstancedMesh[] }).meshes.flatMap((mesh) => Array.from({ length: mesh.count }, (_, i) => {
    mesh.getMatrixAt(i, m); const b = new THREE.Box3(); for (let c = 0; c < 8; c++) b.expandByPoint(v.set(c & 1 ? 0.5 : -0.5, c & 2 ? 0.5 : -0.5, c & 4 ? 0.5 : -0.5).applyMatrix4(m)); return b;
  })).sort((a, b) => a.min.x - b.min.x);
  const large = all.filter((b) => b.max.distanceTo(b.min) > 0.3 && b.min.y > 0.1);
  const hang = large.filter((p) => { for (const o of all) { if (o.min.x > p.max.x) break; if (o !== p && o.max.x > p.min.x && o.min.z < p.max.z && o.max.z > p.min.z && o.min.y < p.min.y && o.max.y > p.min.y - 0.1) return false; } return true; });
  console.log(`${hang.length} of ${all.length} hang`);
  assert.ok(hang.length <= all.length * 0.006, `${hang.length} of ${all.length} hang in the air`);
});

test('what breaks while it is falling is all there within a tenth of a second', () => {
  const { debris } = drop(house(), { y: 0 }, 0.1);
  debris.clear(); debris.spawn(house(), 5, [0, -1, 0], null, true, true);
  let n = 0, slowest = 0;
  while (debris.pending && n < 60) { const from = performance.now(); debris.update(1 / 60); slowest = Math.max(slowest, performance.now() - from); n++; }
  console.log(`all there after ${n} pictures, ${debris.moving} pieces, slowest ${slowest.toFixed(1)} ms`);
  assert.ok(debris.moving > 1000 && n <= 6, `${n} pictures`);
});

test('each standing panel leaves only when its rubble appears, including delayed upper courses and resets', () => {
  const world = () => ({ groundHeight: () => 0, raycast: () => null }) as unknown as WorldQuery;
  const d = new Debris(new THREE.Scene(), new THREE.MeshStandardMaterial(), 'low', world, () => false);
  const shown: number[] = [];
  const spawn = () => d.spawn([wall('limestone', [0, 12, 0]), wall('limestone', [0, 1.5, 0])], 12, [0, -1, 0], null, false, false, i => shown.push(i));
  spawn();
  d.update(0.01);
  assert.deepEqual(shown, []);
  d.update(0.25);
  assert.deepEqual(shown, [1]);
  d.clear();
  d.update(2);
  assert.deepEqual(shown, [1]);
  spawn();
  for (let i = 0; i < 90; i++) d.update(1 / 60);
  assert.deepEqual(shown, [1, 1, 0]);
});

test('nothing comes to rest where somebody is pulled over an edge by the hand', () => {
  // A parapet of concrete on the lip of a deck, as in mission 13: the deck lies at z below 0, eight metres over the street.
  const under = (_x: number, z: number, top = Infinity) => (z < 0.05 && top > 7.5 ? 8 : 0);
  const near = (keep: boolean) => [1, 2, 3, 4, 5, 6].reduce((n, seed) => n + once(keep, seed), 0), once = (keep: boolean, seed: number) => {
    const debris = new Debris(new THREE.Scene(), new THREE.MeshStandardMaterial(), 'high', () => ({ groundHeight: under, floorBelow: under, raycast: () => null }) as unknown as WorldQuery, () => false);
    if (keep) debris.keep = [{ edge: { a: [-3, 8, 0], tx: 1, ty: 0, tz: 0, ox: 0, oz: 1, length: 6 }, ...HELPED }];
    debris.spawn([wall('concrete', [0, 8.4, 0], [2.6, 0.55, 0.14])], seed, [0, -1, 0], null);
    for (let t = 0; t < 8; t += 1 / 60) debris.update(1 / 60);
    const all = lying(debris).length;
    assert.ok(all > 20 && debris.settledCount === all, `${debris.settledCount} of ${all} pieces lie still`);
    return lying(debris).filter((p) => p.high > 7 && Math.abs(p.z) < 1.2 && Math.abs(p.x) < 4.2).length;
  };
  const loose = near(false);
  assert.ok(loose > 3, `without the rule only ${loose} lie there`);
  console.log(`${loose} pieces lie there without the rule`);
  assert.equal(near(true), 0);
});

test('dust leaves the breach with its stone, slows, and clears the opening', () => {
  const { debris, run } = drop([], { y: 0 }, 0);
  const cloud = (debris as unknown as { puffs: THREE.InstancedMesh }).puffs;
  debris.stoneDust([0, 1, 0], { dx: 8, dz: 0 });
  debris.stoneDust([0, 1, 0], { dx: -8, dz: 0 });
  assert.equal(cloud.count, 2);
  const place = cloud.geometry.attributes.place, age = cloud.geometry.attributes.age;
  const spread = () => place.getX(0) - place.getX(1);
  const first = spread();
  run(0.3);
  const next = spread();
  assert.ok(place.getX(0) > 1 && place.getX(1) < -1);
  run(0.3);
  assert.ok(spread() > next && spread() - next < next - first);
  run(1);
  assert.equal(age.getX(0), 1);
  assert.equal(age.getX(1), 1);
});

test('the porch breaks with the arches and clears the entire stopped deck before head height', () => {
  // Ingram roof and the final deck pose, measured in world metres.
  const roof = wall('slab', [-652.52, 0.28, 242.71], [2.61, 0.15, 1.5], -2.41319, 'roof');
  const deck = { at: [0, 0, 0] as Vec3, half: [1.7, 0.08, 2.4] as Vec3 };
  const c = Math.cos(3.458), s = Math.sin(3.458);
  const stop = { p: [-651.902, -4.53, 245.716] as Vec3, r: [c, 0, -s, 0, 1, 0, s, 0, c] };
  for (const [hz, tier] of [[30, 'low'], [60, 'high'], [120, 'medium']] as const) {
    const world = () => ({ groundHeight: () => -5.1, floorBelow: () => -5.1, raycast: () => null }) as unknown as WorldQuery;
    const debris = new Debris(new THREE.Scene(), new THREE.MeshStandardMaterial(), tier, world, () => false);
    let called = 0;
    debris.porch(roof, deck, stop, 3765164413, 0.1, () => called++);
    debris.update(0.09);
    assert.equal(called, 0);
    assert.equal(lying(debris).length, 0);
    let pieces = 0;
    for (let i = 1; i <= hz; i++) {
      debris.update(1 / hz);
      if (!called) continue;
      const all = lying(debris);
      pieces ||= all.length;
      assert.ok(pieces > 20 && all.length === pieces && called === 1);
      if (i === Math.round(hz * 0.3)) {
        const y = all.map(p => p.y);
        assert.ok(Math.max(...y) - Math.min(...y) > 0.55);
      }
      for (const p of all) {
        if (i === Math.ceil(0.61 * hz)) assert.ok(p.low < -4.3, 'still overhead');
        if (p.low > stop.p[1] + 2) continue;
        const x = p.x - stop.p[0], z = p.z - stop.p[2], radius = Math.hypot(p.ux, p.uy, p.uz);
        assert.ok(Math.abs(c * x - s * z) > 1.7 + radius || s * x + c * z > 2.4 + radius, 'stone over a rider');
      }
    }
    assert.equal(called, 1);
  }
});

test('porch release invalidates both building views before the later collapse', async () => {
  const { create } = await import('./index.ts');
  let release: (() => void) | undefined;
  const house = { tile: 'porch', min: [0, 0, 0], max: [1, 1, 1] };
  const spot = { pending: new Set([1]), broken: new Set<number>() }, tile = { stale: 0 };
  const buildings = Object.assign(create(), {
    index: { buildings: [house] }, tiles: new Map([[house.tile, tile]]),
    debris: { porch: (...args: Parameters<Debris['porch']>) => { release = args[5]; } },
  }) as unknown as { shatter: (...args: unknown[]) => Promise<void> };
  await buildings.shatter(0, spot, [1], { type: 'collapseWarning', seed: 1 }, undefined, {});
  assert.equal(spot.broken.size, 0);
  assert.ok(release);
  release();
  assert.ok(spot.broken.has(1) && !spot.pending.size && tile.stale);
});

test('a resting fragment checks its two widest axes in order, including equal lengths', () => {
  const cells: number[][] = [];
  const bed = Object.create(Debris.prototype) as {
    spot(x: number, z: number): void;
    under(a: Float32Array, at: number, slabs: never[], each: () => void): void;
  };
  bed.spot = (x, z) => { cells.push([x, z]); };
  const a = new Float32Array(26);
  a[9] = 1;
  a[13] = a[14] = a[15] = 0.25;
  bed.under(a, 0, [], () => {});
  assert.deepEqual(cells, [[-0.125, -0.125], [-0.125, 0.125], [0.125, -0.125], [0.125, 0.125]]);
  cells.length = 0;
  a[15] = 0.375;
  bed.under(a, 0, [], () => {});
  assert.deepEqual(cells, [[-0.125, -0.1875], [0.125, -0.1875], [-0.125, 0.1875], [0.125, 0.1875]]);
});
