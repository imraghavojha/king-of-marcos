import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NAMES } from '../../content/names.ts';

/** A slogan is not a name. */
const UNCHANGED = new Set(['EAT EM UP']);

test('every name differs from the real one by exactly one character', () => {
  for (const [real, game] of Object.entries(NAMES)) {
    if (UNCHANGED.has(real)) continue;
    assert.equal(game.length, real.length, `${real} and ${game}`);
    assert.equal([...real].filter((c, i) => c !== game[i]).length, 1, `${real} and ${game}`);
  }
});

test('no game name is a real one from the list, and none is used twice', () => {
  const real = new Set(Object.keys(NAMES)), game = Object.entries(NAMES).filter(([r]) => !UNCHANGED.has(r)).map(([, g]) => g);
  assert.deepEqual(game.filter((g) => real.has(g)), []);
  assert.equal(new Set(game).size, game.length);
});
