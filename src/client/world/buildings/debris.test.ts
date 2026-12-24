import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three/webgpu';
import type { Vec3 } from '../../../shared/types.ts';
import type { WorldQuery } from '../../core/context.ts';
import type { PanelSpec } from './chunks.ts';
import { Debris, knocks } from './debris.ts';

const skin = { layer: 1, tint: [0.4, 0.4, 0.4] as const };
const wall = (build: PanelSpec['build'], center: Vec3, half: Vec3 = [1.5, 1.35, 0.09], yaw = 0, kind: PanelSpec['kind'] = 'wall'): PanelSpec =>
  ({ build, kind, center, half, yaw, pitch: 0, mass: 500, outline: null, opening: null, outer: skin, inner: skin, slabs: [] });
/** Two storeys of a wooden corner, walls, floors and a brick front. */
const house = () => [0, 1, 2, 3].flatMap((i) => [0, 1].flatMap((s) => [
  wall('studSiding', [i * 3, 4.4 + s * 2.9, 0]), wall('drywall', [i * 3, 4.4 + s * 2.9, 3], undefined, 0, 'partition'), wall('woodFloor', [i * 3, 3 + s * 2.9, 1.5], [1.5, 0.15, 1.5], 0, 'floor'), wall('studBrick', [i * 3, 4.4 + s * 2.9, 4], [1.5, 1.35, 0.14]),
]));

function drop(specs: PanelSpec[], floor: { y: number }, seconds = 14) {
  const world = () => ({ groundHeight: () => floor.y, floorBelow: () => floor.y, raycast: () => null }) as unknown as WorldQuery;
  const debris = new Debris(new THREE.Scene(), new THREE.MeshStandardMaterial(), 'high', world, () => false);
  debris.spawn(specs, 5, [0, -1, 0], null);
  let slowest = 0;
  const run = (s: number) => { for (let t = 0; t < s; t += 1 / 60) { const from = performance.now(); debris.update(1 / 60); slowest = Math.max(slowest, performance.now() - from); } };
  run(seconds);
  return { debris, run, slowest: () => slowest };
}
interface Lying { low: number; high: number; x: number; z: number }
/** Lowest and highest corner of every piece. */
function lying(debris: Debris): Lying[] {
  const out: Lying[] = [], m = new THREE.Matrix4(), v = new THREE.Vector3();
  for (const mesh of (debris as unknown as { meshes: THREE.InstancedMesh[] }).meshes) for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, m);
    let low = Infinity, high = -Infinity;
    for (let c = 0; c < 8; c++) { v.set(c & 1 ? 0.5 : -0.5, c & 2 ? 0.5 : -0.5, c & 4 ? 0.5 : -0.5).applyMatrix4(m); low = Math.min(low, v.y); high = Math.max(high, v.y); }
    out.push({ low, high, x: m.elements[12], z: m.elements[14] });
  }
  return out;
}

test('a fallen corner comes to rest, and nothing hovers', () => {
  const { debris, slowest } = drop(house(), { y: 0 }), all = lying(debris);
  assert.ok(all.length > 800, `${all.length} pieces`);
  assert.equal(debris.moving, 0, 'still moving after 14 s');
  // Around every piece there must be something under its lowest corner: the ground, or rubble that reaches up to it.
  const near = new Map<string, Lying[]>(), key = (x: number, z: number) => `${Math.floor(x)},${Math.floor(z)}`;
  for (const p of all) near.set(key(p.x, p.z), [...(near.get(key(p.x, p.z)) ?? []), p]);
  let hanging = 0, sunk = 0;
  for (const p of all) {
    if (p.low < -0.25) sunk++;
    if (p.low < 0.12) continue;
    let under = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const o of near.get(key(p.x + a, p.z + b)) ?? []) if (o !== p && o.low < p.low && o.high > p.low - 0.3) under++;
    if (!under) hanging++;
  }
  assert.equal(hanging, 0, `${hanging} of ${all.length} hang in the air`);
  assert.ok(sunk < all.length * 0.03, `${sunk} of ${all.length} stick in the ground`);
  const top = Math.max(...all.map((p) => p.high));
  assert.ok(top > 0.4 && top < 3.2, `the heap is ${top.toFixed(2)} m high`);
  console.log(`${all.length} pieces, heap ${top.toFixed(2)} m, slowest step ${slowest().toFixed(1)} ms`);
});

test('what lay on a floor falls on when the floor goes', () => {
  const floor = { y: 3 }, { debris, run } = drop([wall('brick', [0, 4.5, 0])], floor, 6);
  assert.ok(lying(debris).every((p) => p.high > 2.9));
  floor.y = 0; run(12);
  assert.equal(debris.moving, 0);
  assert.ok(lying(debris).every((p) => p.high < 2), 'something stayed where the floor was');
});

test('heavy pieces are heard, a few at a time', () => {
  const heard: number[] = [], hear = (_: string, __: Vec3, kg: number) => { heard.push(kg); };
  knocks.add(hear); drop([wall('concrete', [0, 5, 0])], { y: 0 }, 4); knocks.delete(hear);
  assert.ok(heard.length > 2 && heard.length < 200, `${heard.length} knocks`);
});
