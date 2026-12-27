import assert from 'node:assert/strict';
import { test } from 'node:test';

// A rider met him from the side, he lay on his other side, and the upper arm stood straight up for half a second: the hand he had put out to catch himself was held where it had been, and then went to his side by way of the sky.
test('an arm nobody needs does not stand up in the air while he lies', async () => {
  const { arms } = await import('../../tools/characters/physical/arms.ts'), rows = await arms(14, ['horse'], 1, [270, 315, 0]); assert.equal(rows.length, 42);
  for (const r of rows) assert.ok(r.up < 0.25, `rider from ${r.from}, ${r.seed}: his ${r.which} arm (${r.job}) stands up for ${r.up.toFixed(2)} s`);
  assert.ok(rows.filter((r) => r.up > 0.12).length < 5, `too many: ${JSON.stringify(rows.filter((r) => r.up > 0.12))}`);
});
