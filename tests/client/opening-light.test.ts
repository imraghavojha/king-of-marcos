import assert from 'node:assert/strict';
import test from 'node:test';
import { openingLight } from '../../src/client/core/hours.ts';
import { missionFor } from '../../content/missions/campaign.ts';

test('warm the sky in the same light as the first snapshot', async () => {
  assert.deepEqual(openingLight((await missionFor('02-toll-road')).setup), { weather: 'rain', hour: 16.6 });
  assert.deepEqual(openingLight((await missionFor('03-dine-in')).setup), { weather: 'rain', hour: 21.4 });
  assert.deepEqual(openingLight((await missionFor('08-command-performance')).setup), { weather: 'clear', hour: 17.65 });
  assert.deepEqual(openingLight((await missionFor('13-bus-loop')).setup), { weather: 'storm', hour: 17.08 });
  assert.deepEqual(openingLight((await missionFor('10-epiphany')).setup), { weather: 'lightSnow', hour: 17.7 });
  assert.deepEqual(openingLight((await missionFor('16-first-day')).setup), { weather: 'clear', hour: 5.85 });
  assert.deepEqual(openingLight([{ weather: 'clear', hour: 0 }, { weather: 'lightSnow' }]), { weather: 'lightSnow', hour: 0 });
  assert.deepEqual(openingLight(undefined), { weather: 'clear', hour: 8 });
});
