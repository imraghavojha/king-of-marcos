import assert from 'node:assert/strict';
import test from 'node:test';
import { Course, type Call } from '../../../shared/course.ts';
import type { Vec3, PlayerState } from '../../../shared/types.ts';
import type { MovementWorld } from '../../../shared/movement.ts';
import { Reaction, Surroundings } from './reaction.ts';
import { played } from '../../../../tools/characters/locomotion/recorded.ts';

type PartialPose = Pick<Reaction, 'away' | 'nod' | 'guard' | 'drop' | 'tip' | 'turn' | 'spread' | 'rail' | 'check'>;
const call: Call = { id: 12, from: 30, hit: 90, force: 0.95, kind: 'above', at: [-4, 0, -2], out: [-4, 10, -2], radius: 1 };
const sample = (id = 0, busy = 0, hz = 60, at: Vec3 = [0, 0, 0], b = call) => {
  const course = new Course({}), field = new Surroundings(), r = new Reaction();
  course.state.calls = [b];
  const frames: PartialPose[] = [];
  for (let n = -2 * hz; n <= 3 * hz; n++) {
    r.step(field.frame(course, 90 + 30 * n / hz), at, 0, id, 1 / hz, busy);
    frames.push({ ...r });
  }
  return (seconds: number) => frames[Math.round((2 + seconds) * hz)];
};
test('eyes and shoulders lead, then knees, forearm and a look back at 15–60 Hz', () => {
  for (const hz of [15, 30, 60]) for (let id = 0; id < 16; id++) {
    const f = sample(id, 0, hz);
    assert.ok(f(-1).away > 0.4 && f(-1).turn > 0.12 && f(-0.25).drop > 0.02);
    assert.ok(f(0.33).drop > 0.07 && f(0.33).turn < 0);
    assert.ok(f(0.75).guard > 0.94 && f(1.5).tip > 0.22);
    assert.ok(f(1.7).away > 0 && f(3).drop < 0.001);
  }
});
test('crew timing varies, near wins, no stack, shooting shortens the response', () => {
  const times = [0, 1, 2, 3].map(i => sample(i)(0.2).drop);
  assert.equal(new Set(times).size, 4);
  const shoot = sample(0, 1), stand = sample(), far = sample(0, 0, 60, [23, 0, 0]);
  assert.ok(shoot(0.33).drop > 0.03 && shoot(0.75).guard === 0);
  assert.ok(shoot(1.5).tip < 0.02 && far(0.4).drop < stand(0.4).drop * 0.6);
  const r = new Reaction(), field = new Surroundings(), course = new Course({});
  course.state.calls = [call, call, call];
  for (let i = 0; i <= 240; i++) r.step(field.frame(course, 30 + i / 2), [0, 0, 0], 0, 0, 1 / 60);
  assert.equal(r.tip, stand(2).tip);
});
test('dust reaches each face separately, eyes covered through a double cough', () => {
  const wave: Call = { ...call, kind: 'wave', at: [0, 0, 0], speed: 9, far: 25 };
  const f = sample(0, 0, 60, [0, 0, 1], wave), later = sample(0, 0, 60, [0, 0, 10], wave);
  assert.ok(f(0.7).guard > 0.9 && later(0.7).guard === 0 && later(1.75).guard > 0.8);
  const pitch = Array.from({ length: 48 }, (_, i) => f(0.6 + i / 60).nod);
  assert.ok(Math.max(...pitch) - Math.min(...pitch) > 0.08);
});
test('a floor stop spreads the stance and reaches a rail, only within reach', () => {
  const course = new Course({ pieces: [{ id: 'rail', keys: [], at: [-0.55, 1.1, 0], blocks: [{ at: [0, 0, 0], half: [0.05, 0.09, 2] }] }] });
  course.state.calls = [{ ...call, kind: 'floor' }];
  const field = new Surroundings(), r = new Reaction();
  for (let i = 30; i <= 96; i++) r.step(field.frame(course, i), [0, 0, 0], 0, 0, 1 / 30, 0, true);
  assert.ok(r.balance > 0.65 && r.rail > 0.8 && r.guard === 0);
  assert.ok(Math.abs(r.hand[0] + 0.5) < 0.01);
  for (let i = 97; i <= 115; i++) r.step(field.frame(course, i), [2, 0, 0], 0, 0, 1 / 30, 0, true);
  assert.ok(r.rail < 0.01 && r.balance > 0.5);
});

