import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { WebSocket as Raw } from 'ws';
import { startServer } from '../../server/main.ts';
import { outlive } from '../../server/outlive.ts';
import { Room } from '../../server/room.ts';
import { PROTOCOL } from '../../src/shared/codec.ts';
import { createHostedSim } from './battle.ts';
import { Bot } from './bot.ts';

test('a guest who floods is cut off, and the others play on', async (t) => {
  const server = await startServer({ port: 0, host: '127.0.0.1', site: '/nonexistent', missions: ['battle-10'], sim: new URL('./battle.ts', import.meta.url).href, log() {} });
  const url = `ws://127.0.0.1:${server.port}/ws`, bot = new Bot();
  t.after(async () => { bot.stop(); await server.close(); });
  await bot.join({ url, mission: 'battle-10' });
  const socket = new Raw(url), junk = new Uint8Array(1000);
  let closed = 0;
  socket.on('error', () => {});
  socket.on('close', () => { closed = Date.now(); });
  await new Promise((r) => socket.on('open', r));
  socket.send(JSON.stringify({ t: 'hello', protocol: PROTOCOL, action: 'join', code: bot.net.code }));
  await sleep(100);
  const before = bot.last!.tick;
  for (let n = 0; n < 20_000 && !closed; n++) socket.send(junk);
  await sleep(1500);
  assert.ok(closed, 'cut off');
  assert.ok(bot.last!.tick - before > 30, `${bot.last!.tick - before} ticks came through`);
});

test('rubbish in the lobby is not passed on to everybody, and whoever sends only that is sent away', async () => {
  let now = 0, sent = 0;
  const closed: number[] = [];
  const room = new Room({ code: 'ABCDE', mission: 'battle-10', now: () => now, createSim: createHostedSim, out: { send() { sent++; }, close(id) { closed.push(id); } } });
  await room.join(1, { t: 'hello', protocol: '', action: 'create', lobby: true });
  await room.join(2, { t: 'hello', protocol: '', action: 'join' });
  sent = 0;
  for (let n = 0; n < 15; n++) { now += 1000; room.message(2, '{"t":"nothing"}'); }
  assert.equal(sent, 0);
  // Somebody who cannot decide is only heard more slowly.
  for (let n = 0; n < 200; n++) room.message(1, JSON.stringify({ t: 'choose', character: n % 2 ? 'raghav' : 'arjun' }));
  assert.deepEqual(closed, []);
  for (let n = 0; n < 15; n++) { now += 1000; room.message(2, '{"t":"nothing"}'); }
  assert.deepEqual(closed, [2]);
});

test('a mistake nobody caught is written down once', () => {
  const lines: string[] = [], had = { a: process.listeners('uncaughtException'), b: process.listeners('unhandledRejection') };
  process.removeAllListeners('uncaughtException'); process.removeAllListeners('unhandledRejection');
  try {
    outlive((line) => lines.push(line));
    const error = new Error('socket gone');
    process.emit('uncaughtException', error); process.emit('uncaughtException', error); process.emit('unhandledRejection', 'x', Promise.resolve());
  } finally {
    process.removeAllListeners('uncaughtException'); process.removeAllListeners('unhandledRejection');
    for (const l of had.a) process.on('uncaughtException', l); for (const l of had.b) process.on('unhandledRejection', l);
  }
  assert.equal(lines.length, 2);
});
