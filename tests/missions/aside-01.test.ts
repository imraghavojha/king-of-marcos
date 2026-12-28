import test from 'node:test';
import assert from 'node:assert/strict';
import { AWAY, clear, runner, RUNNERS } from '../../content/missions/01-quiet-hours/crowd.ts';
import { arrives, aside, beside, yields } from '../../src/client/stage/missions/01.ts';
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

test('the runners give the shopping cart at the shutter a shoulder of room', async () => {
  const { THINGS } = await import('../../content/missions/01-quiet-hours/dropped.ts');
  const { at: [x, z], turn } = THINGS.find((p) => p.name === 'shopping_cart')!;
  const c = Math.cos(turn), s = Math.sin(turn);
  for (const [n, r] of RUNNERS.entries()) {
    for (let tick = 0; ; tick++) {
      const p = runner(n, r.from + tick / 30);
      if (!p) break;
      const dx = p.at[0] - x, dz = p.at[2] - z;
      assert.ok(Math.abs(dx * c - dz * s) >= 0.55 || Math.abs(dx * s + dz * c) >= 0.75, `runner ${n} on ${r.way} at ${tick}`);
    }
  }
});

test('the neighbours heading east keep running until they are beyond sight of the shutter', () => {
  for (const [n, r] of RUNNERS.entries()) {
    if (!['main', 'left', 'back', 'right'].includes(r.way)) continue;
    let last: Vec3 | undefined;
    for (let t = 0; t < 60; t += 0.1) {
      const p = runner(n, r.from + t);
      if (!p) break;
      last = p.at;
    }
    assert.ok(last && Math.hypot(last[0] - 3590, last[2] + 368) > 60, `runner ${n} stops at ${last}`);
  }
});

test('a turn of the camera cannot push a runner into either narrow passage wall', () => {
  for (const [x, z] of [[3563.24, -303.3], [3568.23, -308.29], [3583.97, -315.03]]) {
    const at: Vec3 = [x, -31.3, z], wants = clear(at, [{ position: [x - 0.1, -31.3, z], yaw: 0 }], 1.4);
    const p = aside({ t: 0 }, 'passage/' + x, at, wants);
    assert.ok(Math.hypot(p[0] - x, p[2] - z) <= 0.11, 'pushed off the walking route at ' + x);
  }
});

test('the pair from the pool clears the lane before turning alongside the runners', async () => {
  const { crossingPace, crossingSide } = await import('../../content/missions/01-quiet-hours/riders.ts');
  const { WAYS, RIDE } = await import('../../content/missions/01-quiet-hours/places.ts');
  const { on } = await import('../../src/sim/mover.ts');
  // Positions in the act-run seed 1 recording, every 0.2 s from tick 1681. The pair sets out at 1611.
  const street = [[3587.7, -341.3], [3587.7, -342], [3587.6, -342.6], [3587.6, -343.3], [3587.6, -343.9], [3587.5, -344.6],
    [3587.5, -345.2], [3587.7, -345.4], [3587.8, -345.8], [3587.9, -346.3], [3587.9, -346.8], [3587.9, -347.5],
    [3587.8, -348.1], [3587.8, -348.7], [3587.8, -349.4]];
  for (const second of [false, true]) {
    const name = 'gardenCorner';
    for (const [i, [x, z]] of street.entries()) {
      const s = (second ? 0 : 4.2) + crossingPace(name) * (70 + 6 * i) / 30;
      const p = on(WAYS[name], s, crossingSide(name, s, second));
      for (const fore of [-1.12, 0, 1.32]) assert.ok(Math.hypot(x - p.x + Math.sin(p.yaw) * fore, z - p.z + Math.cos(p.yaw) * fore) > 1.5);
    }
  }
  assert.equal(crossingPace('eastCorner'), RIDE);
});

test('the runner coming out of the car row checks a stride before the turn', async () => {
  const { WAYS } = await import('../../content/missions/01-quiet-hours/crowd.ts');
  const n = RUNNERS.findIndex((r) => r.way === 'left' && r.step === 'lot' && r.lane === 0.4), r = RUNNERS[n];
  const path = WAYS.left, t = r.from + Math.hypot(path[1][0] - path[0][0], path[1][1] - path[0][1]) / r.speed;
  const pace = (s: number) => {
    const a = runner(n, s)!.at, b = runner(n, s + 1 / 30)!.at;
    return 30 * Math.hypot(a[0] - b[0], a[2] - b[2]);
  };
  assert.ok(pace(t - 1 / 30) < pace(t - 1) * 0.95);
  assert.ok(pace(t + 0.8) > pace(t));
});

