import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { GROUND_PATH, loadHeight } from '../../src/shared/height.ts';
import { lots, nearestLot, wheels } from '../../src/client/world/terrain/lots.ts';

const file = new URL('../../assets/built/' + GROUND_PATH, import.meta.url);
test('the Toll Road forecourt drains downhill on the paved side of the kerb', { skip: !existsSync(file) }, () => {
  const raw = readFileSync(file), survey = loadHeight(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
  const lot = lots.find(({ box: [x, z, u, v] }) => x < 2405 && u > 2405 && z < -373 && v > -373);
  assert.ok(lot?.drains);
  assert.equal(lot.drains.length, 2);
  assert.ok(lot.box[1] > -406, 'keep the highway out of the lot');
  for (const { from, at } of lot.drains) {
    assert.ok(survey.terrainHeight(...from) > survey.terrainHeight(...at) + 0.1);
    for (let j = 0; j <= 8; ++j) {
      const x = from[0] + (at[0] - from[0]) * j / 8, z = from[1] + (at[1] - from[1]) * j / 8;
      assert.equal(survey.materialAt(x, z), 9, `concrete at ${x}, ${z}`);
    }
  }
  nearestLot(-600, 0);
  assert.equal(wheels.value, 0);
  nearestLot(2405, -373);
  assert.equal(wheels.value, 1);
});
