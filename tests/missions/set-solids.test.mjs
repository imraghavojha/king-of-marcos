import assert from 'node:assert/strict';
import test from 'node:test';
import { BoxGeometry } from 'three';
import { item, body, pose, compare } from '../../tools/sets/compare.mjs';
import { campItem } from '../../tools/sets/scene.mjs';
import { camp, things, pieces } from '../../content/missions/04-new-year/camp.ts';

test('stage audit detects both mismatch directions and rejects a partial match', () => {
  const matrix = pose([3, 1, 4], 0.57, 0.3),
    crate = item('chest', 'crate', new BoxGeometry(1, 2, 0.6), matrix);
  const hull = body('chest', [0.5, 1, 0.3], matrix);
  assert.deepEqual(compare([crate], [hull]), []);
  assert.deepEqual(
    compare([crate], []).map((r) => r.kind),
    ['missing'],
  );
  assert.deepEqual(
    compare([], [hull]).map((r) => r.kind),
    ['bare'],
  );
  const slipped = body('chest', [0.5, 1, 0.3], pose([13, 1, 4]));
  assert.deepEqual(
    compare([crate], [slipped]).map((r) => r.kind),
    ['missing', 'bare'],
  );
  const post = body('foot', [0.06, 0.86, 0.32], matrix);
  assert.deepEqual(
    compare([crate], [post]).map((r) => r.kind),
    ['partial'],
  );
});

test('04 every substantial camp instance needs a body and every shelter part touches its own drawing', () => {
  const wrong = [];
  for (const { thing, panels } of pieces) {
    const model = things[thing].kind;
    const drawn = campItem(thing);
    if (['lances', 'shields', 'arrows', 'pad'].includes(model)) continue;
    const solids = panels.flatMap((id) => {
      const owner = camp.panels[id];
      return [owner, ...(owner.furniture ?? [])].map((p, j) => body(id + '/' + j, p.half, pose(p.center, p.yaw, p.pitch)));
    });
    const gaps = compare([drawn], solids);
    if (!solids.length || gaps.some((r) => r.kind !== 'partial' || ['tent', 'lean'].includes(model))) wrong.push({ model, thing, gaps });
  }
  assert.deepEqual(wrong, []);
});

test('a new drawing without collision fails the review even if another instance is known', async () => {
  const { key, regressions } = await import('../../tools/sets/review.mjs');
  const shape = new BoxGeometry(1, 1, 1);
  const drawings = ['one', 'two'].map((name, n) => item(name, 'crate', shape, pose([5 * n, 1, 0])));
  const old = compare([drawings[0]], []).map(key);
  assert.deepEqual(
    regressions(compare(drawings, []), old).map((o) => o.key),
    ['two'],
  );
  assert.deepEqual(regressions(compare(drawings, [body('crate', [0.5, 0.5, 0.5], drawings[1].matrix)]), old), []);
});
