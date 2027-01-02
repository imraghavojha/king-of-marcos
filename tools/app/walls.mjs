// Are the walls of the town solid in the packed program too? Part of them comes from the tiles and part from the code, and where the two do not know each other a body is left out without a word.
//   node tools/app/walls.mjs <folder> --profile <new empty folder> [--pictures <folder>]
// With --wagons <file of wagons-save.mjs>: mission 11 instead. Through the gap where the gate stood he has to get, and the wagon beside it stops him.
// Saves mission 13 in the program itself, puts the player in that save before the desk of Tower Hall and before the bench of a bus shelter, goes on, and holds W.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';
import { takeTurn } from '../bench/page.mjs';

const args = process.argv.slice(2), option = n => args.includes(n) ? args[args.indexOf(n) + 1] : null, profile = resolve(option('--profile')), pictures = option('--pictures');
assert(!existsSync(profile), 'Give a profile folder that does not exist yet');
const hall = JSON.parse(readFileSync(new URL('../city/heroes/dorm-tower/hero.json', import.meta.url), 'utf8')), c = Math.cos(hall.yaw), s = Math.sin(hall.yaw);
const at = (x, y, z) => [hall.origin[0] + x * c - y * s, hall.origin[1] + z, hall.origin[2] - x * s - y * c];
const post = (u, v, h) => { const [x, y, z, yaw] = [-576.13, 13.99, -37.63, 0.78], a = Math.cos(yaw), b = Math.sin(yaw); return [x + u * a + v * b, y + h, z - u * b + v * a]; };
/** Where he begins, what he walks towards, and how far he would get at the least if nothing were there. The places are those of tests/missions/hung-13.test.ts. */
const PLACES = { desk: [at(0, 4.6, 0.4), at(0, 7, 0.4)], bench: [post(0.9, 2, 0.1), post(-0.45, 2, 0.1)] };
const wagons = option('--wagons') ? JSON.parse(readFileSync(option('--wagons'), 'utf8')) : null, mission = wagons ? '11-last-mile' : '13-bus-loop', CAMPAIGN = ['01-quiet-hours', '02-toll-road', '03-dine-in', '04-new-year', '05-still-water', '06-home-court', '07-high-water', '08-command-performance', '09-top-down', '10-epiphany', '11-last-mile', '12-quiet-floor'];
const until = async (check, seconds = 20) => { for (const end = Date.now() + seconds * 1000; Date.now() < end; await delay(150)) { const r = await check(); if (r) return r; } throw Error('Timed out: ' + check); };
const end = await takeTurn('picture', 25 * 60000); let child;
process.once('exit', () => { if (child?.exitCode === null) child.kill('SIGTERM'); });
try {
  mkdirSync(profile, { recursive: true });
  child = spawn(join(resolve(args[0]), 'King of Marcos.app/Contents/MacOS/King of Marcos'), ['--mute-audio', '--kom-test-window', '--remote-debugging-port=0', '--user-data-dir=' + profile,
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1', '--proxy-server=127.0.0.1:1', '--proxy-bypass-list=127.0.0.1'], { cwd: '/', stdio: 'ignore' });
  const url = await until(() => { try { return 'http://127.0.0.1:' + readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch { return null; } });
  const browser = await chromium.connectOverCDP(url), page = await until(() => browser.contexts()[0]?.pages().find(p => p.url().startsWith('http://127.0.0.1:'))), errors = [];
  page.setDefaultTimeout(60000);
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
  // As in try.mjs: the window stays behind, so the page is told that it has the mouse.
  await page.addInitScript(() => {
    let held = null; const tell = () => document.dispatchEvent(new Event('pointerlockchange'));
    Object.defineProperty(document, 'pointerLockElement', { get: () => held });
    Element.prototype.requestPointerLock = async function () { held = this; tell(); };
    document.exitPointerLock = () => { if (held) { held = null; tell(); } };
    window.addEventListener('keydown', e => { if (e.key === 'Escape' && held) { e.stopImmediatePropagation(); e.preventDefault(); document.exitPointerLock(); } }, true);
  });
  const button = name => page.getByRole('button', { name, exact: true }), menu = () => button('Play alone').waitFor();
  const fresh = async () => { await page.waitForLoadState('load'); await delay(1500); await page.reload(); await menu(); };
  const me = () => page.evaluate(() => { const { snapshot: s, film } = window.__game.ctx, p = s.players[0]; return { tick: s.tick, act: s.objective?.id, at: p.position.map(n => +n.toFixed(2)), yaw: +p.yaw.toFixed(2), health: p.health, film: !!film?.active, inside: p.vehicle }; });
  const begin = async name => { await button('Play alone').click(); await button(name).click(); await button('Start').click(); await page.waitForFunction(() => window.__game?.ctx?.snapshot); };
  const noFilm = async () => { await page.keyboard.down('Space'); await page.waitForFunction(() => !window.__game.ctx.film?.active, null, { timeout: 90000 }); await page.keyboard.up('Space'); };
  const leave = async () => { await page.keyboard.press('Escape'); await button('Leave').click(); await menu(); };
  await menu();
  await page.evaluate(([mission, done]) => { localStorage.setItem('kom-settings', JSON.stringify({ tier: 'low', volume: 0 })); localStorage.setItem('kom-save', JSON.stringify({ version: 2, campaign: {}, character: 'raghav', name: '', difficulty: 'easy', at: mission, done })); }, [mission, CAMPAIGN.filter(m => m < mission)]);
  await fresh(); await begin('Start mission'); await noFilm();
  await page.waitForFunction(() => window.__game.ctx.snapshot.tick > 150); console.log(mission, JSON.stringify(await me())); await leave();
  let bad = 0;
  for (const [name, [from, to, made]] of Object.entries(wagons ? Object.fromEntries(Object.entries(wagons).map(([k, w]) => [k, [w.from, w.to, w]])) : PLACES)) {
    await page.evaluate(([from, to, made]) => new Promise((ok, no) => { const r = indexedDB.open('kom-solo', 1); r.onerror = () => no(r.error); r.onsuccess = () => {
      const t = r.result.transaction('campaign', 'readwrite'), all = t.objectStore('campaign'), q = all.get('slot');
      const whole = v => v === null || typeof v !== 'object' ? v : '$n' in v ? Number(v.$n) : '$u' in v ? undefined : '$t' in v ? window[v.$t].from(v.v.map(whole)) : '$m' in v ? new Map(v.$m.map(e => e.map(whole))) : '$s' in v ? new Set(v.$s.map(whole)) : Array.isArray(v) ? v.map(whole) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, whole(x)]));
      q.onsuccess = () => { const slot = q.result; if (made) { slot.checkpoint = whole(made.checkpoint); delete slot.retry; slot.choices = []; const r2 = all.get('summary'); r2.onsuccess = () => all.put({ ...r2.result, act: 'bed', tick: slot.checkpoint.state.time, choices: [] }, 'summary'); } for (const point of [slot.checkpoint, slot.retry]) if (point) { const p = point.state.players[0]; p.position = from; p.velocity = [0, 0, 0]; p.yaw = Math.atan2(from[0] - to[0], from[2] - to[2]); } all.put(slot, 'slot'); };
      t.oncomplete = () => { r.result.close(); ok(); }; t.onabort = () => no(t.error); }; }), [from, to, made]);
    await fresh(); await begin('Continue'); await noFilm(); await delay(700);
    const first = await me(), far = p => Math.hypot(p[0] - from[0], p[2] - from[2]), want = Math.hypot(to[0] - from[0], to[2] - from[2]);
    if (pictures) await page.screenshot({ path: join(resolve(pictures), name + '-before.png') });
    // Going on turns him to the goal of the mission. Here he has to look at the thing.
    const look = Math.atan2(from[0] - to[0], from[2] - to[2]);
    await page.evaluate(yaw => { window.__game.view.yaw = yaw; window.__game.view.pitch = 0; }, look); await delay(300);
    if (pictures) await page.screenshot({ path: join(resolve(pictures), name + '-looks.png') });
    await page.keyboard.down('KeyW'); await delay(3500); const stopped = await me(); await delay(1000); const later = await me(); await page.keyboard.up('KeyW');
    if (pictures) await page.screenshot({ path: join(resolve(pictures), name + '-after.png') });
    await page.keyboard.down('KeyS'); await delay(1000); await page.keyboard.up('KeyS'); const back = await me();
    const way = far(later.at), set = far(first.at) < (wagons ? 1 : 0.6) /* the car beside the wagon moves him 0.7 m */, good = name === 'gap' ? set && way > want + 1.5 : set && way > 0.2 && way < want && far(stopped.at) - way < 0.05 && Math.hypot(back.at[0] - later.at[0], back.at[2] - later.at[2]) > 0.3;
    console.log(name, good ? name === 'gap' ? 'LETS HIM THROUGH' : 'STOPS HIM' : 'NOT SHOWN', JSON.stringify({ begins: first.at, put: from.map(n => +n.toFixed(2)), middle_of_it_after: +want.toFixed(2), walked: +way.toFixed(2), at: later.at, back: back.at, act: later.act, yaw: later.yaw, looks: +look.toFixed(2) })); if (!good) bad++;
    await leave();
  }
  console.log('errors', errors); await button('Quit').click().catch(() => {}); await until(() => child.exitCode !== null, 30); await browser.close().catch(() => {});
  assert(!bad, bad + ' of the places did not show what they should');
} finally { if (child?.exitCode === null) child.kill('SIGTERM'); await end(); }
