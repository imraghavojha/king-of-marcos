import assert from 'node:assert/strict';
import test from 'node:test';
import { CRITIC } from '../../../../tools/characters/locomotion/course.ts';
import { shots } from '../../../../tools/characters/locomotion/leaps.ts';
import { clipsHere } from './bench/today.ts';
import { B } from '../players/data.ts';

// Rear-view comparison, critic 11. The GTA walk takes about 32 pictures at 30 Hz.
// Compare successive contacts of the same shoe, including one-picture contacts.
//
// Until 31 December 2026 this read the older gait's own flags with `body.drawn = false`, and passed while the body on the
// screen set every other step down twice, 0.2 s apart. Now it looks at the shoes as they are drawn: one stands while its
// ball does not move over the ground. The limits are the old ones, and no shoe may come down twice in half a cycle.
for (const rate of [60, 30, 20, 15]) {
  test(`the walk has continuous support and two steps per second at ${rate} Hz`, { skip: !clipsHere() }, () => {
    const contacts: number[][] = [[], []], stood = [true, true];
    let was: number[][] | null = null, before = 0, ankleWidth = 0, stands_ = 0;
    shots(CRITIC.slice(0, 8), {}, (a, t, leg, s) => {
      // A tenth of a second after he stands: since 1 January 2027 he stands 0.17 s after the key and not 0.23, and the last shoe comes down just then.
      if (leg === 'jog stops' && !stands_ && Math.hypot(s.state.velocity[0], s.state.velocity[2]) < 0.05) stands_ = t;
      if (stands_ && !ankleWidth && t >= stands_ + 0.1)
        ankleWidth = Math.abs(a.pose.p[B.footL * 3] - a.pose.p[B.footR * 3]);
      if (leg !== 'walk' || t < 2.1 || t > 4.55) return;
      const p = a.pose.p, c = Math.cos(a.yaw), n = Math.sin(a.yaw);
      const balls = [B.toeL, B.toeR].map((b) => [s.position[0] + c * p[b * 3] + n * p[b * 3 + 2], s.position[2] + c * p[b * 3 + 2] - n * p[b * 3]]);
      if (was) {
        const stands = balls.map((b, k) => Math.hypot(b[0] - was![k][0], b[1] - was![k][1]) / (t - before) < 0.5);
        assert.ok(stands.some(Boolean), `both shoes on their way at ${t.toFixed(2)}`);
        for (const k of [0, 1]) { if (stands[k] && !stood[k]) contacts[k].push(t); stood[k] = stands[k]; }
      }
      was = balls; before = t;
    }, 60 / rate);
    const cycles = contacts.flatMap((times) => times.slice(1).map((t, i) => t - times[i]));
    assert.ok(cycles.length >= 2);
    assert.ok(Math.min(...cycles) > 0.6, `a shoe came down again after ${Math.min(...cycles).toFixed(2)} s`);
    const mean = cycles.reduce((sum, t) => sum + t, 0) / cycles.length;
    assert.ok(mean >= 0.92 && mean <= 1.1, `cycle of ${mean} s`);
    assert.ok(ankleWidth >= 0.20 && ankleWidth <= 0.4, `jog stop stance ${ankleWidth} m`);
  });
}
