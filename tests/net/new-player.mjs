// The whole way of somebody who has just got the game, in the real pages with the real picture at Low, and with nothing but keys or nothing but a pad: title, settings, a new game, the film
// skipped, a walk, the pause with its settings and controls, leaving, quitting, the app opened again, Continue at the same place, and then a friend's game on this network by its code.
// Two apps with a server and a save of their own. The servers, the lines and the finding of the game are the real ones, only loopback is used.
//   --packed <folder with King of Marcos.app>: the player is in the packed program itself, a new process with a save folder of its own, and quits and starts it for real. His friend's
//   game is the same program's server and files, kept to this computer (packed-host.mjs), in Chrome. TIER=own leaves the picture the program chooses.
//   node tests/net/new-player.mjs keys|pad [folder]        Two pages and one job in the picture queue, about two minutes..
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import os from 'node:os';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright';
import { chrome, takeTurn } from '../../tools/bench/page.mjs';
import { room } from '../../tools/play/pages.mjs';
import { headless } from '../stage/film/headless.mjs';

const at_ = process.argv.indexOf('--packed'), packed = at_ > 0 ? resolve(process.argv[at_ + 1]) : '', tier = process.env.TIER === 'own' ? '' : 'low';
const pad = process.argv[2] === 'pad', out = (process.argv[3]?.startsWith('--') ? undefined : process.argv[3]) ?? `reports/net/new-player-${pad ? 'pad' : 'keys'}`; mkdirSync(out, { recursive: true });
let began = Date.now(), red = 0; const note = (t) => console.log(`${((Date.now() - began) / 1000).toFixed(1).padStart(6)} s  ${t}`);
const dir = mkdtempSync(join(os.tmpdir(), 'kom-new-player-')), interfaces = os.networkInterfaces, servers = [], errors = [], children = []; os.networkInterfaces = () => ({}); syncBuiltinESMExports();
let vite, browser, end;
const A = 0, B = 1, LEFT = 14, DOWN = 13, MENU = 9;
/** One press as a hand gives it. */
const tap = (page, key, button) => (pad ? page.evaluate((b) => window.__hold(b, 60), button): page.keyboard.press(key, { delay: 60 })).catch((e) => { if (!/context was destroyed|has been closed|Target closed|session closed/i.test(e.message)) throw e; /* This press has led to another page, or out of the program. */ });
const down = (page) => tap(page, 'ArrowDown', DOWN), take = (page) => tap(page, 'Enter', A), back = (page) => tap(page, 'Escape', B);
const lit = (page) => page.evaluate(() => document.activeElement?.textContent ?? ''), button = (page, name) => page.getByRole('button', { name, exact: true });
const shoot = (page, name) => page.screenshot({ path: join(out, `${name}.jpg`), type: 'jpeg', quality: 80, timeout: 8000 }).catch(() => {});
/** Down until that line is lit, and no further than twice round the menu. */
const choose = async (page, word) => { const is = (t) => (word instanceof RegExp ? word.test(t) : t === word); for (let i = 0; i < 30 && !is(await lit(page)); i++) await down(page); const at = await lit(page); assert.ok(is(at), `"${word}" is not reached, the light is on "${at}"`); await take(page); };
const menu = async (page) => { await (pad ? tap(page, '', MENU) : page.keyboard.press('Escape', { delay: 60 }).then(() => page.evaluate(() => { if (document.pointerLockElement) document.exitPointerLock(); }))); await button(page, 'Resume').waitFor({ timeout: 8000 }); };
const state = (page) => page.evaluate(() => { const { snapshot: s } = window.__game.ctx, me = window.__game.ctx.local?.state ?? s.players[0]; return { act: s.objective?.id, tick: s.tick, at: [...me.position], n: s.players.length, health: me.health }; });
const far = (a, b) => Math.hypot(...a.at.map((v, i) => v - b.at[i]));
const walk = async (page, key, ms) => { const y = key === 'w' ? -1 : 1; if (pad) await page.evaluate(([y, ms]) => window.__walk(y, ms), [y, ms]); else { await page.keyboard.down(key); await page.waitForTimeout(ms); await page.keyboard.up(key); } await page.waitForTimeout(500); };
const walks = async (page, name) => { let most = 0; for (const key of ['w', 's']) { const was = await state(page); await walk(page, key, 1100); most = Math.max(most, far(was, await state(page))); } note(`     he walked ${most.toFixed(1)} m ${name}`); assert.ok(most > 0.5, `he does not walk ${name}`); };
const slide = async (page) => { const on = () => page.evaluate(() => { const n = document.activeElement; return n instanceof HTMLInputElement && n.type === 'range' ? n.value : null; }); for (let i = 0; i < 20 && (await on()) === null; i++) await down(page); const was = await on(); assert.ok(was !== null, 'no slider is reached'); for (let i = 0; i < 3; i++) await tap(page, 'ArrowLeft', LEFT); const now = await on(); assert.notEqual(now, was, 'the slider does not move'); return now; };
/** From the card of the mission until he can walk. The film is skipped by holding the key it names. */
const enter = async (page) => {
  await page.waitForFunction(() => document.activeElement?.textContent === 'Start' || (window.__game?.ctx.snapshot?.players.length && !document.querySelector('#ui > .card:not(.off)')), null, { timeout: 180_000, polling: 100 });
  if (await lit(page) === 'Start') await take(page);
  await page.waitForFunction(() => window.__game?.ctx.snapshot?.players.length && !document.querySelector('#ui > .card:not(.off)'), null, { timeout: 60_000, polling: 100 }); await page.waitForTimeout(700);
};
const skip = async (page) => {
  const runs = () => page.evaluate(() => !!(window.__game.ctx.film?.active || window.__game.ctx.film?.holds)); if (!(await runs())) return note('     no film here');
  const held = (on) => (pad ? page.evaluate((on) => window.__set(0, on), on) : on ? page.keyboard.down('Space') : page.keyboard.up('Space'));
  await held(true); const t = Date.now(); while (await runs() && Date.now() - t < 9000) await page.waitForTimeout(100); await held(false); assert.ok(!(await runs()), 'the film cannot be skipped'); note(`     film skipped after ${((Date.now() - t) / 1000).toFixed(1)} s`); await page.waitForTimeout(600);
};
const step = async (page, name, run) => { try { await run(); note(`ok   ${name}`); } catch (error) { red++; note(`RED  ${name}: ${String(error.message).split('\n')[0].slice(0, 300)}`); note(`     the screen says: ${(await page.evaluate(() => document.querySelector('#ui')?.innerText ?? '').catch(() => '?')).replace(/\s+/g, ' ').slice(0, 300)}`); throw error; } finally { await shoot(page, name.replace(/\W+/g, '-').slice(0, 50)); } };
try {
  await room(2); end = await takeTurn('picture'); began = Date.now();
  const [{ createServer }, { startServer }] = await Promise.all([import('vite'), import('../../server/main.ts')]);
  if (!packed) vite = await createServer({ cacheDir: `node_modules/.vite-new-player-${pad ? 'pad' : 'keys'}`, logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null } });
  browser = await chrome(['--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows']);
  /** The packed program, started as a person starts it, but silent and never in front. */
  const program = async (i) => {
    const profile = join(dir, `program-${i}`), active = join(profile, 'DevToolsActivePort'); mkdirSync(profile, { recursive: true }); rmSync(active, { force: true });
    const child = spawn(join(packed, 'King of Marcos.app/Contents/MacOS/King of Marcos'), ['--mute-audio', '--kom-test-window', '--remote-debugging-port=0', `--user-data-dir=${profile}`], { cwd: '/', stdio: ['ignore', 'ignore', 'inherit'] }); children.push(child);
    const until = async (find) => { for (const t = Date.now(); Date.now() - t < 60_000; await new Promise((r) => setTimeout(r, 150))) { assert.equal(child.exitCode, null, 'the program has ended'); const got = await Promise.resolve().then(find).catch(() => null); if (got) return got; } throw Error('the program does not open its window'); };
    const over = await until(() => chromium.connectOverCDP(`http://127.0.0.1:${readFileSync(active, 'utf8').split('\n')[0]}`)), page = await until(() => over.contexts()[0].pages().find((p) => p.url().startsWith('http://127.0.0.1:')));
    return Object.assign(page, { child });
  };
  const hosted = async (i) => {
    const child = spawn(process.execPath, ['tests/net/packed-host.mjs', join(packed, 'King of Marcos.app/Contents/Resources'), join(dir, `program-${i}`)], { stdio: ['ignore', 'pipe', 'inherit'] }); children.push(child); mkdirSync(join(dir, `program-${i}`), { recursive: true });
    const { port, error } = JSON.parse(String(await new Promise((r) => child.stdout.once('data', r)))); assert.ok(port, error); return { port, async close() { child.kill('SIGTERM'); } };
  };
  const app = async (i) => {
    if (packed) { if (i) servers[i] ??= await hosted(i); }
    else if (!servers[i]) { servers[i] = await startServer({ desktop: true, saveDir: join(dir, String(i)), host: '127.0.0.1', port: 0, site: '/nonexistent', log() {} }); servers[i].site.handle = (req, res) => vite.middlewares(req, res); }
    const real = packed && !i, page = real ? await program(i) : await browser.newPage({ viewport: { width: 1280, height: 720 } }); page.setDefaultTimeout(30_000); page.on('pageerror', (e) => /WebSocket closed without opened/.test(String(e)) /* the development server of a second run beside this one */ || errors.push(`${i}: ${String(e).slice(0, 300)}`)); await headless(page);
    await page.addInitScript(([pad, tier]) => {
      if (location.protocol !== 'http:') return;
      if (!window.desktop) window.desktop = { quit() { window.__quit = true; } }; if (tier && !localStorage.getItem('kom-settings')) localStorage.setItem('kom-settings', JSON.stringify({ tier }));
      if (!pad) { navigator.getGamepads = () => []; return; }
      const p = { index: 0, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }, rest = (ms) => new Promise((r) => setTimeout(r, ms)); navigator.getGamepads = () => [p];
      const frames = async () => { for (let n = 0; n < 2; n++) await new Promise(requestAnimationFrame); };
      window.__set = (b, on) => { Object.assign(p.buttons[b], { pressed: on, value: +on }); }; window.__hold = async (b, ms) => { window.__set(b, true); await Promise.all([rest(ms), frames()]); window.__set(b, false); await frames(); }; window.__walk = async (y, ms) => { p.axes[1] = y; await rest(ms); p.axes[1] = 0; };
    }, [pad, tier]);
<<<<<<< HEAD
    if (real) { await button(page, 'Play alone').waitFor(); /* A load cut off is a failed start for the program, and it ends. */ await page.waitForLoadState('load'); await page.reload(); } else await page.goto(`http://127.0.0.1:${servers[i].port}/`); await button(page, 'Play alone').waitFor(); return page;
=======
    // Not before the first load has ended: the program takes a broken off first load for a fault and closes.
    if (real) { await page.waitForLoadState('load'); await page.waitForTimeout(1500); await page.reload(); } else await page.goto(`http://127.0.0.1:${servers[i].port}/`); await button(page, 'Play alone').waitFor(); return page;
>>>>>>> origin/t3/new-voices-and-score-into-the-game
  };
  let me = await app(0), volume, was;
  await step(me, '01 title, settings and back', async () => { await choose(me, 'Settings'); await me.locator('input[type=range]').first().waitFor(); volume = await slide(me); await back(me); await button(me, 'Play alone').waitFor(); assert.equal(await lit(me), 'Settings'); });
  await step(me, '02 a new game', async () => { await choose(me, 'Play alone'); await me.locator('.days').waitFor(); await take(me); assert.equal(await lit(me), 'Start mission'); await take(me); await enter(me); });
  await step(me, '03 film skipped, he walks', async () => { await skip(me); await walks(me, 'at the start'); });
  await step(me, '04 pause, settings, controls, resume', async () => {
    await menu(me); await choose(me, 'Settings'); await me.locator('input[type=range]').first().waitFor(); const v = await slide(me); assert.notEqual(v, volume, 'the slider does not begin where he left it'); volume = v; await shoot(me, '04a-settings'); await back(me); await button(me, 'Resume').waitFor();
    await choose(me, 'Controls'); await me.getByText('Jump, climb').waitFor(); await shoot(me, '04b-controls'); await back(me); await button(me, 'Resume').waitFor(); await choose(me, 'Resume'); await me.waitForTimeout(400); assert.ok(!(await button(me, 'Resume').isVisible()), 'the pause stays'); await walks(me, 'after the pause');
  });
  await step(me, '05 leave', async () => { await me.waitForFunction(() => window.__game.ctx.snapshot.tick > 150, null, { timeout: 30_000 }); await menu(me); was = await state(me); await choose(me, 'Leave'); await button(me, 'Play alone').waitFor(); await me.waitForTimeout(500); assert.match(await lit(me), /^Continue/, 'Continue is not the first line'); });
  await step(me, '06 quit', async () => { await choose(me, 'Quit'); if (!me.child) return void await me.waitForFunction(() => window.__quit, null, { timeout: 4000 }); const t = Date.now(); while (me.child.exitCode === null && Date.now() - t < 15_000) await new Promise((r) => setTimeout(r, 100)); assert.equal(me.child.exitCode, 0, 'the program has not ended by itself'); note(`     the program ended after ${((Date.now() - t) / 1000).toFixed(1)} s`); });
  // The same profile, so the save is there. Each app has a port of its own, and with it a store of its own.
  { const old = me; me = await app(0); if (!old.child) await old.close(); }
  await step(me, '07 opened again, Continue', async () => { await me.waitForFunction(() => /^Continue/.test(document.activeElement?.textContent ?? ''), null, { timeout: 6000 }); await take(me); await enter(me); const now = await state(me); note(`     left at ${was.act}, tick ${was.tick}; continued at ${now.act}, tick ${now.tick}, ${far(was, now).toFixed(2)} m away`); assert.equal(now.act, was.act); assert.ok(far(was, now) < 1, 'somewhere else'); await walks(me, 'after Continue'); });
  await step(me, '08 leave again', async () => { await menu(me); await choose(me, 'Leave'); await button(me, 'Play alone').waitFor(); });
  const host = await app(1); let code;
  await step(host, '09 the friend opens his game', async () => { await choose(host, 'Play with friends'); await button(host, 'Open my game').waitFor(); await choose(host, 'Open my game'); await host.locator('.days').waitFor(); await take(host); await choose(host, 'Open my game'); await button(host, 'Close game').waitFor({ timeout: 60_000 }); code = await host.evaluate(() => JSON.parse(localStorage.getItem('kom-room')).code); });
  await step(me, '10 joined from the title by the list', async () => { await choose(me, 'Play with friends'); await button(me, 'Open my game').waitFor(); await choose(me, 'Join'); await me.getByRole('button', { name: new RegExp(code) }).waitFor(); await choose(me, new RegExp(`^${code}`)); await button(me, 'Ready').waitFor({ timeout: 60_000 }); await choose(me, 'Ready'); await me.getByText('starts the game.').waitFor(); await shoot(host, '10a-host'); });
  await step(host, '11 both are in and walk', async () => { await host.waitForFunction(() => [...document.querySelectorAll('button')].some((b) => b.textContent === 'Start game' && !b.disabled)); await choose(host, 'Start game'); await Promise.all([enter(host), enter(me)]); await Promise.all([host, me].map((p) => p.waitForFunction(() => window.__game.ctx.snapshot.players.length === 2, null, { timeout: 60_000 }))); await skip(host); await me.waitForFunction(() => !window.__game.ctx.film?.holds, null, { timeout: 150_000, polling: 200 }); await walks(me, 'beside his friend'); await shoot(me, '11a-guest'); });
  await step(host, '12 the game is closed after a question', async () => { await menu(host); await choose(host, 'Close game'); await host.getByText('This ends the game for your friends.').waitFor(); assert.equal(await lit(host), 'Back'); await choose(host, 'Close game'); await button(host, 'Play alone').waitFor(); await me.getByText('The host closed the game.').waitFor(); await me.waitForTimeout(2800); assert.equal(await lit(me), 'Back'); await shoot(me, '12a-guest'); await take(me); await button(me, 'Play alone').waitFor(); });
  assert.deepEqual(errors, []); note('ok');
} catch (error) { red ||= 1; note(`STOPPED ${String(error.stack ?? error).slice(0, 600)}\n${errors.join('\n')}`); }
finally { for (const c of children) if (c.exitCode === null) c.kill('SIGTERM'); await browser?.close().catch(() => {}); await end?.(); for (const s of servers) await s?.close().catch(() => {}); await vite?.close(); os.networkInterfaces = interfaces; syncBuiltinESMExports(); rmSync(dir, { recursive: true, force: true }); }
process.exit(red ? 1 : 0);
