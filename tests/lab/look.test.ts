import test from 'node:test';
import assert from 'node:assert/strict';
import { between, replayStart } from '../../src/client/lab/look.ts';

test('a film turns the short way round when the yaw passes the south', () => {
  const apart = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  for (const [a, b] of [[3.12, -3.12], [-3.1, 3.13], [0.2, 0.5], [2, 2]] as const) for (let alpha = 0; alpha <= 1; alpha += 0.25) {
    const [yaw, pitch] = between([a, 0.1], [b, 0.3], alpha);
    assert.ok(apart(yaw, a) <= apart(a, b) + 1e-9 && apart(yaw, b) <= apart(a, b) + 1e-9, `${a} to ${b} at ${alpha}: ${yaw}`);
    assert.ok(Math.abs(pitch - 0.1 - 0.2 * alpha) < 1e-9);
  }
});

test('a replay seeks to a whole input row, including the lean with 13 seconds of preroll', () => {
  const from = 468 / 30 - 13;
  assert.equal(replayStart(900, from), 78);
  for (let tick = 0; tick < 900; tick++) assert.equal(replayStart(900, (tick + 390) / 30 - 13), tick);
  assert.equal(replayStart(900), 600);
  assert.equal(replayStart(20), 0);
  assert.equal(replayStart(900, -2), 0);
  assert.equal(replayStart(900, 31), 899);
  assert.equal(replayStart(900, 1.08), 32);
});
