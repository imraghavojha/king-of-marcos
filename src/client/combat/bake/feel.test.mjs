import test from 'node:test';
import assert from 'node:assert/strict';
import { kickCurve, SIGNATURES } from '../signatures.ts';
import { WEAPON_STATS } from '../../../shared/weapons.ts';

const guns = Object.entries(SIGNATURES).filter(([, s]) => s.flash);

test('a kick is all there in the first frame and gone when it says so', () => {
  assert.equal(kickCurve(0, 0.3), 1);
  let last = 1;
  for (let t = 1 / 60; t < 0.12; t += 1 / 60) { const now = kickCurve(t, 0.3); assert.ok(now < last); last = now; }
  assert.equal(kickCurve(0.3 * 1.6, 0.3), 0);
  for (let t = 0; t < 1; t += 0.01) assert.ok(Math.abs(kickCurve(t, 0.3)) <= 1);
});

test('the view is back where the player put it before the next shot', () => {
  for (const [name, s] of guns) {
    const between = 60 / WEAPON_STATS[name].rpm, left = Math.abs(kickCurve(between, s.view[3])) * s.view[1];
    // A quarter of a degree cannot be seen.
    assert.ok(left < 0.0045, `${name} still ${left.toFixed(4)} rad up`);
  }
});

test('no two guns kick alike', () => {
  const seen = new Map();
  for (const [name, s] of guns) {
    const key = [s.flash, s.recovery, s.rise, s.push, ...s.view].join();
    assert.ok(!seen.has(key), `${name} feels like ${seen.get(key)}`);
    seen.set(key, name);
    assert.ok(s.rise > 0 && s.push > 0 && s.view[0] > 0, name);
  }
});
