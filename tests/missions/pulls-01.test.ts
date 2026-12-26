import test from 'node:test';
import assert from 'node:assert/strict';
import { past } from '../../content/missions/01-quiet-hours/dropped.ts';
import type { Vec3 } from '../../src/shared/types.ts';

test('neighbours who are called for somebody who stays where he is do not end inside each other', () => {
  // As in the game: they come to stand in the middle of a square, and behind a wall that is another one than they were sent to.
  for (const wall of [Infinity, 3610]) for (const yaw of [0, 0.4, 1.57, 2.9, -2.2]) {
    const ends: Vec3[] = [], ground = (at: Vec3): Vec3 => [Math.min(wall, Math.floor(at[0])) + 0.5, at[1], Math.floor(at[2]) + 0.5];
    for (let n = 0; n < 12; n++) { const to = past([3620, -32.8, -376], yaw, ends, ground); if (to) ends.push(to); }
    // In the open there is room beside the first. This wall can leave one place for all of them: then one comes.
    assert.ok(ends.length >= (wall === Infinity ? 2 : 1) && ends.length <= 6, `${ends.length} of them`);
    ends.forEach((a, i) => ends.slice(0, i).forEach((b) => assert.ok(Math.hypot(a[0] - b[0], a[2] - b[2]) > 0.72, `yaw ${yaw}: ${a} and ${b}`)));
  }
});