test('the drawn skeleton lowers its head, guards the face and opens the stance on a floor stop', async t => {
  const { animator, clipsHere } = await import('./bench/today.ts');
  if (!clipsHere()) return t.skip('No player pack');
  const { play } = await import('./bench/scenes.ts');
  const { B } = await import('../players/data.ts');
  const { make } = await animator();
  for (const kind of ['above', 'floor'] as const) {
    const course = new Course({}), field = new Surroundings(), a = make();
    course.state.calls = [{ ...call, kind }];
    const frames: Float32Array[] = [];
    play({ steps: [[0, 0, 0, 0]], seconds: 5.5 }, ({ state, position, dt, t }) => {
      a.reaction.step(field.frame(course, t * 30), position, a.yaw, 0, dt, 0, true);
      a.update(dt, { state, position: [...position], yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null,
        helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false }, null, null);
      frames.push(a.pose.p.slice());
    });
    const head = B.head * 3, hand = B.handL * 3, before = frames[60], cover = frames[225];
    assert.ok(before[head + 1] - frames[200][head + 1] > 0.1);
    assert.ok(before[head + 1] - frames[270][head + 1] > 0.08);
    assert.ok(Math.abs(before[head + 1] - frames[326][head + 1]) < 0.08);
    if (kind === 'above') {
      // A correct pose at +0.75 s can hide a dropped wrist at +0.2 s.
      for (const frame of frames.slice(180, 226)) {
        const distance = Math.hypot(...[0, 1, 2].map(i => frame[head + i] - frame[hand + i]));
        assert.ok(distance > 0.12 && distance < 0.32, String(distance));
      }
    } else {
      const spread = (p: Float32Array) => p[B.footR * 3] - p[B.footL * 3];
      assert.ok(spread(cover) > spread(before) + 0.08);
    }
  }
});

test('a tall slow wall gets the eyes before the danger window, the arm waits for the last 0.6 s', () => {
  const course = new Course({ pieces: [{ id: 'wall', at: [-4, 0, -6],
    blocks: [{ at: [0, 5, 0], half: [6, 5, 0.2] }],
    keys: [{ t: 1, move: [0, 0, 0] }, { t: 5, turn: [0, 1.55, 0], ease: 'fall' }],
    cues: [{ t: 5, what: 'hit', at: [0, 5, 0], energy: 1 }] }] });
  course.state.starts[0] = 1;
  const field = new Surroundings(), r = new Reaction();
  const frames: PartialPose[] = [];
  for (let i = 0; i <= 150; i++) {
    r.step(field.frame(course, i), [0, 0, 0], 0, 0, 1 / 30);
    frames.push({ ...r });
  }
  assert.equal(frames[30].away, 0);
  assert.ok(Math.abs(frames[43].away) + Math.abs(frames[43].nod) > 0.1);
  assert.ok(frames[70].check > 0.25 && frames[70].tip < 0);
  assert.ok(frames.slice(0, 133).every(f => !f.spread && !f.guard && !f.rail));
  assert.ok(frames[150].guard > 0.5);
});

test('the wave does not kick the hips before contact, then the direction is the actual push', () => {
  const field = new Surroundings(), course = new Course({}), r = new Reaction();
  course.state.calls = [{ ...call, kind: 'wave', at: [0, 0, 0], speed: 9, far: 25 }];
  const step = (tick: number) => r.step(field.frame(course, tick), [0, 0, 9], 0, 0, 1 / 30);
  for (let i = 30; i <= 120; i++) step(i);
  assert.equal(r.shove, 0);
  r.contact([0, 0, -4], 0);
  for (let i = 121; i <= 126; i++) step(i);
  assert.ok(r.shove > 0.8);
  r.contact([0, 0, 3], 0);
  for (let i = 127; i <= 132; i++) step(i);
  assert.ok(r.shove < -0.8);
  for (let i = 133; i <= 166; i++) step(i);
  assert.ok(Math.abs(r.shove) < 0.01);
});

