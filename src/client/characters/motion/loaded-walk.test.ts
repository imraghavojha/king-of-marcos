import assert from 'node:assert/strict';
import test from 'node:test';
import { CRITIC } from '../../../../tools/characters/locomotion/course.ts';
import { shots } from '../../../../tools/characters/locomotion/leaps.ts';
import { clipsHere } from './bench/today.ts';
import { B } from '../players/data.ts';
import { body } from '../../../../tools/characters/locomotion/recorded.ts';

// These describe the older gait, not the body the game draws: see recorded.ts. Open, to be moved over.
body.drawn = false;

// Rear-view comparison, critic 11. The GTA walk takes about 32 pictures at 30 Hz.
// Compare successive contacts of the same shoe, including one-picture contacts.
for (const rate of [60, 30, 20, 15]) {
  test(`recorded walk has continuous support and two steps per second at ${rate} Hz`, { skip: !clipsHere() }, () => {
    const contacts: number[][] = [[], []], last = [true, true];
    let frames = 0, ankleWidth = 0;
    shots(CRITIC.slice(0, 8), {}, (a, t, leg) => {
      if (leg === 'jog stops' && !ankleWidth && Math.hypot(a.going.vx, a.going.vz) < 0.05) {
        ankleWidth = Math.abs(a.pose.p[B.footL * 3] - a.pose.p[B.footR * 3]);
      }
      if (leg !== 'walk' || t < 2.1 || t > 4.55) return;
      assert.ok(a.walk && a.going.recorded, 'the recorded take must be active');
      assert.ok(a.going.down.some(Boolean), `both shoes in the air at ${t}`);
      for (let n = 0; n < 2; n++) {
        if (frames && a.going.down[n] && !last[n]) contacts[n].push(t);
        last[n] = a.going.down[n];
      }
      frames++;
    }, 60 / rate);
    const cycles = contacts.flatMap(times => times.slice(1).map((t, i) => t - times[i]));
    assert.ok(cycles.length >= 2);
    const mean = cycles.reduce((sum, t) => sum + t, 0) / cycles.length;
    assert.ok(mean >= 0.92 && mean <= 1.1, `cycle of ${mean} s`);
    assert.ok(ankleWidth >= 0.20 && ankleWidth <= 0.4, `jog stop stance ${ankleWidth} m`);
  });
}
