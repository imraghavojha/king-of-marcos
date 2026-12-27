import assert from 'node:assert/strict';
import { test } from 'node:test';

// Mission 16, the stairs in front of the gate: a grenade folded him over the railing, he hung there head down for two seconds and then got up a metre from where the game had him, on the other side.
// In the second, the third and the fourth set somebody's strength goes right in front of it: his hips once sank straight through.
for (const [seed, count] of [[1, 24], [2, 32], [3, 36], [6, 58], [9, 24]]) test(`nobody stays hanging across a railing or comes down behind it, throws ${seed}`, async () => {
  const { rail } = await import('../../tools/characters/physical/rail.ts'), rows = await rail(seed, count), met = rows.filter((r) => r.met); assert.ok(rows.length === count);
  for (const r of rows) { assert.ok(r.hips < 0, `${r.how}: ends ${r.hips.toFixed(2)} m behind it`); assert.ok(r.leap < 0.16, `${r.how}: his hips leap ${r.leap.toFixed(2)} m`); assert.ok(r.late < 0.8, `${r.how}: hangs ${r.late.toFixed(2)} s too long`); }
  assert.ok(met.reduce((s, r) => s + r.late, 0) / Math.max(1, met.length) < 0.4, `on average ${JSON.stringify(met.map((r) => +r.late.toFixed(2)))}`);
});
