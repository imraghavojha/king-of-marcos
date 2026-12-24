import test from 'node:test';
import assert from 'node:assert/strict';
import { kickCurve, shoveCurve, SIGNATURES } from '../signatures.ts';
import { WEAPON_STATS } from '../../../shared/weapons.ts';

const guns = Object.entries(SIGNATURES).filter(([, s]) => s.flash);

test('the blow is all there in the first frame, the climb a third, and both are gone when they say so', () => {
  assert.equal(shoveCurve(0, 0.3), 1); assert.equal(kickCurve(0, 0.3), 0.3);
  for (const f of [kickCurve, shoveCurve]) { assert.equal(f(0.3 * 1.6, 0.3), 0); for (let t = 0; t < 1; t += 0.001) { assert.ok(Math.abs(f(t, 0.3)) <= 1); assert.ok(Math.abs(f(t + 0.001, 0.3) - f(t, 0.3)) < 0.03, `jumps at ${t}`); } }
});

test('a heavy gun is still climbing when a light one is back', () => {
  const top = (s) => { let best = 0, at = 0; for (let t = 0; t < 1; t += 0.002) { const k = kickCurve(t, s.recovery); if (k > best) { best = k; at = t; } } return at; };
  assert.ok(top(SIGNATURES.carbine) < 0.03); assert.ok(top(SIGNATURES.pistol) < 0.08); assert.ok(top(SIGNATURES.pumpShotgun) > 0.09 && top(SIGNATURES.pumpShotgun) < 0.18);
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
