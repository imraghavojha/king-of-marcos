// Four independent Chrome profiles, UI and real simulation only. No renderer, audio module or hardware acceleration.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { startServer } from '../../server/main.ts';
import { badNetwork } from './bad-network.ts';

const server = await startServer({ host: '127.0.0.1', port: 0, site: '/nonexistent', log() {} });
let vite, line, browser;
try {
  line = await badNetwork(server.port, { delay: 50, jitter: 0, loss: 0.02 });
  vite = await createServer({ cacheDir: '.vite-net', logLevel: 'error', server: { host: '127.0.0.1', port: 0, strictPort: false, hmr: false } });
  await vite.listen();
  const base = 'http://127.0.0.1:' + vite.httpServer.address().port + '/?tier=low&only=ui&play&server=' + encodeURIComponent(line.url);
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--disable-gpu', '--disable-background-networking'] });
  const errors = [];
  const open = async query => {
    const page = await browser.newPage({ viewport: { width: 720, height: 480 } });
    page.on('pageerror', error => { errors.push(String(error)); console.error(error.message); });
    page.setDefaultTimeout(15000);
    await page.goto(base + '&' + query);
    return page;
  };
  const host = await open('host=01-quiet-hours&lobby=1');
  const button = (page, name) => page.getByRole('button', { name, exact: true });
  await button(host, 'Start game').waitFor();
  const code = await host.evaluate(() => JSON.parse(localStorage.getItem('kom-room')).code);
  const guest = await open('join=' + code);
  await button(guest, 'Ready').click();
  await button(host, 'Start game').click();
  const clients = [host, guest];
  async function check(n) {
    for (const page of clients) await page.waitForFunction(count => window.__game?.ctx.snapshot?.players.length === count, n);
    const state = await Promise.all(clients.map(p => p.evaluate(() => {
      const { net, ctx } = window.__game;
      return { id: net.playerId, character: ctx.snapshot.players.find(p => p.id === net.playerId).character, ping: Math.round(net.latencyMs), tick: ctx.snapshot.tick };
    })));
    console.log(JSON.stringify(state));
    assert.equal(new Set(state.map(p => p.id)).size, n);
    assert.equal(new Set(state.map(p => p.character)).size, n);
    return state;
  }
  await check(2);
  await guest.evaluate(() => { window.__game.input.scripted = { moveX: 0, moveY: 1, yaw: 0, pitch: 0 }; });
  await guest.waitForTimeout(1200);
  await guest.evaluate(() => { window.__game.input.scripted.moveY = 0; });
  clients.push(await open('join=' + code), await open('join=' + code));
  const before = await check(4);
  line.cut(1);
  await guest.waitForFunction(() => window.__game.net.status === 'reconnecting');
  await guest.waitForFunction(() => window.__game.net.status === 'connected');
  await guest.waitForTimeout(1100);
  const after = await check(4);
  assert.equal(before[1].character, after[1].character);
  assert.ok(after.every((p, i) => p.tick > before[i].tick));
  for (const client of clients) await client.close();

  // A browser room can transfer leadership after the end screen is already open.
  const leader = await open('host=01-quiet-hours');
  await leader.waitForFunction(() => window.__game?.net);
  const successor = await open('join=' + await leader.evaluate(() => window.__game.net.code));
  await successor.waitForFunction(() => window.__game?.net);
  await successor.evaluate(async () => {
    const { endScreen } = await import('/src/client/ui/menu.ts');
    const { net } = window.__game;
    const update = endScreen(document.querySelector('#ui'), '02-toll-road', () => net.startMission('02-toll-road'), () => {});
    net.onRoster(() => update(net.leads));
  });
  await successor.getByText('Waiting for the host', { exact: false }).waitFor();
  await leader.evaluate(() => window.__game.net.close());
  await successor.locator('.screen .menu > button').first().waitFor();
  await successor.getByText('Waiting for the host', { exact: false }).waitFor({ state: 'detached' });
  assert.equal(await successor.evaluate(() => window.__game.net.leads), true);
  assert.equal(await successor.locator('.screen .menu > button').count(), 2);
  console.log('next mission control transferred to the remaining player');
  assert.deepEqual(errors, []);
} finally {
  await browser?.close(); await vite?.close(); await line?.close(); await server.close();
}
