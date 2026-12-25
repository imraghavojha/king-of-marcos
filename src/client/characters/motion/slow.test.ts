// He runs upright on a slow machine too. All other tests of his body draw 60 pictures a second; with walk-11 he ran head down at 30 and fewer (bend.ts, a spring
// reckoned in steps too long for it), and none of them saw it. At 15 a second he still tumbles in the fight, as he did before walk-11.
import assert from 'node:assert/strict';
import test from 'node:test';
import { CRITIC } from '../../../../tools/characters/locomotion/course.ts';
import { FIGHT, shots } from '../../../../tools/characters/locomotion/leaps.ts';
import { B } from '../players/data.ts';
import { clipsHere } from './bench/today.ts';

const clips = { skip: clipsHere() ? false : 'the built clips of the players are not on this machine' };
for (const slow of [2, 3]) test(`at ${60 / slow} pictures a second his head stays over his hips`, clips, () => {
  for (const [legs, haps] of [[CRITIC, {}], [FIGHT, undefined]] as const) {
    let most = 0, when = '', n = 0; shots(legs, haps, (a, t, leg) => { if (t < 0.5) return; n++; const p = a.pose.p, h = B.head * 3, q = B.pelvis * 3, tilt = (Math.atan2(Math.hypot(p[h] - p[q], p[h + 2] - p[q + 2]), p[h + 1] - p[q + 1]) * 180) / Math.PI; if (!(tilt <= most)) { most = tilt; when = `${t.toFixed(1)} s, ${leg}`; } }, slow);
    assert.ok(n > 300 && most < 45, `${most.toFixed(0)} degrees at ${when}`);
  }
});
