import assert from 'node:assert/strict';
import test from 'node:test';
import { rampartFade } from './carry.ts';

test('the return to the wall stays covered through the stale view after the first corrected picture', () => {
  const told = [{ id: 'breach/return', at: 100 }];
  const cover = (tick: number, alpha = 0) => rampartFade({ tick, told }, alpha);
  // In the careless run the yaw briefly reverted while the player was
  // already on the walk. Both views must stay under the cover.
  for (let tick = 112; tick <= 118; tick++) assert.equal(cover(tick, 0.25), 1);
  assert.ok(cover(121) > cover(126) && cover(126) > 0);
  assert.equal(cover(129), 0);
  assert.equal(rampartFade({ tick: 117 }, 0), 0);
});
