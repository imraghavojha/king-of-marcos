import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { loadCityTile } from '../../src/shared/city-load.ts';
import { deepenCases } from '../../src/client/world/buildings/aquarium.ts';
import { readLooks } from '../../src/client/world/buildings/look.ts';
import { readMeshes } from '../../src/client/world/buildings/mesh-file.ts';

const root = new URL('../../assets/built/city/buildings/', import.meta.url);
const load = (name: string) => {
  const b = readFileSync(new URL(name, root));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};

test('six lake displays have depth within the existing cases and the label stays in place', { skip: !existsSync(new URL('index.json', root)) }, () => {
  const manifest = JSON.parse(readFileSync(new URL('index.json', root), 'utf8'));
  const id = manifest.buildings.findIndex((b: { source: string }) => manifest.heroes[b.source] === 'lake-hall');
  const tile = loadCityTile(load(`tiles/${manifest.buildings[id].tile}.bin`)), i = tile.buildings.findIndex(b => b.id === id);
  const { panels } = tile.buildings[i], origin = readLooks(tile.extra).looks[i].origin!;
  const { inside } = readMeshes(load('heroes/lake-hall.mesh'), 'interior');
  const before = structuredClone(inside);
  deepenCases(inside, panels, origin);
  assert.deepEqual(inside.ranges, before.ranges);
  assert.equal(inside.index.length, before.index.length);
  assert.equal(inside.position.length, before.position.length);
  let count = 0;
  panels.forEach((p, k) => {
    const start = inside.ranges[2 * k], end = start + inside.ranges[2 * k + 1];
    if (start === end || start === undefined) return;
    if (p.kind !== 'partition' || p.build !== 'metalSheet' || Math.abs(p.half[0] - 1.04) > 0.002) {
      assert.deepEqual(inside.index.subarray(start, end), before.index.subarray(start, end));
      return;
    }
    const sin = Math.sin(p.yaw), cos = Math.cos(p.yaw), depths = new Set<number>();
    for (let j = start; j < end; j++) {
      const v = inside.index[j];
      if (j >= start + 468) {
        assert.equal(v, before.index[j]);
        assert.deepEqual(inside.position.slice(3 * v, 3 * v + 3), before.position.slice(3 * v, 3 * v + 3));
        continue;
      }
      const x = inside.position[3 * v] + origin[0] - p.center[0], y = inside.position[3 * v + 1] + origin[1] - p.center[1], z = inside.position[3 * v + 2] + origin[2] - p.center[2];
      const depth = x * sin + z * cos;
      assert.ok(Math.abs(x * cos - z * sin) < 1.042 && Math.abs(y) < 1.347 && depth > -0.44 && depth < 0.397);
      if (inside.info[4 * v + 2] > 0) depths.add(Math.round(depth * 100));
    }
    assert.ok(Math.max(...depths) - Math.min(...depths) > 50);
    count++;
  });
  assert.equal(count, 6);
});
