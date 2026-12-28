import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Measured in whole games (cloud finishc-j1 alone, finishc-j4 with four), downs in ten minutes: 3 .4 and 0, 5 0 and 2.0, 9 .4 and 0, 14 1.6 and 2.2. The bar is 2.5 alone and 4.5 with four.
// Not in 13: 6.5 with four. Not in 2 and 6 before there is a number for them.
const leans = (m: string) => /lean: 2/.test(readFileSync(new URL(`../../content/missions/${m}/index.ts`, import.meta.url), 'utf8'));
test('whoever loses no health is pressed sooner where that stays inside the bar, and nowhere else', () => {
  for (const m of ['03-dine-in', '05-still-water', '09-top-down', '14-office-hours']) assert.ok(leans(m), m);
  assert.ok(!leans('13-bus-loop'));
});
