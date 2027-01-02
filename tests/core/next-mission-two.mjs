// Two friends from mission 1 to mission 2, in the real pages at Low: a room opened and joined from the title, the last act (last-act-host.ts), the closing film skipped by both, the end screen of each,
// the host goes on, both arrive, both walk. Each has a server and a save of its own, only loopback is used. Two pages, one job in the picture queue, two to three minutes.
//   node tests/core/next-mission-two.mjs [folder]
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import os from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import { chrome, takeTurn } from '../../tools/bench/page.mjs';
import { room } from '../../tools/play/pages.mjs';
import { headless } from '../stage/film/headless.mjs';
const { startServer } = await import('../../server/main.ts');

const out = process.argv[2] ?? 'reports/core/next-mission-two'; mkdirSync(out, { recursive: true });
const dir = mkdtempSync(join(os.tmpdir(), 'kom-next-two-')); os.networkInterfaces = () => ({}); syncBuiltinESMExports();
const servers = [], errors = []; let vite, browser, end, red = 0, began = Date.now(); const note = (t) => console.log(`${((Date.now() - began) / 1000).toFixed(1).padStart(6)} s  ${t}`);
const A = '01-quiet-hours', B = '02-toll-road';
try {
  vite = await createServer({ cacheDir: 'node_modules/.vite-next-two', logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null } }); await vite.warmupRequest('/src/client/core/main.ts').catch(() => {});
  for (let i = 0; i < 2; i++) { servers[i] = await startServer({ desktop: true, saveDir: join(dir, String(i)), host: '127.0.0.1', port: 0, site: '/nonexistent', sim: new URL('./last-act-host.ts', import.meta.url).href, log() {} }); servers[i].site.handle = (req, res) => vite.middlewares(req, res); }
  await room(2); end = await takeTurn('picture'); began = Date.now();
  browser = await chrome(['--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows']);
  const pages = []; for (let i = 0; i < 2; i++) {
    const page = pages[i] = await browser.newPage({ viewport: { width: 960, height: 540 } }); page.setDefaultTimeout(30_000); await headless(page);
    page.on('pageerror', (e) => errors.push(`${i}: ${String(e).slice(0, 300)}`)); page.on('console', (m) => { if (m.type() === 'error') errors.push(`${i}: ${m.text().slice(0, 300)}`); });
    await page.addInitScript(() => { if (location.protocol !== 'http:') return; window.desktop ??= { quit() {} }; if (!localStorage.getItem('kom-settings')) localStorage.setItem('kom-settings', JSON.stringify({ tier: 'low' })); });
    await page.goto(`http://127.0.0.1:${servers[i].port}/`); await page.getByRole('button', { name: 'Play alone', exact: true }).waitFor();
  }
  const [host, guest] = pages, both = (f) => Promise.all(pages.map(f)), press = (p, k) => p.keyboard.press(k, { delay: 70 }).catch((e) => { if (!/context was destroyed|navigat/i.test(e.message)) throw e; });
  const lit = (p) => p.evaluate(() => document.activeElement?.textContent ?? '').catch(() => ''), shoot = (p, n) => p.screenshot({ path: join(out, `${n}-${pages.indexOf(p) ? 'guest' : 'host'}.jpg`), type: 'jpeg', quality: 78, timeout: 8000 }).catch(() => {});
  const choose = async (p, w) => { const is = (t) => (w instanceof RegExp ? w.test(t) : t === w); for (let i = 0; i < 30 && !is(await lit(p)); i++) await press(p, 'ArrowDown'); const at = await lit(p); assert.ok(is(at), `"${w}" is not reached, the light is on "${at}"`); await press(p, 'Enter'); };
  const button = (p, name) => p.getByRole('button', { name, exact: true });
  const enter = (p, mission) => p.waitForFunction((m) => { const s = document.activeElement?.textContent === 'Start' && document.activeElement; if (s) s.click(); return window.__game?.ctx.level?.mission.id === m && window.__game.ctx.snapshot?.players.length === 2 && !document.querySelector('#ui > .card:not(.off)'); }, mission, { timeout: 150_000, polling: 100 });
  const film = (p) => p.evaluate(() => { const f = window.__game.ctx.film; return { active: !!f?.active, holds: !!f?.holds, t: f?.time ?? 0, closes: !!f?.closes }; });
  const skip = async (p) => { const t = Date.now(); await p.keyboard.down('Space'); while ((await film(p)).active && Date.now() - t < 20_000) await p.waitForTimeout(80); await p.keyboard.up('Space'); assert.ok(!(await film(p)).active, 'the film cannot be skipped'); return ((Date.now() - t) / 1000).toFixed(1); };
  await choose(host, 'Play with friends'); await button(host, 'Open my game').waitFor(); await choose(host, 'Open my game'); await host.locator('.days').waitFor(); await press(host, 'Enter'); await choose(host, 'Open my game'); await button(host, 'Close game').waitFor({ timeout: 60_000 });
  const code = await host.evaluate(() => JSON.parse(localStorage.getItem('kom-room')).code);
  await choose(guest, 'Play with friends'); await button(guest, 'Open my game').waitFor(); await choose(guest, 'Join'); await guest.getByRole('button', { name: new RegExp(code) }).waitFor(); await choose(guest, new RegExp(`^${code}`)); await button(guest, 'Ready').waitFor({ timeout: 60_000 }); await choose(guest, 'Ready');
  await host.waitForFunction(() => [...document.querySelectorAll('button')].some((b) => b.textContent === 'Start game' && !b.disabled)); await choose(host, 'Start game'); note('ok   the room begins');
  await both((p) => enter(p, A)); note('ok   both are in the last act of 1'); await both((p) => shoot(p, '1-last-act'));
  const seen = await both(async (p) => { await p.waitForFunction(() => window.__game.ctx.film?.closes && window.__game.ctx.film.time > 1.5, null, { timeout: 60_000, polling: 80 }); await shoot(p, '2-closing'); return skip(p); }); note(`ok   both saw the closing film, skipped after ${seen.join(' and ')} s`);
  await both((p) => p.locator('.screen.comes').waitFor({ timeout: 90_000 })); await host.waitForTimeout(600); const says = await both((p) => p.locator('.screen.comes').innerText()); note(`     host: "${says[0].replace(/\s+/g, ' ')}" guest: "${says[1].replace(/\s+/g, ' ')}"`); await both((p) => shoot(p, '3-end'));
  const kept = () => both((p) => p.evaluate(() => { const s = JSON.parse(localStorage.getItem('kom-save')); return `${s?.done} on with ${s?.at}`; })); const saves = await kept(); note(`     saves: ${saves.join(' | ')}`); for (const s of saves) assert.equal(s, `${A} on with ${B}`);
  assert.doesNotMatch(await lit(host), /^(Leave|Close game|)$/); await press(host, 'Enter'); await both((p) => enter(p, B)); note('ok   both have arrived in 2');
  await host.waitForTimeout(900); for (const p of pages) if ((await film(p)).active) note(`     first film skipped by ${p === host ? 'the host' : 'the guest'} after ${await skip(p)} s`); await both((p) => p.waitForFunction(() => !window.__game.ctx.film?.holds, null, { timeout: 120_000, polling: 100 }));
  await both(async (p) => { const at = () => p.evaluate(() => [...window.__game.ctx.local.state.position]); let far = 0; for (let i = 0; i < 24 && far < 0.5; i++) { const was = await at(), key = 'wsad'[i % 4]; await p.keyboard.down(key); await p.waitForTimeout(700); await p.keyboard.up(key); const now = await at(); far = Math.hypot(now[0] - was[0], now[2] - was[2]); } note(`     ${p === host ? 'the host' : 'the guest'} walked ${far.toFixed(1)} m`); assert.ok(far > 0.5, 'he does not walk'); }); note('ok   both walk'); await both((p) => shoot(p, '4-next'));
  assert.deepEqual(errors, []); note('ok');
} catch (error) { red = 1; note(`STOPPED ${String(error.stack ?? error).slice(0, 700)}\n${errors.join('\n')}`); for (const [i, p] of (browser?.context.pages() ?? []).entries()) { await p.screenshot({ path: join(out, `x-${i}.jpg`), type: 'jpeg', timeout: 8000 }).catch(() => {}); console.log(i, await p.evaluate(() => document.querySelector('#ui')?.innerText.replace(/\s+/g, ' ').slice(0, 300)).catch(() => '?')); } }
finally { await browser?.close().catch(() => {}); await end?.(); for (const s of servers) await s.close().catch(() => {}); await vite?.close(); rmSync(dir, { recursive: true, force: true }); }
process.exit(red);
