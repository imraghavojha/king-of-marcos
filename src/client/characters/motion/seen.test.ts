// A sprint is told from a jog in a single picture from behind, and he runs upright beside a wall. The goals were measured in films of RDR2 and GTA V, the
// same crop for them and for him: docs/LOCOMOTION-STUDY.md. What counts is seen from where the lens stands: tools/characters/locomotion/seen.ts.
import assert from 'node:assert/strict';
import test from 'node:test';
import { beside, sums } from '../../../../tools/characters/locomotion/pressed.ts';
import { seen, told } from '../../../../tools/characters/locomotion/seen.ts';
import { shots } from '../../../../tools/characters/locomotion/leaps.ts';
import { Button as K } from '../../../shared/types.ts';
import { B } from '../players/data.ts';
import { clipsHere } from './bench/today.ts';

const clips = { skip: clipsHere() ? false : 'the built clips of the players are not on this machine' };
test('sprinting the shoulders roll as in RDR2, the back between GTA V and RDR2, the elbows go back past the pack, and jogging much less', clips, () => {
  const s = seen(), run = s('sprint'), jog = s('jog');
  // Degrees and per cent of the trunk, from end to end. RDR2, rdr2-run 28 to 30 s: shoulders 19, back 20 across and 15 upright, elbows up and down 50 and 39, drop 12.6. The elbows as a lens 3.4 m behind him sees them.
  const near = (name: string, is: number, goal: number) => assert.ok(Math.abs(is / goal - 1) <= 0.2, `${name}: ${is.toFixed(1)}, RDR2 has ${goal}. ${told(run)}`);
  /* Critic ten sent the arm with the rifle forward, as GTA V has it, and there the shoulders tip by 13. */ assert.ok(run.tip[0] > 13 && run.tip[0] < 23, `shoulders: ${run.tip[0].toFixed(1)}, GTA V has 13, RDR2 19.3. ${told(run)}`); near('left elbow', run.elbowL[0], 50); near('right elbow', run.elbowR[0], 39);
  // Critic seven laid one ruler on both films from behind: the back tips 16 degrees in walk-10 and 11 in GTA V (gta5-moves 192.6 to 194.6 s), and 12 to 13 is the goal. The same ruler on a first walk-11 with 14.8 and 11.7 here read only 7 on its film, and walk-10 has 19.4 and 17.4 here: so 12 to 13 on film is about 17 and 15 here.
  assert.ok(run.edge[0] > 16 && run.edge[0] < 18.4, told(run)); assert.ok(run.upright[0] > 13.6 && run.upright[0] < 16.2, told(run));
  // The shoulder of the arm that is behind is the high one, in all of the films.
  const after = (a: number, b: number) => Math.abs(((a - b + 1.5) % 1) - 0.5); assert.ok(after(run.tip[2], run.elbowL[2]) > 0.4, told(run));
  // Chest and shoulders turn by as much jogging as sprinting since the back is calmer: the tip, the back and the elbows tell the two apart.
  for (const k of ['tip', 'edge', 'upright', 'elbowL', 'elbowR'] as const) assert.ok(jog[k][0] < run[k][0] * 0.75, `${k}: jog ${jog[k][0].toFixed(1)}, sprint ${run[k][0].toFixed(1)}`);
});
test('sprinting the pack stays over the road, the heel folds up behind him, and the free elbow is bent at a right angle with the hand before the hip', clips, () => {
  // In per cent of his height, from the films of critic seven: the pack of GTA V goes 2.3 to the side, walk-10's 5.6 (5.9 here), the goal is 3.5. The heel of GTA V comes up to 39, walk-10's to 24 (27 and 31 here, at the ankle).
  const r: { side: number; heel: number[]; elbow: number; hand: number }[] = []; shots([{ name: 'stand', time: 1 }, { name: 'sprint', move: [0, 1], keys: K.sprint, time: 4 }], {}, (a, t, leg) => {
    if (leg !== 'sprint' || t < 3) return; const p = a.pose.p, [x, y, z, w] = a.pose.q.subarray(B.pack * 4, B.pack * 4 + 4), to = (i: number, j: number) => [0, 1, 2].map((k) => p[i * 3 + k] - p[j * 3 + k]), u = to(B.upperarmL, B.forearmL), v = to(B.handL, B.forearmL);
    r.push({ side: p[B.pack * 3] + 0.2 * (x * y - w * z), heel: [p[B.footL * 3 + 1], p[B.footR * 3 + 1]], elbow: Math.acos((u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / Math.hypot(...u) / Math.hypot(...v)) * 180 / Math.PI, hand: p[B.pelvis * 3 + 2] - p[B.handL * 3 + 2] });
  });
  const wide = (v: number[]) => ((Math.max(...v) - Math.min(...v)) / 1.78) * 100, side = wide(r.map((b) => b.side)); assert.ok(side < 3.5, `the pack goes ${side.toFixed(1)} % to the side`);
  // Walk-12: up by another 5 % of his height, as critic eight asked beside gta5-moves 193.73 s; 38 and 43 in walk-11.
  for (const n of [0, 1]) { const up = (Math.max(...r.map((b) => b.heel[n])) / 1.78) * 100; assert.ok(up > 40 && up < 50, `heel ${n}: ${up.toFixed(0)} %`); }
  assert.ok(r.every((b) => b.elbow > 78 && b.elbow < 102), 'the free elbow'); assert.ok(Math.min(...r.map((b) => b.hand)) > -0.06, 'the hand stays before the hip');
});
test('pushed along a wall he runs upright: the carrying knee nearly straight, the trunk up and a little away from it', clips, () => {
  const s = sums(beside()), said = JSON.stringify(s); assert.ok(s.n > 40, said); assert.ok(s.knee < 28, said); assert.ok(s.head > 1.59, said); assert.ok(s.lean < 10, said); assert.ok(s.away > 1.5 && s.away < 6, said); assert.ok(s.jump < 2.5, said);
});
