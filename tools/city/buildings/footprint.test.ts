import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { area, makePlan, pieces, rectArea, triangulate, type Point } from './footprint.ts';

const source = JSON.parse(await readFile(new URL('../../../data/geo/buildings.json', import.meta.url), 'utf8')) as { id: string; footprint: Point[][] }[];
const surveyed = (rings: Point[][]) => rings.reduce((sum, ring, i) => sum + Math.abs(area(ring)) * (i ? -1 : 1), 0);

test('an L-shaped plan', () => {
  const plan = makePlan([[[0, 0], [10, 0], [10, 4], [4, 4], [4, 9], [0, 9]]]);
  assert.ok(plan.square);
  assert.equal(plan.tiles.length, 2);
  assert.equal(plan.wings.length, 2);
  assert.ok(Math.abs(plan.tiles.reduce((s, r) => s + rectArea(r), 0) - 60) < 0.01);
  assert.ok(plan.wings.reduce((s, r) => s + rectArea(r), 0) > 75, 'wings overlap at the corner');
});

test('every real footprint becomes a usable plan', () => {
  const bad: string[] = [];
  let square = 0, worst = 0;
  for (const b of source) {
    const plan = makePlan(b.footprint), want = surveyed(b.footprint);
    square += Number(plan.square);
    const got = pieces(plan, 4).reduce((s, p) => s + (p.outline ? Math.abs(area(p.outline)) : 4 * p.half[0] * p.half[1]), 0);
    const off = Math.abs(got - want) / want;
    worst = Math.max(worst, off);
    if (off > 0.08 && Math.abs(got - want) > 2) bad.push(`${b.id} ${want.toFixed(0)} -> ${got.toFixed(0)} ${plan.square ? 'square' : 'free'}`);
    if (area(plan.rings[0]) <= 0) bad.push(`${b.id} runs the wrong way`);
    // Back in the world, the plan must lie where the survey put it.
    const cos = Math.cos(plan.yaw), sin = Math.sin(plan.yaw);
    for (const [u, v] of plan.rings[0]) {
      const x = plan.origin[0] + u * cos + v * sin, z = plan.origin[1] - u * sin + v * cos;
      let near = Infinity;
      for (let i = 0, ring = b.footprint[0]; i < ring.length; i++) {
        const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % ring.length], dx = bx - ax, dz = bz - az;
        const t = Math.min(Math.max(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0), 1);
        near = Math.min(near, Math.hypot(ax + dx * t - x, az + dz * t - z));
      }
      if (near > 1) { bad.push(`${b.id} corner is ${near.toFixed(2)} m off`); break; }
    }
  }
  console.log(`square ${square} of ${source.length}, worst area error ${(worst * 100).toFixed(1)}%, bad ${bad.length}`);
  assert.deepEqual(bad.slice(0, 12), []);
  assert.ok(square / source.length > 0.9);
});

test('holes stay open', () => {
  const rings: Point[][] = [[[0, 0], [12, 1], [11, 9], [1, 10]], [[4, 4], [4, 6], [7, 6], [7, 4]]];
  const total = triangulate(rings).reduce((s, t) => s + area(t), 0);
  assert.ok(Math.abs(total - surveyed(rings)) < 1e-6);
});
