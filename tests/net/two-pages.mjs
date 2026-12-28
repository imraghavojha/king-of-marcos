// Two friends as they really start: one clicks through the menu, copies the link, and the other opens it. The whole game with pictures.
//
//   node tests/net/two-pages.mjs [folder for the pictures]        One job in the picture queue, about three minutes on the chip.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { cp, mkdir, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { takeTurn } from '../../tools/bench/page.mjs';

const out = process.argv[2] ?? 'reports/net/two-pages', port = 9100 + Math.floor(Math.random() * 400), said = [];
await mkdir(out, { recursive: true });
let game, vite, browser, end, copy;
const note = (text) => { said.push(text); console.log(text); };
/** A picture is for whoever reads the report. On a busy machine one may be missing. */
const shoot = (page, name) => page.screenshot({ path: `${out}/${name}.png`, timeout: 90_000 }).catch(() => note(`no picture ${name}, the machine is too busy`));
try {
  // Nothing is started before it is our turn, so that a long queue costs nobody anything.
  end = await takeTurn('picture');
  // Others save files all the time, and a page that loads for a minute would get half of the old and half of the new. So it has its own copy.
  const root = resolve('.');
  copy = await mkdtemp(join(tmpdir(), 'kom-two-pages-'));
  for (const name of ['src', 'content', 'server', 'index.html', 'package.json', 'tsconfig.json', 'vite.config.ts']) await cp(join(root, name), join(copy, name), { recursive: true });
  for (const name of ['assets', 'node_modules', 'tools', 'public']) await symlink(join(root, name), join(copy, name)).catch(() => {});
  game = spawn(process.execPath, ['--experimental-strip-types', '--no-warnings', 'server/main.ts'], { cwd: copy, env: { ...process.env, PORT: String(port), HOST: '127.0.0.1' }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((resolve, reject) => { game.stdout.once('data', resolve); game.once('exit', (code) => reject(new Error(`Server stopped with ${code}`))); });
  // Page and rooms at one address, as on the real server. So the link needs nothing but the code.
  vite = await createServer({ root: copy, configFile: join(copy, 'vite.config.ts'), cacheDir: join(copy, '.vite'), logLevel: 'error', resolve: { preserveSymlinks: true }, server: { watch: null, fs: { allow: [copy, root] }, port: port + 600, strictPort: false, hmr: false, proxy: { '/ws': { target: `ws://127.0.0.1:${port}`, ws: true } } } });
  await vite.listen();
  const base = `http://localhost:${vite.config.server.port}`;
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist', '--mute-audio'] });
  const errors = [];
  const sit = async (who) => {
    const context = await browser.newContext({ viewport: { width: 960, height: 540 }, permissions: ['clipboard-read', 'clipboard-write'] });
    await context.addInitScript(() => { if (location.protocol === 'http:' && !localStorage.getItem('kom-settings')) localStorage.setItem('kom-settings', JSON.stringify({ tier: 'low' })); });
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(`${who}: ${e}`));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`${who}: ${m.text()}`); });
    return page;
  };
  const click = (page, text, patience = 20_000) => page.getByRole('button', { name: text, exact: true }).click({ timeout: patience });
  const began = async (page) => {
    // Whoever comes out of a menu or another mission goes straight in. Only an address opened by itself asks for a click.
    void click(page, 'Start', 240_000).catch(() => {});
    await page.waitForFunction(() => window.__game?.ctx.snapshot && window.__game.predictor.current, null, { timeout: 300_000 });
  };
  const see = (page) => page.evaluate(() => {
    const { ctx, net, predictor } = window.__game;
    return { me: net.playerId, status: net.status, leads: net.leads, act: ctx.snapshot.objective?.id, players: ctx.snapshot.players.map((p) => ({ id: p.id, at: p.position })), own: [...predictor.current.position], film: !!ctx.film?.active, webgpu: !!ctx.renderer.backend?.isWebGPUBackend, latency: Math.round(net.latencyMs) };
  });

  const host = await sit('host');
  await host.goto(base);
  await click(host, 'Play');
  await click(host, 'With friends');
  await began(host);
  await shoot(host, '1-host');
  // A person presses Escape, and the browser itself takes the mouse back from the page. Keys from a script do not do that, so it is done here.
  // Escape on top of it would close the menu again.
  await host.waitForFunction(() => document.pointerLockElement, null, { timeout: 30_000 });
  await host.evaluate(() => document.exitPointerLock());
  const code = await host.evaluate(() => window.__game.net.code);
  await click(host, code);
  await shoot(host, '2-code');
  const link = await host.evaluate(() => navigator.clipboard.readText());
  assert.equal(link, `${base}/?join=${code}`, 'the link is the address and the code, nothing else');
  await click(host, 'Resume');

  const guest = await sit('guest');
  await guest.goto(link);
  await began(guest);
  await host.waitForFunction(() => window.__game.ctx.snapshot.players.length === 2, null, { timeout: 20_000 });
  // An opening scene holds the hands of both. Then the guest walks a little to and fro.
  for (const page of [host, guest]) await page.waitForFunction(() => !window.__game.ctx.film?.holds, null, { timeout: 60_000 });
  await guest.evaluate(() => {
    const g = window.__game, from = [...g.predictor.current.position];
    window.__seen = { worst: 0, walked: 0 };
    g.input.scripted = { moveX: 0, moveY: 1, yaw: 0, pitch: 0 };
    window.__walk = setInterval(() => { const p = g.predictor.current.position, s = window.__seen; s.worst = Math.max(s.worst, g.predictor.lastError); s.walked = Math.max(s.walked, Math.hypot(p[0] - from[0], p[2] - from[2])); }, 16);
  });
  for (const yaw of [0, Math.PI / 2, Math.PI / 2, Math.PI / 2]) { await guest.evaluate((turn) => { window.__game.input.scripted.yaw = turn; }, yaw); await guest.waitForTimeout(1200); }
  await guest.evaluate(() => { window.__game.input.scripted.moveY = 0; });
  await guest.waitForTimeout(1200);
  await shoot(host, '3-host-together');
  await shoot(guest, '4-guest-together');
  const [a, b, seen] = [await see(host), await see(guest), await guest.evaluate(() => window.__seen)];
  const apart = Math.hypot(...a.players.find((p) => p.id === b.me).at.map((v, i) => v - b.own[i]));
  note(JSON.stringify({ mission: '01-quiet-hours', host: { ...a, players: a.players.length }, guest: { ...b, players: b.players.length }, walked: +seen.walked.toFixed(2), worstCorrection: +seen.worst.toFixed(3), apart: +apart.toFixed(3) }));

  // The page is closed by mistake. The same link brings the same player back.
  await guest.goto('about:blank');
  await guest.waitForTimeout(1500);
  await guest.goto(link);
  await began(guest);
  const again = await see(guest);
  note(`after closing and opening the link again: player ${b.me} is player ${again.me}, ${again.players.length} players`);
  await shoot(host, '5-host-after');

  if (errors.length) note('errors: ' + [...new Set(errors)].slice(0, 12).join('\n  ').slice(0, 2500));
  assert.ok(a.webgpu && b.webgpu, 'both pages draw with WebGPU');
  assert.equal(a.act, b.act, 'both are in the same act');
  assert.ok(a.leads && !b.leads, 'only the host may choose the mission');
  assert.ok(seen.walked > 0.7, 'the guest walked');
  assert.ok(apart < 0.25, 'both pages agree where the guest is');
  assert.ok(seen.worst < 0.5, 'no correction that anybody would feel');
  assert.equal(again.me, b.me, 'the same player came back');
  assert.equal(again.players.length, 2);
  assert.deepEqual([...new Set(errors)], []);
  note('good');
} catch (error) { for (const [n, page] of (browser?.contexts() ?? []).flatMap((c) => c.pages()).entries()) await page.screenshot({ path: `${out}/failed-${n}.png`, timeout: 10_000 }).catch(() => {}); note(`FAILED ${String(error.stack ?? error).slice(0, 1200)}`); process.exitCode = 1; } finally {
  await browser?.close(); await vite?.close(); await end?.(); game?.kill();
  if (copy) await rm(copy, { recursive: true, force: true });
}
process.exit(process.exitCode ?? 0);
