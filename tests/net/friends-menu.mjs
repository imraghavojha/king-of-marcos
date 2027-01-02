// Desktop menu through a real local server per profile, using Vite as the source of unpacked files.
// Chrome is muted, hardware acceleration disabled, only the UI and real network/simulation modules run.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import os from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { badNetwork } from './bad-network.ts';
import { startServer } from '../../server/main.ts';

// --four exercises the complete four-profile path, including an actual restart of the local server.
// --poor also runs the late guest through a 100 ms round trip with 2% loss.
const poor = process.argv.includes('--poor');
const four = poor || process.argv.includes('--four');
const dir = mkdtempSync(join(os.tmpdir(), 'kom-friends-menu-'));
const interfaces = os.networkInterfaces;
os.networkInterfaces = () => ({}); // Only loopback beacons during this test.
syncBuiltinESMExports();
const servers = [], errors = [];
let vite, browser, line;
try {
  vite = await createServer({ optimizeDeps: { noDiscovery: true, include: ['three/webgpu', 'three/tsl', 'meshoptimizer', '@dimforge/rapier3d-compat'] }, cacheDir: '.vite-net-menu', logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null } });
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--disable-gpu', '--disable-background-networking'] });
  const button = (page, name) => page.getByRole('button', { name, exact: true });
  const start = async (profile, port = 0) => {
    const server = await startServer({ desktop: true, saveDir: join(dir, String(profile)), host: '127.0.0.1', port, site: '/nonexistent', log() {} });
    servers[profile] = server;
    server.site.handle = (req, res) => vite.middlewares(req, res);
    return server;
  };
  const open = async () => {
    const server = await start(servers.length);
    const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
    page.on('pageerror', error => { errors.push(String(error)); console.error(error.message); });
    page.setDefaultTimeout(18000);
    await page.addInitScript(() => {
      window.desktop = { quit() {} };
      if (/^\?(host|join)=/.test(location.search)) history.replaceState(null, '', location.search + '&tier=low&only=ui&play');
    });
    await page.goto('http://127.0.0.1:' + server.port);
    await button(page, 'Play with friends').click();
    return page;
  };
  const host = await open();
  await button(host, 'Open my game').click();
  if (four) await host.locator('.days .pick').nth(1).click();
  await button(host, 'Open my game').click();
  await button(host, 'Start game').waitFor();
  const code = await host.evaluate(() => JSON.parse(localStorage.getItem('kom-room')).code);
  assert.ok(code && await host.getByText(new RegExp(code + '.*127\\.0\\.0\\.1')).count());
  const info = await (await fetch('http://127.0.0.1:' + servers[0].port + '/friends/host', { headers: { 'x-kom': 'friends' } })).json();
  assert.equal(info.code, code);
  await button(host, 'Friends outside this network').click();
  await host.getByText('TCP port ' + info.port, { exact: false }).waitFor();
  await host.getByText('203.0.113.7:' + info.port + ' ' + code, { exact: false }).waitFor();
  console.log('room opened, router instructions match the active port and code');
  const guest = await open();
  await button(guest, 'Join').click();
  await guest.getByRole('button', { name: new RegExp(code) }).waitFor();
  await guest.getByLabel('5-character code or invite link').fill(code.toLowerCase());
  await button(guest, 'Join').click();
  await button(guest, 'Ready').click();
  await button(host, 'Start game').waitFor();
  assert.equal(await button(host, 'Friends outside this network').getAttribute('aria-expanded'), 'true');
  await button(host, 'Friends outside this network').click();
  await button(host, 'Start game').click();
  for (const page of [host, guest]) await page.waitForFunction(() => window.__game?.ctx.snapshot?.players.length === 2);
  console.log('two players in mission');
  const clients = [host, guest];
  if (four) {
    const listed = await open();
    await button(listed, 'Join').click();
    await listed.getByRole('button', { name: new RegExp(code) }).click();
    await listed.waitForFunction(() => window.__game?.ctx.snapshot?.players.length === 3);
    const late = await open();
    await button(late, 'Join').click();
    if (poor) line = await badNetwork(info.port, { delay: 50, jitter: 0, loss: 0.02 });
    const address = line ? new URL(line.url).host : info.address + ':' + info.port;
    await late.getByLabel('5-character code or invite link').fill(address + ' ' + code);
    await button(late, 'Join').click();
    clients.push(listed, late);
    const together = async mission => {
      await Promise.all(clients.map(page => page.waitForFunction(id =>
        window.__game?.net?.mission === id && window.__game.ctx.level?.mission.id === id && window.__game.ctx.snapshot?.players.length === 4, mission)));
      const ids = await Promise.all(clients.map(page => page.evaluate(() => window.__game.net.playerId)));
      assert.equal(new Set(ids).size, 4);
    };
    await together('02-toll-road');
    console.log('four in mission 2 by list, code and address');
    const kit = page => page.evaluate(() => {
      const { net } = window.__game;
      const { id, character, ammo, reserve, weapon } = net.self;
      return { id, character, ammo, reserve, weapon, ticket: JSON.parse(localStorage.getItem('kom-room')).token };
    });
    const initial = await kit(late);
    await late.evaluate(async () => {
      const { Button } = await import('/src/shared/types.ts');
      const { input } = window.__game, take = input.take.bind(input);
      let frames = 5;
      input.take = () => take() | (frames-- > 0 ? Button.fire : 0);
    });
    await late.waitForFunction(n => window.__game.net.self.ammo < n, initial.ammo, { timeout: 5000 });
    await late.waitForTimeout(300);
    const before = await kit(late);
    await late.goto('http://127.0.0.1:' + servers[3].port);
    await host.waitForFunction(() => window.__game.ctx.snapshot.players.length === 3);
    await button(late, 'Play with friends').click();
    await button(late, 'Rejoin ' + code).click();
    await together('02-toll-road');
    assert.deepEqual(await kit(late), before);
    console.log('fourth player returned with same ticket, character, weapon and rounds', initial.ammo, '->', before.ammo);
    // Drop D's first two reads during the reload. Hold the third until all three peers
    // have loaded, then verify that the room hasn't played a single frame without D.
    const reads = [], imports = [];
    // A module load failure is cached by the browser. C must reopen with the same ticket.
    const ticket = await listed.evaluate(() => JSON.parse(localStorage.getItem('kom-room')).token);
    await listed.route('**/src/client/core/game.ts*', async route => {
      imports.push(Date.now());
      if (imports.length < 3) return route.abort('failed');
      await route.continue();
    });
    let release;
    const held = new Promise(resolve => { release = resolve; });
    await late.route('**/assets/built/city/buildings/index.json', async route => {
      reads.push(Date.now());
      if (reads.length < 3) return route.abort('failed');
      await held;
      await route.continue();
    });
    await host.evaluate(() => window.__game.net.startMission('03-dine-in'));
    try {
      await Promise.all(clients.slice(0, 3).map(page => page.getByText(/^Waiting for .+…$/).waitFor()));
      for (const page of clients.slice(0, 3)) assert.ok(await page.evaluate(() =>
        window.__game.ctx.level.mission.id === '03-dine-in' && !window.__game.ctx.snapshot));
    } finally { release(); }
    await together('03-dine-in');
    assert.equal(imports.length, 3);
    assert.ok(ticket && await listed.evaluate(() => JSON.parse(localStorage.getItem('kom-room')).token) === ticket);
    assert.equal(reads.length, 3);
    assert.ok(reads[1] - reads[0] >= 500 && reads[2] - reads[1] >= 1500);
    console.log('all four started mission 3 after interrupted code and city file reads');
    if (poor) {
      console.log('watched player state', await guest.evaluate(() => {
        const {ctx} = window.__game;
        return [ctx.previous?.tick, ctx.snapshot.tick, ctx.snapshot.players.map(p => [p.id, p.stance, p.stunt?.kind, p.vehicle])];
      }));
      // B watches D through a real browser and the desktop room. Measure consecutive snapshots
      // behind the interpolated picture, so a busy compositor does not count as a network jump.
      const trace = guest.evaluate(id => new Promise(resolve => {
        const result = { steps: 0, travel: 0, biggest: 0, standing: 0 };
        const start = performance.now();
        let tick = -1;
        const check = () => {
          const { previous, snapshot } = window.__game.ctx;
          const p = snapshot.players.find(p => p.id === id);
          const q = previous?.players.find(p => p.id === id);
          if (p && q && tick !== snapshot.tick && previous.tick === snapshot.tick - 1 &&
              p.vehicle === null && !p.stunt && p.stance === 'stand') {
            tick = snapshot.tick;
            const step = Math.hypot(p.position[0] - q.position[0], p.position[2] - q.position[2]);
            result.steps++; result.travel += step; result.biggest = Math.max(result.biggest, step);
            if (Math.hypot(p.velocity[0], p.velocity[2]) < 0.1) result.standing = Math.max(result.standing, step);
          }
          if (performance.now() - start < 5200) requestAnimationFrame(check);
          else resolve(result);
        };
        check();
      }), await late.evaluate(() => window.__game.net.playerId));
      for (const [x,y] of [[0,1],[1,0],[0,0],[-1,0],[0,-1],[0,0]]) {
        await late.evaluate(([moveX, moveY]) => { window.__game.input.scripted = { moveX, moveY, yaw: 0, pitch: 0 }; }, [x,y]);
        await late.waitForTimeout(710);
      }
      const sample = await trace;
      console.log('100 ms 2% loss, remote on-foot steps in metres', sample);
      assert.ok(sample.steps >= 30 && sample.travel > 1, 'the guest moved and was seen');
      assert.ok(sample.biggest < 0.30 && sample.standing < 0.04, 'the guest moved without a jump or sliding at rest');
    }

  }
  const closed = clients.slice(1).map(page => page.getByText('The host closed the game.').waitFor());
  const port = servers[0].port;
  if (four) { await servers[0].close(); servers[0] = null; }
  else await host.evaluate(() => window.__game.net.close());
  await Promise.all(closed);
  // It stays until he has pressed (it went away by itself after 2.4 s).
  await guest.waitForTimeout(3000); assert.ok(await guest.getByText('The host closed the game.').isVisible());
  await Promise.all(clients.slice(1).map(page => button(page, 'Back').click()));
  await Promise.all(clients.slice(1).map(page => button(page, 'Play with friends').waitFor()));
  if (four) await start(0, port);
  await host.goto('http://127.0.0.1:' + servers[0].port);
  await button(host, 'Play with friends').click();
  await host.getByRole('button', { name: /^Continue/ }).click();
  await button(host, 'Start game').click();
  await host.waitForFunction(() => window.__game?.ctx.snapshot?.players.length === 1);
  assert.equal(await host.evaluate(() => window.__game.net.mission), four ? '03-dine-in' : '01-quiet-hours');
  console.log('guest back in menu, host continued in mission');
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await line?.close();
  for (const s of servers) await s?.close();
  await vite?.close();
  os.networkInterfaces = interfaces;
  syncBuiltinESMExports();
  rmSync(dir, { recursive: true, force: true });
}
