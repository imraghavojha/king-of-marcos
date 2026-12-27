import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Course, toWorld, type CourseDef } from '../../src/shared/course.ts';
import { Playout } from '../../src/client/core/net-playout.ts';
import { carried, carryRiders } from '../../src/client/core/riders.ts';
import { flatWorld, inOtherHands } from '../../src/shared/movement.ts';
import { Button as B, type InputFrame, type PlayerState, type Snapshot, type Vec3 } from '../../src/shared/types.ts';
import type { World } from '../../src/sim/world.ts';
import { Predictor } from '../../src/client/core/predict.ts';
import { spawn } from '../../src/sim/army.ts';
import { startPiece } from '../../src/sim/heave.ts';
import { anglesTo } from '../../src/client/core/aim.ts';
import { arena } from '../sim/arenas.ts';
import { Evening } from './friends.ts';
import { type Row, uneven, Watch } from './lines.ts';

// A deck drives along at six metres a second. Two friends and two soldiers stand on it, a third friend shoots at the soldiers from the roadside.
const deck: CourseDef = { pieces: [{ id: 'deck', at: [0, 1, 0], blocks: [{ at: [0, -0.5, 0], half: [9, 0.5, 9] }], keys: [{ t: 1, move: [0, 0, -3], ease: 'fall' } /* from nothing to six in a second: at once it would throw them off their feet */, { t: 12, move: [0, 0, -69], ease: 'linear' }] }] };

test('who stands on a moving deck is shown on his place on it, the deck runs as evenly as the time, and a shot at him hits', async () => {
  const e = new Evening({ ping: 80, jitter: 15, loss: 0.005 }, 3, { mission: arena({ start: [0, 1, 0], course: deck, weapons: ['carbine'] }) });
  e.pace = uneven(3);
  let rows: Row[] = [];
  try {
    await e.arrive('arena');
    for (let n = 1; n < 3; n++) await e.arrive();
    for (const f of e.friends) f.hand = () => ({});
    const { s } = e.game, at: Vec3[] = [[-3, 1, 2], [3, 1, 2], [18, 0, -30]];
    s.players.forEach((p, i) => { p.position = [...at[i]]; });
    for (const x of [-1.5, 1.5]) spawn(e.game, { unit: 'levy', at: [x, 1, -2], fixed: true, pose: 'guard' });
    for (let i = 0; i < s.army.view.count; i++) { s.army.passive[i] = 1; s.army.hp[i] = 1e6; }
    await e.run(1.5);
    const w = new Watch(e);
    for (const f of e.friends) { w.attach(f); f.wins = false; f.pulls.length = 0; f.brought = -1e9; }
    w.begin('deck', false);
    startPiece(e.game, 'deck');
    const shooter = e.friends[2];
    shooter.hand = (t) => {
      const { snapshot: b, previous: a, me } = shooter;
      if (!a || !b || !me || !b.soldiers.count) return {};
      const k = shooter.net.blend(), v = b.soldiers, q = a.soldiers, p: Vec3 = [q.x[0] + (v.x[0] - q.x[0]) * k, q.y[0] + (v.y[0] - q.y[0]) * k + 1.15, q.z[0] + (v.z[0] - q.z[0]) * k], [yaw, pitch] = anglesTo([me.position[0], me.position[1] + 1.53, me.position[2]], p);
      return { yaw, pitch, buttons: B.aim | (t > 45 && t % 10 === 0 ? B.fire : 0) };
    };
    await e.run(10);
    w.end(10);
    rows = w.rows;
  } finally { e.time.restore(); }
  if (process.env.SAY) for (const { own, jumps, ...r } of rows) console.log(JSON.stringify({ ...r, own: own.map((o) => `${o.m} ${o.why}`), jumps: jumps.length }));
  const all = <T>(get: (r: (typeof rows)[number]) => T) => rows.map(get), sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
  assert.ok(sum(all((r) => r.clock.moving)) > 500 && sum(all((r) => r.rides.seen)) > 300 && sum(all((r) => r.men.seen)) > 200, 'they have seen it');
  assert.equal(sum(all((r) => r.clock.back)), 0, 'the deck jumps to and fro in time');
  assert.ok(Math.max(...all((r) => r.rides.worst)) < 0.3, `a friend slides ${Math.max(...all((r) => r.rides.worst))} m on the deck`);
  // One of them is driven to the edge by the rounds and falls off. That is his place in the room as well, only not on the deck.
  const men = sum(all((r) => r.men.seen)), slid = sum(all((r) => r.men.far));
  assert.ok(slid < men * 0.04, `a soldier is more than 30 cm off his place in ${slid} of ${men} pictures`);
  const { hits, missed } = rows[2];
  assert.ok(hits >= 10 && missed <= hits * 0.1, `${missed} of ${hits} rounds that strike a man on his screen miss him in the room`);
});

