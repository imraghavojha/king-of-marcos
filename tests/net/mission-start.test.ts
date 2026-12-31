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

test('who comes in before the first step begins with the others, and the pages say whom they wait for', async () => {
  const { room, game, seats, hello, loaded, step } = await crew();
  await room.join(3, hello);
  assert.ok(seats.get(3)?.loading);
  assert.deepEqual(seats.get(3)!.roster.map((r) => !!r.loading), [false, true, true]);
  loaded(2);
  step(34);
  assert.equal(game.s.time, 0);
  loaded(3);
  step(34);
  assert.equal(game.s.time, 1);
});

test('somebody who has just lost his line is waited for, but not for long', async () => {
  const { room, seats, hello, loaded, step } = await crew();
  const token = seats.get(2)!.token;
  // His line goes, and the host starts the next mission before it is back.
  loaded(2);
  step(34);
  room.drop(2);
  step(1000);
  room.message(1, JSON.stringify({ t: 'mission', id: 'three' }));
  await setImmediate();
  loaded(1);
  // One more each time it is asked.
  const time = () => room.hostedSim!.tick().snapshot.tick, begin = time();
  step(5000);
  assert.equal(time(), begin + 1, 'nobody has gone on without him');
  await room.join(5, { ...hello, action: 'resume', token });
  assert.equal(seats.get(5)!.mission, 'three');
  assert.ok(seats.get(5)!.loading);
  loaded(5);
  step(34);
  assert.equal(time(), begin + 3, 'both take the first step together');

  room.drop(5);
  room.message(1, JSON.stringify({ t: 'mission', id: 'four' }));
  await setImmediate();
  loaded(1);
  const again = time();
  step(19_000);
  assert.equal(time(), again + 1);
  step(1500);
  assert.equal(time(), again + 3, 'he has not come back');
});

test('once all have skipped the last scene the mission does not wait for the rest of it, and nobody is hurried before', async () => {
  const { room, game, loaded, step } = await crew();
  loaded(2);
  step(34);
  const skip = (id: number) => room.message(id, JSON.stringify({ t: 'skipped' }));
  let was = game.s.time;
  skip(1);
  step(34);
  assert.equal(game.s.time - was, 1, 'the other one still watches');
  was = game.s.time;
  skip(2);
  step(34);
  assert.ok(game.s.time - was > 1 && game.s.time - was <= 6, `${game.s.time - was} ticks`);
  // The next mission begins at its own pace.
  room.message(1, JSON.stringify({ t: 'mission', id: 'three' }));
  await setImmediate();
  loaded(1); loaded(2);
  step(34);
  const next = room.hostedSim!.tick().snapshot.tick;
  step(34);
  assert.equal(room.hostedSim!.tick().snapshot.tick, next + 2);
});

// Whoever is sent into the next mission opens a new page. With 120 s a slow machine lost its place, and with the host's the game was over for all.
test('a page that needs four minutes for the next mission still finds its place, the host\'s too, and once it is in it two minutes count again', async () => {
  for (const slow of [1, 2]) {
    let now = 0; const said: string[] = [], seats = new Map<number, Welcome>();
    const room = new Room({ code: 'ABCDE', mission: 'one', now: () => now, createSim: async (config) => hosted(new Game(config, { mission: arena({ id: config.mission }) })),
      out: { send(id, data) { if (typeof data !== 'string') return; const m = JSON.parse(data); if (m.t === 'welcome') seats.set(id, m); if (m.t === 'refused') said.push(m.reason); }, close() {} } });
    const hello = { t: 'hello', protocol: '', action: 'join', syncStart: true } as const, step = (s: number) => { for (let k = 0; k < s; k++) { now += 1000; for (const other of [1, 2]) if (other !== slow) room.message(other, JSON.stringify({ t: 'skipped' })); room.step(); } };
    await room.join(1, { ...hello, action: 'create', lobby: true }); await room.join(2, hello);
    room.message(2, JSON.stringify({ t: 'ready', ready: true })); room.message(1, JSON.stringify({ t: 'begin' })); await setImmediate();
    for (const id of [1, 2]) room.message(id, JSON.stringify({ t: 'loaded', epoch: seats.get(id)!.epoch }));
    room.message(1, JSON.stringify({ t: 'mission', id: 'two' })); await setImmediate();
    const mine = seats.get(slow)!;
    room.message(3 - slow, JSON.stringify({ t: 'loaded', epoch: seats.get(3 - slow)!.epoch }));
    room.drop(slow); step(240);
    assert.equal(room.closed, false); assert.equal(room.connected, 1);
    await room.join(9, { ...hello, action: 'resume', token: mine.token });
    assert.deepEqual(said, []); assert.equal(seats.get(9)?.playerId, mine.playerId); assert.equal(seats.get(9)?.mission, 'two');
    // Once he is in it, two minutes count again.
    room.message(9, JSON.stringify({ t: 'loaded', epoch: seats.get(9)!.epoch })); room.drop(9); step(110); assert.equal(room.closed, false); step(15);
    await room.join(10, { ...hello, action: 'resume', token: mine.token });
    assert.equal(said.at(-1), slow === 1 ? 'room-closed' : 'not-found');
  }
});

test('whoever comes during a film finds it running, and whoever comes after it is over does not', async () => {
  const { room, step, loaded, seats, hello } = await crew();
  const says = (phase: string) => { const sim = room.hostedSim!, tick = sim.tick; sim.tick = () => { sim.tick = tick; const r = tick(); r.events.push({ type: 'mission', id: 'two', phase }); return r; }; };
  const film = () => room['latest']?.film, watch = (n: number, on: boolean, epoch = seats.get(n)!.epoch) => room.message(n, JSON.stringify({ t: 'film', on, epoch }));
  loaded(2);
  says('film/wake');
  step(34);
  const at = room.stats().tick;
  for (let k = 0; k < 20; k++) step(34);
  await room.join(3, hello);
  step(34);
  assert.deepEqual(film(), { id: 'wake', at }, 'the late one is told what runs, and since when');
  // Still loading, he keeps nothing alive: the two others skip it, and he begins beside them.
  watch(1, false); watch(2, false, 200); step(34);
  assert.ok(film(), 'one still watches, and an old page has no say');
  watch(2, false); step(34);
  assert.equal(film(), undefined);
  watch(3, true); step(34);
  assert.equal(film(), undefined, 'what is over does not begin again');
  // Any film, not only the first. Whoever joined it counts as well, whoever is gone does not.
  says('film/title');
  step(34);
  watch(1, false); watch(2, false); step(34);
  assert.equal(film()?.id, 'title');
  room.drop(3); step(34);
  assert.equal(film(), undefined);
  says('film/title'); step(34);
  assert.ok(film());
  says('restore'); step(34);
  assert.equal(film(), undefined, 'a checkpoint ends it');
});
