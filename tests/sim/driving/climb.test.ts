// A golf cart has the engine of one: a fifth alone, a tenth with four on it.
// The third review: in the rain of mission 2 a pickup at rest on a grass bank of 16 to 24 % came less than 3 m in 3 s, in 27 of 29 places. A real one climbs 30 % (and the suburban, which drives all four, did).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { car } from '../../../src/shared/car.ts';
import { hill } from './hill.ts';
import { KINDS } from './numbers.ts';

car.on = true;
for (const kind of KINDS) for (const ground of ['grass', 'dirt', 'mud', 'foliage'] as const) test(`${kind} on ${ground}: from rest it climbs a bank, dry and in the rain, alone and full`, () => {
  for (const wet of [0, 0.8, 1]) for (const people of [1, 4]) for (const grade of kind !== 'golfCart' ? [0.1, 0.2, 0.25] : people > 1 ? [0.1] : [0.1, 0.2]) { const { went } = hill(kind, ground, wet, grade, { people }); assert.ok(went > 3, `rain ${wet}, ${people} in it, ${grade * 100} %: ${went.toFixed(1)} m in 3 s`); }
});
for (const wet of [0, 0.8]) test(`a pickup climbs 30 % of grass, rain ${wet}`, () => { const { went } = hill('pickup', 'grass', wet, 0.3, { seconds: 4 }); assert.ok(went > 4, `${went.toFixed(1)} m in 4 s`); });
test('at speed on grass it is the rear drive it was', () => { const { spun } = hill('pickup', 'grass', 0.8, 0, { kmh: 60 }); assert.ok(spun < 12, `${spun}`); });
// Seen by the third reviewer: down a bank, nose against a tree, and no key brought him back. The wheels did not even turn.
for (const kind of KINDS) test(`${kind}: what it comes up forwards it comes up backwards`, () => {
  for (const surface of ['asphalt', 'grass'] as const) for (const grade of kind === 'golfCart' ? [0.1, 0.2, 0.25] : [0.1, 0.2, 0.3, 0.33]) {
    const ahead = hill(kind, surface, 0, grade).went, back = hill(kind, surface, 0, grade, { back: true }).went;
    assert.ok(back > ahead * 0.6, `${surface}, ${grade * 100} %: ${back.toFixed(1)} m backwards in three seconds, ${ahead.toFixed(1)} forwards`);
  }
});
