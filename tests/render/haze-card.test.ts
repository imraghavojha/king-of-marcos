import assert from 'node:assert/strict';
import test from 'node:test';
import { hazeCard } from '../../src/client/combat/haze-card.ts';

test('the haze mesh includes every nonzero ray with the original UVs and winding', () => {
  const g = hazeCard(), { position: p, uv } = g.attributes, indices = g.index!.array;
  let area = 0;
  for (let i = 0; i < p.count; i++) {
    const j = (i + 1) % p.count, dx = p.getX(j) - p.getX(i), dy = p.getY(j) - p.getY(i);
    assert.ok((p.getX(i) * dy - p.getY(i) * dx) / Math.hypot(dx, dy) >= 1);
    assert.ok(Math.abs(2 * uv.getX(i) - 1 - p.getX(i)) < 1e-6);
    assert.ok(Math.abs(2 * uv.getY(i) - 1 - p.getY(i)) < 1e-6);
  }
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i], b = indices[i + 1], c = indices[i + 2];
    const twice = (p.getX(b) - p.getX(a)) * (p.getY(c) - p.getY(a)) - (p.getY(b) - p.getY(a)) * (p.getX(c) - p.getX(a));
    assert.ok(twice > 0);
    area += twice / 2;
  }
  assert.ok(area > Math.PI && area < 4 * 0.83);
});
