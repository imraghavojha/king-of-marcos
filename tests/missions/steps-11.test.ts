import assert from 'node:assert/strict';
import test from 'node:test';
import { Course, toWorld } from '../../src/shared/course.ts';
import { at, garage } from '../../content/missions/11-last-mile/garage.ts';
import { HOLDS } from '../../content/missions/11-last-mile/jumpers.ts';

test('both garage jumpers land on metal clear of the side boards, even round the bends', () => {
  const c = new Course(garage);
  for (const name of ['truck', 'bed', 'sides']) c.state.starts[c.piece(name)] = 1;
  for (let tick = 30; tick < at.lip * 30; tick += 3) {
    c.now = tick;
    const pose = c.pose(c.piece('truck'), tick);
    for (const hold of [HOLDS.left, HOLDS.right]) {
      const [x, y, z] = toWorld(pose, hold);
      assert.ok(Math.abs(c.top(x, z, y + 0.1) - y) < 0.01, 'no step at tick ' + tick);
      assert.ok(c.overlap(x, y, z, 0.22, 1.66) < 0.03, 'inside a board at tick ' + tick);
    }
  }
});
