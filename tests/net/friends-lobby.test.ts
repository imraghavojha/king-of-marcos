import assert from 'node:assert/strict';
import test from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { Room } from '../../server/room.ts';
import { startServer } from '../../server/main.ts';
import { connect, type NetTransport } from '../../src/client/core/transport.ts';
import type { Lobby, LobbyAction } from '../../src/client/core/net-protocol.ts';
import { createHostedSim } from './battle.ts';

const mission = 'battle-10';
async function until(ready: () => boolean) {
  for (let i = 0; i < 250; i++) { if (ready()) return; await delay(20); }
  assert.fail('timed out waiting for room state');
}

test('host starts only when friends are ready, late player skips lobby, host leaving closes the game', async t => {
  const server = await startServer({ host: '127.0.0.1', port: 0, site: '/nonexistent', sim: new URL('./battle.ts', import.meta.url).href, missions: [mission], log() {} });
  t.after(() => server.close());
  const url = 'ws://127.0.0.1:' + server.port + '/ws';
  const state: Lobby[] = [], send: ((a: LobbyAction) => void)[] = [];
  const player = (id: number, code?: string) => connect({ url, code, mission, lobby: !code, character: 'raghav', onLobby(s, act) { state[id] = s; send[id] = act; } });
  const first = player(0);
  await until(() => !!state[0]);
  const code = state[0].code;
  const second = player(1, code);
  await until(() => state[1]?.roster.length === 2);
  assert.notEqual(state[0].token, state[1].token);
  assert.equal(new Set(state[1].roster.map(p => p.character)).size, 2);
  send[0]({ t: 'begin' });
  send[1]({ t: 'begin' });
  send[1]({ t: 'ready', ready: true });
  await until(() => state[0].ready.includes(1));
  send[0]({ t: 'begin' });
  const host = await first, friend = await second;
  const late = await player(2, code);
  assert.equal(late.playerId, 2);
  assert.equal(state[2], undefined);
  const closed: string[] = [];
  for (const p of [friend, late] as NetTransport[]) p.onStatus((s, reason) => { if (s === 'closed') closed.push(reason!); });
  host.close();
  await until(() => closed.length === 2);
  assert.deepEqual(closed, ['room-closed', 'room-closed']);
});

test('a friends room reserves all four characters for two minutes, including a disconnected guest', async () => {
  let now = 0;
  const messages: any[] = [];
  const room = new Room({ mission, code: 'ABCDE', now: () => now, createSim: createHostedSim, out: {
    send(id, data) { if (typeof data === 'string') messages.push({ id, ...JSON.parse(data) }); }, close() {},
  } });
  const hello = { t: 'hello', protocol: '', action: 'join' } as const;
  await room.join(1, { ...hello, action: 'create', lobby: true });
  for (let i = 2; i <= 4; i++) await room.join(i, hello);
  const token = messages.at(-1).token;
  room.drop(4);
  now = 119999;
  await room.join(5, hello);
  assert.equal(messages.at(-1).reason, 'full');
  await room.join(6, { ...hello, action: 'resume', token });
  assert.equal(messages.at(-1).playerId, 3);
  assert.equal(messages.at(-1).token, token);
});
