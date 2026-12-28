import assert from 'node:assert/strict';
import test from 'node:test';
import { business } from '../../src/client/stage/business.ts';
import { Part } from '../../src/client/stage/kit.ts';

test('five jackets hang clear of the floor on a single rail within the original triangle budget', () => {
  const p = new Part();
  business.coats(p);
  const g = p.bake(), { position, normal } = g.attributes;
  assert.ok(g.index && g.index.count <= 8840 * 3);
  assert.ok(normal.array.every(Number.isFinite));
  const shoulders = new Set<number>(), sleeves = new Set<number>();
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i);
    if (Math.abs(x) > 1.53 || y > 1.85) continue;
    assert.ok(y > 0.79);
    const slot = Math.round(x / 0.61);
    if (y > 1.64) shoulders.add(slot);
    if (y < 1.14 && Math.abs(x - slot * 0.61) > 0.23) sleeves.add(slot);
  }
  assert.equal(shoulders.size, 5);
  assert.deepEqual(sleeves, shoulders);
});
