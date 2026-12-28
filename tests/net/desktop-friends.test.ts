import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import os from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { startServer } from '../../server/main.ts';
import type { Lobby, LobbyAction } from '../../src/client/core/net-protocol.ts';
import { connect } from '../../src/client/core/transport.ts';
import { CAMPAIGN } from '../../content/missions/index.ts';

async function until(ready: () => boolean) {
  for (let i = 0; i < 200; i++) { if (ready()) return; await delay(25); }
  assert.fail('timed out waiting for desktop room');
}

test('two desktop profiles discover a host, connect through its game port, leave and reload the host save', async t => {
  // No advertisement can leave this machine during the test.
  const network = t.mock.method(os, 'networkInterfaces', () => ({}));
  syncBuiltinESMExports();
  const dir = mkdtempSync(join(os.tmpdir(), 'kom-host-'));
  t.after(() => { network.mock.restore(); syncBuiltinESMExports(); rmSync(dir, { recursive: true, force: true }); });
  const options = { host: '127.0.0.1', port: 0, site: '/nonexistent', desktop: true, sim: new URL('./battle.ts', import.meta.url).href, missions: [...CAMPAIGN], log() {} };
  const local = await startServer({ ...options, saveDir: dir });
  let stopped = false;
  t.after(async () => { if (!stopped) await local.close(); });
  const client = await startServer(options);
  t.after(() => client.close());
  const read = async (port: number, route: string) => (await fetch('http://127.0.0.1:' + port + '/friends/' + route, { headers: { 'x-kom': 'friends' } })).json();
  const state: Lobby[] = [], act: ((action: LobbyAction) => void)[] = [];
  const onLobby = (i: number) => (s: Lobby, send: (action: LobbyAction) => void) => { state[i] = s; act[i] = send; };
  await read(client.port, 'nearby');
  const host = connect({ url: 'ws://127.0.0.1:' + local.port + '/ws', mission: CAMPAIGN[0], lobby: true, onLobby: onLobby(0) });
  await until(() => !!state[0]);
  const info = await read(local.port, 'host');
  assert.equal(info.code, state[0].code);
  assert.notEqual(info.port, local.port);
  let found = [];
  for (let i = 0; i < 30; i++) {
    found = await read(client.port, 'nearby');
    if (found.some((g: Lobby) => g.code === info.code)) break;
    await delay(100);
  }
  assert.ok(found.some((g: Lobby) => g.code === info.code));
  const url = 'ws://127.0.0.1:' + info.port + '/ws';
  await assert.rejects(connect({ url, mission: CAMPAIGN[0] }), { reason: 'bad-request' });
  const guest = connect({ url, code: info.code, onLobby: onLobby(1) });
  await until(() => !!state[1]);
  act[1]({ t: 'ready', ready: true });
  await until(() => state[0].ready.includes(1));
  act[0]({ t: 'begin' });
  const [a, b] = await Promise.all([host, guest]);
  assert.equal(a.mission, CAMPAIGN[0]);
  assert.equal(b.mission, a.mission);
  a.startMission(CAMPAIGN[1]);
  await until(() => a.mission === CAMPAIGN[1] && b.mission === CAMPAIGN[1]);
  a.close();
  await until(() => b.status === 'closed' && !local.rooms.size);
  assert.equal(await read(local.port, 'host'), null);
  await local.close(); stopped = true;
  const fresh = await startServer({ ...options, saveDir: dir });
  t.after(() => fresh.close());
  assert.equal(await read(fresh.port, 'continue'), CAMPAIGN[1]);
  const next = connect({ url: 'ws://127.0.0.1:' + fresh.port + '/ws', mission: CAMPAIGN[1], lobby: true, continueGame: true, onLobby: onLobby(2) });
  await until(() => !!state[2]);
  act[2]({ t: 'begin' });
  const again = await next;
  assert.equal(again.mission, CAMPAIGN[1]);
  again.close();
});

test('whoever opens a game again is done with the one before, and wrong codes and full games are refused by name', async t => {
  const network = t.mock.method(os, 'networkInterfaces', () => ({}));
  syncBuiltinESMExports();
  t.after(() => { network.mock.restore(); syncBuiltinESMExports(); });
  const local = await startServer({ host: '127.0.0.1', port: 0, site: '/nonexistent', desktop: true, sim: new URL('./battle.ts', import.meta.url).href, missions: [...CAMPAIGN], log() {} });
  t.after(() => local.close());
  const own = 'ws://127.0.0.1:' + local.port + '/ws', codes: string[] = [];
  const open = () => { const net = connect({ url: own, mission: CAMPAIGN[0], lobby: true, onLobby: s => { if (!codes.includes(s.code)) codes.push(s.code); } }); net.catch(() => {}); return net; };
  const first = open();
  await until(() => codes.length === 1);
  void open();
  await until(() => codes.length === 2);
  await assert.rejects(first, { reason: 'room-closed' });
  assert.equal(local.rooms.size, 1);
  const { port, code } = await (await fetch('http://127.0.0.1:' + local.port + '/friends/host', { headers: { 'x-kom': 'friends' } })).json(), url = 'ws://127.0.0.1:' + port + '/ws';
  assert.equal(code, codes[1]);
  await assert.rejects(connect({ url, code: 'ZZZZZ' }), { reason: 'not-found' });
  await assert.rejects(connect({ url, code: codes[0] }), { reason: 'not-found' });
  let seated = 0;
  for (let i = 0; i < 3; i++) void connect({ url, code, onLobby: () => { seated |= 1 << i; } }).catch(() => {});
  await until(() => seated === 7);
  await assert.rejects(connect({ url, code }), { reason: 'full' });
});
