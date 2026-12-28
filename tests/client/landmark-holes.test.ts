import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { answer, clearCache } from '../../src/client/world/buildings/worker.ts';

const root = new URL('../../assets/built/city/buildings/', import.meta.url);
const skip = !existsSync(new URL('index.json', root)) && 'no town installed';
function load(file: string) {
  const b = readFileSync(new URL(file, root));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
}

for (const slug of ['arba-three', 'jc-kellam']) test(slug + ' keeps every standing panel and restores all holes from the cached mesh', { skip }, () => {
  const town = JSON.parse(readFileSync(new URL('index.json', root), 'utf8'));
  const id = town.buildings.findIndex((b: { source: string }) => town.heroes[b.source] === slug);
  const { tile, panels } = town.buildings[id];
  const request = { kind: 'near' as const, tile, id, around: [], broken: [] };
  const full = structuredClone(answer({ ...request, data: load('tiles/' + tile + '.bin'), heroes: [[slug, load('heroes/' + slug + '.mesh')]] })!);
  const cached = { ...request, data: null, heroes: [] };
  const lost = new Set(Array.from({ length: panels }, (_, p) => p).filter(p => p % 3 === 1));
  const cut = answer({ ...cached, broken: [...lost] })!, restored = answer(cached)!;
  for (const layer of ['solid', 'inside', 'glass'] as const) {
    const before = full[layer]!, after = cut[layer]!, back = restored[layer]!;
    assert.deepEqual(back.index, before.index);
    assert.deepEqual(back.ranges, before.ranges);
    assert.deepEqual(after.position, before.position);
    for (let p = 0; p < panels; p++) {
      const start = before.ranges[p * 2], count = before.ranges[p * 2 + 1];
      const first = after.ranges[p * 2], size = after.ranges[p * 2 + 1];
      if (lost.has(p)) assert.equal(size, 0);
      else assert.deepEqual(after.index.subarray(first, first + size), before.index.subarray(start, start + count));
    }
    assert.ok(after.index.length < before.index.length);
  }
  clearCache();
});
