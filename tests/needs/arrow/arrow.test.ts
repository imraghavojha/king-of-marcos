import test from 'node:test';
import assert from 'node:assert/strict';
import type { Vec3 } from '../../../src/shared/types.ts';
import { faults, moves, nouns, rows, stems, type Kind, type One, type Sample, type Stay, type Trace, type Words } from '../../../tools/lab/arrow.ts';

// The judge of tools/lab/arrow.ts on games that never took place, so that the right answer is known.
const stay = (from: number, to: number, at: Vec3 | null, more: Partial<Stay> = {}): Stay => ({ act: 'a', from: from * 30, to: to * 30, at, first: at, glides: false, cause: '', by: -1, names: [], bad: '', gone: null, before: [], after: [], ...more });
/** Players on a straight line, x by the second. The marker is the stay that runs. */
function trace(seconds: number, stays: Stay[], walk: ((t: number) => number)[], more: Partial<One> = {}, words: Words[] = []): Trace {
  const samples: Sample[] = [];
  for (let t = 0.5; t < seconds; t += 0.5) {
    const k = stays.findLastIndex((s) => s.from <= t * 30), at = stays[k].at;
    samples.push({ t: t * 30, act: stays[k].act, stay: k, lively: false, who: walk.map((x) => { const p: Vec3 = [x(t), 0, 0], d = at ? Math.abs(at[0] - p[0]) : Infinity; return { at: p, rem: d, flat: d, free: true, works: false, drives: false, ...more }; }) });
  }
  return { turn: { mission: 'none', seed: 1, crew: walk.length, minutes: 1 }, seconds, finished: true, samples, stays, words, prompts: [], helped: [] };
}
const of = (tr: Trace, what: Kind) => faults(tr).filter((f) => f.what === what), sum = (l: { lost: number }[]) => l.reduce((n, f) => n + f.lost, 0);

