import test from 'node:test';
import assert from 'node:assert/strict';
import { SCENES, VARIANTS, spread } from '../../tools/characters/locomotion/scuffle.ts';
// Blows at arm's length with a wall at his back: the lens hung over his cap, or behind the back of the man who struck him.
// One run proved nothing: a merge that moved a man by a hand broke it. So twelve fights, other seeds and starts, and the worst of them counts. `backed` and the corridor are in files of their own, for time.
test('in twelve fights at a wall he and whoever strikes at him stay in the picture', async () => {
  const r = await spread(SCENES.wall), said = JSON.stringify({ ...r, all: 0 }); assert.equal(r.all.length, VARIANTS);
  assert.ok(r.lost.worst <= 0.05, `out of the picture: ${said}`);
  // Not drawn counts as lost, and the longest stretch beside the share: a second without him is a second without him (docs/evidence/review-camera-1.md).
  assert.ok(r.without <= 0.1, `without him for ${r.without.toFixed(2)} s: ${said}`);
  assert.ok(r.low.worst <= 0.1, `only his cap: ${said}`);
  // Whoever stands between them is faded and the lens stays (rule 4 of arm.ts), so nobody whole may cover him; how often one is seen through is in `veiled`.
  assert.ok(r.covered.worst <= 0.01, `somebody covers him: ${said}`);
  // Of the pictures in which somebody stands before or beside him where a lens with nothing in its way would show that one. Over all pictures it says where his hand looks: with his face to the wall nobody is in sight, whatever the lens does.
  assert.ok(r.due.worst >= 0.75, `whoever strikes at him is in sight: ${said}`);
  // Both counts, as the review asked: this one for the lens, and how long nobody who strikes at him is in sight at all. That one also says where his hand looks, with his face to the wall they are all behind him.
  assert.ok(r.alone <= 3, `an attacker near and none in sight for ${r.alone.toFixed(2)} s: ${said}`);
});
