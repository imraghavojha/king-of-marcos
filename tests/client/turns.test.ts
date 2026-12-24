import assert from 'node:assert/strict';
import { test } from 'node:test';
import { takes, Turns } from '../../src/client/core/turns.ts';
import type { SimEvent } from '../../src/shared/types.ts';

const says = (id: string, must?: true): SimEvent => ({ type: 'line', speaker: 'walt', id, ...(must && { must }) }), tells = (phase: string): SimEvent => ({ type: 'mission', id: '06-home-court', phase });
/** Plays what is given at which second, thirty times a second, and tells when each sentence is said. */
function hear(given: [at: number, e: SimEvent][], seconds = 20): [at: number, text: string][] {
  const t = new Turns(), out: [number, string][] = [], left = [...given];
  for (let tick = 0; tick < seconds * 30; tick++) {
    const now = tick / 30, news: SimEvent[] = [];
    while (left.length && left[0][0] <= now + 0.001) news.push(left.shift()![1]);
    for (const e of t.pass(news, now, '06-home-court', new Set(['clock']))) if (e.type === 'line') out.push([now, e.id]);
  }
  return out;
}
const texts = (l: [number, string][]) => l.map(([, t]) => t);

test('nobody begins before the sentence before him is over', () => {
  const said = hear([[1, says('That chain held six dogs.')], [1.2, says('And I’m not putting out the sign.')]]);
  assert.equal(said.length, 2); assert.ok(Math.abs(said[0][0] - 1) < 0.04); assert.ok(said[1][0] >= said[0][0] + takes(said[0][1]));
});
test('a line has a moment and dies with it, but an answer waits a little longer than a remark', () => {
  const long = 'Take the delivery car. Keep the sign lit. I’ll pick you up at the car wash.', remark = 'Not a bad night for it.';
  assert.deepEqual(texts(hear([[1, says(long)], [1.1, says(remark)]])), [long], 'too late to be about anything');
  assert.deepEqual(texts(hear([[1, says(long)], [1, says(remark)]])), [long, remark], 'given in one breath');
  assert.deepEqual(texts(hear([[1, says(long)], [1.1, says('Did you eat?')], [1.8, tells('clock')]])), [long], 'another act');
});
test('whoever shouts comes into a sentence, after a second, and not into another shout', () => {
  const said = hear([[1, says('There’s a tunnel from the pool. I had weights here Tuesdays.')], [1.2, says('Get off the wall!')], [1.7, says('Run!')]]);
  assert.deepEqual(texts(said).slice(0, 2), ['There’s a tunnel from the pool. I had weights here Tuesdays.', 'Get off the wall!']);
  assert.ok(Math.abs(said[1][0] - 2) < 0.04); assert.ok(said[2][0] >= said[1][0] + takes(said[1][1]));
});
test('the picture has four seconds in which nobody speaks, unless he must', () => {
  assert.deepEqual(hear([[1, tells('board/hits')], [1.1, says('Oh my God.')], [3, says('Look at that.')]]).map(([at, t]) => [Math.round(at), t]), [[5, 'Look at that.']]);
  assert.ok(hear([[1, tells('board/hits')], [1.1, says('Who is still up there?', true)]])[0][0] < 1.2);
});
test('what he has to know comes first and is not lost', () => {
  const said = texts(hear([[1, says('Okay. So now we just… sit here?')], [1.1, says('Fine.')], [1.2, says('Weights go in front of the south gate. Come on, push.')], [1.3, says('Three?', true)]]));
  assert.equal(said[1], 'Three?');
});
test('the same words are not said again at once, and a restart silences everybody', () => {
  assert.equal(hear([[1, says('Leave it. What for?')], [12, says('Leave it. What for?')]]).length, 1);
  assert.equal(hear([[1, says('Leave it. What for?')], [25, says('Leave it. What for?')]], 30).length, 2);
  const hint = Array.from({ length: 16 }, (_, i): [number, SimEvent] => [1 + i * 45, says('West, dear. Toward the sun.')]);
  assert.deepEqual(hear(hint, 720).map(([at]) => Math.round((at - 1) / 45)), [0, 1, 2, 4, 8], 'less and less often');
  assert.deepEqual(texts(hear([[1, says('That chain held six dogs. It’ll hold them.')], [1.1, says('Says who?')], [1.5, tells('restore')]])), ['That chain held six dogs. It’ll hold them.']);
});
