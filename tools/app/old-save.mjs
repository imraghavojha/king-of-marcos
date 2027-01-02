// Does a player of an earlier release keep his saves? Plays the old program, then opens the same profile with the new one.
//   node tools/app/old-save.mjs <old folder> <new folder> --profile <new empty folder>
// Muted, without a route to the internet, and never with the profile of a real player.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';
import { takeTurn } from '../bench/page.mjs';

const args = process.argv.slice(2), profile = resolve(args[args.indexOf('--profile') + 1]);
assert(args.includes('--profile') && !existsSync(profile), 'Give a profile folder that does not exist yet');
const until = async (check, seconds = 20) => { for (const end = Date.now() + seconds * 1000; Date.now() < end; await delay(150)) { const r = await check(); if (r) return r; } throw Error('Timed out: ' + check); };
const end = await takeTurn('picture', 25 * 60000);
let child;
process.once('exit', () => { if (child?.exitCode === null) child.kill('SIGTERM'); });

async function open(folder, work) {
  const active = join(profile, 'DevToolsActivePort'), errors = [];
  rmSync(active, { force: true });
  child = spawn(join(resolve(folder), 'King of Marcos.app/Contents/MacOS/King of Marcos'), ['--mute-audio', '--kom-test-window', '--remote-debugging-port=0', '--user-data-dir=' + profile,
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1', '--proxy-server=127.0.0.1:1', '--proxy-bypass-list=127.0.0.1'], { cwd: '/', stdio: ['ignore', 'ignore', 'inherit'] });
  const mine = child, url = await until(() => { assert(mine.exitCode === null, 'It ended by itself'); try { return 'http://127.0.0.1:' + readFileSync(active, 'utf8').split('\n')[0]; } catch { return null; } });
  const browser = await chromium.connectOverCDP(url);
  const page = await until(() => browser.contexts()[0]?.pages().find(p => p.url().startsWith('http://127.0.0.1:')));
  page.setDefaultTimeout(15000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
  const press = name => page.getByRole('button', { name, exact: true }).click();
  await page.getByRole('button', { name: 'Play alone', exact: true }).waitFor();
  // The program takes a page that is reloaded while it still loads for a menu that cannot be opened.
  const fresh = async () => { await page.waitForLoadState('load'); await delay(1500); await page.reload(); await page.getByRole('button', { name: 'Play alone', exact: true }).waitFor({ timeout: 45000 }); };
  const kept = () => page.evaluate(() => new Promise((ok, no) => { const r = indexedDB.open('kom-solo', 1); r.onerror = () => no(r.error); r.onsuccess = () => {
    const q = r.result.transaction('campaign').objectStore('campaign').get('summary'); q.onsuccess = () => { r.result.close(); ok({ summary: q.result, save: JSON.parse(localStorage.getItem('kom-save')), settings: JSON.parse(localStorage.getItem('kom-settings')) }); }; }; }));
  const state = () => page.evaluate(() => { const s = window.__game.ctx.snapshot; return { tick: s.tick, objective: s.objective?.id, health: s.players[0].health, at: s.players[0].position.map(Math.round) }; });
  const begin = async button => { await press('Play alone'); await press(button); await page.getByRole('button', { name: 'Start', exact: true }).click({ timeout: 60000 }); await page.waitForFunction(() => window.__game?.ctx?.snapshot); };
  const result = await work({ page, fresh, press, kept, state, begin, errors });
  await press('Quit').catch(e => { if (!/closed/i.test(e.message)) throw e; });
  await until(() => mine.exitCode !== null, 30);
  await browser.close().catch(() => {});
  return result;
}
/** Plays on until a second of it has gone by, and leaves the way a player does. */
async function play({ page, press, state }, least) {
  const from = (await state()).tick;
  await page.keyboard.down('KeyW');
  await page.waitForFunction(t => window.__game.ctx.snapshot.tick >= t, Math.max(least, from + 60), { timeout: 30000 });
  await page.keyboard.up('KeyW');
  const last = await state();
  await page.keyboard.press('Escape'); await press('Leave');
  await page.getByRole('button', { name: 'Play alone', exact: true }).waitFor({ timeout: 45000 });
  return last;
}
try {
  mkdirSync(profile, { recursive: true });
  // What a player has who finished two missions and stands in the third. It is the format the old program writes itself.
  const old = await open(args[0], async on => {
    await on.page.evaluate(() => {
      localStorage.setItem('kom-settings', JSON.stringify({ tier: 'low', volume: 0 }));
      localStorage.setItem('kom-save', JSON.stringify({ version: 2, done: ['01-quiet-hours', '02-toll-road'], campaign: {}, character: 'mohit', name: 'Old', difficulty: 'hard', at: '03-dine-in' }));
    });
    await on.fresh();
    await on.press('Play alone'); console.log('Old menu:', await on.page.evaluate(() => [...document.querySelectorAll('button')].map(b => b.textContent.trim()).slice(0, 12)));
    await on.page.keyboard.press('Escape').catch(() => {}); await on.fresh();
    await on.begin('Start mission'); console.log('Old start', JSON.stringify(await on.state()));
    console.log('Old left at', JSON.stringify(await play(on, 150)), 'errors', on.errors);
    return on.kept();
  });
  console.log('Written by the old program', JSON.stringify(old.summary).slice(0, 400)); console.log(JSON.stringify(old.save));
  assert(old.summary?.build && old.summary.act, 'The old program saved nothing to continue from');
  await open(args[1], async on => {
    const now = await on.kept();
    assert.deepEqual(now.summary, old.summary); assert.deepEqual(now.save.done, old.save.done); assert.equal(now.save.character, old.save.character); assert.equal(now.settings.tier, 'low');
    await on.begin('Continue');
    const first = await on.state(); console.log('New, Continue', JSON.stringify(first));
    const last = await play(on, 150), after = await on.kept();
    console.log('New, left at', JSON.stringify(last)); console.log('Written by the new program', JSON.stringify(after.summary).slice(0, 400));
    assert.notEqual(after.summary.build, old.summary.build); assert.equal(after.summary.mission, old.summary.mission); assert.equal(after.summary.character, old.summary.character);
    assert.deepEqual(after.save.done, old.save.done); assert.deepEqual(on.errors, []);
  });
  // Left in the middle: in an act whose entrance is checked, in one that is not, and in one that exists no more. Only the act's name in the old summary is another.
  for (const [mission, act, expected] of [['09-top-down', 'look', 'look'], ['10-epiphany', 'reader', 'market'], ['05-still-water', null, 'shore']]) await open(args[1], async on => {
    await on.page.evaluate(([summary, mission, act, all]) => new Promise((ok, no) => { const r = indexedDB.open('kom-solo', 1); r.onerror = () => no(r.error); r.onsuccess = () => {
      const t = r.result.transaction('campaign', 'readwrite'); t.objectStore('campaign').put({ ...summary, mission, act: act ?? 'an act nobody knows', tick: 9000 }, 'summary'); t.oncomplete = () => { r.result.close(); localStorage.setItem('kom-save', JSON.stringify({ ...JSON.parse(localStorage.getItem('kom-save')), done: all, at: mission })); ok(); }; }; }),
      [old.summary, mission, act, ['01-quiet-hours', '02-toll-road', '03-dine-in', '04-new-year', '05-still-water', '06-home-court', '07-high-water', '08-command-performance', '09-top-down']]);
    await on.fresh(); await on.begin('Continue');
    const first = await on.state(); console.log(mission, act, '->', JSON.stringify(first), 'errors', on.errors);
    assert.equal(first.objective, expected); assert.equal(first.health, 100); assert.deepEqual(on.errors, []);
    await play(on, 150);
  });
  console.log('An earlier save goes on in the new program');
} finally { if (child?.exitCode === null) child.kill('SIGTERM'); await end(); }
