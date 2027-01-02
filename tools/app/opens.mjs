// Do acts open and run in the packed program? It starts each from a save of acts-save.mjs as Continue does, plays it a while, and prints every error of the page.
//   node tools/app/opens.mjs <folder> --profile <new empty folder> --saves <file of acts-save.mjs> [--pictures <folder>]
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';
import { takeTurn } from '../bench/page.mjs';

const args = process.argv.slice(2), option = n => args.includes(n) ? args[args.indexOf(n) + 1] : null, profile = resolve(option('--profile')), pictures = option('--pictures');
assert(!existsSync(profile), 'Give a profile folder that does not exist yet');
const saves = JSON.parse(readFileSync(option('--saves'), 'utf8')), CAMPAIGN = ['01-quiet-hours', '02-toll-road', '03-dine-in', '04-new-year', '05-still-water', '06-home-court', '07-high-water', '08-command-performance', '09-top-down', '10-epiphany', '11-last-mile', '12-quiet-floor', '13-bus-loop', '14-office-hours', '15-open-gym', '16-first-day'];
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
  const progress = mission => page.evaluate(([mission, done]) => { localStorage.setItem('kom-settings', JSON.stringify({ tier: 'low', volume: 0 })); localStorage.setItem('kom-save', JSON.stringify({ version: 2, campaign: {}, character: 'raghav', name: '', difficulty: 'easy', at: mission, done })); }, [mission, CAMPAIGN.filter(m => m < mission)]);
  // One ordinary start, so that the program itself makes the save whose inside is changed below.
  await progress(saves[0].mission); await fresh(); await begin('Start mission'); await noFilm(); await page.waitForFunction(() => window.__game.ctx.snapshot.tick > 150);
  console.log(saves[0].mission, 'from its beginning', JSON.stringify(await me())); await leave();
  let bad = 0;
  for (const made of saves) {
    const before = errors.length; await progress(made.mission);
    await page.evaluate(made => new Promise((ok, no) => { const r = indexedDB.open('kom-solo', 1); r.onerror = () => no(r.error); r.onsuccess = () => {
      const t = r.result.transaction('campaign', 'readwrite'), all = t.objectStore('campaign'), slot = all.get('slot'), summary = all.get('summary');
      const whole = v => v === null || typeof v !== 'object' ? v : '$n' in v ? Number(v.$n) : '$u' in v ? undefined : '$t' in v ? window[v.$t].from(v.v.map(whole)) : '$m' in v ? new Map(v.$m.map(e => e.map(whole))) : '$s' in v ? new Set(v.$s.map(whole)) : Array.isArray(v) ? v.map(whole) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, whole(x)]));
      summary.onsuccess = () => { const s = { ...slot.result, checkpoint: whole(made.checkpoint), choices: [] }; delete s.retry; all.put(s, 'slot'); all.put({ ...summary.result, mission: made.mission, act: made.act, tick: s.checkpoint.state.time, choices: [] }, 'summary'); };
      t.oncomplete = () => { r.result.close(); ok(); }; t.onabort = () => no(t.error); }; }), made);
    await fresh(); await page.getByRole('button', { name: /^Continue/ }).first().waitFor(); await begin('Continue');
    const first = await me(), picture = async n => { if (pictures) await page.screenshot({ path: join(resolve(pictures), `${made.mission}-${made.act}-${n}.png`) }); };
    // A film is looked at for ten seconds before it is skipped.
    await picture(1); if (first.film) { await delay(4000); await picture('film-1'); await delay(5000); await picture('film-2'); } await noFilm(); await delay(1500); await picture(2); const free = await me();
    await page.keyboard.down('KeyW'); await delay(2000); await page.keyboard.up('KeyW'); await picture(3); const walked = await me();
    await delay(26000); await picture(4); const later = await me(), wrong = errors.slice(before), again = later.act === made.act && later.tick < walked.tick /* he only stands there: a cavalry charge rides him down and the act begins again */, good = first.act === made.act && walked.tick > first.tick + 60 && (again || later.tick > first.tick + 600) && !wrong.length; if (!good) bad++;
    console.log(made.mission, made.act, good ? again ? 'OPENS AND RUNS, HE FELL AND BEGAN AGAIN' : 'OPENS AND RUNS' : 'NOT GOOD', JSON.stringify({ first, free, walked, later, wrong })); await leave();
  }
  console.log('errors', errors); await button('Quit').click().catch(() => {}); await until(() => child.exitCode !== null, 30); await browser.close().catch(() => {});
  assert(!bad, bad + ' acts did not open and run');
} finally { if (child?.exitCode === null) child.kill('SIGTERM'); await end(); }
