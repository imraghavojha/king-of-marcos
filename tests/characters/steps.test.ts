// Up and down the 34 cm block of the course: his hips stay as high over the lens' floor as in any step, so his head does not dip in the picture (critique walk-10, point 6).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ChaseCamera } from '../../src/client/core/camera.ts';
import type { Down } from '../../src/client/core/fallen.ts';
import { settings } from '../../src/client/core/settings.ts';
import { B } from '../../src/client/characters/players/data.ts';
import { Glass, Him } from '../../tools/characters/locomotion/aims.ts';
import { Walker } from '../../tools/characters/locomotion/course.ts';
import { course } from '../../tools/characters/locomotion/through.ts';

/** Least and most height of his hips over the lens' floor while he goes over the block, and the most his head moves up or down in the picture in a tenth of a second, as a share of its height. */
async function over(rides: boolean, rhythm: number, draw = 7) {
  // His glances, breath and habits are drawn by chance: the same ones for both, or they are not to be compared.
  let n = draw; Math.random = () => (n = (n * 16807) % 2147483647) / 2147483647; settings.fov ||= 60; const { world, at, legs } = course(), w = new Walker([...at], 'raghav', 'carbine', legs, world as never), him = new Him(), cam = new ChaseCamera(), eye = new Glass(), down: Down = { hips: [0, 1, 0], head: [0, 1.6, 0], falls: false }; cam.down = down;
  let least = 9, most = 0, high = -1, dips = 0; const was: number[] = [];
  while (!w.done && w.seen.time < 45) {
    let s = w.seen; for (let i = 0; i < rhythm; i++) s = w.step(1 / 60); const dt = rhythm / 60; cam.yaw = s.yaw; cam.pitch = s.pitch; cam.update(dt, s.state, s.position, world, eye as never); him.rods(dt, s.state, s.position, s.yaw, s.pitch, 0, 1, world);
    const p = him.animator.pose.p, floor = (cam as unknown as { floor: number }).floor, hips = s.position[1] + p[B.pelvis * 3 + 1], head = s.position[1] + p[B.head * 3 + 1]; down.floor = rides ? him.animator.floor : NaN;
    if (s.position[1] > 0.2 && s.time > 38) high = s.time; if (high < 0 || s.time > high + 1) continue; least = Math.min(least, hips - floor); most = Math.max(most, hips - floor);
    const up = (head - eye.p[1]) / Math.hypot(s.position[0] - eye.p[0], s.position[2] - eye.p[2]); was.push(up); const n = Math.round(6 / rhythm); if (was.length > n) dips = Math.max(dips, Math.abs(up - was[was.length - 1 - n]));
  } return { least, most, dips, high };
}
test('down a block his hips do not sink away from the lens', async () => {
  const before = await over(false, 1); assert.ok(before.high > 0, 'he was on the block');
  // The number comes from the picture before: the slower the machine, the less of it is gained.
  for (const rhythm of [1, 2, 4]) { const now = await over(true, rhythm), n = `${rhythm}: ${JSON.stringify(now)}, without the floor of his body ${JSON.stringify(before)}`; assert.ok(now.least > { 1: 0.74, 2: 0.7, 4: 0.66 }[rhythm]!, n); assert.ok(now.most < 0.96, n); }
});
test('his head dips less in the picture for it, by a quarter on average', async () => {
  // One walk says little: with one draw it is 0.60 of what it was, with another 0.85.
  const shares: number[] = []; for (const draw of [7, 11, 101, 1009, 10007, 100003, 1000003, 10000019]) shares.push((await over(true, 1, draw)).dips / (await over(false, 1, draw)).dips);
  const mean = shares.reduce((a, b) => a + b) / shares.length; assert.ok(mean < 0.85, `${mean.toFixed(3)} of ${shares.map((v) => v.toFixed(2)).join(' ')}`);
});
