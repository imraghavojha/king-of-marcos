// Side steps with the gun up. People recorded doing so keep their hips within ten degrees of where they look, and their feet never cross: tools/characters/locomotion/side.ts.
import assert from 'node:assert/strict';
import test from 'node:test';
import { sideways } from '../../../../tools/characters/locomotion/side.ts';
import { clipsHere } from './bench/today.ts';

test('sideways with the gun up one foot goes out and the other follows: they never cross', { skip: clipsHere() ? false : 'the built clips of the players are not on this machine' }, () => {
  for (const s of sideways()) { const told = JSON.stringify(s); assert.equal(s.crossed, 0, told); assert.ok(s.apart[0] > 0.03 && s.apart[1] < 1, told); assert.ok(s.hips < 15, told); assert.ok(s.bob < 9, told); assert.ok(s.speed > 1, told); }
});
