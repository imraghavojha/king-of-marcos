import { fileURLToPath } from 'node:url';
// Through the lens, picture by picture: 100 seconds of a real game as it was played (mission 1, the run the critics saw) and the walks of the films, over the
// course, through the door and through the flats. The lens is never inside him, is near him only where there is no room behind him, he is never hidden, nothing before it is half gone.
// What goes away takes 0.15 s for it (TAKES in core/near.ts); so long, and no longer, something may be half gone or hide him.
import assert from 'node:assert/strict';
import test from 'node:test';
import { NEAREST } from '../../src/client/core/camera.ts';
import { TAKES } from '../../src/client/core/near.ts';
import { slower, sum, through, told } from '../../tools/characters/locomotion/through.ts';

const RUN16 = fileURLToPath(new URL('./run16.json.gz', import.meta.url));
/** Seconds he may be hidden altogether, how often a wall may be cut away, how often the lens may leap, seconds his back may stand large in the middle, and seconds the picture may look more than 30 degrees past his hand, and a wall right before the lens may cover a quarter of the picture: in a narrow corridor it does. run16 is the breach in mission 16, on a walk between battlements: there the lens once leapt to and fro 64 times. At 49.52 he lowers the gun between two walls with no room at either side: the lens is over his head for 0.13 s more, so that his head did not cover the crosshair, and then cuts to his side. */
const MAY: Record<string, { hidden: number; cuts: number; leaps: number; middle: number; turned: number; smear: number; longest?: number }> = {
  run20: { hidden: 0.6, cuts: 8, leaps: 0, middle: 0.5, turned: 1, smear: 0.7 }, run16: { hidden: 0.45, cuts: 10, leaps: 8, middle: 0.4, turned: 0.1, smear: 1.2, longest: 0.31 }, course: { hidden: 0, cuts: 2, leaps: 0, middle: 0, turned: 0, smear: 1.4 }, arba: { hidden: 0, cuts: 2, leaps: 0, middle: 0.75, turned: 0, smear: 1.7 },
  '2': { hidden: 0, cuts: 1, leaps: 0, middle: 0.1, turned: 0, smear: 0.1 }, '9': { hidden: 0, cuts: 11, leaps: 2, middle: 2.5, turned: 0.5, smear: 1.2 }, '12': { hidden: 0, cuts: 4, leaps: 0, middle: 0.5, turned: 0.2, smear: 0.25 },
};
/**
 * Seconds at a stretch, see `asked` in through.ts for what each means and who wrote it. WASTED: it comes in before a corner it turns round, waits a third of a second and goes out at 1.6 m/s, that is a second for the metre and a half;
 * longer and one walks behind a large head for nothing. IN_HIM: he takes 0.15 s to go and as long to come back; longer and he is gone. EDGED: on film half a second of half a face is a swing past it, a whole one a fault (06, `wall` 3 and the lockers).
 */
const WASTED = 1.2, INSIDE = 0.15, EDGED = 0.5;
const keepsOff = (s: ReturnType<typeof sum>, one = 1 / 60) => s.wasted <= WASTED + one && s.inHim <= INSIDE + one && s.edged <= EDGED + one;
for (const [name, may] of Object.entries(MAY)) test(`through the lens: ${name}`, { concurrency: true }, async () => {
  const all = await through(name === 'run16' ? RUN16 : name), s = sum(all), text = `${told(name, s)}\n${s.list.join('\n')}`, brief = TAKES + 0.035;
  assert.ok(s.seconds > 30, text); assert.ok(keepsOff(s), text); assert.ok(s.hidden <= may.hidden + 0.001 && s.longest <= (may.longest ?? brief), text);
  assert.ok(s.halves <= brief, text); assert.equal(s.close, 0, text); assert.ok(s.cuts <= may.cuts && s.leaps <= may.leaps && s.middle <= may.middle && s.turned <= may.turned && s.smear <= may.smear, text);
});
/** A slow machine draws the same way: beside the one with 60 pictures a second the lens neither swings past nor stays behind. Metres between the two at the same moment, and in how many pictures of a hundred they are more than half a metre apart: there the one went round him on the other side, or a moment earlier. The last rhythm is 17, 50, 117 and 17 ms, over and over: there the way of a long picture was once drawn in the short one after it, and the picture shook, 28 times in the flat. */
const RATES = [[2], [3], [4], [1, 3, 7, 1]];
for (const name of ['course', '9', 'arba']) test(`through the lens on a slow machine: ${name}`, { concurrency: true }, async () => {
  const fast = await through(name); for (const rhythm of RATES) {
    const slow = await through(name, { rhythm }), c = slower(fast, slow), s = sum(slow), text = `${rhythm.join()}: half ${c.half.toFixed(2)} m, most ${c.most.toFixed(2)}, off ${(c.off * 100).toFixed(1)} %, ${c.leaps} leaps\n${c.list.join('\n')}\n${told(name, s)}`;
    assert.ok(c.half < 0.08 && c.off < 0.08 && c.longest <= 1.5 && c.leaps <= 3, text); assert.ok(keepsOff(s, Math.max(...rhythm) / 60) && s.longest <= 0.13 && s.leaps <= 2, text);
  }
});
/** Only the lens before arm.ts asks NEAREST, and this goes with it. */
test('the lens before arm.ts keeps the distances that were asked of it', () => { assert.ok(NEAREST[1] >= 1.8 && NEAREST[0] >= 1.4); });
