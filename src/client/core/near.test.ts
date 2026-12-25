import assert from 'node:assert/strict';
import test from 'node:test';
import { GONE, MOST, near, WHOLE } from './near.ts';

test('whoever stands at the lens is all but gone, a step further on they are whole, and there is no jump between', () => {
  assert.equal(near(GONE, 0), MOST); assert.equal(near(0.2, 0), MOST); assert.equal(near(WHOLE, 0), 0); assert.equal(near(3, 0), 0);
  for (let d = 0; d < 2; d += 0.02) assert.ok(near(d, 0) >= near(d + 0.02, 0) && near(d, 0) - near(d + 0.02, 0) < 0.07, `${d}`);
  assert.equal(near(0.1, 1.4), 0, 'a lens high over a crowd takes nobody away'); assert.ok(near(0.3, 0.3) > 0.8, 'nor does it matter whether it is straight above him');
});
