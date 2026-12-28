import assert from 'node:assert/strict';
import test from 'node:test';
import { Course, toWorld } from '../../src/shared/course.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { CourseBed } from '../../src/client/world/buildings/carry.ts';

test('a tipped floor keeps rubble inside the face margin on each block axis', () => {
  const yaw = 0.7, pitch = -0.23, c = Math.cos(yaw), s = Math.sin(yaw), d = Math.cos(pitch), e = Math.sin(pitch);
  const block = { at: [1, -2, 3] as Vec3, half: [0.3, 1.7, 3.5] as Vec3, yaw, pitch };
  const course = new Course({ pieces: [{ id: 'floor', at: [140, -5, 60], yaw: 2.51, blocks: [block], keys: [{ t: 2, turn: [0, 0.1, 0.5] }] }] });
  course.state.starts[0] = 1;
  const bed = new CourseBed(course);
  bed.clock = 33.25;
  const pose = bed.pose(0);
  const axes = [[c, 0, -s], [s * e, d, c * e], [s * d, -e, c * d]];
  for (const axis of [0, 1, 2] as const) for (const sign of [1, -1] as const) {
    for (const [j, direction] of axes.entries()) for (const margin of [0.049, 0.051]) {
      const local = block.at.map((v, k) => v + sign * direction[k] * (block.half[j] + margin)) as Vec3;
      const point = toWorld(pose, local), face = { block: 0, axis, sign };
      assert.equal(bed.over(0, face, point, pose), j === axis || margin < 0.05);
      assert.equal(bed.over(0, face, point), j === axis || margin < 0.05);
    }
  }
});
