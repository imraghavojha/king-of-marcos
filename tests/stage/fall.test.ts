import assert from 'node:assert/strict';
import { test } from 'node:test';
import { holds, on, rests, way } from '../../src/client/stage/fall.ts';
import type { Vec3 } from '../../src/shared/types.ts';

/** A street at 0, a roof at 6 from x = 4 on, and the wall of that house. */
const roof = 6, house = 4;
const world = (gone = false) => ({
  floorBelow: (x: number, _z: number, y = 1e9) => (x > house && !gone && y >= roof ? roof : 0),
  raycast: (from: Vec3, d: Vec3, far: number) => { const l = (house - from[0]) / (d[0] || 1e-9); return from[1] < roof && l >= 0 && l < far ? { point: [house, from[1], from[2]], normal: [-1, 0, 0], distance: l, surface: 'concrete', building: 7, panel: 1 } : null; },
}) as never;
const thrown = (at: Vec3, vx: number) => (t: number): Vec3 => [at[0] + vx * t, at[1] - 4.9 * t * t, at[2]];

test('it ends on the ground, not in it, and stays there', () => {
  const go = thrown([0, 20, 0], 0.5), w = way(go, world());
  assert.ok(Math.abs(w.t - Math.sqrt(20 / 4.9)) < 0.05, `${w.t}`); assert.equal(w.at[1], 0);
  for (let t = 0; t < 30; t += 0.03) assert.ok(on(w, go, t)[1] >= 0, `under the street after ${t.toFixed(2)} s`);
  assert.deepEqual(on(w, go, 30), w.at);
});
test('a wall stops it, and it goes down along it; whatever comes from above lies on the roof', () => {
  const go = thrown([0, 5, 0], 6), w = way(go, world());
  assert.ok(w.wall && w.at[0] < house && w.at[0] > house - 0.3 && w.at[1] === 0, JSON.stringify(w));
  let last = go(0); for (let t = 0; t < 3; t += 1 / 60) { const p = on(w, go, t); assert.ok(p[0] < house, 'in the wall'); assert.ok(Math.hypot(p[0] - last[0], p[1] - last[1]) < 0.35, `a leap after ${t.toFixed(2)} s`); last = p; }
  assert.equal(way(thrown([5, 12, 0], 0), world()).at[1], roof);
});
test('it falls on when what it lies on is gone, and lies flat', () => {
  const w = way(thrown([5, 12, 0], 0), world());
  assert.ok(holds(w, world())); assert.ok(!holds(w, world(true)));
  assert.equal(rests(2.9, 1, true), Math.PI); assert.equal(rests(2.9, 1, false), 0); assert.equal(rests(2.9, 0, false), 2.9);
});