test('the low front catches a runner from behind but never tows one who outruns it', async () => {
  const { wingKick } = await import('../../content/missions/01-quiet-hours/run.ts');
  // In the lot the player is already running away at nearly 4 m/s.
  const caught = wingKick(9.4, 0, -1, [0.65, 0, -3.97]);
  assert.ok(caught > 4 && caught < 9.4 - 3.97);
  assert.ok(wingKick(9.4, 0, -1, [0, 0, -6.5]) < 3.4);
  assert.equal(wingKick(9.4, 0, -1, [0, 0, -10]), 0);
  assert.equal(wingKick(9.4, 0, -1, [-4, 0, -3.97]), caught);
});

test('each group fleeing to the clubhouse keeps a stride between runners when the lanes narrow', () => {
  for (const step of ['flow/yard', 'flow/four', 'flow/pool', 'flow/club']) {
    const group = RUNNERS.map((r, i) => r.step === step ? i : -1).filter((i) => i >= 0);
    assert.ok(group.length > 1);
    for (let tick = -90; tick < 45 * 30; tick++) {
      const seen: Vec3[] = [];
      for (const i of group) {
        const p = runner(i, tick / 30);
        if (!p) continue;
        for (const [x, , z] of seen)
          assert.ok(Math.hypot(x - p.at[0], z - p.at[2]) >= 0.6, `${step} runner ${i} at tick ${tick}`);
        seen.push(p.at);
      }
    }
  }
});

test('whoever makes way on the stairs stays on his flight, and two never make way to the same spot', () => {
  const player = { position: [3537, -28.6, -266.3], yaw: 0 }, is: Vec3 = [3537, -28.6, -265.3], push = clear(is, [player], 1.4);
  assert.ok(Math.hypot(push[0] - is[0], push[2] - is[2]) > 1, 'the lens wants him gone');
  const at = yields(is, push, []);
  assert.ok(Math.hypot(at[0] - is[0], at[2] - is[2]) < 0.31);
  // Down in the yard he goes all the way.
  const low: Vec3 = [3580, -31.3, -300], far: Vec3 = [3581.4, -31.3, -300];
  assert.deepEqual(yields(low, far, []), far);
  const placed: Vec3[] = [];
  for (const x of [3581.4, 3581.5, 3581.4]) placed.push(yields(low, [x, -31.3, -300], placed));
  for (let a = 0; a < 3; a++) for (let b = 0; b < a; b++) assert.ok(Math.hypot(placed[a][0] - placed[b][0], placed[a][2] - placed[b][2]) > 0.6);
});

test('the mechanic works beside whoever stands on his mark at the bonnet, and on it as soon as it is free', () => {
  const on = (x: number, y: number, z: number): Vec3 => [x, y, z], mark = beside(on, []), man = (at: Vec3, vehicle: string | null = null) => ({ position: at, health: 100, vehicle });
  for (const crew of [[man(mark)], [man(mark), man([mark[0] - 0.7, 0, mark[2]])], [man([mark[0] + 0.3, 0, mark[2] + 0.2])]]) {
    const at = beside(on, crew);
    for (const p of crew) assert.ok(Math.hypot(at[0] - p.position[0], at[2] - p.position[2]) >= 0.62);
    assert.ok(Math.hypot(at[0] - mark[0], at[2] - mark[2]) < 1.1, 'still at the bonnet');
  }
  assert.deepEqual(beside(on, [man(mark, 'truck')]), mark);
});

test('whoever stood in his own place until now makes way from there, and not at once', () => {
  const is: Vec3 = [1.2, 0, 1.5], wants: Vec3 = [3.8, 0, 1.5];
  let was = is, far = 0;
  for (let n = 0; n < 120; n++) {
    arrives('friend', 300 + n / 60);
    const at = aside({ t: 300 + n / 60 }, 'friend', is, wants);
    far = Math.max(far, Math.hypot(at[0] - was[0], at[2] - was[2]));
    was = at;
  }
  assert.ok(far < 0.05, `${far.toFixed(2)} m in one picture`);
  assert.ok(Math.hypot(was[0] - wants[0], was[2] - wants[2]) < 0.01, 'and he gets there');
});

test('nobody makes way for somebody who is a flight of stairs above him', () => {
  const at: [number, number, number] = [3538.95, -31.11, -269.11];
  assert.deepEqual(clear(at, [{ position: [3538.1, -29.3, -268.2], yaw: 2.4 }]), at);
  assert.notDeepEqual(clear(at, [{ position: [3538.1, -31, -268.2], yaw: 2.4 }]), at);
});
