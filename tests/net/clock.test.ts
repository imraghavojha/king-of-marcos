import { Course } from '../../src/shared/course.ts';
import { blows } from '../../src/shared/blow.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import { onRoomClock } from '../../server/room-clock.ts';
import { Room } from '../../server/room.ts';
import { PROTOCOL, SnapshotDecoder } from '../../src/shared/codec.ts';
import type { SimEvent, Snapshot } from '../../src/shared/types.ts';
import { createHostedSim } from './battle.ts';

// The stage works out how long an act has been going from snapshot.tick and objective.startTick, so both have to be on the
// same clock. The room gives the players a clock of its own, which never runs back when a checkpoint is loaded.
test('after a checkpoint the players still know how long the act has been going', async () => {
  const real = await createHostedSim({ mission: 'battle-50', seed: 1, players: [] }), sent: (string | Uint8Array)[] = [];
  let tick = 0, time = 0;
  const room = new Room({
    code: 'ABCDE', mission: 'battle-50', now: () => time, out: { send: (_, d) => sent.push(d), close: () => assert.fail('thrown out') },
    createSim: async (config) => {
      config.players.forEach((p) => real.join(p));
      return {
        input: real.input, join: real.join, leave: real.leave, broken: () => ({}),
        tick() {
          const { snapshot } = real.tick(), events: SimEvent[] = [];
          // An act that began in tick 10. In tick 60 everybody is down, and the checkpoint of tick 20 is loaded.
          if (++tick === 60 && !sent.includes('loaded')) { tick = 20; sent.push('loaded'); events.push({ type: 'mission', id: 'x', phase: 'restore' }); }
          return { snapshot: { ...snapshot, tick, objective: { id: 'act', target: null, progress: 0, startTick: 10 } }, events };
        },
      };
    },
  });
  await room.join(1, { t: 'hello', protocol: PROTOCOL, action: 'join' });
  const steps = (n: number) => { while (n--) { time += 33; room.step(); } };
  const age = (from: number) => {
    const welcome = sent.slice(from).filter((d): d is string => typeof d === 'string' && d.startsWith('{')).map((d) => JSON.parse(d)).findLast((m) => m.t === 'welcome');
    const decoder = new SnapshotDecoder(welcome.epoch), last = sent.slice(from).filter((d) => typeof d !== 'string').map((d) => decoder.decode(d as Uint8Array)).findLast((p) => p)!;
    return [last.tick - last.objective!.startTick!, tick - 10];
  };
  steps(15);
  let [shown, real1] = age(0);
  assert.equal(shown, real1);
  steps(44);
  const from = sent.length;
  steps(6);
  [shown, real1] = age(from);
  assert.equal(tick, 25, 'the checkpoint was loaded');
  assert.equal(shown, real1, `the act is ${real1} ticks old, the players are told ${shown}`);
});
test('everything in a snapshot that names a tick moves to the room\'s clock, and the simulation keeps its own', () => {
  const sim = {
    tick: 100, objective: { id: 'act', target: null, progress: 0, startTick: 40 }, told: [{ id: 'gate/opens', at: 70 }],
    phones: [{ id: 1, position: [0, 0, 0], until: 160 }], course: { starts: [0, 90], thens: [0, 95], gone: [], shut: [], sweeps: [{ on: 0, at: 80, radius: 4 }] },
    players: [{ id: 0, clock: 99, hookedAt: 60 }, { id: 1 }], vehicles: [{ id: 7, clock: 99 }, { id: 8 }],
  } as unknown as Snapshot, before = structuredClone(sim);
  const room = onRoomClock(sim, 1100);
  assert.deepEqual([room.tick, room.objective!.startTick, room.told![0].at, room.phones![0].until], [1100, 1040, 1070, 1160]);
  // Zero means that it still rests.
  assert.deepEqual([room.course!.starts, room.course!.thens, room.course!.sweeps[0].at], [[0, 1090], [0, 1095], 1080]);
  assert.deepEqual([room.players[0].clock, room.players[0].hookedAt, room.players[1].clock, room.vehicles[0].clock, room.vehicles[1].clock], [1099, 1060, undefined, 1099, undefined]);
  assert.deepEqual(sim, before);
});

test('a falling object announced after a retry still warns the room before impact', () => {
  const host = new Course({});
  host.state.calls = [{ id: 42, from: 0, hit: 45, kind: 'above', radius: 3, force: 0.9, at: [0, 0, 0], out: [0, 12, 0] }];
  const sim = { tick: 30, players: [], vehicles: [], course: host.state } as unknown as Snapshot;
  const room = onRoomClock(sim, 1030), view = new Course({});
  view.state = room.course!;
  assert.deepEqual(blows(view, room.tick).map((b) => [b.id, b.hit - room.tick]), [[42, 15]]);
  assert.equal(view.state.calls![0].from, 1000);
  assert.deepEqual(host.state.calls.map(({ from, hit }) => [from, hit]), [[0, 45]]);
});
