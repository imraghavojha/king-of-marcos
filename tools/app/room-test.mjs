// Exercise the exact Node bundle from an extracted app, including its worker entrypoints and packed city.
// Test only on this computer. Suppress external network interfaces and confine both listeners to loopback.
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { Server } from 'node:net';
import os from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { connect } from '../../src/client/core/transport.ts';

const resources = resolve(process.argv[2]);
const dir = mkdtempSync(join(os.tmpdir(), 'kom host '));
process.on('exit', () => rmSync(dir, { recursive: true, force: true }));
process.env.KOM_PROFILE = dir;
process.env.GAME_PACKS = join(resources, 'game/packs');
os.networkInterfaces = () => ({});
syncBuiltinESMExports();
const listen = Server.prototype.listen;
Server.prototype.listen = function(...args) {
  if (args[1] === '0.0.0.0') args[1] = '127.0.0.1';
  return listen.apply(this, args);
};
const bridge = process.parentPort = new EventEmitter();
const started = new Promise(resolve => { bridge.postMessage = resolve; });
await import(pathToFileURL(join(resources, 'app/rooms/rooms.mjs')));
const { port, error } = await started;
assert(!error, error);
const address = '127.0.0.1:' + port;
const get = async path => (await fetch('http://' + address + path, { headers: { 'x-kom': 'friends' } })).json();
const { build } = await get('/packs/manifest.json');
const until = async check => {
  const end = Date.now() + 30000;
  while (!(await check())) { if (Date.now() >= end) throw Error('Timed out: ' + check); await delay(50); }
};
const menus = [], send = [];
const enter = (index, host, code) => connect({ url: 'ws://' + host + '/ws', build, code, mission: '01-quiet-hours', lobby: !code,
  onLobby(state, act) { menus[index] = state; send[index] = act; } });
assert.equal(await get('/friends/host'), null);
const one = enter(0, address);
await until(() => menus[0]);
let game;
await until(async () => (game = await get('/friends/host'))?.port);
const two = enter(1, '127.0.0.1:' + game.port, game.code);
await until(() => menus[1]?.roster.length === 2);
send[1]({ t: 'ready', ready: true });
await until(() => menus[0].ready.includes(1));
send[0]({ t: 'begin' });
const players = await Promise.all([one, two]);
assert.deepEqual(players.map(p => p.playerId), [0, 1]);
let ticks = [0, 0];
players.forEach((p, i) => p.onSnapshot(s => { if (s.players.length === 2) ticks[i] = s.tick; }));
await until(() => ticks.every(t => t > 5));
console.log('Packaged room, two players, build', build, 'ticks', ticks);
players.forEach(p => p.close());
bridge.emit('message', { data: 'stop' });
