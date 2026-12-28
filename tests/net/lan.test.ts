import assert from 'node:assert/strict';
import test from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { homely, nearby, share } from '../../server/lan.ts';
import { startServer } from '../../server/main.ts';

test('a local announcement gives a joinable address without serving files', async t => {
  const channel = 43773;
  const list = nearby(channel);
  t.after(() => list.close());
  const host = share('ABCDE', (_req, socket) => socket.destroy(), channel, () => []);
  t.after(() => host.close());
  for (let tries = 0; tries < 40 && !list.list().length; tries++) await delay(50);
  assert.deepEqual(list.list(), [host.game()]);
  assert.equal((await fetch('http://127.0.0.1:' + host.game().port + '/')).status, 404);
});

test('desktop files stay local and discovery needs an app request', async t => {
  const opts = { desktop: true, port: 0, site: '/nonexistent', missions: ['battle-10'], log() {} };
  await assert.rejects(startServer({ ...opts, host: '0.0.0.0' }), /loopback/);
  const server = await startServer({ ...opts, host: '127.0.0.1' });
  t.after(() => server.close());
  const url = 'http://127.0.0.1:' + server.port + '/friends/host';
  assert.equal((await fetch(url)).status, 403);
  assert.equal(await (await fetch(url, { headers: { 'x-kom': 'friends' } })).json(), null);
});

test('a game opens on the port a router was told, and on the next one if another program has it', async t => {
  const ports = [43791, 43792, 0], open = () => share('ABCDE', (_req, socket) => socket.destroy(), 43774, () => [], ports);
  const first = open(), second = open(), third = open();
  t.after(() => { for (const game of [first, second, third]) game.close(); });
  for (let tries = 0; tries < 40 && !(first.game().port && second.game().port && third.game().port); tries++) await delay(25);
  assert.deepEqual([first.game().port, second.game().port].sort(), [43791, 43792]);
  assert.ok(third.game().port > 0 && !ports.includes(third.game().port));
});

test('the address a friend is told is that of the home network, not of a virtual machine', () => {
  const all: [string, string][] = [['utun4', '10.8.0.2'], ['vEthernet (WSL)', '172.24.0.1'], ['VirtualBox Host-Only', '192.168.56.1'], ['en7', '10.0.0.4'], ['en0', '192.168.1.8']];
  assert.deepEqual(all.sort((a, b) => homely(...a) - homely(...b)).slice(0, 2).map(([, address]) => address), ['192.168.1.8', '10.0.0.4']);
});
