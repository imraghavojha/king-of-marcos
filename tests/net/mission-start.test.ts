import assert from 'node:assert/strict';
import test from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { Room } from '../../server/room.ts';
import { hosted } from '../../server/host-sim.ts';
import { Game } from '../../src/sim/index.ts';
import type { Welcome } from '../../src/client/core/net-protocol.ts';
import { arena } from '../sim/arenas.ts';

async function crew() {
  let now = 0, game!: Game;
  const seats = new Map<number, Welcome>();
  const room = new Room({ code: 'ABCDE', mission: 'one', now: () => now,
    createSim: async config => {
      game = new Game(config, { mission: arena({ id: config.mission }) });
      return hosted(game);
    },
    out: { send(id, data) {
      if (typeof data !== 'string') return;
      const event = JSON.parse(data);
      if (event.t === 'welcome') seats.set(id, event);
    }, close() {} },
  });
  const hello = { t: 'hello', protocol: '', action: 'join', syncStart: true } as const;
  await room.join(1, { ...hello, action: 'create' });
  await room.join(2, hello);
  const previous = seats.get(2)!;
  room.message(1, JSON.stringify({ t: 'mission', id: 'two' }));
  await setImmediate();
  assert.equal(room.mission, 'two');
  assert.ok(seats.get(1)?.loading && seats.get(2)?.loading);
  const loaded = (id: number, epoch = seats.get(id)!.epoch) => room.message(id, JSON.stringify({ t: 'loaded', epoch }));
  const step = (ms: number) => { now += ms; room.step(); };
  loaded(1);
  return { game, room, previous, seats, hello, loaded, step };
}

test('new mission waits through the guest page reload and retries, ignoring stale acknowledgements', async () => {
  const { game, room, previous, seats, hello, loaded, step } = await crew();
  loaded(2, previous.epoch);
  step(500);
  assert.equal(game.s.time, 0);
  room.drop(2);
  step(1500);
  assert.equal(game.s.time, 0);
  await room.join(3, { ...hello, action: 'resume', token: previous.token });
  assert.ok(seats.get(3)?.loading);
  step(4000);
  assert.equal(game.s.time, 0);
  loaded(3);
  step(34);
  assert.equal(game.s.time, 1);
  assert.equal(game.s.players.length, 2);
  await room.join(4, hello);
  step(34);
  assert.equal(game.s.time, 2, 'a late arrival cannot pause the crew');
});

test('an unresolved load cannot block the room forever, and the late player returns safely', async () => {
  const { game, loaded, step } = await crew();
  step(44999);
  assert.equal(game.s.time, 0);
  step(1);
  assert.equal(game.s.time, 1);
  assert.equal(game.s.players.length, 1);
  loaded(2);
  step(34);
  assert.equal(game.s.players.length, 2);
});

test('someone who explicitly leaves does not hold the crew until the deadline', async () => {
  const { room, game, step } = await crew();
  room.message(2, JSON.stringify({ t: 'leave' }));
  step(34);
  assert.equal(game.s.time, 1);
  assert.equal(game.s.players.length, 1);
});
