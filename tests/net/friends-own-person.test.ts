// Two friends who never chose anybody play the first evening as whoever the room gives them. The next day the host goes on, and they come in the other
// order: each has to be the same person again, with his own things. In four real pages Mohit came back as Aadin and Aadin as Mohit.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { journal } from '../../server/friends-save.ts';
import { hosted } from '../../server/host-sim.ts';
import { Room } from '../../server/room.ts';
import { playsAs, save } from '../../src/client/core/save.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import type { CharacterId } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { arena } from '../sim/arenas.ts';

type Welcome = { playerId: number; roster: { id: number; character: CharacterId }[] };

test('whoever was given somebody the first evening is the same one the next day, whoever comes first', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'kom-room-')); t.after(() => rmSync(dir, { recursive: true, force: true }));
  // What stands in the save of each machine.
  const machines: Record<string, CharacterId> = { host: CHARACTERS[0], first: CHARACTERS[0], second: CHARACTERS[0] };
  const evening = async (order: string[], continueGame: boolean) => {
    let game!: Game; const seats: Record<number, Welcome> = {};
    const room = new Room({ code: 'ABCDE', mission: CAMPAIGN[0], journal: journal(dir), createSim: async (config) => hosted(game = new Game(config, { mission: arena({ id: config.mission }) })),
      out: { send(id, data) { if (typeof data === 'string' && JSON.parse(data).t === 'welcome') seats[id] = JSON.parse(data); }, close() {} } });
    for (const [i, who] of order.entries()) {
      await room.join(i + 1, i ? { t: 'hello', protocol: '', action: 'join', character: machines[who] } : { t: 'hello', protocol: '', action: 'create', lobby: true, continueGame, character: machines[who] });
      if (i) room.message(i + 1, JSON.stringify({ t: 'ready', ready: true }));
    }
    room.message(1, JSON.stringify({ t: 'begin' })); await new Promise((go) => setImmediate(go));
    // What the page of each one does when it is in.
    for (const [i, who] of order.entries()) { save.character = machines[who]; playsAs(seats[i + 1].roster, seats[i + 1].playerId); machines[who] = save.character; }
    game.s.checkpoint = true; room.step(); room.close('room-closed');
    return Object.fromEntries(order.map((who, i) => [who, seats[i + 1].roster.find((r) => r.id === seats[i + 1].playerId)!]));
  };
  const one = await evening(['host', 'first', 'second'], false), two = await evening(['host', 'second', 'first'], true);
  assert.notEqual(one.first.character, one.second.character);
  for (const who of ['host', 'first', 'second']) assert.deepEqual([two[who].id, two[who].character], [one[who].id, one[who].character], who);
});
