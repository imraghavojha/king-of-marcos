import assert from 'node:assert/strict';
import test from 'node:test';
import { fits } from '../../src/sim/horse.ts';
import { Session } from '../../src/lab/session.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { levelFor } from '../../tools/lab/level.ts';

const mission = '07-high-water', level = await levelFor(mission);
const { world: w } = new Session({ mission, act: 'bed', seed: 1, players: [{ character: CHARACTERS[0], id: 0, name: '' }] }, level()).game;
const EAST = -Math.PI / 2, y = (x: number, z: number) => w.groundHeight(x, z, -42);

test('a horse does not stand with its croup through a low wall because the bank behind it is free', () => {
  // Where riders stood for up to 24 seconds: the wall along the bed is 0.9 m high, and behind it lies the bank.
  for (const [x, z] of [[459.74, 67.87], [459.8, 65], [461.5, 79.3]]) {
    assert.equal(fits(w, x, y(x, z), z, EAST), false, `croup in the wall at ${x} ${z}`);
    assert.equal(fits(w, x, y(x, z), z, -EAST), false, `head in the wall at ${x} ${z}`);
    assert.equal(fits(w, x + 0.5, y(x + 0.5, z), z, 0.15), true, `along the wall at ${x} ${z}`);
  }
});
test('two metres into the bed it turns as it likes', () => {
  for (let k = 0; k < 8; k++) assert.equal(fits(w, 461.6, y(461.6, 66), 66, (k * Math.PI) / 4), true, `heading ${k}`);
});
