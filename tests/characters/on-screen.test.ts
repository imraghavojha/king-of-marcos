// What is on the screen, asked of the joints that are drawn and not of a solver behind them: knocked down alive, the roll after a dive, looking ahead with bent knees.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { B } from '../../src/client/characters/players/data.ts';
import type { Rig } from '../../src/client/characters/players/skeleton.ts';
import { Animator, type Shown } from '../../src/client/characters/players/animator.ts';
import { knocked } from '../../tools/characters/locomotion/knocked.ts';
import { rotate } from '../../src/client/characters/players/maths.ts';
import { POSES, starts } from '../../tools/characters/physical/starts.ts';

const skip = existsSync('assets/built/characters/players/motion.json') ? false : 'the players are not built here';
/** Every picture of somebody who does what `pose` says for so many ticks. */
async function watch(pose: string, ticks: number, each: (a: Animator, s: Shown, n: number) => void) {
  const { update } = Animator.prototype, was = POSES[pose].at; let n = 0; POSES[pose].at = ticks;
  Animator.prototype.update = function (dt, s, ...rest) { update.call(this, dt, s, ...rest); each(this, s, n++); };
  try { await starts(pose, 'shove', 0); } finally { Animator.prototype.update = update; POSES[pose].at = was; }
}
test('knocked down alive the physical body is drawn, and nothing of him is in the ground', { skip }, async () => {
  // With the recorded falls, as they were drawn from 27 to 31 December, 6 to 12 cm of him were.
  const bad: string[] = [];
  for (const cause of ['car', 'blast'] as const) for (const from of [0, 90, 180, 270]) { const r = (await knocked(cause, from))!; if (r.physical < 30 || r.sunk > 3) bad.push(`${cause} from ${from}: ${r.sunk.toFixed(1)} cm at ${r.sunkAt.toFixed(2)} s, ${r.physical} pictures`); }
  assert.deepEqual(bad, []);
});
test('out of a dive he rolls over his shoulders, not through the floor, and gets up over his feet', { skip }, async () => {
  // His head was 12 cm in the floor, and he rose like a plank with both legs out before him.
  let deep = 9, wide = 0, rises = false, up = 0;
  await watch('afterDive', 110, (a, s, n) => {
    if (n < 90 || n > 175) return; const { p } = a.pose; for (const j of [B.pelvis, B.chest, B.neck, B.head]) deep = Math.min(deep, s.position[1] + p[j * 3 + 1] - 0.09);
    if (a.rolls) rises = true; if (!rises || n < 130 || p[1] < 0.42 || p[1] > 0.8) return;
    // As soon as his hips are off the ground his weight is over a shoe.
    up++; wide = Math.max(wide, Math.min(...[B.footL, B.footR].map((j) => Math.hypot(p[j * 3] - p[0], p[j * 3 + 2] - p[2]))));
  });
  assert.ok(deep > -0.02, `${(deep * 100).toFixed(1)} cm`); assert.ok(up > 3, `${up} pictures of him getting up`); assert.ok(wide < 0.35, `the nearer shoe is ${(wide * 100).toFixed(0)} cm from under him`);
});
test('with bent knees he looks where he goes and not at the floor', { skip }, async () => {
  // The recorded man folds double: his ribs 67 degrees forward, his face 40 degrees down, his head 33 cm over his hips.
  for (const pose of ['kneels', 'kneelsAiming', 'sneaks']) await watch(pose, 60, (a, _, n) => {
    if (n < 90 || n > 115) return; const { p, q } = a.pose, nods = (j: number) => { const [x, y, z, w] = q.subarray(j * 4, j * 4 + 4); return Math.asin(Math.max(-1, Math.min(1, -2 * (y * z - w * x)))) * 180 / Math.PI; };
    const head = nods(B.head), ribs = nods(B.chest), high = p[B.head * 3 + 1] - p[1]; assert.ok(head > -15, `${pose}: his face ${head.toFixed(0)} degrees down`); assert.ok(ribs > -45, `${pose}: his ribs ${ribs.toFixed(0)}`); assert.ok(high > 0.5, `${pose}: his head ${(high * 100).toFixed(0)} cm over his hips`);
  });
});
test('through a dive and a roll the gun is in his hand and not beside it', { skip }, async () => {
  // The drawn hand was held back by its joints while the gun went where the clip's hand was: 36 cm apart as he leapt, 45 as he rose.
  let gap = 0, seen = 0; const v = new Float32Array(3);
  await watch('afterDive', 110, (a, s, n) => {
    if (n < 75 || n > 200) return; seen++; const g = (a as unknown as { rig: Rig }).rig.grips[s.state.weapon].main.R.p, { p } = a.pose, k = B.handR * 3, c = Math.cos(a.yaw), t = Math.sin(a.yaw), m = a.mountPosition; rotate(v, 0, a.mountQuaternion, 0, g[0], g[1], g[2]);
    gap = Math.max(gap, Math.hypot(v[0] + m[0] - s.position[0] - c * p[k] - t * p[k + 2], v[1] + m[1] - s.position[1] - p[k + 1], v[2] + m[2] - s.position[2] - c * p[k + 2] + t * p[k]));
  });
  assert.ok(seen > 100); assert.ok(gap < 0.01, `${(gap * 100).toFixed(1)} cm`);
});
