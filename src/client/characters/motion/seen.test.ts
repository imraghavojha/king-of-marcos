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
test('sprinting the shoulders roll as in the films, the back as in GTA V, free arms swing through, and jogging much less', clips, () => {
  // What is measured is the body the game draws. Until 31 December 2026 this ruler was laid on the older gait, which nobody sees any more since the recorded motion has his legs and trunk: that one carried
  // a rifle in one hand and swung both elbows up and down by RDR2's 50 and 39 per cent. Now both hands stay on a long gun, so the swing is asked for where the arms are free, and forwards and back.
  const s = seen(), run = s('sprint'), jog = s('jog'), f = seen(true), free = f('sprint'), easy = f('jog');
  // Degrees and per cent of the trunk, from end to end. RDR2, rdr2-run 28 to 30 s: shoulders 19. GTA V: shoulders 13, back 11 (gta5-moves 192.6 to 194.6 s).
  for (const r of [run, free]) assert.ok(r.tip[0] > 13 && r.tip[0] < 23, `shoulders: ${r.tip[0].toFixed(1)}, GTA V has 13, RDR2 19.3. ${told(r)}`);
  // 16 to 18.4 stood here for the older figure: its film showed 5 degrees less than this ruler. The pack hangs on another back now, and the goal is the film's own number.
  for (const k of ['edge', 'upright'] as const) assert.ok(Math.abs(run[k][0] / 11 - 1) <= 0.2, `${k}: ${run[k][0].toFixed(1)}, GTA V has 11. ${told(run)}`);
  assert.ok(free.elbows[0] > 45, `elbows: ${free.elbows[0].toFixed(1)} forwards and back. ${told(free)}`);
  // The shoulder of the arm that is behind is the high one, in all of the films.
  const after = (a: number, b: number) => Math.abs(((a - b + 1.5) % 1) - 0.5); assert.ok(after(free.tip[2], free.elbows[2]) > 0.4, told(free));
  // Chest and shoulders turn by as much jogging as sprinting since the back is calmer: the tip, the back and the elbows tell the two apart.
  for (const k of ['tip', 'edge', 'upright'] as const) assert.ok(jog[k][0] < run[k][0] * 0.75, `${k}: jog ${jog[k][0].toFixed(1)}, sprint ${run[k][0].toFixed(1)}`);
  assert.ok(easy.elbows[0] < free.elbows[0] * 0.75, `elbows: jog ${easy.elbows[0].toFixed(1)}, sprint ${free.elbows[0].toFixed(1)}`);
});
test('sprinting the pack stays over the road, the heel folds up behind him, and the free elbow is bent at a right angle with the hand before the hip', clips, () => {
  // In per cent of his height, from the films of critic seven: the pack of GTA V goes 2.3 to the side, walk-10's 5.6 (5.9 here), the goal is 3.5. The heel of GTA V comes up to 39, walk-10's to 24 (27 and 31 here, at the ankle).
  // Since the recorded motion runs, both hands stay on a long gun in a sprint. An arm is free when he has none: so the elbow is looked at with bare hands, and with the carbine that the other hand does not leave it.
  const sprints = (bare: boolean) => { const r: { side: number; heel: number[]; elbow: number; hand: number; apart: number }[] = []; shots([{ name: 'stand', time: 1 }, { name: 'sprint', move: [0, 1], keys: K.sprint, time: 4 }], {}, (a, t, leg, s) => {
    if (bare) s.state.unarmed = true; if (leg !== 'sprint' || t < 3) return; const p = a.pose.p, [x, y, z, w] = a.pose.q.subarray(B.pack * 4, B.pack * 4 + 4), to = (i: number, j: number) => [0, 1, 2].map((k) => p[i * 3 + k] - p[j * 3 + k]), u = to(B.upperarmL, B.forearmL), v = to(B.handL, B.forearmL);
    r.push({ side: p[B.pack * 3] + 0.2 * (x * y - w * z), heel: [p[B.footL * 3 + 1], p[B.footR * 3 + 1]], elbow: Math.acos((u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / Math.hypot(...u) / Math.hypot(...v)) * 180 / Math.PI, hand: p[B.pelvis * 3 + 2] - p[B.handL * 3 + 2], apart: Math.hypot(...to(B.handL, B.handR)) });
  }); return r; }, r = sprints(false), free = sprints(true);
  const wide = (v: number[]) => ((Math.max(...v) - Math.min(...v)) / 1.78) * 100, side = wide(r.map((b) => b.side)); assert.ok(side < 3.5, `the pack goes ${side.toFixed(1)} % to the side`);
  // Walk-12: up by another 5 % of his height, as critic eight asked beside gta5-moves 193.73 s; 38 and 43 in walk-11.
  for (const n of [0, 1]) { const up = (Math.max(...r.map((b) => b.heel[n])) / 1.78) * 100; assert.ok(up > 40 && up < 50, `heel ${n}: ${up.toFixed(0)} %`); }
  assert.ok(free.every((b) => b.elbow > 78 && b.elbow < 102), 'the free elbow'); assert.ok(Math.min(...free.map((b) => b.hand)) > -0.06, 'the hand stays before the hip');
  const apart = r.map((b) => b.apart); assert.ok(Math.max(...apart) - Math.min(...apart) < 0.03, `the hands on the gun: ${Math.min(...apart).toFixed(3)} to ${Math.max(...apart).toFixed(3)} m apart`);
});
test('pushed along a wall he runs upright: the carrying knee nearly straight, the trunk up and a little away from it', clips, () => {
  const s = sums(beside()), said = JSON.stringify(s); assert.ok(s.n > 40, said); assert.ok(s.knee < 28, said); /* 1.59 m was the older figure's. The one that is drawn has his head at 1.59 when he stands still: he must not duck by more than a bent knee. */ assert.ok(s.under < 0.03, said); assert.ok(s.lean < 10, said); assert.ok(s.away > 1.5 && s.away < 6, said); assert.ok(s.jump < 2.5, said);
});
