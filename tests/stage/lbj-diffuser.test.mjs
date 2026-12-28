import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BoxGeometry, LinearMipmapLinearFilter } from 'three/webgpu';
import { diffuser } from '../../tools/city/heroes/alkek/diffuser.mjs';

test('the student centre diffuser fits a single case with an intact painted rim', () => {
  const g = new BoxGeometry(), count = g.index.count;
  const map = diffuser(g);
  assert.equal(g.index.count, count);
  assert.equal(map.minFilter, LinearMipmapLinearFilter);
  assert.ok(map.generateMipmaps);
  const { normal, uv } = g.attributes;
  const corners = new Set();
  for (let i = 0; i < normal.count; i++) {
    if (normal.getY(i) < -0.9) corners.add([uv.getX(i), uv.getY(i)].join('/'));
    else assert.equal(uv.getX(i), 0.5);
  }
  assert.equal(corners.size, 4);
  map.dispose(); g.dispose();
});