test('somebody who walks to a marker that waits for him has nothing to complain about', () => assert.deepEqual(faults(trace(20, [stay(0, 20, [80, 0, 0], { cause: 'act a' })], [(t) => t * 4])), []));
test('a marker that goes from place to place as he arrives is no fault either', () => {
  const tr = trace(30, [stay(0, 10, [40, 0, 0], { cause: 'act a' }), stay(10, 30, [120, 0, 0], { cause: 'reached', by: 0 })], [(t) => t * 4]);
  assert.deepEqual(faults(tr), []);
  assert.deepEqual(moves([tr]), [{ act: 'a', jumps: 1, reached: 1, nothing: 0, back: 0 }]);
});
test('to and fro costs the way there and the way back', () => {
  // Ten seconds towards 100, five back towards -100, then on again. At 15 s he is at 20, and needs five more to be where he was.
  const tr = trace(40, [stay(0, 10, [100, 0, 0], { cause: 'act a' }), stay(10, 15, [-100, 0, 0]), stay(15, 40, [100, 0, 0])], [(t) => (t < 10 ? t * 4 : t < 15 ? 40 - (t - 10) * 4 : 20 + (t - 15) * 4)]), l = of(tr, 'to and fro');
  assert.equal(l.length, 1); assert.ok(Math.abs(l[0].lost - 10) <= 1, `${l[0].lost} s`); assert.equal(l[0].second, 10);
  assert.deepEqual([moves([tr])[0].nothing, moves([tr])[0].back], [2, 1]);
});
test('the same way with a reason is not to and fro', () => assert.deepEqual(of(trace(40, [stay(0, 10, [100, 0, 0], { cause: 'act a' }), stay(10, 15, [-100, 0, 0], { cause: 'shutter' }), stay(15, 40, [100, 0, 0], { cause: 'shutter' })], [(t) => t]), 'to and fro'), []));
test('half a minute without getting nearer is half a minute, and a short look round is nothing', () => {
  const l = of(trace(60, [stay(0, 60, [100, 0, 0], { cause: 'act a' })], [(t) => Math.min(t, 30) * 2]), 'no nearer');
  assert.ok(Math.abs(sum(l) - 30) <= 1, `${sum(l)} s`);
  assert.deepEqual(faults(trace(30, [stay(0, 30, [200, 0, 0], { cause: 'act a' })], [(t) => (t < 10 ? t : t < 14 ? 10 : t - 4) * 4])), []);
});
test('a fight does not count, nor what he had reached before it', () => {
  const tr = trace(40, [stay(0, 40, [100, 0, 0], { cause: 'act a' })], [(t) => (t < 10 ? t * 4 : t < 20 ? 40 - (t - 10) * 3 : 10 + (t - 20) * 4)]);
  for (const x of tr.samples) if (x.t > 300 && x.t <= 600) x.who[0].free = false;
  assert.deepEqual(faults(tr), []);
});
test('a place nobody gets to, a thing that is gone, and nothing to do at the marker are told apart', () => {
  const still = [() => 0];
  assert.ok(sum(of(trace(30, [stay(0, 30, [50, 0, 0], { cause: 'act a', bad: 'closed in' })], still), 'leads nowhere')) > 25);
  assert.ok(sum(of(trace(30, [stay(0, 30, [50, 0, 0], { cause: 'act a', gone: { t: 1, what: 'prop bell' } })], still), 'stays behind')) > 25);
  assert.ok(sum(of(trace(30, [stay(0, 30, [2, 0, 0], { cause: 'act a' })], still), 'arrives, and nothing')) > 25);
});
test('four friends: called back to where one has been, because another has not', () => {
  // The first is through at 40 and goes on to 100. The second hangs about at 10, and pulls the marker back to 40 for ten seconds.
  const tr = trace(30, [stay(0, 10, [40, 0, 0], { cause: 'act a' }), stay(10, 15, [100, 0, 0], { cause: 'reached', by: 0 }), stay(15, 25, [40, 0, 0], { cause: 'reached', by: 1 }), stay(25, 30, [100, 0, 0], { cause: 'reached', by: 0 })], [(t) => t * 4, () => 10]), l = of(tr, 'somebody else’s');
  assert.equal(l.length, 1); assert.ok(l[0].lost >= 3.5 && l[0].lost <= 5.5, `${l[0].lost} s for each of the two`); assert.match(l[0].note, /player 2/);
});
test('waiting while a friend does the only thing there is', () => {
  const tr = trace(30, [stay(0, 30, [2, 0, 0], { cause: 'act a' })], [() => 0, () => 1]);
  for (const x of tr.samples) x.who[1].works = true;
  assert.ok(sum(of(tr, 'work for one')) > 12); assert.deepEqual(of(tr, 'arrives, and nothing'), []);
});
test('words: how many, how fast, who has heard of it, and whether they name what stands there', () => {
  const say = (act: string, from: number, until: number, goal: string, met = true, names: string[] = []): Words => ({ act, t: from * 30, goal, until: until * 30, met, names });
  const tr = trace(60, [stay(0, 60, [500, 0, 0], { cause: 'act a' })], [(t) => t * 4], {}, [say('a', 0, 30, 'Ring the old church bell', true, ['prop bell']), say('b', 30, 32, 'The pump'), say('c', 32, 60, 'The green door', false, ['area lobby'])]);
  assert.equal(of(tr, 'more than four words').length, 1); assert.equal(of(tr, 'two goals in five seconds').length, 1);
  assert.deepEqual(of(tr, 'a name nobody knows').map((f) => f.act), ['c']);
  assert.deepEqual(stems('Follow the bells'), ['follow', 'bell']);
});
test('a prompt that does nothing', () => { const tr = trace(5, [stay(0, 5, [20, 0, 0], { cause: 'act a' })], [(t) => t * 4]); tr.prompts.push({ act: 'a', t: 30, use: 'work', thing: 'crank', at: [0, 0, 0], taps: 4, worked: false }, { act: 'a', t: 60, use: 'work', thing: 'bell', at: [9, 0, 0], taps: 4, worked: true }); assert.deepEqual(of(tr, 'a prompt for nothing').map((f) => f.note), ['work crank']); });
test('several games make one line, and its seconds are those of an average game', () => {
  const one = (seed: number, crew: number, lost: number) => ({ mission: 'm', act: 'a', what: 'no nearer' as const, at: [seed, 0, 0] as Vec3, second: 9, lost, times: 1, note: '', seed, crew }), turn = (seed: number, crew: number) => ({ turn: { mission: 'm', seed, crew, minutes: 1 } });
  const [r, ...rest] = rows([one(1, 1, 30), one(1, 4, 10)], [turn(1, 1), turn(2, 1), turn(1, 4), turn(2, 4)]);
  assert.equal(rest.length, 0); assert.deepEqual([r.alone, r.four, r.lost, r.games, r.of, r.most], [15, 5, 10, 2, 4, 30]);
});
test('the next point of the same way is nothing anybody notices', () => {
  const tr = trace(30, [stay(0, 5, [40, 0, 0], { cause: 'act a' }), stay(5, 30, [120, 0, 0])], [(t) => t * 4]);
  assert.deepEqual(faults(tr), []); assert.equal(moves([tr])[0].nothing, 0);
});
test('four metres away is there: the screen shows no marker below five', () => assert.ok(sum(of(trace(30, [stay(0, 30, [4, 0, 0], { cause: 'act a' })], [() => 0]), 'arrives, and nothing')) > 25));
test('“Get out” names nothing, so nobody can wonder what it is', () => assert.deepEqual(of(trace(20, [stay(0, 20, [80, 0, 0], { cause: 'act a' })], [(t) => t * 4], {}, [{ act: 'a', t: 0, goal: 'Get out', until: 600, met: false, names: [] }]), 'a name nobody knows'), []));
test('who falls down the stair is rightly sent back to its foot', () => {
  // The marker is at the top, 30 m on. He falls to 20 m before the landing he had passed, and it goes back to that landing.
  const tr = trace(40, [stay(0, 10, [40, 0, 0], { cause: 'act a' }), stay(10, 15, [70, 0, 0], { cause: 'reached', by: 0 }), stay(15, 20, [40, 0, 0], { before: [50], after: [20] }), stay(20, 40, [140, 0, 0], { cause: 'reached', by: 0 })], [(t) => (t < 10 ? t * 4 : t < 15 ? 40 - (t - 10) * 4 : 20 + (t - 15) * 4)]);
  assert.deepEqual(of(tr, 'to and fro'), []); assert.deepEqual([moves([tr])[0].back, moves([tr])[0].nothing], [0, 0]);
});
test('what a goal calls by name', () => assert.deepEqual(['Make it hold', 'The side door', 'Get his keys', 'Up to Holland', 'Follow the bell', 'Look like them'].map(nouns), [[], ['side', 'door'], ['key'], ['holland'], ['bell'], []]));
