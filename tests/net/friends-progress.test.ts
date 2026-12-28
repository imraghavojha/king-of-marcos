import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { journal } from '../../server/friends-save.ts';
import { hosted } from '../../server/host-sim.ts';
import { Room } from '../../server/room.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { Game } from '../../src/sim/index.ts';
import { arena } from '../sim/arenas.ts';

test('a restarted host resumes the checkpoint, then everyone changes mission together with the winning decisions', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'kom-room-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const disk = journal(dir);
  const load = async (continueGame: boolean) => {
    let game!: Game, signal = '';
    const welcomed: number[] = [];
    const room = new Room({ code: 'ABCDE', mission: CAMPAIGN[0], journal: journal(dir),
      createSim: async config => {
        game = new Game(config, { mission: arena({ id: config.mission }) });
        const sim = hosted(game), step = sim.tick;
        sim.tick = () => {
          const result = step();
          if (signal) result.events.push({ type: 'mission', id: 'x', phase: signal });
          signal = '';
          return result;
        };
        return sim;
      },
      out: { send(id, data) { if (typeof data === 'string' && JSON.parse(data).t === 'welcome') welcomed.push(id); }, close() {} },
    });
    await room.join(1, { t: 'hello', protocol: '', action: 'create', lobby: true, continueGame });
    await room.join(2, { t: 'hello', protocol: '', action: 'join' });
    room.message(2, JSON.stringify({ t: 'ready', ready: true }));
    room.message(1, JSON.stringify({ t: 'begin' }));
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(welcomed, [1, 2]);
    return { room, game, welcomed, say(phase: string) { signal = phase; room.step(); } };
  };
  const first = await load(false);
  first.game.s.counters.bridge = 37;
  first.game.s.checkpoint = true;
  first.say('car/home');
  first.say('sky/thread');
  first.room.close('room-closed');
  const second = await load(true);
  assert.equal(second.game.s.counters.bridge, 37);
  second.say('complete');
  assert.equal(disk.load()?.mission, CAMPAIGN[1]);
  assert.deepEqual(disk.load()?.campaign, { car: 'home' });
  second.room.message(1, JSON.stringify({ t: 'mission', id: CAMPAIGN[1] }));
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(second.welcomed.slice(-2), [1, 2]);
  assert.equal(second.room.mission, CAMPAIGN[1]);
  assert.equal(disk.load()?.campaign.car, 'home');
});

test('the end screen is recoverable even when the leader missed the completion tick', async () => {
  const welcomes: { token: string; completed?: boolean }[] = [];
  const room = new Room({ code: 'ABCDE', mission: CAMPAIGN[0],
    createSim: async config => {
      const sim = hosted(new Game(config, { mission: arena({ id: config.mission }) }));
      const tick = sim.tick;
      sim.tick = () => {
        const result = tick();
        result.events.push({ type: 'mission', id: 'x', phase: 'complete' });
        return result;
      };
      return sim;
    },
    out: { send(id, data) { if (typeof data === 'string' && JSON.parse(data).t === 'welcome') welcomes.push(JSON.parse(data)); }, close() {} },
  });
  await room.join(1, { t: 'hello', protocol: '', action: 'create' });
  await room.join(2, { t: 'hello', protocol: '', action: 'join' });
  room.drop(1);
  room.step();
  await room.join(3, { t: 'hello', protocol: '', action: 'resume', token: welcomes[0].token });
  assert.equal(welcomes.at(-1)?.completed, true);
  room.message(3, JSON.stringify({ t: 'mission', id: CAMPAIGN[1] }));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(room.mission, CAMPAIGN[1]);
  assert.ok(!welcomes.at(-1)?.completed);
});

test('when a saved game goes on, each friend gets his own things back, whoever comes first', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'kom-room-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const load = async (continueGame: boolean, friends: string[]) => {
    let game!: Game;
    const seats: Record<number, { playerId: number; roster: { id: number; character: string }[] }> = {};
    const room = new Room({ code: 'ABCDE', mission: CAMPAIGN[0], journal: journal(dir),
      createSim: async config => hosted(game = new Game(config, { mission: arena({ id: config.mission }) })),
      out: { send(id, data) { if (typeof data === 'string' && JSON.parse(data).t === 'welcome') seats[id] = JSON.parse(data); }, close() {} },
    });
    await room.join(1, { t: 'hello', protocol: '', action: 'create', lobby: true, continueGame, character: CHARACTERS[0] });
    for (const [i, character] of friends.entries()) {
      await room.join(i + 2, { t: 'hello', protocol: '', action: 'join', character: character as typeof CHARACTERS[number] });
      room.message(i + 2, JSON.stringify({ t: 'ready', ready: true }));
    }
    room.message(1, JSON.stringify({ t: 'begin' }));
    await new Promise(resolve => setImmediate(resolve));
    return { room, game, who: friends.map((_, i) => { const w = seats[i + 2]; return w.roster.find(p => p.id === w.playerId)!; }) };
  };
  const [, b, c] = CHARACTERS, first = await load(false, [b, c]);
  first.game.s.checkpoint = true;
  first.room.step();
  first.room.close('room-closed');
  assert.deepEqual(first.who.map(p => [p.id, p.character]), [[1, b], [2, c]]);
  const second = await load(true, [c, b]);
  assert.deepEqual(second.who.map(p => [p.id, p.character]), [[2, c], [1, b]]);
});
