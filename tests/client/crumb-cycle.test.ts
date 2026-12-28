import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three/webgpu';
import type { WorldQuery } from '../../src/client/core/context.ts';
import type { Chunk, PanelSpec } from '../../src/client/world/buildings/chunks.ts';
import { Debris } from '../../src/client/world/buildings/debris.ts';

test('dust at the edge of a step settles without waking the whole pile forever', () => {
  // The 40 cm pile cell is on the step at x = 0.2, but the fragment can
  // land over the lower floor at x = 0.31 without leaving that cell.
  let queries = 0;
  const ground = (x: number) => { queries++; return x < 0.31 ? 1 : 0; };
  const world = { groundHeight: ground, floorBelow: ground, raycast: () => null } as WorldQuery;
  const debris = new Debris(new THREE.Scene(), new THREE.MeshStandardMaterial(), 'high', () => world, () => false);
  const skin = { layer: 1, tint: [0.4, 0.4, 0.4] as const };
  const panel: PanelSpec = { build: 'concrete', kind: 'wall', center: [0.3, 1.35, 0], half: [0.5, 0.35, 6], mass: 100, opening: null, outline: null, yaw: 0, pitch: 0, outer: skin, inner: skin, slabs: [] };
  const crumbs: Chunk[] = Array.from({ length: 120 }, (_, i) => ({
    ...skin, shape: 'crumb', x: (i % 12 - 6) * 0.06, y: 0, z: Math.floor(i / 12) - 5, w: 0.07, h: 0.07, d: 0.07, heavy: 1, spin: 0,
  }));
  debris.spawn([panel], 4, [0, 0, 0], null, false, false, undefined, crumbs);
  for (let i = 0; i < 240; i++) debris.update(1 / 60);
  queries = 0;
  for (let i = 0; i < 60; i++) debris.update(1 / 60);
  assert.equal(debris.moving, 0);
  assert.ok(queries <= 24 * 60, `${queries} probes in a settled second`);
});
