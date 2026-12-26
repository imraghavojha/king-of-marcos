// He stands still, near walls, in door frames and between tables: the lens has to come to rest. If it does not, it goes round in a loop, and that flickers.
import assert from 'node:assert/strict';
import test from 'node:test';
import type { Vec3 } from '../../src/shared/types.ts';
import { rest } from '../../tools/characters/locomotion/still.ts';

for (const place of ['arba', 'toproom', 'library']) test(`the lens comes to rest wherever he stands: ${place}`, async () => {
  const r = await rest(place, 400, null, undefined, 150); assert.ok(r.tried >= 300, `only ${r.tried} places`);
  assert.equal(r.restless, 0, `${r.restless} of ${r.tried} places, up to ${(r.worst * 100).toFixed(0)} cm in one picture, ${r.first}`);
});
/** Where it went wrong before: a door frame behind the shoulder, a lintel over it, the end of a wall with a door. */
const ONCE: [string, Vec3][] = [['arba', [3515.53, -25.36, -294.06]], ['arba', [3506.09, -26.364, -277.907]], ['library', [-388.708, 3.18, 31.434]], ['toproom', [-164.987, -25.4, 666.126]]];
for (const [place, at] of ONCE) test(`and where it once did not: ${place} ${at.join(' ')}`, async () => { const r = await rest(place, 80, at); assert.ok(r.tried > 0); assert.equal(r.restless, 0, r.first); });
