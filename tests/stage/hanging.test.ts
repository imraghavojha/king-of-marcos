import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three/webgpu';
import { Course, type CourseDef } from '../../src/shared/course.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { CourseBed } from '../../src/client/world/buildings/carry.ts';
import type { PanelSpec } from '../../src/client/world/buildings/chunks.ts';
import { Debris } from '../../src/client/world/buildings/debris.ts';

// A floor full of rubble goes down faster than anything falls, as the side of a house does in the end. Nothing of it may stay behind in the sky.
const skin = { layer: 1, tint: [0.4, 0.4, 0.4] as const };
const wall = (at: Vec3): PanelSpec => ({ build: 'concrete', kind: 'wall', center: at, half: [1.6, 1.4, 0.1], yaw: 0, pitch: 0, mass: 500, outline: null, opening: null, outer: skin, inner: skin, slabs: [] });

for (const [what, turn] of [['level', undefined], ['tipping over', [0, 0, 1.4]]] as [string, Vec3 | undefined][]) test(`rubble goes down with a floor that drops ${what} at 16 m/s², and none of it is left above`, () => {
  const def: CourseDef = { pieces: [{ id: 'floor', at: [0, 40, 0], blocks: [{ at: [0, -0.2, 0], half: [8, 0.2, 8] }], keys: [{ t: 0.2 }, { t: 2.2, move: [0, -32, 0], ...(turn && { turn }), ease: 'fall' }] }] };
  const course = new Course(def), bed = new CourseBed(course), world = {
    groundHeight: () => 0, raycast: () => null,
    floorBelow: (x: number, z: number, y = 1e3) => { const top = course.top(x, z, y); return Math.max(0, top); },
  } as never;
  const debris = new Debris(new THREE.Object3D(), new THREE.MeshStandardMaterial(), 'high', () => world, () => false, bed);
  let clock = 0;
  const run = (seconds: number, each?: () => void) => { for (let t = 0; t < seconds; t += 1 / 60) { clock += 0.5; course.now = Math.floor(clock); bed.clock = clock; debris.update(1 / 60); each?.(); } };
  for (let i = 0; i < 12; i++) debris.spawn([wall([(i % 4) * 3 - 4.5, 41.4, Math.floor(i / 4) * 3 - 3])], i, [0, 0, 1], null, false);
  run(6);
  const pieces = () => { const { state, used } = debris as unknown as { state: Float32Array[]; used: number[] }; return state.flatMap((a, k) => Array.from({ length: used[k] }, (_, i) => ({ id: k * 1e5 + i, at: [a[i * 26], a[i * 26 + 1], a[i * 26 + 2]] as Vec3, size: Math.max(a[i * 26 + 13], a[i * 26 + 14], a[i * 26 + 15]) }))).filter((p) => p.size > 0); };
  const on = new Set(pieces().filter((p) => p.at[1] > 39.8).map((p) => p.id)); assert.ok(on.size > 200, `${on.size} lie on it`);
  course.state.starts[0] = Math.floor(clock) + 1;
  let worst = 0, when = 0;
  run(1.9, () => {
    const pose = course.poseAt(0, clock), highest = Math.max(...[-8, 8].flatMap((x) => [-8, 8].map((z) => pose.p[1] + pose.r[1] * x + pose.r[7] * z)));
    const above = pieces().filter((p) => on.has(p.id) && p.at[1] > highest + 1.5).length;
    if (above > worst) [worst, when] = [above, clock - course.state.starts[0]];
  });
  assert.ok(worst <= on.size * 0.01, `${worst} of ${on.size} hang above it after ${(when / 30).toFixed(1)} s`);
});
