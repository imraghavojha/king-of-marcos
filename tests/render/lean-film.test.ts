import assert from 'node:assert/strict';
import test from 'node:test';
import { leanKnobs } from '../../src/client/lean/module.ts';
import { KNOBS } from '../../src/client/lean/renderer.ts';

const settings = (query: string) => ({ ...KNOBS, ...leanKnobs(new URLSearchParams(query)) });

test('recording a lab film leaves all Low settings at their play defaults', () => {
  assert.equal(KNOBS.film, 1);
  for (const query of ['?film', '?play&lab&film=&drs=0&tier=low', '?lab&film=0']) {
    assert.deepEqual(settings(query), KNOBS);
  }
});

test('the Low film benchmark can still select each mode while recording', () => {
  for (const film of [0, 1, 2]) {
    assert.deepEqual(settings(`?lab&film&leanFilm=${film}&split=1`), { ...KNOBS, film, split: 1 });
  }
  assert.deepEqual(settings('?leanFilm'), KNOBS);
});
