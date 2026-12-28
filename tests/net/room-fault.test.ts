import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Room } from '../../server/room.ts';
import { PROTOCOL } from '../../src/shared/codec.ts';
import type { SimEvent } from '../../src/shared/types.ts';
import { createHostedSim } from './battle.ts';

const hello = { t: 'hello', protocol: PROTOCOL, action: 'join' } as const;
async function quiet(run: (said: unknown[][]) => Promise<void>) {
  const { error } = console, said: unknown[][] = [];
  console.error = (...a) => { said.push(a); };
  try { await run(said); } finally { console.error = error; }
}

test('a tick that fails is one tick, and an event nobody can write does not silence the room', () => quiet(async (said) => {
  let time = 0, ticks = 0, packets = 0, sentAway = 0;
  const sim = await createHostedSim({ mission: 'battle-50', seed: 1, players: [] });
  const room = new Room({ code: 'ABCDE', mission: 'battle-50', now: () => time, out: { send: (_, d) => { if (typeof d !== 'string') packets++; }, close: () => { sentAway++; } },
    createSim: async (config) => {
      config.players.forEach((p) => sim.join(p));
      return { input: sim.input, join: sim.join, leave: sim.leave, tick() {
        if (++ticks % 3 === 0) throw new Error('no such car');
        const out = sim.tick();
        // No position at all.
        return ticks === 4 ? { ...out, events: [...out.events, { type: 'explosion' } as unknown as SimEvent] } : out;
      } };
    } });
  await room.join(1, hello);
  await room.join(2, hello);
  for (let t = 0; t < 300; t++) { time += 1000 / 30; room.run(); }
  assert.ok(ticks > 290, `${ticks} ticks were tried`);
  assert.ok(packets > 10, `${packets} packets went out`);
  assert.equal(room.connected, 2);
  assert.equal(sentAway, 0);
  assert.ok(said.length >= 1 && said.length <= 4, 'said once for each place, not a hundred times');
  room.close('room-closed');
}));
