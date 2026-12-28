import assert from 'node:assert/strict';
import test from 'node:test';
import { Room } from '../../server/room.ts';
import { createHostedSim } from './battle.ts';

test('time asleep on the host does not expire a disconnected seat or the game', async () => {
  let now = 5000;
  let ticket = '', who = -1;
  const room = new Room({ code: 'ABCDE', mission: 'battle-10', now: () => now, createSim: createHostedSim, out: {
    send(id, data) {
      if (typeof data !== 'string') return;
      const m = JSON.parse(data);
      if (m.t === 'lobby') { ticket = m.token; who = m.playerId; }
    }, close() {},
  } });
  await room.join(1, { t: 'hello', protocol: '', action: 'create', lobby: true });
  room.run();
  room.drop(1);
  now += 240000;
  room.run();
  assert.equal(room.expired, false);
  assert.equal(room.closed, false);
  const token = ticket;
  who = -1;
  await room.join(2, { t: 'hello', protocol: '', action: 'resume', token });
  assert.equal(who, 0);
  assert.equal(ticket, token);
  assert.equal(room.connected, 1);
});