test('even with sights up a near wall catches the eyes and bends the knees', () => {
  const aim = sample(1, 1, 60, [-4, 0, -0.5]);
  assert.ok(aim(-1).nod < -0.22);
  assert.ok(aim(-0.25).drop > 0.09 && aim(-0.25).guard === 0);
});

test('a warned fall keeps the forearm up through impact, an unexpected blast starts from rest', () => {
  for (const hz of [15, 30, 60]) {
    const f = sample(0, 0, hz), sudden = sample(0, 0, hz, [0, 0, 0], { ...call, from: call.hit });
    for (let i = Math.ceil(hz * 0.1); i <= hz; i++) assert.ok(f(i / hz).guard > 0.93, String(i / hz));
    assert.equal(sudden(0).guard, 0);
    assert.ok(sudden(0.75).guard > 0.93);
  }
});

test('a falling tower passing directly ahead does not reverse both shoulders in one beat', () => {
  const course = new Course({}), field = new Surroundings(), r = new Reaction();
  course.state.calls = [{ ...call, at: [-5, 0, -8], out: [5, 10, -8] }];
  let peak = 0;
  for (let i = 30; i < 90; i++) {
    const before = r.turn;
    r.step(field.frame(course, i), [0, 0, 0], 0, 0, 1 / 30);
    peak = Math.max(peak, Math.abs(r.turn - before));
  }
  assert.ok(peak < 0.11, String(peak));
});

test('a toppling wall shifts weight by 20 degrees and folds the trunk by 45 degrees', () => {
  const c = new Course({ pieces: [{ id: 'tower', at: [-3, 0, -7],
    blocks: [{ at: [0, 8, 0], half: [3, 8, 1] }],
    keys: [{ t: 2, turn: [0, 0, 0.35] }, { t: 3.2, turn: [0, 0, 0.79] },
      { t: 4, turn: [0, 0, 1.5], ease: 'fall' }] }] });
  c.state.starts[0] = 1;
  for (const hz of [15, 30, 60]) for (const busy of [0, 1]) {
    const field = new Surroundings(), r = new Reaction();
    for (let i = 0; i <= 3.2 * hz; i++) {
      r.step(field.frame(c, 1 + 30 * i / hz), [0, 0, 0], 0, 1, 1 / hz, busy);
      if (i === 2 * hz) assert.ok(r.check > 0.32 && r.tip < 0 && r.nod < -0.1, JSON.stringify([r.check, r.tip, r.nod]));
    }
    assert.ok(r.tip > 0.13 && r.drop > 0.095, JSON.stringify([r.tip, r.drop]));
    assert.equal(r.guard, 0);
  }
});

test('after a nearby flash the arm stays up through the glance back, then releases', () => {
  for (const hz of [15, 30, 60]) {
    const field = new Surroundings(), r = new Reaction();
    field.burst({ type: 'explosion', position: [-4, 1, -3], radius: 7.5, seed: 15, kind: 'propane' }, 0);
    for (let i = 0; i <= 3 * hz; i++) {
      r.step(field.frame(null, 30 * i / hz), [0, 0, 0], 0, 1, 1 / hz);
      if (i === hz) assert.ok(r.away < -0.25 && r.guard > 0.9);
      if (i === Math.round(1.6 * hz)) assert.ok(r.away > 0.15 && r.guard > 0.6 && r.tip > 0.12, JSON.stringify([r.away, r.guard, r.tip]));
    }
    assert.ok(r.guard < 0.001 && Math.abs(r.away) < 0.001);
  }
});

test('on a jump the blast still reaches the face but the floor cannot pull at the hands', () => {
  const c = new Course({}), field = new Surroundings(), r = new Reaction();
  c.state.calls = [call, { ...call, id: 50, kind: 'floor', force: 1, at: [0, 0, 0] }];
  for (let n = 30; n <= 138; n++) {
    const air = n >= 101 && n <= 122;
    r.step(field.frame(c, n), [0, air ? 0.6 : 0, 0], 0, 1, 1 / 30, 0, !air, air);
    if (n >= 109 && n <= 122) assert.ok(r.guard > 0.96 && r.spread < 0.01 && !r.rail);
  }
});

