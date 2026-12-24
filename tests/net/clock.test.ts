import assert from 'node:assert/strict';
import test from 'node:test';
import { Room } from '../../server/room.ts';
import { PROTOCOL, SnapshotDecoder } from '../../src/shared/codec.ts';
import type { SimEvent } from '../../src/shared/types.ts';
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
