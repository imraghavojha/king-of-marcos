import test from 'node:test';
import assert from 'node:assert/strict';
import { boxed, place, type Seat } from '../../src/client/stage/seats.ts';
import type { SoldierView } from '../../src/shared/types.ts';

// Whoever sits in a field has a box under him, whoever has a bench has none, and nobody takes his box away while somebody looks at it.
const view = (men: [id: number, pose: number, x: number, y: number][]) => ({ count: men.length, id: men.map((m) => m[0]), pose: men.map((m) => m[1]), x: men.map((m) => m[2]), y: men.map((m) => m[3]), z: men.map(() => 0), yaw: men.map(() => 0), flags: men.map(() => 0) }) as unknown as SoldierView;
// A bench at x = 5.
const world = { groundHeight: () => 0, blocked: (x: number) => Math.abs(x - 5) < 0.4 } as never;
const has = (all: Map<number, Seat>) => [...all].filter(([, s]) => !s.none).map(([id]) => id);
test('one in a field, one on a bench, one who stands, one on a roof', () => {
  const men = view([[1, 1, 0, 0], [2, 2, 5, 0], [3, 3, 1, 0], [4, 1, 2, 3]]);
  assert.deepEqual(has(place(men, world, [0, 1, 0], () => true, () => false)), [1]);
  assert.ok(boxed(1, 0, 0) && !boxed(2, 5, 0) && !boxed(1, 1, 0));
  // He gets up and goes: it stays while it is in sight, and he gets no second one for it.
  men.pose![0] = 0; men.x[0] = 3;
  assert.deepEqual(has(place(men, world, [0, 1, 0], () => true, () => false)), [1]);
  assert.ok(!boxed(1, 3, 0));
  assert.deepEqual(has(place(view([]), world, [0, 1, 0], () => true, () => false)), [1]);
  assert.deepEqual(has(place(view([]), world, [0, 1, 0], () => false, () => false)), []);
});
test('the mission has put a stove box there already', () => {
  assert.deepEqual(has(place(view([[9, 1, 8, 0]]), world, [0, 1, 0], () => true, () => true)), []);
});
