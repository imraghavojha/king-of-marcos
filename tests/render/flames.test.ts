import assert from 'node:assert/strict';
import { test } from 'node:test';
import { reached, type Opening } from '../../src/client/render/flames.ts';

// A wall along x that looks to +z: three windows side by side on each of four floors.
const wall: Opening[] = Array.from({ length: 12 }, (_, i) => ({ id: i, at: [(i % 3) * 3, 1.5 + Math.floor(i / 3) * 3.2, 0], half: [0.85, 0.83], out: [0, 1] }));

test('a fire at the wall takes the window beside it first, then climbs, and never goes far down', () => {
  const got = reached(wall, { x: 3, y: 4, z: 0.8, size: 5 }).map((o) => o.id);
  assert.equal(got[0], 4);
  assert.ok(got.includes(7), 'the window above burns');
  assert.ok(!got.some((id) => id < 3) || got.indexOf(7) < got.findIndex((id) => id < 3), 'above comes before below');
  assert.ok(got.length <= 5);
});
test('a burning car in the street and a small fire leave the house alone', () => {
  assert.deepEqual(reached(wall, { x: 3, y: 0, z: 6, size: 3.6 }), []);
  assert.deepEqual(reached(wall, { x: 3, y: 1, z: 0.5, size: 1.5 }), []);
});
