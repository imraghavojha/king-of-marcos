// Quit in the middle of mission 9, open the game again the next day, go on alone, and then a friend comes. Real pages of the built game, Low, muted.
//
//   SITE=<a built game>/dist node tests/net/save-pages.mjs [alone|friends] [act] [folder]        One job in the picture queue, about three minutes each.
//
// alone    the browser game: Play, Continue; afterwards With friends, and somebody opens the link.
// friends  the app: Open my game, quit (its server too), open it again, Continue, and somebody comes in from an app of his own.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { startServer } from '../../server/main.ts';
import { chrome, takeTurn } from '../../tools/bench/page.mjs';

const [kind = 'alone', act = 'floor', out = `reports/net/save-${kind}`] = process.argv.slice(2), mission = '09-top-down', began = Date.now(), errors = new Set();
const note = (t) => console.log(`${((Date.now() - began) / 1000).toFixed(1).padStart(6)} s  ${t}`), steer = resolve(out, 'steer.json'), dir = mkdtempSync(join(tmpdir(), 'kom-save-'));
mkdirSync(out, { recursive: true }); rmSync(steer, { force: true }); process.env.STEER = steer;
const given = { sky: 'closed', freed: { kitchen: true, court: true } }, done = ['01-quiet-hours', '02-toll-road', '03-dine-in', '04-new-year', '05-still-water', '06-home-court', '07-high-water', '08-command-performance'];
let end, browser; const servers = [];
const serve = async (more = {}) => { const s = await startServer({ port: 0, host: '127.0.0.1', site: process.env.SITE, sim: new URL('./steer-sim.ts', import.meta.url).href, log: (l) => { if (/fail|error|cannot/i.test(l)) note('server: ' + l); }, ...more }); servers.push(s); return s; };
const state = (page) => page.evaluate(() => {
  const g = window.__game, { ctx, net } = g, me = net?.playerId ?? ctx.transport.playerId, p = ctx.snapshot.players.find((q) => q.id === me);
  return { act: ctx.snapshot.objective?.id, at: p?.position.map((v) => +v.toFixed(1)), health: p?.health, weapon: p?.weapon, ammo: `${p?.ammo}+${p?.reserve}`, players: ctx.snapshot.players.length, campaign: net?.campaign ?? JSON.parse(localStorage.getItem('kom-save')).campaign, done: JSON.parse(localStorage.getItem('kom-save')).done.length };
});
const button = (page, name) => page.getByRole('button', { name, exact: true });
const open = async (address, app) => {
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  page.setDefaultTimeout(60_000);
  page.on('pageerror', (e) => errors.add(String(e))); page.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) errors.add(m.text().slice(0, 250)); });
  await page.addInitScript(([campaign, done, app]) => {
    if (location.protocol !== 'http:') return;
    if (app) window.desktop = { quit() {} };
    if (!localStorage.getItem('kom-settings')) localStorage.setItem('kom-settings', JSON.stringify({ tier: 'low' }));
    if (!localStorage.getItem('kom-save')) localStorage.setItem('kom-save', JSON.stringify({ version: 2, done, campaign, character: 'raghav', name: '', difficulty: 'regular' }));
  }, [given, done, app]);
  await page.goto(address);
  return page;
};
const inside = async (page, what, n = 1) => {
  void button(page, 'Start').click({ timeout: 150_000 }).catch(() => {});
  await page.waitForFunction((n) => window.__game?.ctx.snapshot?.players.length >= n && !document.querySelector('#ui > .card:not(.off)'), n, { timeout: 150_000 });
  await page.waitForTimeout(2500); const s = await state(page); note(`${what}: ${JSON.stringify(s)}`); return s;
};
const walk = async (page) => { await page.evaluate(() => { window.__game.input.scripted = { moveX: 0, moveY: 1, yaw: 0, pitch: 0 }; }); await page.waitForTimeout(2500); await page.evaluate(() => { window.__game.input.scripted.moveY = 0; }); };
const shoot = (page, name) => page.screenshot({ path: join(out, name + '.jpg'), type: 'jpeg', timeout: 15_000 }).catch(() => {});
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
try {
  end = await takeTurn('picture'); note('our turn');
  browser = await chrome(['--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows']);
  if (kind === 'alone') {
    const server = await serve(), at = `http://localhost:${server.port}/`, saved = (page) => page.evaluate(() => new Promise((ok, no) => { const r = indexedDB.open('kom-solo', 1); r.onerror = () => no(r.error); r.onsuccess = () => { const db = r.result, q = db.transaction('campaign').objectStore('campaign').get('summary'); q.onsuccess = () => { ok(q.result); db.close(); }; }; }));
    let page = await open(at);
    await button(page, 'Play').waitFor();
    // The act begins as it does with a save of an older version. From then on every checkpoint is the game's own.
    await page.evaluate(([mission, act]) => new Promise((ok, no) => { const r = indexedDB.open('kom-solo', 1); r.onupgradeneeded = () => r.result.createObjectStore('campaign'); r.onerror = () => no(r.error); r.onsuccess = () => { const db = r.result, tx = db.transaction('campaign', 'readwrite'); tx.objectStore('campaign').put({ build: 'older', mission, character: 'raghav', difficulty: 'regular', tick: 100, act, choices: [] }, 'summary'); tx.oncomplete = () => { db.close(); ok(); }; }; }), [mission, act]);
    await button(page, 'Play').click(); await button(page, 'Continue').click();
    const first = await inside(page, 'the first evening');
    assert.equal(first.act, act);
    await walk(page); const t = Date.now(); let s; while ((s = await saved(page)).build === 'older' && Date.now() - t < 40_000) await page.waitForTimeout(500);
    note('saved: ' + JSON.stringify({ ...s, choices: s.choices?.length })); assert.notEqual(s.build, 'older', 'a checkpoint of its own');
    const before = await state(page); note('he quits at ' + JSON.stringify(before)); await shoot(page, '1-quits'); await page.close();
    page = await open(at); await button(page, 'Play').click(); await shoot(page, '2-menu'); await button(page, 'Continue').click();
    const next = await inside(page, 'the next day'); await shoot(page, '3-next-day');
    assert.equal(next.act, before.act); assert.equal(next.weapon, before.weapon); assert.deepEqual(next.campaign, before.campaign); assert.equal(next.done, done.length);
    // Now with a friend.
    await page.goto(at); await button(page, 'Play').click(); await button(page, 'With friends').click();
    const host = await inside(page, 'with friends'), code = await page.evaluate(() => window.__game.net.code);
    const guest = await open(`http://b.localhost:${server.port}/?join=${code}`), g = await inside(guest, 'the friend', 2);
    await shoot(page, '4-host'); await shoot(guest, '5-guest');
    assert.deepEqual(g.campaign, host.campaign); assert.equal(host.campaign.sky, 'closed'); assert.ok(flat((await state(page)).at, (await state(guest)).at) < 15, 'they stand together');
    if (host.act !== next.act) note(`NOTE with friends he begins in ${host.act} again, alone he was in ${next.act}`);
    // And his own evening is still there.
    await page.goto(at); await button(page, 'Play').click(); note('Continue is still offered: ' + await button(page, 'Continue').isVisible());
  } else {
    writeFileSync(steer, JSON.stringify({ mission, act }));
    const app = async (who, port = 0) => { const s = await serve({ desktop: true, saveDir: join(dir, who), port }); return s; };
    let server = await app('host'); const { port } = server, at = `http://127.0.0.1:${port}/`;
    let page = await open(at, true);
    await button(page, 'Play with friends').click(); await button(page, 'Open my game').click();
    assert.match(await page.locator('.days .pick.on').innerText(), /January/); note('it offers: ' + (await page.locator('.days .pick.on').innerText()).replace(/\s+/g, ' '));
    await button(page, 'Open my game').click(); await button(page, 'Start game').click();
    const first = await inside(page, 'the first evening'); assert.equal(first.act, act);
    await walk(page); await page.waitForTimeout(6000);
    const before = await state(page), files = () => readdirSync(join(dir, 'host')).map((f) => `${f} ${statSync(join(dir, 'host', f)).size}`).join(', ');
    note('he quits at ' + JSON.stringify(before) + ', on the disk: ' + files()); await shoot(page, '1-quits');
    await page.close(); await server.close(); rmSync(steer, { force: true });
    server = await app('host', port); page = await open(at, true);
    await button(page, 'Play with friends').click(); const go = page.getByRole('button', { name: /^Continue · / }); await go.waitFor(); note('it offers: ' + await go.innerText()); await shoot(page, '2-menu'); await go.click();
    await button(page, 'Start game').click();
    const next = await inside(page, 'the next day'); await shoot(page, '3-next-day');
    assert.equal(next.act, before.act); assert.equal(next.weapon, before.weapon); assert.deepEqual(next.campaign, before.campaign);
    const info = await (await fetch(`${at}friends/host`, { headers: { 'x-kom': 'friends' } })).json(), his = await app('guest');
    const guest = await open(`http://127.0.0.1:${his.port}/`, true);
    await button(guest, 'Play with friends').click(); await button(guest, 'Join').click(); await guest.getByLabel('5-character code or invite link').fill(`127.0.0.1:${info.port} ${info.code}`); await button(guest, 'Join').click();
    const g = await inside(guest, 'the friend', 2); await shoot(page, '4-host'); await shoot(guest, '5-guest');
    assert.equal(g.act, next.act); assert.deepEqual(g.campaign, next.campaign); assert.ok(flat((await state(page)).at, (await state(guest)).at) < 15, 'they stand together'); assert.ok(g.health > 0);
  }
  assert.deepEqual([...errors], []); note('good');
} catch (error) { note('FAILED ' + String(error.stack ?? error).slice(0, 900)); if (errors.size) note([...errors].slice(0, 5).join('\n')); for (const [i, p] of (browser?.context.pages() ?? []).entries()) await shoot(p, 'failed-' + i); process.exitCode = 1; }
finally { await browser?.close().catch(() => {}); await end?.(); for (const s of servers) await s.close().catch(() => {}); rmSync(dir, { recursive: true, force: true }); }
process.exit(process.exitCode ?? 0);
