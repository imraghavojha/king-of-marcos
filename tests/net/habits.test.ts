import assert from 'node:assert/strict';
import test from 'node:test';
import { Room } from '../../server/room.ts';
import { PROTOCOL } from '../../src/shared/codec.ts';
import type { SessionConfig, SimEvent } from '../../src/shared/types.ts';
import { createHostedSim } from './battle.ts';

test('what the army remembers of a player comes with him, and what it learns goes into the next mission of the room', async () => {
  const real = await createHostedSim({ mission: 'battle-10', seed: 1, players: [] }), configs: SessionConfig[] = [], joined: SessionConfig['players'] = [];
  let say: SimEvent[] = [], time = 0;
  const room = new Room({
    code: 'ABCDE', mission: 'battle-10', now: () => time, out: { send() {}, close: () => assert.fail('thrown out') },
    createSim: async (config) => {
      configs.push(structuredClone(config));
      config.players.forEach((p) => real.join(p));
      return { input: real.input, leave: real.leave, broken: () => ({}), join: (p) => { joined.push(p); return real.join(p); }, tick() { const r = real.tick(), events = say; say = []; return { snapshot: r.snapshot, events }; } };
    },
  });
  await room.join(1, { t: 'hello', protocol: PROTOCOL, action: 'join', habits: [0, 40, 0, 0, 0, 0, 0, 0] });
  await room.join(2, { t: 'hello', protocol: PROTOCOL, action: 'join' });
  assert.deepEqual(configs[0].players[0].habits, [0, 40, 0, 0, 0, 0, 0, 0]);
  assert.equal(joined[0].habits, undefined);
  say = [{ type: 'mission', id: 'battle-10', phase: 'habits/1/9.0.0.0.0.0.0.0' }];
  time += 33;
  room.step();
  room.message(1, JSON.stringify({ t: 'mission', id: 'battle-50' }));
  await new Promise((r) => setTimeout(r, 20));
  assert.deepEqual(configs[1].players.map((p) => p.habits), [[0, 40, 0, 0, 0, 0, 0, 0], [9, 0, 0, 0, 0, 0, 0, 0]]);
});
