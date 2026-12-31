import assert from 'node:assert/strict';
import test from 'node:test';
import { seated } from '../../src/client/characters/players/aboard.ts';
import '../../content/missions/03-dine-in/index.ts';
import { belt } from '../../content/missions/03-dine-in/ride.ts';
import type { Course } from '../../src/shared/course.ts';
import type { PlayerState, VehicleState } from '../../src/shared/types.ts';

const course = { def: { lines: [{ id: 'gap', kind: 'squeeze', points: [[0, 0, 0], [1, 0, 0]] }, belt.line], pieces: [belt.piece] } } as unknown as Course;
const who = (kind: string, on: number, u: number) => ({ position: [10, 0, 5], stunt: { kind, on, u, t: 0, n: 1 } }) as unknown as PlayerState;
const car = (id: number, x: number, kind = 'sedan') => ({ id, kind, position: [x, 0, 5] }) as unknown as VehicleState;

test('whoever is in the car on the belt of the wash sits in it, each on his own seat', () => {
  const cars = [car(3, 30), car(7, 10.4), car(8, 10.1, 'horse')], l = belt.line.points;
  let u = 0;
  // Driver, beside him, behind him on the right, behind him on the left.
  for (const [k, index] of [0, 1, 3, 2].entries()) {
    if (k) u += Math.hypot(l[k][0] - l[k - 1][0], l[k][2] - l[k - 1][2]);
    assert.deepEqual(seated(course, who('squeeze', 1, u), cars), { id: 7, index }, 'seat ' + k);
  }
});
test('in a narrow gap, or beside no car at all, he stands', () => {
  assert.equal(seated(course, who('squeeze', 0, 0), [car(7, 10.4)]), null);
  assert.equal(seated(course, who('squeeze', 1, 0), [car(7, 30)]), null);
  assert.equal(seated(course, { position: [10, 0, 5] } as unknown as PlayerState, [car(7, 10.4)]), null);
});
