// What critic four measured on real falls (reports/critique/physical-4.md), so that it does not creep back: death is one fall, a blast folds him and throws his arms up, a fast car rolls him on
// instead of sitting him up, and nobody is drawn back to where the blow came from. At every rhythm, from four sides.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { gait } from '../../src/shared/gait.ts';
import { RHYTHMS } from '../../tools/characters/physical/rates.ts';
import { real, type Real } from '../../tools/characters/physical/real.ts';

const skip = existsSync('assets/built/characters/players/motion.json') ? false : 'the players are not built here';
type How = Partial<{ last: boolean; dist: number; speed: number; body: 1 | 2 }>;
const all = async (cause: 'blast' | 'car', how: How, look: (r: Real, what: string, picture: number) => void) => {
  gait.on = true;
  for (const [name, rhythm] of Object.entries(RHYTHMS)) { const rows: Real[] = []; for (const from of [0, 90, 180, 270]) { const r = await real(cause, from, 1, { rhythm, ...how }); rows.push(r); const what = `${cause} from ${from}, ${name}`; assert.ok(r.floored > 0, `${what}: nothing threw him`); assert.equal(r.lost, 0, `${what}: the body was lost`); look(r, what, Math.max(...rhythm) / 1000); } }
};

test('whoever loses his last health to a blast falls once: he does not rise again and does not come back', { skip }, async () => {
  for (const dist of [1.2, 2.4]) await all('blast', { last: true, dist }, (r, what, picture) => {
    assert.ok(r.down > 0.3 && r.down < (picture > 0.04 ? 1.1 : 0.85) + picture /* at 20 pictures a second and fewer he comes down on his knees first and lies after 1.15 s */, `${what}, ${dist} m: his hips were down after ${r.down} s`);
    assert.ok(r.rises < 16, `${what}, ${dist} m: his chest rose again by ${r.rises} cm`); assert.ok(r.back < 35, `${what}, ${dist} m: he came back by ${r.back} cm`); assert.ok(r.tilt < 45, `${what}, ${dist} m: his trunk stood ${r.tilt} degrees up after he was down`);
  });
});
test('a blast beside him folds him in the air and throws his arms up', { skip }, async () => {
  await all('blast', { dist: 1.2 }, (r, what, picture) => { assert.ok(r.line > 12, `${what}: straight as a plank, ${r.line} degrees`); assert.ok(r.arms <= 0.3 + picture, `${what}: a hand was up only after ${r.arms} s`); assert.ok(r.tilt < 30, `${what}: his trunk stood ${r.tilt} degrees up after he was down`); assert.ok(r.back < 20, `${what}: he came back by ${r.back} cm`); });
});
test('a fast car rolls him on: he does not sit up in front of it', { skip }, async () => {
  await all('car', { speed: 55 / 3.6 }, (r, what) => { assert.ok(r.tilt < 60, `${what}: his trunk stood ${r.tilt} degrees up after he was down`); assert.ok(r.rises < 45, `${what}: his chest rose again by ${r.rises} cm`); /* From the first touch of hips, chest or head: whoever tumbles has his hips high until he has nearly stopped. Measured at least 1.8. */ assert.ok(r.rolled > 1.5, `${what}: he stopped after ${r.rolled} m`); });
});
test('step (a) alone: his body never lays anybody down, and with both it tells the camera as long as he lies', { skip }, async () => {
  gait.on = true;
  for (const [cause, how] of [['blast', { dist: 1.2 }], ['blast', { dist: 2.4, last: true }], ['car', {}], ['horse', {}]] as const) {
    const one = await real(cause, 90, 1, { ...how, body: 1 }), two = await real(cause, 90, 1, { ...how, body: 2 });
    assert.ok(one.floored > 0 && two.floored > 0, `${cause}: nothing threw him`); assert.equal(one.lay, 0, `${cause}: his body lay for ${one.lay} s`); assert.equal(one.tells, 0, `${cause}: the camera follows a body that does not have him`);
    assert.ok(two.lay > 0.8 && two.tells >= two.lay, `${cause}: he lay for ${two.lay} s, the camera knew of ${two.tells} s`);
  }
});
