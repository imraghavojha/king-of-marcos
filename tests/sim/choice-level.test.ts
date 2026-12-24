// What easy, regular and hard mean: how well the enemy thinks. Proved with two people who have the same hands and the
// same sight (choice-bot.ts): one uses his head, the other stands in the street and shoots at whoever is closest.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { series } from './choice-bot.ts';
import { RULES, WITS, town, warned } from './choice-world.ts';

const LEVELS = ['easy', 'regular', 'hard'] as const,
  row = (head: 'careful' | 'careless', seeds: number) => LEVELS.map((d) => series(d, head, seeds, 150));

// With 200 games each, 93, 89 and 82 of 100 careful ones get through; without tactics.ts and the rest 96, 92 and 87.
// The careless one lasts 79, 58 and 52 s (120 games, each ± 2.5); without 80, 69 and 58. The limits below leave three
// standard errors to 40 games, so that chance alone does not fail them.
const careful = row('careful', 40),
  careless = row('careless', 90),
  table = JSON.stringify({ careful, careless }, null, 1);
test('whoever does the right thing gets through on every level', () => {
  for (const r of careful) assert.ok(r.alive >= 68, table);
});
test('whoever stands in the street falls sooner the better they think', () => {
  const [easy, regular, hard] = careless.map((r) => r.lived);
  assert.ok(easy > regular * 1.15 && regular > hard * 1.03, table);
  assert.ok(careless[2].alive <= 15, table);
});
test('hard is not only slower to beat: as many fall in a minute as on easy', () => {
  assert.ok(careful[2].pace > careful[0].pace * 0.8, table);
});
test('blood in a minute: on hard at least four times as much for whoever does not think', () => {
  assert.ok(careful[2].perMinute < careless[2].perMinute / 4, table);
});
test('no blow comes sooner than one can see it, on any level', () => {
  for (const difficulty of LEVELS) {
    const g = town({ difficulty });
    for (const ticks of [1, 8, 12, 20]) assert.ok(warned(g, ticks) >= 0.35 * 30, difficulty + ' ' + ticks);
    assert.equal(RULES[difficulty].perSecond, RULES.regular.perSecond, 'the same wounds');
  }
  assert.ok(WITS.easy.judgement < WITS.regular.judgement && WITS.regular.judgement < WITS.hard.judgement);
});