test('the rifle comes up over one second after a physical rise, unless the player aims or fires', async t => {
  const { animator, clipsHere } = await import('./bench/today.ts');
  if (!clipsHere()) return t.skip('No player pack');
  const { play } = await import('./bench/scenes.ts');
  const { make } = await animator();
  // Both rigs need the same idle clock and breathing phase.
  t.mock.method(Math, 'random', () => 0.5);
  const normal = make(), recovering = make();
  const dip: number[] = [];
  play({ steps: [[0, 0, 0, 0]], seconds: 3.2 }, ({ state, position, dt, frame }) => {
    const rising = frame >= 15 && frame < 39 || frame >= 72 && frame < 81 || frame >= 84 && frame < 93;
    for (const a of [normal, recovering]) {
      if (frame === 93) a.shot(1);
      a.update(dt, { state: { ...state, aiming: frame === 81 }, position: [...position], yaw: 0, pitch: 0,
        zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false,
        friend: null, watched: false, rising: rising && a === recovering }, null, null);
    }
    dip.push(normal.mountPosition[1] - recovering.mountPosition[1]);
  }, 30);
  assert.ok(dip[38] > 0.08 && dip[39] > 0.08 && dip[51] > 0.06);
  for (let i = 15; i < 70; i++) assert.ok(Math.abs(dip[i] - dip[i - 1]) < 0.03);
  assert.ok(dip[62] > 0.01 && Math.abs(dip[69]) < 0.005);
  assert.ok(dip[80] > 0.08 && Math.abs(dip[81]) < 0.005 && Math.abs(dip[82]) < 0.005);
  assert.ok(dip[92] > 0.08 && Math.abs(dip[93]) < 0.005);
});

test('a wall gaining speed brings the arm up during the fall and the hips lowest just before impact', () => {
  const c = new Course({ pieces: [{ id: 'falling', at: [-3, 0, -7],
    blocks: [{ at: [0, 10, 0], half: [3, 10, 1] }],
    keys: [{ t: 2, turn: [0, 0, 0.35] }, { t: 2.4, turn: [0, 0, 0.48], ease: 'linear' },
      { t: 2.8, turn: [0, 0, 0.68], ease: 'linear' }, { t: 3, turn: [0, 0, 0.81], ease: 'linear' },
      { t: 3.8, turn: [0, 0, 1.5], ease: 'linear' }] }] });
  c.state.starts[0] = 1;
  for (const hz of [15, 30, 60]) {
    const field = new Surroundings(), r = new Reaction();
    const pose: PartialPose[] = [];
    for (let i = 0; i <= 4 * hz; i++) {
      r.step(field.frame(c, 1 + 30 * i / hz), [0, 0, 0], 0, 1, 1 / hz);
      pose.push({ ...r });
    }
    const at = (t: number) => pose[Math.round(t * hz)];
    assert.ok(at(2).nod < -0.1 && at(2).check > 0.35);
    assert.ok(at(2.4).drop > 0.08 && at(2.4).tip > at(2).tip);
    assert.ok(at(2.8).guard > 0.35 && at(3).guard > 0.8);
    assert.ok(at(3.6).drop > 0.18 && at(3.6).drop > at(3).drop);
    assert.ok(at(3.6).drop > at(3.8).drop);
  }
});

