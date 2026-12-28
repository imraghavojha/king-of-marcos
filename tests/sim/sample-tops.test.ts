import assert from 'node:assert/strict';
import test from 'node:test';
import { Course } from '../../src/shared/course.ts';

test('a floor batch preserves the piece, height, surface and normal, even for another tick', () => {
  const course = new Course({ pieces: [
    { id: 'ground', at: [0, 0, 0], keys: [], blocks: [{ at: [0, 0, 0], half: [6, 0.1, 6] }] },
    { id: 'lift', at: [0, 1, 0], keys: [{t: 1, move: [0, 4, 0]}], blocks: [{ at: [0, 0, 0], half: [2, 0.1, 2], pitch: 0.2 }] },
    { id: 'deck', on: 'lift', at: [1, 1, 0], keys: [], blocks: [{ at: [0, 0, 0], half: [1, 0.1, 1], surface: 'wood' }] },
  ] });
  course.state.starts[1] = 1;
  course.now = 16;
  const hits = () => {
    const result = [];
    for (const tick of [course.now, 1, 17, course.now]) for (const top of [1, 3, 6]) for (let i = -24; i <= 24; i++) {
      const y = course.top(i / 8, i / 16, top, tick);
      result.push([y, course.found, ...(course.found >= 0 ? [course.surface, ...course.normal] : [])]);
    }
    return result;
  };
  const plain = hits();
  course.sampleTops(() => course.sampleTops(() => assert.deepEqual(hits(), plain)));
  assert.throws(() => course.sampleTops(() => { throw new Error('frame ended'); }), /frame ended/);
  course.state.gone.push(2);
  const changed = hits();
  assert.notDeepEqual(changed, plain);
  course.sampleTops(() => assert.deepEqual(hits(), changed));
});
