import assert from 'node:assert/strict';
import test from 'node:test';
import { B } from '../../src/client/characters/players/data.ts';
import { clipsHere } from '../../src/client/characters/motion/bench/today.ts';
import { Button } from '../../src/shared/types.ts';
import { shots } from '../../tools/characters/locomotion/leaps.ts';

const clips = { skip: !clipsHere() };
function climb(run: boolean, every = 1, angle = 0, approach = 1) {
  const pictures: { hip: number; sim: number; right: number[]; left: number[]; time: number }[] = [];
  const stride = run ? { move: [0, 1] as [number, number], keys: Button.sprint } : {};
  // A shed with a 1.6 m lip at z = 0. Record the solved skeleton in the world, after blending.
  shots([{ name: 'approach', time: angle ? 1.38 : approach, flick: [angle, 0.3], ...stride }, { name: 'up', time: 0.1, ...stride, keys: Button.jump | (stride.keys ?? 0) }, { name: 'stand', time: 1.5 }], {}, (a, t, _, s) => {
    if (!a.vaults.on) return;
    const p = a.pose.p, y = s.position[1], toe = (b: number) => [y + p[3 * b + 1], s.position[2] + Math.cos(a.yaw) * p[3 * b + 2] - Math.sin(a.yaw) * p[3 * b]];
    pictures.push({ hip: y + p[3 * B.pelvis + 1], sim: y, right: toe(B.toeR), left: toe(B.toeL), time: t - approach });
  }, every, {
    groundHeight: (_, z, max = Infinity) => z <= 0 && z >= -3 && max >= 1.6 ? 1.6 : 0,
    blocked: (_, y, z, r) => z - r <= 0 && z + r >= -3 && y + 0.39 < 1.6,
  }, [0, 0, run ? 4 + 6 * (approach - 1) : 0.5]);
  assert.ok(pictures.length > 40 / every);
  return pictures;
}

test('standing climb loads both feet for 80–100 ms while the simulation already rises', clips, () => {
  for (const every of [1, 2]) {
    const frames = climb(false, every), first = frames[0], bottom = frames.reduce((a, b) => a.hip < b.hip ? a : b);
    const dip = first.hip - bottom.hip;
    assert.ok(dip >= 0.12 && dip <= 0.18, `dip ${dip} m`);
    assert.ok(bottom.time >= 0.079 && bottom.time <= 0.101, `bottom at ${bottom.time} s`);
    assert.ok(bottom.sim > 0.2 && frames[1].sim > first.sim);
    for (const p of frames.filter(f => f.time <= bottom.time))
      for (const foot of [p.left, p.right]) assert.ok(Math.abs(foot[0]) < 0.045, `toe ${foot[0]} m above floor`);
  }
});

for (const approach of [0, 1, 2]) test(`climbing after ${approach} s of run-up, each boot braces in turn while the hips rise`, clips, () => {
  const frames = climb(!!approach, 1, 0, approach || 1);
  let last = 0;
  for (const side of ['right', 'left'] as const) {
    const i = frames.findIndex((p, i) => {
      const span = frames.slice(i, i + 6);
      return p.time > last && span.length === 6 && span[5].hip - p.hip > 0.1 &&
        span.every(f => f[side][0] > 0.4 && f[side][0] < 1.4 && f[side][1] >= -0.015 && f[side][1] < 0.05 && Math.abs(f[side][0] - p[side][0]) < 0.035);
    });
    assert.ok(i >= 0, `no planted ${side} toe`);
    last = frames[i + 5].time;
  }
});

test('approaching obliquely, the first half tick stays grounded and both feet find the actual face', clips, () => {
  for (const angle of [-0.29, 0.29]) {
    const frames = climb(false, 1, angle);
    assert.ok(frames[0].sim > 0.03, String(frames[0].sim));
    for (const f of frames.filter(f => f.time < 0.12))
      assert.ok(Math.max(f.left[0], f.right[0]) < 0.045, 'boots left the ground before pushing off');
    for (const side of ['right', 'left'] as const) {
      const on = frames.filter(f => f[side][0] > 0.55 && f[side][0] < 1.35);
      assert.ok(on.length >= 6);
      assert.ok(on.every(f => f[side][1] > -0.02), `${side} through the face`);
      assert.ok(on.filter(f => f[side][1] < 0.055).length >= 6, `${side} short of the face`);
    }
  }
});
