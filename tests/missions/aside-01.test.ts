import test from 'node:test';
import assert from 'node:assert/strict';
import { AWAY, clear, runner, RUNNERS } from '../../content/missions/01-quiet-hours/crowd.ts';
import { aside } from '../../src/client/stage/missions/01.ts';
import type { Vec3 } from '../../src/shared/types.ts';

test('whoever steps out of the picture walks there, however fast the player turns', () => {
  const is: Vec3 = [1.2, 0, 1.5], player = { position: [0, 0, 0], yaw: 0 };
  let was: Vec3 | undefined, wanted: Vec3 | undefined, leaps = 0, far = 0;
  for (let n = 0; n < 600; n++) {
    // Round at once every two seconds, and steadily in between.
    player.yaw = Math.floor(n / 120) * 2.6 + n * 0.004;
    const wants = clear(is, [player], 2.6), at = aside({ t: 100 + n / 60 }, 'somebody', is, wants);
    if (was && wanted) {
      far = Math.max(far, Math.hypot(at[0] - was[0], at[2] - was[2]));
      if (Math.hypot(wants[0] - wanted[0], wants[2] - wanted[2]) > 0.7) leaps++;
    }
    [was, wanted] = [at, wants];
  }
  assert.ok(leaps >= 2, 'without it he would have jumped here: ' + leaps);
  assert.ok(far < 0.05, `at most ${(far * 60).toFixed(1)} m a second`);
  // He gets there in the end, and whoever has only just come into the picture stands there at once.
  const rest = clear(is, [player], 2.6);
  for (let n = 0; n < 120; n++) was = aside({ t: 110 + n / 60 }, 'somebody', is, rest);
  assert.ok(Math.hypot(was![0] - rest[0], was![2] - rest[2]) < 1e-9);
  assert.deepEqual(aside({ t: 200 }, 'somebody', is, [4, 0, 4]), [4, 0, 4]);
});

test('nobody who runs with them is set aside at a corner of the way, he runs round it', () => {
  let furthest = 0, who = '';
  for (let n = 0; n < RUNNERS.length; n++) {
    let was: Vec3 | undefined;
    for (let t = 0; t < 60; t += 1 / 30) {
      const at = runner(n, RUNNERS[n].from + t)?.at;
      if (!at) break;
      const step = was ? Math.hypot(at[0] - was[0], at[2] - was[2]) : 0;
      if (step > furthest) [furthest, who] = [step, `${n} after ${t.toFixed(1)} s`];
      was = at;
    }
  }
  // Seven and a half metres a second are a quarter of a metre, and on the outside of a corner it is a little more.
  assert.ok(furthest < 0.45, `runner ${who}: ${furthest.toFixed(2)} m in one step`);
});

test('nobody who runs with them runs through the clubhouse, the rail behind it or a parked car, and nobody waits in one', async () => {
  const { Session } = await import('../../src/lab/session.ts'),
    { levelFor } = await import('../../tools/lab/level.ts'),
    session = new Session({ mission: '01-quiet-hours', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }], difficulty: 'regular', act: 'armed' }, (await levelFor('01-quiet-hours'))()),
    { world } = session.game,
    stuck = (x: number, z: number) => world.blocked(x, world.groundHeight(x, z, -31) + 0.02, z, 0.25, 1.6),
    bad: string[] = [];
  let looked = 0;
  for (let n = 0; n < RUNNERS.length; n++)
    for (let t = 0; t < 60; t += 0.1) {
      const at = runner(n, RUNNERS[n].from + t)?.at;
      if (!at) break;
      looked++;
      if (stuck(at[0], at[2])) bad.push(`${n} (${RUNNERS[n].way}) at ${at[0].toFixed(1)}, ${at[2].toFixed(1)}`);
    }
  assert.ok(looked > 2000, 'only ' + looked);
  assert.deepEqual(bad, []);
  assert.deepEqual(AWAY.filter(([x, , z]) => stuck(x, z)), []);
});