test('an idle step uses ordinary walking, yields to the stick and avoids edges, walls and other people', async () => {
  const { stepWithReaction } = await import('../../../shared/backstep.ts');
  const { stepMovement, newMotion } = await import('../../../shared/movement.ts');
  const { Predictor } = await import('../../core/predict.ts');
  const player = (): PlayerState => ({ id: 0, character: 'raghav', position: [0, 0, 0], velocity: [0, 0, 0],
    yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'carbine', ammo: 1, reserve: 1,
    reloading: false, aiming: false, vehicle: null, ackSeq: 0, motion: newMotion(), clock: 30 });
  const frame = (seq: number) => ({ seq, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 });
  const run = (extra: Partial<MovementWorld> = {}, danger = { ...call, at: [0, 0, -4] as Vec3, radius: 4 }) => {
    const course = new Course({});
    course.state.calls = [danger];
    const world: MovementWorld = { course, groundHeight: () => 0, ...extra };
    const client = new Predictor(world), p = player();
    client.current = player();
    let peak = 0;
    for (let i = 31; i <= 89; i++) {
      const input = frame(i), before = p.position[2];
      if (i === 66) {
        const stick = { ...input, moveX: 0.4, moveY: 0.8 };
        assert.deepEqual(stepWithReaction(p, stick, world), stepMovement(p, stick, world));
      }
      stepWithReaction(p, input, world, p);
      client.step(input);
      assert.deepEqual(client.current.position, p.position);
      assert.equal(input.moveY, 0);
      peak = Math.max(peak, Math.abs(p.position[2] - before));
      if (i < 56) assert.equal(p.position[2], 0);
    }
    assert.ok(peak < 0.05);
    assert.ok(Math.abs(p.velocity[2]) < 0.01);
    return p.position[2];
  };
  const step = run();
  assert.ok(step > 0.42 && step < 0.85, String(step));
  assert.equal(run({ groundHeight: (_, z) => z > 0.32 ? -3 : 0 }), 0);
  assert.equal(run({ blocked: (_, _y, z) => z > 0.25 }), 0);
  assert.equal(run({ crew: [{ ...player(), id: 1, position: [0, 0, 0.9] }] }), 0);
  assert.equal(run({}, { ...call, at: [0, 0, 4], radius: 4 }), 0);
  assert.equal(run({}, { ...call, at: [0, 0, -4], radius: 4, kind: 'floor' }), 0);
  assert.equal(run({}, { ...call, at: [0, 0, -4], radius: 4, force: 0.18 }), 0);
});

test('with the recorded walk the player backs away facing the falling wall', async t => {
  const { existsSync, readFileSync } = await import('node:fs');
  const folder = new URL('../../../../assets/built/characters/players/', import.meta.url);
  if (!existsSync(new URL('moves.bin', folder))) return t.skip('No recorded walk');
  const { stepWithReaction } = await import('../../../shared/backstep.ts');
  const { newMotion } = await import('../../../shared/movement.ts');
  const { Animator } = await import('../players/animator.ts');
  const { Rig } = await import('../players/skeleton.ts');
  const { B, grips } = await import('../players/data.ts');
  const ints = (name: string) => {
    const b = readFileSync(new URL(name, folder));
    return new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  };
  const json = (name: string) => JSON.parse(readFileSync(new URL(name, folder), 'utf8'));
  const info = json('motion.json');
  const a = new Animator(new Rig({ ...played(), frames: ints('motion.bin'),
    clips: Object.fromEntries(info.clips.map((c: { name: string }) => [c.name, c])), parent: info.parents,
    rest: Float32Array.from(info.rest.flat()), tips: info.tips }, grips(json('grips.json'))));
  const course = new Course({}), field = new Surroundings();
  course.state.calls = [{ ...call, at: [0, 0, -4], out: [0, 12, -4], radius: 4 }];
  const world = { course, groundHeight: () => 0 };
  let p: PlayerState = { id: 0, character: 'raghav', position: [0, 0, 0], velocity: [0, 0, 0],
    yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'carbine', ammo: 1, reserve: 1,
    reloading: false, aiming: false, vehicle: null, ackSeq: 0, motion: newMotion(), clock: 0 };
  for (let i = 1; i <= 90; i++) {
    const was = p.position;
    p = stepWithReaction(p, { seq: i, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }, world);
    for (const k of [0.5, 1]) {
      const position: Vec3 = [0, 0, was[2] + (p.position[2] - was[2]) * k];
      a.reaction.step(field.frame(course, i - 1 + k), position, a.yaw, 0, 1 / 60);
      a.update(1 / 60, { state: p, position, yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null,
        helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false }, null, null);
      assert.ok(Math.abs(a.yaw) < 0.5, 'turned to run backwards at tick ' + i);
    }
  }
  assert.ok(p.position[2] > 0.42);
  const gap = Math.hypot(...[0, 1, 2].map(j => a.pose.p[B.head * 3 + j] - a.pose.p[B.handL * 3 + j]));
  assert.ok(gap > 0.12 && gap < 0.32, String(gap));
});
