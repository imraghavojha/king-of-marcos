import assert from 'node:assert/strict';
import test from 'node:test';
import { CAMPAIGN, loadMission } from '../../content/missions/index.ts';
import { Course } from '../../src/shared/course.ts';

// One angle that did not exist took the ground away from four people (mission 5, 24 December). So every number of every piece is looked at,
// also of the pieces that are made in a loop.
/** Every number in it that is none, by its way there. */
const wrong = (v: unknown, way = ''): string[] =>
  typeof v === 'number' ? (Number.isFinite(v) ? [] : [`${way} is ${v}`]) : v && typeof v === 'object' ? Object.entries(v).flatMap(([k, w]) => wrong(w, way ? way + '.' + k : k)) : [];

let pieces = 0;
for (const id of CAMPAIGN) test(id + ': every piece, edge and line of its course is made of numbers', async () => {
  const { course } = await loadMission(id);
  for (const kind of ['pieces', 'edges', 'lines'] as const) for (const one of course?.[kind] ?? []) assert.deepEqual(wrong(one), [], `${kind} ${one.id}`);
  if (!course) return;
  pieces += course.pieces?.length ?? 0;
  assert.ok(new Course(course).def === course, 'a course without a fault is left as it is');
});
test('there were pieces to look at, and a wrong one is named', () => {
  assert.equal(CAMPAIGN.length, 16);
  assert.ok(pieces > 100, pieces + ' pieces');
  assert.deepEqual(wrong({ id: 'plank', keys: [{ t: 1, turn: [0, Math.asin(1.2), 0] }] }), ['keys.0.turn.1 is NaN']);
});
