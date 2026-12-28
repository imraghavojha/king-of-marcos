import assert from 'node:assert/strict';
import test from 'node:test';
import { night } from '../../src/client/combat/shade.ts';

const air = (hour: number) => ({ environment: { day: 359, hour, snow: 0, weather: 'clear', wind: [0, 0, 0] } });

test('dust is dark at night, and by day nothing changes', () => {
  assert.equal(night(air(5.85) as never), 1); assert.equal(night(air(23) as never), 1);
  for (const hour of [8.5, 12, 16]) assert.equal(night(air(hour) as never), 0, `at ${hour}`);
  let last = 1; for (let h = 6; h < 9; h += 0.1) { const now = night(air(h) as never); assert.ok(now <= last, `darker again at ${h}`); last = now; }
});
