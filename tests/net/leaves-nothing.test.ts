import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { startServer } from '../../server/main.ts';
import { Bot } from './bot.ts';

/** What Node still holds open, by kind: threads, sockets, timers. */
const open = () => { const n: Record<string, number> = {}; for (const kind of process.getActiveResourcesInfo()) n[kind] = (n[kind] ?? 0) + 1; return n; };
const kinds = ['MessagePort', 'TCPSocketWrap', 'TCPServerWrap', 'UDPWrap', 'Worker'];

for (const desktop of [false, true]) test(`games that begin, change their mission and end leave nothing behind (${desktop ? 'app' : 'server'})`, async (t) => {
  const saveDir = mkdtempSync(join(tmpdir(), 'kom-cycles-')), missions = ['battle-10', 'battle-50'];
  const server = await startServer({ port: 0, host: '127.0.0.1', site: '/nonexistent', missions, sim: new URL('./battle.ts', import.meta.url).href, log() {}, desktop, saveDir });
  t.after(async () => { await server.close(); rmSync(saveDir, { recursive: true, force: true }); });
  const url = `ws://127.0.0.1:${server.port}/ws`, counts: Record<string, number>[] = [];
  // The app asks where its own page came from.
  for (let round = 0; round < 5; round++) {
    const host = new Bot(), guest = new Bot();
    if (desktop) {
      const { WebSocket: Raw } = await import('ws');
      const real = globalThis.WebSocket;
      globalThis.WebSocket = class extends (Raw as never as typeof WebSocket) { constructor(to: string | URL) { super(to, { headers: { origin: `http://127.0.0.1:${server.port}` } } as never); } } as never;
      t.after(() => { globalThis.WebSocket = real; });
    }
    await host.join({ url, mission: 'battle-10' });
    await guest.join({ url, code: host.net.code });
    await sleep(120);
    host.net.startMission('battle-50');
    await sleep(200);
    assert.ok(host.last!.tick > 0);
    guest.stop(); host.stop();
    // Two minutes is how long a room waits for them. Here it is told that it is over.
    for (const room of [...server.rooms.values()]) room.worker.postMessage({ k: 'close' });
    await sleep(150);
    assert.equal(server.rooms.size, 0);
    counts.push(open());
  }
  for (const kind of kinds) assert.ok((counts.at(-1)![kind] ?? 0) <= (counts[0][kind] ?? 0) + 1, `${kind}: ${counts.map((c) => c[kind] ?? 0)}`);
  assert.ok((counts.at(-1)!.Timeout ?? 0) <= (counts[0].Timeout ?? 0) + 2, `Timeout: ${counts.map((c) => c.Timeout ?? 0)}`);
});
