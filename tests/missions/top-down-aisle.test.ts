import assert from 'node:assert/strict';
import test from 'node:test';
import { course, HALF } from '../../content/missions/09-top-down/places.ts';
import { Course } from '../../src/shared/course.ts';

test('floor eight: a player can approach the breach and retreat past the desks as the slab tilts', () => {
  const c = new Course(course), i = c.piece('things'), furniture = course.pieces![i].loose!;
  c.state.starts[i] = 292;
  // Seed 1, the approach and the first sidestep under fire, in metres on
  // the moving floor. At tick 484 the monitor was sticking through his pack.
  for (const [tick, x, y] of [[139, -8.5, 4.3], [163, -6.4, 4.3], [379, -3.3, 4.2], [475, -5.7, 3], [484, -5.77, 3.28]]) {
    for (const [k, q] of c.loose(i, tick).entries()) {
      if (q.off) continue;
      const { yaw = 0, half, model } = furniture[k];
      const dx = x - HALF.x - q.at[0], dz = HALF.y - y - q.at[2];
      const across = Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) - half[0];
      const along = Math.abs(dx * Math.sin(yaw) + dz * Math.cos(yaw)) - half[2];
      assert.ok(Math.hypot(Math.max(0, across), Math.max(0, along)) >= 0.3, model + ' in the aisle at ' + tick);
    }
  }
});
