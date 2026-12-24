import assert from 'node:assert/strict';
import test from 'node:test';
import { alike, crews, sheet, stretches, swing, worst, type Curve } from '../../tools/lab/curve.ts';

const line = (seconds: number, f: (s: number) => number) => Array.from({ length: seconds }, (_, i) => f(i));
function curve(seconds: number, more: Partial<Curve> = {}): Curve {
  const zero = line(seconds, () => 0);
  return { mission: '01-quiet-hours', seed: 1, crew: 1, minutes: 20, seconds, finished: true, danger: zero, hurt: zero, noise: zero, speed: zero, talk: zero, big: zero, empty: zero, kind: zero.map(() => ''), acts: [[0, 'home'], [300, 'street']], helped: [], downs: [], restarts: [], idle: [0], alone: [0], fell: [0], ...more };
}
const from = (a: number, b: number) => (s: number) => (s >= a && s < b ? 1 : 0);

test('a minute of nothing is marked, 59 seconds are not', () => {
  assert.equal(stretches(curve(600, { empty: line(600, from(100, 159)) })).length, 0);
  assert.deepEqual(stretches(curve(600, { empty: line(600, from(320, 400)) })), [{ what: 'nothing happens', from: 320, to: 400, act: 'street', kind: '' }]);
});
test('three minutes of the same fight are marked, across a short breath, and a different one in between ends it', () => {
  const kind = (f: (s: number) => string) => line(600, (s) => s).map(f), foot = 'in the open, foot', riders = 'in the open, riders';
  const [one] = stretches(curve(600, { kind: kind((s) => (s < 220 && !(s > 90 && s < 104) ? foot : '')) }));
  assert.equal(one.what, 'the same fight');
  assert.equal(one.kind, foot);
  assert.ok(one.to - one.from > 200, `${one.from} to ${one.to}`);
  assert.equal(stretches(curve(600, { kind: kind((s) => (s > 100 && s < 140 ? riders : s < 240 ? foot : '')) })).length, 0);
  // A single man with a crossbow does not make it another one.
  assert.equal(stretches(curve(600, { kind: kind((s) => (s >= 250 ? '' : s % 9 === 0 ? 'in the open, archers' : foot)) })).length, 1);
});
test('what is wrong in every game counts for more than what was wrong once', () => {
  const once = curve(600, { empty: line(600, from(0, 90)) }), both = (seed: number) => curve(600, { seed, empty: line(600, from(310, 380)) });
  const [first] = worst([{ ...both(1), empty: line(600, (s) => from(0, 90)(s) + from(310, 380)(s)) }, both(2)]);
  assert.equal(first.act, 'street');
  assert.equal(first.games, 2);
  assert.equal(worst([once]).length, 1);
});
test('the same shape is found whatever its length, another shape and a flat one are told apart', () => {
  const hill = (n: number) => curve(n, { danger: line(n, (s) => Math.sin((s / n) * Math.PI) ** 2) }), waves = curve(600, { danger: line(600, (s) => 0.5 + 0.5 * Math.sin(s / 30)) });
  assert.ok(alike(hill(600), hill(900)) > 0.98);
  assert.ok(alike(hill(600), waves) < 0.6);
  assert.ok(swing(hill(600)) > 0.7 && swing(curve(600, { danger: line(600, (s) => 0.4 + 0.02 * Math.sin(s / 20)) })) < 0.2);
});
test('the table counts for each player, and the picture is whole', () => {
  const two = curve(600, { crew: 2, fell: [2, 0], idle: [60, 0], alone: [0, 120] }), text = crews([curve(600, { fell: [1] }), two]).join('\n');
  assert.match(text, /01-quiet-hours\s+1\.0\s+10:00\s+0%\s+0%\s+1\.0\s+10:00\s+5%\s+10%/);
  const svg = sheet([{ curve: curve(600, { empty: line(600, from(320, 400)), downs: [50], helped: [90] }), notes: ['a <note>'] }], 'Test');
  assert.ok(!svg.includes('NaN') && !svg.includes('<note>') && svg.includes('1:20 nothing happens'));
});
