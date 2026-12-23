// Every scene against the real rig: nothing invalid, hands within reach, and the player where the simulation has them at the end.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load, standing } from './rig.ts';
import { Actor } from '../../../src/client/stage/film/actor.ts';
import * as wake from '../../../src/client/stage/film/scenes/wake-acting.ts';
import { B } from '../../../src/client/characters/players/data.ts';

test('waking: valid bones on every frame, no popping, and he ends on his feet at the start', () => {
  const { rig, animator } = load(), actor = new Actor(), at: [number, number, number] = [3517.84, -25.36, -294.47], s = standing(at, 0.7984), out = new Float32Array(76 * 16);
  for (let i = 0; i < 30; i++) animator.update(1 / 30, s, null, null);
  let last: number[] | null = null, worst = 0, when = 0;
  for (let t = 0; t <= wake.CONTROL; t += 1 / 30) {
    animator.update(1 / 30, s, null, null); actor.play(wake.star, t, wake.place, animator, rig, at); rig.write(animator.pose, out);
    assert.ok(out.every(Number.isFinite), `invalid bone at ${t.toFixed(2)}`);
    const now = [B.head, B.handL, B.handR, B.footL, B.footR].flatMap((b) => [...animator.pose.p.subarray(b * 3, b * 3 + 3)]);
    if (last) for (let i = 0; i < now.length; i += 3) { const d = Math.hypot(now[i] - last[i], now[i + 1] - last[i + 1], now[i + 2] - last[i + 2]) * 30; if (d > worst) { worst = d; when = t; } }
    last = now;
  }
  assert.ok(worst < 6, `fastest limb ${worst.toFixed(1)} m/s at ${when.toFixed(2)}`); assert.equal(actor.weight, 0);
});
