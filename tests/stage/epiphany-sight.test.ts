import assert from 'node:assert/strict';
import test from 'node:test';
import { covered } from '../../src/client/core/surface.ts';
import { taproomSight } from '../../src/client/stage/missions/10-sight.ts';

test('the stage backdrop stops the lens across its folds and the open saloon doors leave room beside them', () => {
  const view = (x: number, y: number, z: number) => covered([x, y, z], [0, 0, -1], 4);
  taproomSight([-168, -23, 644]);
  try {
    // From in front of the drummer towards the camera in the 5:04–5:10 film.
    for (const [x, z] of [[-166.62, 641.198], [-167.406, 641.289], [-168.745, 641.483], [-174, 642]]) {
      assert.ok(view(x, -23.1, z + 3) < 3, 'lens passed through the backdrop at ' + x);
    }
    assert.equal(view(-165.9, -23.1, 644), 4);
    assert.equal(view(-169, -21, 644), 4);
    for (const [x, z] of [[-183.05, 653.7], [-178.9, 653.1]]) {
      assert.ok(covered([x - 1, -23, z], [1, 0, 0], 2) < 1);
      assert.equal(view(x - 0.55, -23, z + 2), 4);
    }
  } finally { taproomSight(undefined); }
  assert.equal(view(-169, -23.1, 644), 4);
});
