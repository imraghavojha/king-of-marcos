import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { finishDividers, lineUpFinishes } from '../../src/client/world/buildings/kellam.ts';
import { readMeshes } from '../../src/client/world/buildings/mesh-file.ts';
import { UV_SCALE, layerOf } from '../../src/client/world/buildings/mesh.ts';

const path = new URL('../../assets/built/city/buildings/heroes/jc-kellam.mesh', import.meta.url);
test('Kellam ceilings and carpets have one metre grid across slab boundaries', { skip: !existsSync(path) }, () => {
  const file = readFileSync(path), { inside } = readMeshes(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer, 'interior');
  const { position, normal, tint, uv } = inside, before = uv.slice();
  lineUpFinishes(inside);
  const carpet = layerOf('carpet'), tile = layerOf('ceilingTile'), seen = new Map<string, number>();
  let joins = 0, fixed = 0;
  for (let i = 0; i < position.length / 3; i++) {
    const l = tint[i * 4 + 3], ny = normal[i * 4 + 1];
    if ((l === carpet && ny >= 126) || (l === tile && ny <= -126)) {
      const key = [l, position[3 * i], position[3 * i + 1], position[3 * i + 2]].join(',');
      const old = seen.get(key);
      if (old !== undefined) {
        if (before[old * 2] !== before[i * 2] || before[old * 2 + 1] !== before[i * 2 + 1]) fixed++;
        assert.equal(uv[old * 2], uv[2 * i]);
        assert.equal(uv[old * 2 + 1], uv[2 * i + 1]);
        joins++;
      }
      seen.set(key, i);
      const r = Math.hypot(uv[2 * i] / UV_SCALE - 128, uv[2 * i + 1] / UV_SCALE - 128);
      assert.ok(Math.abs(r - Math.hypot(position[3 * i], position[3 * i + 2])) < 0.003);
    } else if (uv[2 * i] !== before[2 * i] || uv[2 * i + 1] !== before[2 * i + 1]) assert.fail('other material moved');
  }
  assert.ok(joins > 100);
  console.log(`${fixed} mismatched corners aligned across ${joins} shared positions`);
});

test('cubicle channels meet the fabric and the floor without new triangles or reversed faces', { skip: !existsSync(path) }, () => {
  const file = readFileSync(path), { inside } = readMeshes(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer, 'interior');
  const { position, normal, tint, index } = inside;
  const old = position.slice(), indices = index.slice(), colours = tint.slice();
  const n = finishDividers(inside);
  assert.ok(n > 100, `${n} panels`);
  assert.equal(finishDividers(inside), 0);
  assert.deepEqual(index, indices);
  let faces = 0;
  for (let j = 0; j < index.length; j += 3) {
    const a: number = index[j], b = index[j + 1], c = index[j + 2];
    if (tint[4 * a + 3] === colours[4 * a + 3]) continue;
    assert.equal(colours[4 * a + 3], layerOf('canvas'));
    assert.equal(tint[4 * a + 3], layerOf('steel'));
    const dx = (i: number, k: number) => position[3 * i + k] - position[3 * a + k];
    let facing = 0;
    for (let k = 0; k < 3; k++) {
      const x = (k + 1) % 3, y = (k + 2) % 3;
      facing += normal[4 * a + k] * (dx(b, x) * dx(c, y) - dx(b, y) * dx(c, x));
    }
    assert.ok(facing > 0, `reversed or degenerate at ${j}`);
    if (normal[4 * a + 1] === 0 && Math.abs(old[a * 3 + 1] - old[c * 3 + 1]) < 0.001) {
      const ys = [a, b, c].map(v => position[3 * v + 1]);
      assert.ok(Math.abs(Math.max(...ys) - Math.min(...ys) - 0.115) < 0.001);
    }
    faces++;
  }
  assert.equal(faces, n * 8);
});
