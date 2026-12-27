import assert from 'node:assert/strict';
import test from 'node:test';
import { ready } from '../../../../tools/characters/physical/course.ts';
import { Animator } from '../players/animator.ts';
import type { StuntFrame } from '../players/stunts.ts';
import { clipsHere } from './bench/today.ts';

test('a friend retreating from the lip keeps hold until the knee comes over', { skip: !clipsHere() }, async () => {
  const { rig } = await ready('assets/built/characters/players');
  const above = new Animator(rig), below = new Animator(rig);
  for (const a of [above, below]) {
    for (let j = 3; j < a.pose.local.length; j += 4) a.pose.local[j] = 1;
    rig.solve(a.pose);
  }
  for (let i = 0; i <= 46; i++) {
    const up = i / 60, high = 2 - Math.min(up / 0.5, 1) * 1.35;
    const inside = 0.35 + 0.83 * up, outside = 0.32 - Math.max(0, up - 0.45);
    const frame: StuntFrame = { kind: 'grip', time: up * 1.5, part: up, up, deep: 0, side: 0,
      rise: 0, armed: false, slope: 0, out: 0, shift: 0, top: 0, look: 0, lift: 0 };
    above.stunts.grip(rig, above.pose, { ...frame, edge: -inside }, 1);
    below.stunts.pullUp(rig, below.pose, { ...frame, kind: 'lift', edge: -outside }, high);
    const a = above.stunts.hands.L, b = below.stunts.hands.L;
    if (up <= 0.6) {
      assert.equal(a.on, 1);
      assert.equal(b.on, 1);
      // Opposite headings. Express both wrists relative to the same lip.
      const d = Math.hypot(a.p[0] + b.p[0], a.p[1] - b.p[1] + high, inside + a.p[2] + outside + b.p[2]);
      assert.ok(d < 0.1, `wrists ${d} m apart at ${up}`);
    } else if (up >= 0.76) {
      assert.equal(a.on, 0);
      assert.equal(b.on, 0);
    }
  }
});
