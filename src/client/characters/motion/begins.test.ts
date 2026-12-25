// How he sets off to the side and backwards, how he runs so while he fires, and how he crouches after having walked. Numbers of the bench: tools/characters/locomotion/weight.ts.
import assert from 'node:assert/strict';
import test from 'node:test';
import type { Leg } from '../../../../tools/characters/locomotion/course.ts';
import { body, type Beat } from '../../../../tools/characters/locomotion/weight.ts';
import { Button as K } from '../../../shared/types.ts';
import { Animator } from '../players/animator.ts';
import { clipsHere } from './bench/today.ts';

const clips = { skip: clipsHere() ? false : 'the built clips of the players are not on this machine' }, F: [number, number] = [0, 1], mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const start = (move: [number, number]) => [{ calm: true }, {}, { keys: K.sprint }].flatMap((before) => [1, 1.17, 1.31, 1.48].map((long) => {
  const go = body([{ name: 'a', time: 0.8 }, { name: 'b', move: F, time: long, ...before }, { name: 'c', time: 1.9 }, { name: 'go', move, time: 1.3 }]).filter((b) => b.leg === 'go'), left = [0, 1].map((n) => { const i = go.findIndex((b) => !b.down[n]); return i < 0 ? 999 : i; }), first = left[0] <= left[1] ? 0 : 1, land = go.findIndex((b, i) => i > left[first] + 2 && b.down[first]);
  return { shoe: Math.max(...go.slice(0, land < 0 ? 60 : land).map((b) => b.feet[first])), thigh: Math.max(...go.filter((b) => b.t < 0.5).map((b) => b.thigh)), hangs: go.filter((b) => b.t < 0.8 && !b.down[0] && !b.down[1]).length / 60, lands: land < 0 ? 9 : go[land].t - go[left[first]].t };
}));
test('to the side and backwards he steps off: one shoe stays on the ground, the other is down again soon and not lifted like a hurdler', clips, () => {
  for (const [name, move, high, bent] of [['right', [1, 0], 0.16, 60], ['left', [-1, 0], 0.145, 55], ['backwards', [0, -1], 0.105, 45]] as [string, [number, number], number, number][]) {
    const all = start(move), of = (k: 'shoe' | 'thigh' | 'hangs' | 'lands') => mean(all.map((r) => r[k])), told = `${name}: shoe ${of('shoe')} m, thigh ${of('thigh')}, hangs ${of('hangs')} s, lands after ${of('lands')} s`;
    assert.ok(of('hangs') < 0.12, told); assert.ok(of('lands') < 0.25, told); assert.ok(of('shoe') < high, told); assert.ok(of('thigh') < bent, told);
  }
});
/** The bench fires no shots the body hears of, so it is told. */
function firing(legs: Leg[]): Beat[] { const was = Animator.prototype.update, a = Animator.prototype as unknown as { update(...x: unknown[]): void }; a.update = function (this: { sinceShot: number }, ...x) { this.sinceShot = 0; (was as (...y: unknown[]) => void).apply(this, x); }; try { return body(legs); } finally { Animator.prototype.update = was; } }
test('running backwards or sideways while he fires he takes short flat steps and does not do the splits', clips, () => {
  for (const [name, move] of [['backwards', [0, -1]], ['right', [1, 0]], ['left', [-1, 0]]] as [string, [number, number]][]) {
    const r = firing([{ name: 'a', time: 1 }, { name: 'go', move, shots: 0.12, time: 2.2 } as Leg]).filter((b) => b.leg === 'go' && b.t > 0.9), most = (f: (b: Beat) => number) => Math.max(...r.map(f)), apart = most((b) => Math.hypot(b.at[0][0] - b.at[1][0], b.at[0][2] - b.at[1][2])), toe = most((b) => Math.max(...b.feet)), thigh = most((b) => b.thigh), told = `${name}: apart ${apart} m, toe ${toe} m high, thigh ${thigh}`;
    assert.ok(most((b) => b.v) > 3, `he runs: ${told}`); assert.ok(apart < 1.3, told); assert.ok(thigh < 80, told);
    // Backwards the shoes stay low. To the side at 3.5 m/s his hips are turned sixty degrees towards the way (walk-12) and he jogs: there the heel folds up behind him as in any jog, 31 to 33 cm.
    assert.ok(toe < (name === 'backwards' ? 0.24 : 0.36), told);
  }
});
// Out of a sprint he slides first and comes up from that to the crouch.
test('he stays down when he crouches after having walked, run or sprinted', clips, () => {
  for (const [name, before] of Object.entries({ aiming: { move: F, keys: K.aim, time: 1.6 }, jogging: { move: F, time: 1.6 }, sprinting: { move: F, keys: K.sprint, time: 2 } })) for (const keys of [K.crouch, K.crouch | K.aim]) {
    const r = body([{ name: 'a', time: 0.5 }, { name: 'b', ...before }, { name: 'go', keys, time: 1.8 }]).filter((b) => b.leg === 'go' && b.t > (name === 'sprinting' ? 1.1 : 0.7)), high = Math.max(...r.map((b) => b.head)); assert.ok(high < 1.27, `after ${name} his head is at ${high} m`);
  }
});
