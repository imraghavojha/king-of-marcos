import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { startServer } from '../../server/main.ts';
import type { NetError } from '../../src/client/core/transport.ts';
import { Bot, sleep } from './bot.ts';

/** The real server with its real simulation: one opens a part of town, a friend joins with the code. */
test('two friends explore the same place over a server', { skip: existsSync('assets/built/city') ? false : 'the city is not built here: tools/cloud/setup.sh' }, async () => {
  const server = await startServer({ port: 0, host: '127.0.0.1', site: '/nonexistent', log: () => {}, missions: ['01-quiet-hours'] }),
    url = `ws://127.0.0.1:${server.port}/ws`,
    bots: Bot[] = [];
  try {
    const one = await new Bot().join({ url, name: 'One', mission: 'explore:river,18.5,rain' });
    bots.push(one);
    const two = await new Bot().join({ url, name: 'Two', code: one.net.code });
    bots.push(two);
    for (let t = 0; t < 120 && !(one.last && two.last && two.last.players.length === 2); t++) await sleep(250);
    for (const bot of bots) {
      const s = bot.last!;
      assert.equal(s.players.length, 2);
      assert.equal(s.objective?.id, 'explore');
      assert.equal(s.objective?.target, null);
      assert.equal(s.weather, 'rain');
      assert.ok(s.hour! >= 18.49 && s.hour! < 19, 'hour ' + s.hour);
      assert.ok(s.vehicles.length >= 4 && s.soldiers.count > 50, `${s.vehicles.length} cars, ${s.soldiers.count} men`);
    }
    await assert.rejects(new Bot().join({ url, name: 'Three', mission: 'explore:moon' }), (e: NetError) => e.reason === 'bad-request');
  } finally {
    for (const bot of bots) bot.stop();
    await server.close();
  }
});
