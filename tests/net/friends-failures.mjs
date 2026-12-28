// Exercise the real app refusal screens on loopback, with no rendering, game audio or firewall changes.
import assert from 'node:assert/strict';
import { createServer as tcpServer } from 'node:net';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { startServer } from '../../server/main.ts';
import { connect } from '../../src/client/core/transport.ts';

const server = await startServer({ host: '127.0.0.1', port: 0, site: '/nonexistent', sim: new URL('./battle.ts', import.meta.url).href, missions: ['battle-10'], log() {} });
const url = 'ws://127.0.0.1:' + server.port + '/ws', peers = [], errors = [];
const blocked = tcpServer(socket => socket.destroy());
let vite, browser;
try {
  await new Promise(resolve => blocked.listen(0, '127.0.0.1', resolve));
  vite = await createServer({ cacheDir: '.vite-net', logLevel: 'error', server: { host: '127.0.0.1', port: 0, strictPort: false, hmr: false } });
  await vite.listen();
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--disable-gpu', '--disable-background-networking'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  page.on('pageerror', error => errors.push(String(error)));
  page.setDefaultTimeout(15000);
  await page.addInitScript(() => {
    window.desktop = { quit() {} };
    // Only change the test client's protocol string. The real server should reject it.
    if (location.hash === '#old') window.WebSocket = class extends WebSocket {
      send(data) {
        if (typeof data === 'string') {
          const m = JSON.parse(data);
          if (m.t === 'hello') data = JSON.stringify({ ...m, protocol: 'old' });
        }
        super.send(data);
      }
    };
  });
  const host = await connect({ url, mission: 'battle-10' });
  peers.push(host);
  const code = host.code, base = 'http://127.0.0.1:' + vite.httpServer.address().port + '/?tier=low&';
  const check = async (kind, query, text, hint, suffix = '') => {
    await page.goto(base + new URLSearchParams(query) + suffix);
    const message = page.getByRole('alert');
    await message.waitFor();
    assert.match(await message.innerText(), text);
    assert.match(await page.locator('.card').innerText(), hint);
    const back = page.getByRole('button', { name: 'Back', exact: true });
    await back.waitFor();
    for (const node of [message, back, page.locator('.card .hint').last()]) {
      const box = await node.boundingBox();
      assert.ok(box && box.y >= -1 && box.y + box.height <= 541, kind + ' clipped ' + JSON.stringify(box));
    }
    console.log(kind, await message.innerText());
  };
  await check('code', { join: code === 'ABCDE' ? 'BCDEF' : 'ABCDE', server: url }, /no game with that code/i, /new code/i);
  await check('version', { join: code, server: url }, /different versions/i, /same download/i, '#old');
  for (let i = 1; i < 4; i++) peers.push(await connect({ url, code }));
  await check('full', { join: code, server: url }, /game is full/i, /two minutes/i);
  await check('unreachable', { join: code, server: 'ws://127.0.0.1:' + blocked.address().port + '/ws' }, /does not answer/i, /firewall/i);
  assert.deepEqual(errors, []);
} finally {
  for (const peer of peers) peer.close();
  blocked.close();
  await browser?.close(); await vite?.close(); await server.close();
}
