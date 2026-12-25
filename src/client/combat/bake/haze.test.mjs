import test from 'node:test';
import assert from 'node:assert/strict';
import { BILLOW, mean, pall, stageOf, worn } from '../wear.ts';

test('a cloud opens to see-through within two thirds of its life and ends at nothing', () => {
  assert.equal(worn(0), 1);
  let last = 1;
  for (let t = 0; t <= 1; t += 0.02) { const now = worn(t); assert.ok(now <= last + 1e-9, `thicker again at ${t}`); last = now; }
  assert.ok(worn(0.72) <= 0.21);
  assert.equal(worn(1), 0);
});

test('a wall shows three steps before it goes, never backwards', () => {
  assert.deepEqual([0, 0.2, 0.3, 0.54, 0.6, 0.79, 0.9].map(stageOf), [0, 0, 1, 1, 2, 2, 3]);
});

test('the dust of a house hides everything for two seconds, opens above first and is only a haze after six', () => {
  // Light that gets through six metres of it, halfway out from the middle.
  const through = (up, s) => Math.exp(-BILLOW * pall.thick(s) * mean(.75 - up * up, up, s) * 6);
  for (const s of [1, 1.5, 2, 2.4]) for (const up of [.1, .5]) assert.ok(through(up, s) < .05, `${s} s, ${up}: ${through(up, s)}`);
  assert.ok(through(.7, 4) > through(.1, 4) * 1.3, 'above first');
  for (const up of [.1, .5, .8]) assert.ok(through(up, 6.2) > .6, `still thick at 6 s: ${through(up, 6.2)}`);
  let last = 0;
  for (let s = 2.4; s < pall.lasts; s += .1) { const now = through(.1, s); assert.ok(now >= last - 1e-9, `thicker again at ${s}`); last = now; }
  assert.ok(last > .97);
});
