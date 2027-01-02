// Run only the extracted, signed bundle, with a private profile, a muted WebContents and no internet route.
// node tools/app/try.mjs dist-app/mac-arm64 --profile /tmp/kom-new --play
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { readFileSync, rmSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';
import { takeTurn } from '../bench/page.mjs';

const args = process.argv.slice(2);
const option = name => args.includes(name) ? args[args.indexOf(name) + 1] : null;
const folder = resolve(args[0]), profile = resolve(option('--profile'));
const exe = join(folder, 'King of Marcos.app/Contents/MacOS/King of Marcos');
const free = () => spawnSync('/usr/sbin/lsof', ['-nP', '-iTCP:8095', '-sTCP:ESTABLISHED', '-t']).status === 1;
const until = async (check, seconds = 10) => {
  for (const end = Date.now() + seconds * 1000; Date.now() < end; await delay(150)) {
    const result = await check();
    if (result) return result;
  }
  throw Error('Timed out: ' + check.toString().slice(0, 180));
};
// Twenty seconds were too short on an evening when everybody films: the release would have gone out without a start.
const end = await takeTurn('picture', 25 * 60000);
let child, watcher, browser;
const stop = () => { if (child && child.exitCode === null) child.kill('SIGTERM'); };
process.once('exit', stop);
try {
  await until(free, 12);
  mkdirSync(profile, { recursive: true });
  const active = join(profile, 'DevToolsActivePort');
  rmSync(active, { force: true });
  child = spawn(exe, ['--mute-audio', '--kom-test-window', '--remote-debugging-port=0', '--user-data-dir=' + profile,
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1', '--proxy-server=127.0.0.1:1', '--proxy-bypass-list=127.0.0.1'],
    { cwd: '/', stdio: ['ignore', 'ignore', 'inherit'] });
  watcher = setInterval(() => { if (!free()) { console.error('Yielding to player on 8095'); stop(); } }, 1500);
  const endpoint = await until(() => {
    if (child.exitCode !== null) throw Error('Game exited ' + child.exitCode);
    try { return 'http://127.0.0.1:' + readFileSync(active, 'utf8').split('\n')[0]; } catch { return null; }
  }, 18);
  browser = await chromium.connectOverCDP(endpoint);
  const page = await until(() => browser.contexts()[0]?.pages().find(p => p.url().startsWith('http://127.0.0.1:')), 12);
  page.setDefaultTimeout(12000);
  const press = name => page.getByRole('button', { name, exact: true }).click();
  page.on('pageerror', error => console.error(error.message));
  page.on('console', msg => { if (msg.type() === 'error') console.error(msg.text().slice(0, 200)); });
  page.on('response', r => { if (r.status() >= 400) console.error(r.status(), r.url()); });
  await page.getByRole('button', { name: 'Play alone', exact: true }).waitFor();
  const info = await page.evaluate(async () => ({
    secure: isSecureContext && crossOriginIsolated, gpu: !!await navigator.gpu?.requestAdapter(),
    public: Object.keys(window.desktop), node: typeof require, buttons: [...document.querySelectorAll('button')].map(b => b.textContent),
    build: (await (await fetch('/packs/manifest.json')).json()).build,
  }));
  console.log('Menu', page.url(), JSON.stringify(info));
  assert(info.secure && info.gpu && info.node === 'undefined');
  assert.deepEqual(info.public, ['quit', 'fullscreen']);
  // With something to go on with, that stands first, with its day and place.
  if (args.includes('--resume')) assert.match(info.buttons.shift(), /^Continue/);
  assert.deepEqual(info.buttons, ['Play alone', 'Play with friends', 'Settings', 'Controls', 'Credits', 'Quit']);
  await press('Play with friends');
  await page.getByRole('button', { name: 'Open my game', exact: true }).waitFor();
  await press('Back');
  if (args.includes('--play')) {
    if (args.includes('--resume')) {
      const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('kom-settings')));
      assert.equal(saved.tier, 'low');
      assert.equal(saved.volume, 0);
    } else await page.evaluate(() => localStorage.setItem('kom-settings', JSON.stringify({ tier: 'low', volume: 0 })));
    // This window never comes to the front, or it would take the mouse of whoever works here. Without the mouse the game takes no keys: so it is told that it has it.
    // For every page from here on, because a mission begins with a new one.
    if (args.includes('--walk')) await page.addInitScript(() => {
      let held = null;
      Object.defineProperty(document, 'pointerLockElement', { get: () => held });
      const tell = () => document.dispatchEvent(new Event('pointerlockchange'));
      Element.prototype.requestPointerLock = async function () { held = this; tell(); };
      document.exitPointerLock = () => { if (held) { held = null; tell(); } };
      window.addEventListener('keydown', e => { if (e.key === 'Escape' && held) { e.stopImmediatePropagation(); e.preventDefault(); document.exitPointerLock(); } }, true);
    });
    await press('Play alone');
    await press(args.includes('--resume') ? 'Continue' : 'Start mission');
    await page.getByRole('button', { name: 'Start', exact: true }).click({ timeout: 47000 });
    await page.waitForFunction(() => window.__game?.ctx?.snapshot);
    const state = () => page.evaluate(() => {
      const { snapshot: s, tier, assets } = window.__game.ctx;
      return { tick: s.tick, objective: s.objective?.id, tier, mode: assets.mode, at: s.players[0].position, count: s.soldiers.count };
    });
    const first = await state();
    console.log('Start', JSON.stringify(first));
    assert.equal(first.mode, 'direct');
    if (args.includes('--resume')) assert(first.tick >= 90, 'Continue started from the beginning');
    await page.keyboard.down('KeyW');
    // The first automatic save is on tick 90. Waiting a fixed number of seconds could exit before it.
    await page.waitForFunction(tick => window.__game.ctx.snapshot.tick >= Math.max(120, tick + 60), first.tick);
    await page.keyboard.up('KeyW');
    // Time going by is not play. --walk sees the opening out, or skips it as a player would, and then he has to go somewhere.
    if (args.includes('--walk')) {
      const now = () => page.evaluate(() => { const { snapshot: s, film } = window.__game.ctx; return { tick: s.tick, at: s.players[0].position.map(n => +n.toFixed(2)), film: !!film?.active, mouse: document.pointerLockElement?.tagName ?? null }; });
      console.log('Before', JSON.stringify(await now()));
      await page.keyboard.down('Space');
      await page.waitForFunction(() => !window.__game.ctx.film?.active, null, { timeout: 90000 });
      await page.keyboard.up('Space');
      await delay(1500);
      const from = await now(); console.log('No film', JSON.stringify(from));
      if (option('--pictures')) await page.screenshot({ path: join(resolve(option('--pictures')), 'walk-before.png') });
      let way = 0, after;
      for (const key of ['KeyW', 'KeyD', 'KeyS', 'KeyA']) {
        await page.keyboard.down(key); await delay(2500); await page.keyboard.up(key);
        after = await now(); way = Math.hypot(after.at[0] - from.at[0], after.at[2] - from.at[2]);
        console.log(key, JSON.stringify(after), way.toFixed(2) + ' m');
        if (way > 1) break;
      }
      if (option('--pictures')) await page.screenshot({ path: join(resolve(option('--pictures')), 'walk-after.png') });
      assert(way > 1, 'The player does not walk');
    }
    const last = await state();
    console.log('Playing', JSON.stringify(last));
    assert(last.tick > first.tick);
    await page.keyboard.press('Escape');
    await press('Leave');
  }
  // Said apart: a menu that does not come back, a button that does nothing, and a program that closes slowly are three different faults.
  const left = Date.now(), quit = page.getByRole('button', { name: 'Quit', exact: true });
  await quit.waitFor({ timeout: 45000 }).catch(async e => { console.error('No menu. On the screen:', (await page.evaluate(() => document.body.innerText)).slice(0, 300)); throw e; });
  console.log('Menu again after', Date.now() - left, 'ms');
  const pressed = Date.now();
  await quit.click().catch(e => { if (!/closed/i.test(e.message)) throw e; });
  await until(() => child.exitCode !== null, 30);
  console.log('Closed after', Date.now() - pressed, 'ms');
  assert.equal(child.exitCode, 0);
  const processes = spawnSync('ps', ['-axww', '-o', 'command='], { encoding: 'utf8', maxBuffer: 32e6 });
  assert.equal(processes.status, 0);
  assert(!processes.stdout.split('\n').some(line => line.startsWith(folder + '/King of Marcos.app/')));
  console.log('Quit cleanly');
} finally {
  clearInterval(watcher);
  stop();
  await browser?.close().catch(() => {});
  await end();
}
