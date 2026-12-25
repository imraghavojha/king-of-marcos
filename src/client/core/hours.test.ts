import test from 'node:test';
import assert from 'node:assert/strict';
import { hourAfter, hoursTo } from './hours.ts';

test('midnight is a moment like any other', () => {
  assert.ok(Math.abs(hoursTo(23.99, 0) - 0.01) < 1e-9); assert.ok(Math.abs(hoursTo(0.5, 23.5) + 1) < 1e-9); assert.equal(hoursTo(8, 17), 9); assert.equal(hoursTo(22, 6), 8); assert.equal(hoursTo(12, 12), 0);
  assert.ok(Math.abs(hourAfter(23.9, 0.2) - 0.1) < 1e-9); assert.ok(Math.abs(hourAfter(0.1, -0.2) - 23.9) < 1e-9);
});
test('the evening of mission 4 passes midnight without a jump', () => {
  // As core/game.ts follows the mission, picture by picture.
  let shown = 23.9, most = 0, n = 0;
  for (; shown !== 0 && n < 5000; n++) { const left = hoursTo(shown, 0), next = Math.abs(left) <= 0.012 / 30 ? 0 : hourAfter(shown, Math.sign(left) * 0.012 / 30); most = Math.max(most, Math.abs(hoursTo(shown, next))); shown = next; }
  assert.equal(shown, 0); assert.ok(most <= 0.0004 + 1e-9, String(most));
});
