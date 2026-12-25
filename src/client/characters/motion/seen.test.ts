// A sprint is told from a jog in a single picture from behind, and he runs upright beside a wall. The goals were measured in films of RDR2 and GTA V, the
// same crop for them and for him: docs/LOCOMOTION-STUDY.md. What counts is seen from where the lens stands: tools/characters/locomotion/seen.ts.
import assert from 'node:assert/strict';
import test from 'node:test';
import { beside, sums } from '../../../../tools/characters/locomotion/pressed.ts';
import { seen, told } from '../../../../tools/characters/locomotion/seen.ts';
import { clipsHere } from './bench/today.ts';

const clips = { skip: clipsHere() ? false : 'the built clips of the players are not on this machine' };
test('sprinting his back rolls as one piece and the elbows go back past the pack, as in RDR2, and jogging much less', clips, () => {
  const s = seen(), run = s('sprint'), jog = s('jog');
  // Degrees and per cent of the trunk, from end to end. RDR2, rdr2-run 28 to 30 s: shoulders 19, back 20 across and 15 upright, elbows up and down 50 and 39, drop 12.6. The elbows as a lens 3.4 m behind him sees them.
  const near = (name: string, is: number, goal: number) => assert.ok(Math.abs(is / goal - 1) <= 0.2, `${name}: ${is.toFixed(1)}, RDR2 has ${goal}. ${told(run)}`);
  near('shoulders', run.tip[0], 19.3); near('back, across', run.edge[0], 20.4); near('back, upright', run.upright[0], 15.1); near('left elbow', run.elbowL[0], 50); near('right elbow', run.elbowR[0], 39);
  // The shoulder of the arm that is behind is the high one, in all of the films.
  const after = (a: number, b: number) => Math.abs(((a - b + 1.5) % 1) - 0.5); assert.ok(after(run.tip[2], run.elbowL[2]) > 0.4, told(run));
  for (const k of ['against', 'chest', 'tip', 'edge', 'upright', 'elbowL', 'elbowR'] as const) assert.ok(jog[k][0] < run[k][0] * 0.75, `${k}: jog ${jog[k][0].toFixed(1)}, sprint ${run[k][0].toFixed(1)}`);
});
test('pushed along a wall he runs upright: the carrying knee nearly straight, the trunk up and a little away from it', clips, () => {
  const s = sums(beside()), said = JSON.stringify(s); assert.ok(s.n > 40, said); assert.ok(s.knee < 28, said); assert.ok(s.head > 1.59, said); assert.ok(s.lean < 10, said); assert.ok(s.away > 1.5 && s.away < 6, said); assert.ok(s.jump < 2.5, said);
});
