import assert from 'node:assert/strict';
import { test } from 'node:test';
import { followTrodden, healTrodden, tread, wornAt } from '../../src/client/world/vegetation/trodden.ts';

/** One man walks past (x, z) towards +x, a step every 35 cm, as index.ts reports it. */
const pass = (x: number, z: number, weight = 0.11, radius = 0.34) => { for (let q = -2; q <= 2; q += 0.35) tread(x + q, z, 0.35, 0, radius, weight); };

test('one man leaves a trace, a column bares the ground, and it never overflows', () => {
  healTrodden(); followTrodden(0, 0);
  pass(0, 0); const one = wornAt(0, 0); assert.ok(one > 0.05 && one < 0.2, `one man: ${one}`);
  for (let i = 0; i < 4; i++) pass(0, 0); const five = wornAt(0, 0); assert.ok(five > 0.3 && five < 0.7, `five men: ${five}`);
  for (let i = 0; i < 25; i++) pass(0, 0); const thirty = wornAt(0, 0); assert.ok(thirty > 0.75 && thirty <= 1, `thirty men: ${thirty}`);
  // The same thirty side by side in a column 1.6 m wide have to bare the ground as well, or an army leaves no trace.
  healTrodden(); for (let i = 0; i < 30; i++) pass(20, ((i * 0.618) % 1) * 1.6 - 0.8); assert.ok(wornAt(20, 0) > 0.65, `a column: ${wornAt(20, 0)}`);
  assert.equal(wornAt(0, 1), 0, 'a metre beside the line nothing happened');
});
test('the map remembers what the window has left, and a new start heals it', () => {
  healTrodden(); followTrodden(0, 0); pass(5, 5); const before = wornAt(5, 5); followTrodden(500, -300); followTrodden(0, 0); assert.equal(wornAt(5, 5), before);
  pass(-700.3, 812.6); assert.ok(wornAt(-700.25, 812.5) > 0, 'also far from the camera'); healTrodden(); assert.equal(wornAt(5, 5), 0);
});
