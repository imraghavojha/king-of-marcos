// Two games on this computer, each with its own server and save, and a pad each: one opens a game, the other writes its code letter by letter and is in. Nothing but pad buttons and sticks
// is pressed. Full picture at Low. The local servers, the lines between them and the finding of the game are the real ones, only loopback is used.
//   node tests/net/pad-join.mjs [folder]        Two pages and one job in the picture queue, about two minutes.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import os from 'node:os';
import { join } from 'node:path';
import { chrome, takeTurn } from '../../tools/bench/page.mjs';
import { room } from '../../tools/play/pages.mjs';

const out = process.argv[2] ?? 'reports/net/pad-join', began = Date.now(), note = (t) => console.log(`${((Date.now() - began) / 1000).toFixed(1).padStart(6)} s  ${t}`);
mkdirSync(out, { recursive: true });
const dir = mkdtempSync(join(os.tmpdir(), 'kom-pad-join-')), interfaces = os.networkInterfaces, servers = [], errors = [], pages = [];
os.networkInterfaces = () => ({}); syncBuiltinESMExports();
let vite, browser, end;
const A = 0, UP = 12, DOWN = 13, LEFT = 14, RIGHT = 15, MENU = 9;
const press = async (page, ...buttons) => { for (const b of buttons) await page.evaluate((n) => window.__press(n), b); };
const on = (page) => page.evaluate(() => document.activeElement?.textContent ?? ''), shoot = (name) => Promise.all(pages.map((p, i) => p.screenshot({ path: join(out, `${name}-${i ? 'guest' : 'host'}.jpg`), type: 'jpeg', quality: 84, timeout: 30_000 })));
/** Down until that line is lit, and A. */
const choose = async (page, word) => { for (let i = 0; i < 40 && (await on(page)) !== word; i++) await press(page, DOWN); assert.equal(await on(page), word); await press(page, A); };
const until = (page, word, ms = 180_000) => page.waitForFunction((w) => document.activeElement?.textContent === w && !document.activeElement.disabled, word, { timeout: ms, polling: 100 });
try {
  await room(2); end = await takeTurn('picture'); note('our turn');
  const [{ createServer }, { startServer }] = await Promise.all([import('vite'), import('../../server/main.ts')]);
  vite = await createServer({ cacheDir: 'node_modules/.vite-pad-join', logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null } });
  browser = await chrome(['--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows']);
  for (const i of [0, 1]) {
    const server = await startServer({ desktop: true, saveDir: join(dir, String(i)), host: '127.0.0.1', port: 0, site: '/nonexistent', log() {} });
    servers.push(server); server.site.handle = (req, res) => vite.middlewares(req, res);
    const page = pages[i] = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    page.setDefaultTimeout(60_000); page.on('pageerror', (e) => errors.push(`${i}: ${String(e).slice(0, 300)}`));
    await page.addInitScript(() => {
      if (location.protocol !== 'http:') return;
      window.desktop = { quit() {} };
      if (!localStorage.getItem('kom-settings')) localStorage.setItem('kom-settings', JSON.stringify({ tier: 'low' }));
      const pad = window.__pad = { mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }, frames = async () => { for (let n = 0; n < 2; n++) await new Promise(requestAnimationFrame); };
      navigator.getGamepads = () => [pad];
      window.__press = async (b) => { for (const on of [true, false]) { Object.assign(pad.buttons[b], { pressed: on, value: +on }); await frames(); } };
    });
    await page.goto(`http://127.0.0.1:${server.port}/`);
    await page.getByRole('button', { name: 'Play with friends' }).waitFor();
  }
  const [host, guest] = pages;
  await choose(host, 'Play with friends'); await host.getByRole('button', { name: 'Open my game' }).waitFor(); await choose(host, 'Open my game');
  await host.locator('.days').waitFor(); await press(host, A); await choose(host, 'Open my game'); // A on the chosen date goes on to the button. Down would choose the next date.
  await host.getByRole('button', { name: 'Close game' }).waitFor({ timeout: 120_000 });
  const code = await host.evaluate(() => JSON.parse(localStorage.getItem('kom-room')).code); assert.ok(await host.getByText(code).first().isVisible(), 'the host can read his code'); note(`a game is open: ${code}`);

  await choose(guest, 'Play with friends'); await guest.getByRole('button', { name: 'Open my game' }).waitFor(); await choose(guest, 'Join');
  await guest.locator('.letters').waitFor();
  const all = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let presses = 0;
  for (const c of code) {
    const from = all.indexOf(await on(guest)), to = all.indexOf(c), rows = Math.floor(to / 8) - Math.floor(from / 8), cols = (to % 8) - (from % 8), way = [...Array(Math.abs(rows)).fill(rows > 0 ? DOWN : UP), ...Array(Math.abs(cols)).fill(cols > 0 ? RIGHT : LEFT), A];
    assert.ok(from >= 0); presses += way.length; await press(guest, ...way);
  }
  assert.equal(await guest.locator('.code input').inputValue(), code); await shoot('1-code'); note(`written with ${presses} presses`);
  await press(guest, A); await until(guest, 'Ready'); await press(guest, A); await until(host, 'Start game'); await shoot('2-room'); await press(host, A); note('Start game');
  // The card of the mission: whoever is asked for a press gives it, with the pad too.
  const playing = (page) => page.evaluate(() => !!window.__game?.ctx.snapshot && window.__game.ctx.snapshot.players.length === 2 && !document.querySelector('#ui > .card:not(.off)')).catch(() => false);
  for (const t = Date.now(); !(await Promise.all(pages.map(playing))).every(Boolean);) {
    assert.ok(Date.now() - t < 240_000, 'they are not in the mission');
    for (const page of pages) if ((await on(page).catch(() => '')) === 'Start') await press(page, A).catch(() => {});
    await new Promise((r) => setTimeout(r, 400));
  }
  const seen = (page) => page.evaluate(() => { const { net, ctx } = window.__game; return { me: net.playerId, code: net.code, at: Object.fromEntries(ctx.snapshot.players.map((p) => [p.id, p.position])) }; });
  await shoot('3-film'); note('both are in, the opening film runs');
  for (const page of pages) await page.waitForFunction(() => { const { film } = window.__game.ctx; return !film?.active && !film?.holds; }, null, { timeout: 150_000, polling: 200 });
  await host.waitForTimeout(1500); const was = await seen(host), him = (await seen(guest)).me; assert.notEqual(him, was.me); await shoot('4-in');
  // He walks with the stick, and the other one sees it.
  await guest.evaluate(() => { window.__pad.axes[1] = -1; }); await guest.waitForTimeout(1600); await guest.evaluate(() => { window.__pad.axes[1] = 0; }); await guest.waitForTimeout(600);
  let far = 0; { const now = await seen(host); far = Math.hypot(now.at[him][0] - was.at[him][0], now.at[him][2] - was.at[him][2]); } await shoot('5-walked'); note(`the guest walked ${far.toFixed(1)} m on the host's screen`); assert.ok(far > 0.5);
  // The pause by the pad has the code too, and Tab's place on the pad asks for nothing there.
  await press(host, MENU); await host.getByRole('button', { name: 'Resume' }).waitFor(); await shoot('6-pause');
  assert.deepEqual(errors, []); note('ok');
} catch (error) { await shoot('failed').catch(() => {}); note(`FAILED ${String(error.stack ?? error).slice(0, 900)}\n${errors.join('\n')}`); process.exitCode = 1; }
finally { await browser?.close().catch(() => {}); await end?.(); for (const s of servers) await s.close().catch(() => {}); await vite?.close(); os.networkInterfaces = interfaces; syncBuiltinESMExports(); rmSync(dir, { recursive: true, force: true }); }
process.exit(process.exitCode ?? 0);
