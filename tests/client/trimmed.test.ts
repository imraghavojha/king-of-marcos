import assert from 'node:assert/strict';
import test from 'node:test';
import { trimCrowns } from '../../src/client/world/vegetation/trimmed.ts';

test('trees beside a house with rooms end before its wall, the others keep their crowns', () => {
  const rows = new Float32Array(66980 * 8).fill(1);
  trimCrowns(rows, 66980);
  const wide = Array.from({ length: 66980 }, (_, i) => rows[i * 8 + 4]), cut = wide.filter((w) => w < 1);
  assert.ok(cut.length > 1300 && cut.length < 1430, `${cut.length} trees`);
  assert.ok(cut.every((w) => w >= 0.399), 'nothing is left of one');
  // The three live oaks before the concourse of mission 6: 8.4, 5.9 and 2 m wide, 4.6, 4 and 1.6 m from the bricks.
  for (const [i, reach, free] of [[36998, 8.4, 4.6], [36999, 5.9, 4.01], [37000, 2, 1.59]]) assert.ok(wide[i] * reach < free + 0.35, `tree ${i} is ${(wide[i] * reach).toFixed(1)} m wide`);
  assert.ok(rows.every((v, k) => k % 8 === 4 || v === 1), 'only the width changes');
});

test('another list of trees is left alone', () => {
  const rows = new Float32Array(80).fill(1);
  trimCrowns(rows, 10);
  assert.ok(rows.every((v) => v === 1));
});
