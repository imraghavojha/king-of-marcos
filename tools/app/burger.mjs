// Mission 2 in the packed program: he walks from the road to the door of the burger place, hears them, goes in and to Harold's door. Prints each goal with where he was.
//   node tools/app/burger.mjs <folder> --profile <new empty folder> --saves <file of burger-save.mjs> --pictures <folder>
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';
import { takeTurn } from '../bench/page.mjs';

const args = process.argv.slice(2), option = n => args.includes(n) ? args[args.indexOf(n) + 1] : null, profile = resolve(option('--profile')), pictures = option('--pictures');
assert(!existsSync(profile), 'Give a profile folder that does not exist yet');
const saves = JSON.parse(readFileSync(option('--saves'), 'utf8')), CAMPAIGN = ['01-quiet-hours', '02-toll-road', '03-dine-in', '04-new-year', '05-still-water', '06-home-court', '07-high-water', '08-command-performance', '09-top-down', '10-epiphany', '11-last-mile', '12-quiet-floor', '13-bus-loop', '14', '15', '16'];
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
    const goals = [], started = Date.now(); let shot = 1;
    const goal = () => page.evaluate(() => { const s = window.__game.ctx.snapshot, p = s.players[0]; return { goal: s.objective?.goal, act: s.objective?.id, target: s.objective?.target?.map(n => Math.round(n)) ?? null, at: p.position.map(n => +n.toFixed(1)), health: Math.round(p.health), screen: document.querySelector('#ui')?.innerText.replace(/\s+/g, ' ').slice(0, 120) }; });
    const watch = async () => { const g = await goal(); if (goals.at(-1)?.goal !== g.goal) { goals.push(g); console.log(((Date.now() - started) / 1000).toFixed(1) + ' s', JSON.stringify(g)); await delay(600); await picture(`goal-${++shot}`); } return g; };
    /** Looks at a place and holds W until he is near it. Sideways for a moment when he does not get on. */
    const walk = async (x, z, near, seconds = 30) => { let last = null, still = 0; await page.keyboard.down('KeyW');
      try { for (const end = Date.now() + seconds * 1000; Date.now() < end; await delay(200)) { const g = await watch(); if (Math.hypot(g.at[0] - x, g.at[2] - z) < near) return true;
        await page.evaluate(yaw => { window.__game.view.yaw = yaw; window.__game.view.pitch = 0; }, Math.atan2(g.at[0] - x, g.at[2] - z));
        still = last && Math.hypot(last[0] - g.at[0], last[2] - g.at[2]) < 0.15 ? still + 1 : 0; last = g.at;
        if (still > 4) { const k = Math.random() < 0.5 ? 'KeyA' : 'KeyD'; await page.keyboard.down(k); await delay(700); await page.keyboard.up(k); still = 0; } } return false; } finally { await page.keyboard.up('KeyW'); } };
    await noFilm(); await picture('start'); await watch();
    const there = await walk(2389.7, -360.5, 0.9); await picture('door'); console.log('at the door', there, JSON.stringify(await watch()));
    // He looks at the bar and lifts it: whoever only stands there is shot at from the car park.
    for (const end = Date.now() + 30000; Date.now() < end;) { const g = await watch(); if (g.goal === 'Open the walk-in' || g.health < 1) break; console.log('   at the door', g.at, 'health', g.health, g.goal, '|', g.screen.slice(0, 70));
      await page.evaluate(yaw => { window.__game.view.yaw = yaw; window.__game.view.pitch = 0; }, Math.atan2(g.at[0] - 2388.4, g.at[2] + 359.2)); await delay(150);
      if (/lift (the )?bar/i.test(g.screen)) { await page.keyboard.down('KeyE'); await delay(1300); await page.keyboard.up('KeyE'); } await delay(300); }
    if ((await watch()).goal === 'Open the walk-in') { await walk(2380, -361, 1.5, 12); await walk(2371.5, -355, 1.2, 15); await delay(3000); }
    await picture('inside'); const inside = await watch(), seen = goals.map(g => g.goal), wrong = errors.slice(before);
    const good = there && seen.join('|').startsWith('Reach the burger place|Hear them out|Open the walk-in') && !wrong.length; if (!good) bad++;
    console.log(good ? 'AS IT SHOULD BE' : 'NOT GOOD', JSON.stringify({ seen, inside, wrong })); await leave();
  }
  console.log('errors', errors); await button('Quit').click().catch(() => {}); await until(() => child.exitCode !== null, 30); await browser.close().catch(() => {});
  assert(!bad, bad + ' cases are not good');
} finally { if (child?.exitCode === null) child.kill('SIGTERM'); await end(); }
