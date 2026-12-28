import assert from 'node:assert/strict';
import test from 'node:test';
import { Course, toWorld } from '../../src/shared/course.ts';
import { OFF_FEET } from '../../src/shared/bodies.ts';
import { at, garage } from '../../content/missions/11-last-mile/garage.ts';

test('a corner in the garage does not throw a standing passenger off his feet', () => {
  const course = new Course(garage), bed = course.piece('bed');
  course.state.starts[bed] = course.state.starts[course.piece('truck')] = 1;
  // Check the back corners too, where the swinging tail moves fastest.
  for (const x of [-0.55, 0.55]) for (const z of [1.15, 2.6]) {
    const foot = (tick: number) => toWorld(course.pose(bed, tick), [x, 0.72, z]);
    let a = foot(2), b = foot(3);
    for (let tick = 4; tick < (at.lip - 1.1) * 30; tick++) {
      const c = foot(tick);
      const change = 30 * Math.hypot(c[0] - 2 * b[0] + a[0], c[2] - 2 * b[2] + a[2]);
      assert.ok(change < OFF_FEET, `speed changes by ${change} m/s on tick ${tick}`);
      a = b;
      b = c;
    }
  }
});
