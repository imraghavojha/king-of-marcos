import assert from 'node:assert/strict';
import test from 'node:test';
import gym from '../../content/missions/15-open-gym/index.ts';
import { sunDirection } from '../../src/client/render/astronomy.ts';
import { openingLight } from '../../src/client/core/hours.ts';

test('the sun drops towards the horizon through Blanco Hall and the ride to Holland, still above it at the last look', () => {
  const day = (362 + gym.day) % 365 + 1;
  let last = sunDirection(day, openingLight(gym.setup).hour)[1];
  for (const id of ['officers', 'ridge']) {
    const act = gym.acts.find(a => a.id === id)!;
    const light = openingLight(act.arrive);
    const up = sunDirection(day, light.hour)[1];
    assert.ok(up < last && up > 0.04, id + ' sun elevation ' + Math.asin(up) * 180 / Math.PI);
    last = up;
  }
});
