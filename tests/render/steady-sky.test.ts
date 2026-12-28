import assert from 'node:assert/strict';
import test from 'node:test';
import { LIGHT_CYCLE, lightSlot } from '../../src/client/render/light-cycle.ts';

test('a steady sky feeds all eight levels from each plain update and leaves shadows live', () => {
  for (let start = 2; start <= 130; start += 64) {
    const cycle = Array.from({ length: 64 }, (_, i) => lightSlot(start + i, true));
    assert.ok(cycle[0].plain);
    assert.equal(cycle.filter(s => s.plain).length, 1);
    assert.equal(cycle.filter(s => s.probe).length, 1);
    assert.equal(cycle.filter(s => s.clouds).length, 8);
    assert.deepEqual(cycle.map(s => s.mirror).filter(n => n >= 0), [1, 2, 3, 4, 5, 6, 7, 0]);
    for (const [i, s] of cycle.entries()) {
      const normal = LIGHT_CYCLE[(start + i) % 32];
      assert.equal(lightSlot(start + i, false), normal);
      assert.equal(s.cascade, normal.cascade);
      assert.equal(s.atmosphere, normal.atmosphere);
      assert.equal(s.clouds, (start + i) % 8 === 0);
    }
  }
});
