// Two real pages at the end of one mission and in the next: the host has a save with decisions, the key on the end screen brings both into the
// mission that is built from them, and the guest closes his page just then and comes back. The whole game with pictures, Low, muted.
//
//   node tests/net/campaign-browser.mjs [from=15-open-gym] [folder for the pictures]        One job in the picture queue.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { cp, mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { takeTurn } from '../../tools/bench/page.mjs';

const from = process.argv[2] ?? '15-open-gym', out = process.argv[3] ?? 'reports/net/campaign-browser', port = 9100 + Math.floor(Math.random() * 400), said = [];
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
  copy = await mkdtemp(join(tmpdir(), 'kom-campaign-'));
  for (const name of ['src', 'content', 'server', 'tests/net', 'index.html', 'package.json', 'tsconfig.json', 'vite.config.ts']) await cp(join(root, name), join(copy, name), { recursive: true });
  for (const name of ['assets', 'node_modules', 'tools', 'public']) await symlink(join(root, name), join(copy, name)).catch(() => {});
  game = spawn(process.execPath, ['--experimental-strip-types', '--no-warnings', 'tests/net/campaign-server.ts', from], { cwd: copy, env: { ...process.env, PORT: String(port), HOST: '127.0.0.1' }, stdio: ['ignore', 'pipe', 'inherit'] });
  process.on('exit', () => { game.kill(); });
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

  const given = { captains: { orsola: 'dead', guild: 'paroled' }, sky: 'closed', car: 'lost', freed: { kitchen: true } };
  const host = await sit('host'); let guest = await sit('guest');
  await host.addInitScript((campaign) => { if (location.protocol === 'http:' && !localStorage.getItem('kom-save')) localStorage.setItem('kom-save', JSON.stringify({ version: 2, done: [], campaign, character: 'raghav', name: '', difficulty: 'regular' })); }, given);
  await host.goto(`${base}/?host=${from}`);
  await began(host);
  const code = await host.evaluate(() => window.__game.net.code), link = `${base}/?join=${code}`;
  await guest.goto(link);
  await began(guest);
  await host.waitForFunction(() => window.__game.ctx.snapshot.players.length === 2, null, { timeout: 20_000 });
  // The key is named after the day and the place of the next mission. The other key says Leave.
  const onward = (page) => page.locator('.screen .menu .pick').filter({ hasNotText: 'Leave' }).first();
  const mission = (page) => page.evaluate(() => ({ mission: window.__game.net.mission, campaign: window.__game.net.campaign ?? null, backend: window.__game.ctx.renderer.backend?.constructor.name, gpu: !!navigator.gpu }));
  note(`together in ${JSON.stringify(await mission(guest))}`);
  // The server ends the mission as soon as this file is there.
  await writeFile(join(copy, 'end-now'), '');
  await onward(host).waitFor({ timeout: 90_000 });
  await shoot(host, '1-end-host'); await shoot(guest, '2-end-guest');
  await rm(join(copy, 'end-now'));
  note('end screen, host: ' + JSON.stringify(await host.getByRole('button').allInnerTexts()) + ', guest: ' + JSON.stringify(await guest.getByRole('button').allInnerTexts()));
  if (process.env.LEADER === 'leaves') {
    // Whoever leads closes the game at the end screen. The other one has to get the key, or the evening is over.
    await host.goto('about:blank');
    await onward(guest).waitFor({ timeout: 20_000 }).catch(() => assert.fail(`20 s after the leader left the other one can only: ${said.at(-1)}`));
    await onward(guest).click();
    await guest.waitForFunction((was) => window.__game?.net && window.__game.net.mission !== was, from, { timeout: 90_000 });
    await began(guest); note('good: the other one leads on into ' + JSON.stringify(await mission(guest))); throw null;
  }
  await onward(host).click();
  await host.waitForFunction((was) => window.__game?.net && window.__game.net.mission !== was, from, { timeout: 240_000 }).catch(() => {});
  // He closes the page while the next one loads.
  { const again = await guest.context().newPage(); await guest.close(); guest = again; }
  guest.on('pageerror', (e) => errors.push(`guest again: ${e}`));
  await guest.waitForTimeout(1500); await guest.goto(link);
  await began(host); await began(guest);
  await host.waitForFunction(() => window.__game.ctx.snapshot.players.length === 2, null, { timeout: 60_000 });
  await host.waitForTimeout(3000);
  await shoot(host, '3-next-host'); await shoot(guest, '4-next-guest');
  const [a, b, x, y] = [await see(host), await see(guest), await mission(host), await mission(guest)];
  note(JSON.stringify({ host: { ...a, players: a.players.length }, guest: { ...b, players: b.players.length }, x, y }));
  assert.notEqual(x.mission, from); assert.equal(x.mission, y.mission, 'both are in the next mission');
  assert.deepEqual(x.campaign, y.campaign, 'both know the same decisions');
  for (const key of ['captains', 'car', 'freed']) assert.deepEqual(x.campaign[key], given[key], `${key} is remembered`);
  const apart = Math.hypot(...a.players.find((p) => p.id === b.me).at.map((v, i) => v - b.own[i]));
  if (errors.length) note('errors: ' + [...new Set(errors)].slice(0, 12).join('\n  ').slice(0, 2500));
  assert.equal(a.act, b.act, 'both are in the same act');
  assert.ok(a.leads && !b.leads, 'only the host may choose the mission');
  assert.ok(apart < 0.5, 'both pages agree where the guest is');
  assert.deepEqual([...new Set(errors)], []);
  note('good');
} catch (error) { if (error) { for (const [n, page] of (browser?.contexts() ?? []).flatMap((c) => c.pages()).entries()) await page.screenshot({ path: `${out}/failed-${n}.png`, timeout: 10_000 }).catch(() => {}); note(`FAILED ${String(error.stack ?? error).slice(0, 1200)}`); process.exitCode = 1; } } finally {
  await browser?.close(); await vite?.close(); await end?.(); game?.kill();
  if (copy) await rm(copy, { recursive: true, force: true });
}
process.exit(process.exitCode ?? 0);
