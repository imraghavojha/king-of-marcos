// Every push that he stands is seen on him, on the body that is drawn. Until 31 December 2026 only a blast's was: cars, horses, soldiers and friends moved him like a board.
// In the real game, pushed by a car: tests/characters/critic5.test.ts and critic6.test.ts.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Sway } from './sway.ts';

test('his trunk goes the way he is pushed, his head after it, and both come back', () => {
  for (const hertz of [15, 30, 60, 144]) for (const [push, yaw, tip, roll] of [[[0, 0, -1], 0, 1, 0], [[0, 0, 1], 0, -1, 0], [[1, 0, 0], 0, 0, -1], [[-1, 0, 0], 0, 0, 1], [[1, 0, 0], -Math.PI / 2, 1, 0]] as const) {
    const s = new Sway(); s.pushed(push, yaw); let most = 0, nods = 0, last = 0;
    for (let t = 0; t < 3; t += 1 / hertz) {
      s.step(1 / hertz); const along = s.tip * tip + s.roll * roll; most = Math.max(most, along); nods = Math.min(nods, s.nod * tip + s.tilt * roll); assert.ok(along > -0.02 && Math.abs(along - last) * hertz < 1.6, `${hertz} Hz: ${along}`); last = along;
    }
    assert.ok(most > 0.1 && most < 0.25, `${hertz} Hz: ${most}`); assert.ok(nods < -0.1, `his head stays behind, ${nods}`); assert.equal(s.on, false);
  }
  const s = new Sway(); for (let i = 0; i < 30; i++) { s.pushed([0, 0, -9], 0); s.step(1 / 30); } assert.ok(s.tip < 0.53, 'however often and hard, no further than a man bends');
});
