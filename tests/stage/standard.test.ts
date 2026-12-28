import assert from 'node:assert/strict';
import test from 'node:test';
import { Part } from '../../src/client/stage/kit.ts';
import { supplies } from '../../src/client/stage/supplies.ts';

test('the standard stays on its staff and its bands are continuous from both sides', () => {
  const p = new Part();
  supplies.flag(p);
  const g = p.bake(), { position, normal } = g.attributes;
  const start = position.count - 2 * 7 * 14;
  assert.ok(start > 0);
  for (let side = 0; side < 2; side++) for (let k = 0; k < 7; k++) {
    const base = start + (side * 7 + k) * 14;
    assert.ok(Math.hypot(position.getX(base), position.getZ(base)) < 0.03);
    assert.ok(position.getX(base + 6) > 0.95);
    for (let i = base; i < base + 14; i++) {
      assert.ok((side ? -1 : 1) * normal.getZ(i) > 0.4);
      if (k > 0 && i < base + 7) for (let d = 0; d < 3; d++) {
        assert.equal(position.getComponent(i, d), position.getComponent(i - 7, d));
        assert.equal(normal.getComponent(i, d), normal.getComponent(i - 7, d));
      }
    }
  }
  g.dispose();
});
