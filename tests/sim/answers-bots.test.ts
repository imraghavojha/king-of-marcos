// Section 8 of docs/DIRECTOR.md with players instead of claims. Few games, so that it is quick: what each answer costs
// by itself needs forty, see answers-bots.ts and the table in src/sim/choice/NOTES.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ANSWERS } from './choice-world.ts';
import { mean, play } from './answers-bots.ts';

const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
test('all in all an answer costs a habit less than a third, and every one of them comes', () => {
  let kept = 0;
  for (const { id } of ANSWERS) {
    const off = seeds(3).map((n) => play(id, 'habit', false, n, 100)),
      on = seeds(3).map((n) => play(id, 'habit', true, n, 100));
    assert.ok(on.some((r) => r.came), id + ' never came');
    kept += mean(on) / mean(off) / ANSWERS.length;
  }
  assert.ok(kept > 0.67, 'left of it: ' + kept);
});
// One game differs from the next by more than the two ways of playing do. Ten games were not enough to tell them apart.
test('whoever changes his ways when a friend says so does better than whoever does not', () => {
  const [stubborn, changer] = (['stubborn', 'changer'] as const).map((who) => mean(seeds(30).map((n) => play('blast', who, true, n, 210))));
  assert.ok(changer > stubborn, `${changer} and ${stubborn}`);
});
