import assert from 'node:assert/strict';
import test from 'node:test';
import { course, T } from '../../content/missions/06-home-court/board.ts';
import { Course } from '../../src/shared/course.ts';

test('the spool and crate fall clear of the corner grip and all four hanging positions', () => {
  const c = new Course(course), board = c.piece('board');
  c.state.starts[board] = 1;
  const e = course.edges!.find(e => e.id === 'west')!, mid = (e.a[2] + e.b[2]) / 2;
  const hands = [2.34, ...[-1.5, -0.5, 0.5, 1.5].map(v => mid + 1.05 * v)];
  const loose = course.pieces![board].loose!, paths = c.loose(board, 1 + T.drops * 30);
  for (const model of ['spool', 'crate']) {
    const i = loose.findIndex(o => o.model === model), s = paths[i];
    assert.ok(s.off && s.off <= 1 + T.drops * 30, model + ' stayed on top');
    const [x, , z] = s.at, a = loose[i].yaw ?? 0, [w, , d] = loose[i].half;
    assert.ok(x < -2.5, 'did not leave over the low side');
    for (const grip of hands) assert.ok(Math.abs(z - grip) > d * Math.cos(a) + w * Math.abs(Math.sin(a)) + 0.3, model + ' crossed a shoulder');
  }
});