// Body.boards() draws only those who are on their feet on what drives, or hold on to it. For everybody else on it nobody did, and he lay metres behind the truck.
test('a friend who is thrown down on a truck that drives lies on it and not behind it, also in the picture in which he falls', () => {
  const def: CourseDef = { pieces: [{ id: 'truck', vehicle: 'ride', at: [0, 1, 0], blocks: [{ at: [0, -0.5, 0], half: [2, 0.5, 4] }], keys: [{ t: 12, move: [0, 0, -180], ease: 'linear' }] }] };
  const course = new Course(def); course.state.starts[0] = 1;
  const lead = 6, tick = 100, at = (t: number): Vec3 => toWorld(course.pose(0, t), [0.5, 0, 1]), shot = (t: number, more: object) => ({ tick: t, soldiers: { count: 0 }, players: [{ id: 1, position: at(t), stance: 'stand', health: 100, vehicle: null, clock: t, ...more }] }) as unknown as Snapshot;
  const off = (s: Snapshot, t: number) => Math.hypot(...s.players[0].position.map((v, i) => v - at(t)[i]));
  assert.ok(off(shot(tick, {}), tick + lead) > 2.5, 'fifteen metres a second');
  for (const [what, more] of Object.entries({ floored: { floored: 20 }, down: { stance: 'downed', health: 1 } })) {
    const was = shot(tick - 1, {}), now = shot(tick, more);
    carryRiders(course, was, 0, lead);
    assert.ok(off(was, tick - 1) < 0.01, 'on his feet Body.boards() does it');
    carryRiders(course, now, 0, lead, was);
    assert.ok(off(now, tick + lead) < 0.01, `${what}: ${off(now, tick + lead).toFixed(2)} m behind the truck`);
    assert.ok(off(was, tick - 1 + lead) < 0.01, `${what}: the picture before is ${off(was, tick - 1 + lead).toFixed(2)} m behind`);
  }
});

// With both hands on the truck its way is in his own speed. The four on the truck of mission 11 were shown up to 5.7 m in front of it.
test('a friend who holds on to a truck that drives stays on it while his line is stuck, and does not go along with it twice', () => {
  const course = new Course({ pieces: [{ id: 'truck', vehicle: 'ride', at: [0, 1, 0], blocks: [{ at: [0, -0.5, 0], half: [2, 0.5, 4] }], keys: [{ t: 12, move: [0, 0, -180], ease: 'linear' }] }], lines: [{ id: 'grip', kind: 'climb', on: 'truck', points: [[0.5, 0, 1], [0.5, 1, 1]], speed: 0, out: [0, 1] }] } as unknown as CourseDef);
  course.state.starts[0] = 1;
  const at = (t: number): Vec3 => toWorld(course.pose(0, t), [0.5, 0, 1]), playout = new Playout(0), off: number[] = [];
  playout.carries = (p, place, from, to) => carried(course, p, place, from, to);
  let sent = 0;
  for (let ms = 0; sent < 90; ms += 1000 / 60) {
    while (sent * (1000 / 30) <= ms) {
      const tick = ++sent, behind = tick > 40 && tick <= 46 ? tick - 40 : 0, body = { velocity: [0, 0, 0], stance: 'stand', health: 100, vehicle: null, yaw: 0, pitch: 0 };
      // From tick 60 to 64 no packet comes at all.
      if (tick < 60 || tick > 64) playout.push({ epoch: 0, seq: tick, tick, stamp: 0, echo: null, players: [{ ...body, id: 0, position: [0, 0, 0] }, { ...body, id: 1, position: at(tick - behind), clock: tick - behind, velocity: [0, 0, -15], stance: 'mantle', stunt: { kind: 'climb', on: 0, u: 0, t: 30, n: 0, face: 0 }, ...(behind && { behind }) }], vehicles: [], objective: null, world: {}, events: [], ids: [], rows: new Int32Array(0), channels: [] } as never, ms);
    }
    for (const { snapshot: s } of playout.advance(ms)) if (s.tick > 5) { const p = s.players[1]; off.push(Math.hypot(...p.position.map((v, i) => v - at(p.clock ?? s.tick)[i]))); }
  }
  assert.ok(off.length > 60 && Math.max(...off) < 0.02, `${Math.max(...off).toFixed(2)} m beside his place on the truck`);
});

// While a friend held him by the hand his clock was the room's own, a line behind and as uneven as the packets: every big piece leaped back and shook until he was let go.
test('the ground runs on evenly for somebody whom a friend holds, as he is taken and as he is let go too', () => {
  const p = new Predictor({ ...flatWorld, course: new Course({}) } as World), delay = 6, room: PlayerState[] = [], clocks: number[] = [];
  let me = { id: 0, position: [0, 0, 0], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, vehicle: null, ackSeq: 0, clock: 100, use: null } as unknown as PlayerState;
  const frame = (seq: number) => ({ seq, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }) as InputFrame, held = (t: number) => t > 40 && t < 90;
  p.answer(structuredClone(me));
  for (let t = 1; t < 150; t++) {
    const mine = p.current!;
    if (inOtherHands(mine)) p.look(frame(t)); else p.step(frame(t));
    clocks.push(p.current!.clock!);
    // The room's step. Every fifth input is a tick late there and comes with the next one. Whoever is held has one step a tick, however many come.
    const seq = t % 5 === 4 ? t - 1 : t;
    if (held(t)) { me = { ...me, ackSeq: seq, clock: me.clock! + 1, stunt: { kind: 'held', on: 0, t: 0, n: 0, u: 0, face: 0 } } as PlayerState; } else { me = { ...me, clock: me.clock! + seq - me.ackSeq, ackSeq: seq }; delete me.stunt; }
    room.push(structuredClone(me));
    if (room.length > delay) { const old = room.shift()!; p.answer(old, inOtherHands(old)); }
  }
  const wrong = clocks.map((c, i) => (i ? c - clocks[i - 1] - 1 : 0));
  // One tick as he is let go: whoever is held has one step a tick in the room, however many of his inputs come at once.
  const leaps = wrong.map((w, i) => [i, w]).filter(([, w]) => w);
  assert.ok(leaps.length <= 1 && leaps.every(([, w]) => Math.abs(w) <= 1), `step and ticks too many or too few: ${JSON.stringify(leaps)}`);
});
