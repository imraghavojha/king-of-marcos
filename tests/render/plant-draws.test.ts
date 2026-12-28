import assert from 'node:assert/strict';
import test from 'node:test';
import { PlantDraws } from '../../src/client/world/vegetation/draws.ts';

test('empty plant levels skip rows once and preserve all real draws across views', () => {
  const draws = new PlantDraws(8);
  for (const base of [0, 14000, 126000, 0]) for (let mask = 0; mask < 256; mask++) {
    draws.reset();
    const expected = [], actual = [];
    let first = base, gaps = 0, skipped = base;
    for (let i = 0; i < 8; i++) {
      const size = i + 2, start = i * 30, count = (mask & (1 << i)) ? i * 3 + 3 : 0;
      draws.add(first, size, start, count);
      if (count) {
        if (skipped) gaps++;
        skipped = 0;
        expected.push([first, size, start, count]);
      } else skipped += size;
      first += size;
    }
    let offset = 0;
    for (let i = 0; i < draws.length; i++) {
      if (draws.counts[i]) actual.push([offset, draws.sizes[i], draws.starts[i], draws.counts[i]]);
      offset += draws.sizes[i];
    }
    assert.deepEqual(actual, expected);
    assert.equal(draws.length, expected.length + gaps);
  }
});
