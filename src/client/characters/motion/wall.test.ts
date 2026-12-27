// The hand on the wall: one spot, half a second at most, no slipping, seldom, and never on a frame, a pane or the end of a wall.
import assert from 'node:assert/strict';
import test from 'node:test';
import { WallHand } from './wall.ts';

/** He runs north beside a wall on his left, 0.5 m away, from z = `from` to `to`. */
function along(v: number, seconds: number, from = -99, to = 99, bare?: () => boolean) {
  const hand = new WallHand(), touches: { t: number; lasts: number; at: number[]; slips: number }[] = []; let z = 0, was = 'free';
  for (let t = 0; t < seconds; t += 1 / 60) {
    z -= v / 60; hand.step(1 / 60, [0, 0, z], 0, -v, 1.2, (x, _y, Z) => x < -0.5 && x > -0.9 && Z > from && Z < to, true, false, false, false, bare); const last = touches.at(-1);
    if (hand.state === 'slides') { if (was !== 'slides') touches.push({ t, lasts: 0, at: [...hand.at], slips: 0 }); else { last!.lasts = t - last!.t; last!.slips = Math.abs(hand.at[2] - last!.at[2]); } } was = hand.state;
  }
  return touches;
}
test('it lies on one spot for a quarter to half a second and never slips, and again a second later at the earliest', () => {
  for (const v of [1.4, 2.4]) { const all = along(v, 9); assert.ok(all.length >= 2, `${all.length}`); all.slice(0, -1).forEach((a, i) => { assert.ok(a.lasts > 0.3 && a.lasts < 0.56, `${v} m/s: ${a.lasts} s`); assert.ok(a.slips < 0.03, `${v} m/s: slips ${a.slips} m`); if (i) assert.ok(a.t - all[i - 1].t - all[i - 1].lasts > 1); }); }
  for (const a of along(3.4, 9).slice(0, -1)) { assert.ok(a.lasts > 0.25 && a.lasts < 0.45, `running: ${a.lasts} s`); assert.ok(a.slips < 0.03, `running it slips ${a.slips} m`); }
});
test('never on the end of a wall, nor on a pane', () => {
  assert.equal(along(2.4, 5, -3.05, -2.8).length, 0, 'a post is no wall'); assert.equal(along(2.4, 5, -99, 99, () => false).length, 0, 'glass');
  for (const a of along(2.4, 6, -5, -1)) assert.ok(a.at[2] < -1.15 && a.at[2] > -4.85, `at ${a.at[2]}, the wall goes from -1 to -5`);
});
