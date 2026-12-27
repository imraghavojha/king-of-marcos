import assert from 'node:assert/strict';
import test from 'node:test';
import { LEFT_ALONE, ON_ONE, OVER, Quiet, type Small } from './quiet.ts';

const dice = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; }, CAN: Small[] = ['glance', 'glance', 'roll', 'strap', 'cap', 'look', 'nod'], dt = 1 / 60;

test('nothing begins within a second and a half of the last thing the player did, and what he does ends at once', () => {
  const q = new Quiet(dice(3)); let quiet = 0, begun = 0, was: unknown = null;
  for (let i = 0; i < 60 * 600; i++) { const asked = i % 397 === 0; q.step(dt, asked, CAN); quiet = asked ? 0 : quiet + dt; if (asked) assert.equal(q.now, null); if (q.now && q.now !== was) { begun++; assert.ok(quiet >= LEFT_ALONE - 1e-6, `after ${quiet} s`); } was = q.now; }
  assert.ok(begun > 50, `${begun}`);
});
test('the weight goes over every four to seven seconds, and slowly', () => {
  const q = new Quiet(dice(5)), at: number[] = []; let to = q.weight, last = q.weight;
  for (let i = 0; i < 60 * 300; i++) { q.step(dt, false, CAN); assert.ok(Math.abs(q.weight - last) < 2 * dt / OVER, 'no jump'); if ((to === 0 && q.weight > 0.5) || (to === 1 && q.weight < 0.5)) { to = 1 - to; at.push(i * dt); } last = q.weight; }
  for (let i = 1; i < at.length; i++) { const d = at[i] - at[i - 1]; assert.ok(d > ON_ONE[0] - 0.05 && d < ON_ONE[1] + 0.05, `${d} s`); }
});
test('never the same thing twice running, never the same pair twice running, and a hand goes up now and then only', () => {
  const q = new Quiet(dice(9)), did: Small[] = [], hands: number[] = []; let was: unknown = null;
  for (let i = 0; i < 60 * 1200; i++) { q.step(dt, false, CAN); if (q.now && q.now !== was) { did.push(q.now.kind); if (q.now.kind === 'strap' || q.now.kind === 'cap') hands.push(i * dt); } was = q.now; }
  assert.ok(did.length > 200); did.forEach((k, i) => { if (i) assert.notEqual(k, did[i - 1]); }); const next = new Map<Small, Small>(); did.forEach((k, i) => { const n = did[i + 1]; if (!n) return; assert.notEqual(next.get(k), n, `${k} then ${n} again`); next.set(k, n); });
  assert.ok(hands.every((t, i) => !i || t - hands[i - 1] > 8)); assert.ok(new Set(did).size >= 6);
});
test('he turns his head for a sound, once', () => { const q = new Quiet(dice(1)); for (let i = 0; i < 240; i++) q.step(dt, false, []); q.hears(3, 1, 4); q.step(dt, false, []); assert.deepEqual(q.noise, [3, 1, 4]); let n = 0; for (let i = 0; i < 600; i++) { q.step(dt, false, []); if (q.noise) n++; } assert.ok(n * dt < 1.7); });
