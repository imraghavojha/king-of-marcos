import { areas, atReceipts } from '../../content/missions/02-toll-road/places.ts';
import { RECEIPTS } from '../../content/missions/02-toll-road/life.ts';
import { detours } from './detour.ts';
import assert from 'node:assert/strict';
import test from 'node:test';

detours('02-toll-road', 'batteries', [
  ['ammo', [2380.4, -28.105, -360.4], areas.kitchen.center],
  ['bottle', [2408, -28.97, -384], atReceipts],
]);

test('the receipt and distraction can be taken separately', () => {
  assert.ok(Math.hypot(RECEIPTS[0] - atReceipts[0], RECEIPTS[2] - atReceipts[2]) > 3);
});
