// The unpacked app as a player has it: its own window over the whole screen, a new campaign to the first fight, quit, continue, settings and window kept.
//   node tools/app/play.mjs <folder> --profile <new folder> --tape tape.json [--speed 8] [--tier high] [--part first|resume|chrome|opening|window] [--chrome]
// Muted, no way to the internet. `--chrome` plays the same inputs in Chrome afterwards, from the same files, for its frame times.
// tape.json comes from tools/app/first-fight.mjs: ordinary inputs of the lab's player. Only inputs are given in, never a state.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';
import { takeTurn } from '../bench/page.mjs';

const args = process.argv.slice(2), option = (name, or = null) => args.includes(name) ? args[args.indexOf(name) + 1] : or;
const folder = resolve(args[0]), profile = resolve(option('--profile')), tier = option('--tier', 'high'), speed = Number(option('--speed', '8'));
const tape = JSON.parse(readFileSync(option('--tape'), 'utf8')), exe = join(folder, 'King of Marcos.app/Contents/MacOS/King of Marcos');
const until = async (check, seconds, what) => { for (const end = Date.now() + seconds * 1000; Date.now() < end; await delay(150)) { const r = await check(); if (r) return r; } throw Error('Too late: ' + what); };
const button = (page, name) => page.getByRole('button', { name, exact: true });
const press = (page, name) => button(page, name).click();
const errors = [];
const listen = (page) => {
  page.setDefaultTimeout(15000);
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200).replace(/player [a-z]+,/ig, 'player A,')); });
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
};
let child;
const part = option('--part', 'all');
const idle = () => spawnSync('/usr/sbin/lsof', ['-nP', '-iTCP:8095', '-sTCP:ESTABLISHED', '-t']).status === 1;
const check = () => { if (!idle()) { console.error('Yielding to 8095'); process.exit(1); } };
async function start() {
  check();
  const active = join(profile, 'DevToolsActivePort'); mkdirSync(profile, { recursive: true }); rmSync(active, { force: true });
  const began = Date.now();
  child = spawn(exe, [...(args.includes('--scale-one') ? ['--force-device-scale-factor=1'] : []), ...(args.includes('--cold-http') ? ['--disable-http-cache'] : []), '--mute-audio', '--remote-debugging-port=0', '--user-data-dir=' + profile, '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1', '--proxy-server=127.0.0.1:1', '--proxy-bypass-list=127.0.0.1'], { cwd: '/', stdio: ['ignore', 'ignore', 'inherit'] });
  const endpoint = await until(async () => {
    if (child.exitCode !== null) throw Error('App exited ' + child.exitCode);
    try {
      const url = 'http://127.0.0.1:' + readFileSync(active, 'utf8').split('\n')[0];
      const targets = await fetch(url + '/json/list').then(r => r.json());
      if (targets.some(t => t.type === 'page' && t.url.startsWith('http://127.0.0.1:'))) return url;
    } catch { return null; }
  }, 20, 'the app starts');
  await delay(600);
  const browser = await chromium.connectOverCDP(endpoint, { timeout: 15000, noDefaults: true });
  const page = await until(() => browser.contexts()[0]?.pages().find((p) => p.url().startsWith('http://127.0.0.1:')), 15, 'its window'); listen(page);
  await button(page, 'Play alone').waitFor();
  console.log(`menu after ${((Date.now() - began) / 1000).toFixed(1)} s, full screen ${await page.evaluate(() => window.desktop.fullscreen())}, ${await page.evaluate(() => `${innerWidth}x${innerHeight} at ${devicePixelRatio}`)}`);
  return { page, async quit() {
    await press(page, 'Quit').catch(() => {}); await until(() => child.exitCode !== null, 10, 'the app ends'); assert.equal(child.exitCode, 0); await browser.close().catch(() => {});
    assert(!spawnSync('ps', ['-axww', '-o', 'command='], { encoding: 'utf8', maxBuffer: 32e6 }).stdout.split('\n').some((l) => l.startsWith(folder + '/')), 'something of the app still runs');
  } };
}
/** Hands the tape's inputs to the simulation: `speed` per picture up to two seconds before `slow`, then one by one as in play. */
const feed = (page, slow) => page.addInitScript(({ frames, speed, slow }) => {
  const report = console.error.bind(console);
  console.error = (...args) => report('tick ' + window.tape.tick, ...args);
  const send = Worker.prototype.postMessage, t = window.tape = { sent: 0, tick: 0, fight: 0, go: false, times: [] };
  let last = 0; const beat = (now) => { if (t.tick >= slow - 60) t.times.push(now - last); last = now; requestAnimationFrame(beat); }; requestAnimationFrame(beat);
  // The predictor and the simulation must receive the same control frame. Changing only
  // the worker message leaves the renderer predicting a stationary player during the replay.
  const frameAt = i => {
    const input = { ...frames[i], seq: i + 1 };
    // A simulation-only tape has no opening cinematic. Preserve the real input lock until Skip finishes.
    if (window.__game?.ctx.film?.holds) input.moveX = input.moveY = input.buttons = 0;
    return input;
  };
  let predict;
  Worker.prototype.postMessage = function (m, ...rest) {
    if (m?.type !== 'input' || !m.frame) return send.call(this, m, ...rest);
    const client = window.__game;
    if (!predict && client?.predictor) {
      predict = client.predictor.step.bind(client.predictor);
      client.predictor.step = input => {
        if (t.sent < frames.length && t.sent - t.tick < 30) {
          Object.assign(input, frameAt(t.sent));
          predict(input);
        }
      };
    }
    if (!t.sent) this.addEventListener('message', ({ data }) => {
      if (data.type !== 'tick') return;
      t.tick = data.snapshot.tick;
      for (const e of data.events) if (!t.fight && ['playerHurt', 'soldierHit', 'shot'].includes(e.type)) t.fight = { tick: t.tick, type: e.type };
    });
    const batch = t.go && t.sent < slow - 90 ? speed : 1;
    for (let n = 0; n < batch && t.sent < frames.length && t.sent - t.tick < 30; n++) {
      const frame = frameAt(t.sent++);
      if (n && predict) predict(frame);
      if (client?.view) { client.view.yaw = frame.yaw; client.view.pitch = frame.pitch; }
      send.call(this, { ...m, frame });
    }
  };
}, { frames: tape.frames, speed, slow });
const state = (page) => page.evaluate(() => { const { snapshot: s, tier, renderer } = window.__game.ctx; return { tick: s.tick, objective: s.objective?.id, tier, scale: window.__render?.scale, gpuMs: window.__render?.gpu?.total, webgpu: renderer?.backend?.isWebGPUBackend, health: s.players[0].health, at: s.players[0].position.map(Math.round) }; });
const pace = (times) => { const s = [...times].sort((a, b) => a - b), at = (q) => +s[Math.floor(q * (s.length - 1))].toFixed(1); return `${(1000 * s.length / s.reduce((a, b) => a + b, 0)).toFixed(1)} pictures a second over ${s.length}, 95 % within ${at(.95)} ms, longest ${at(1)} ms`; };
async function startMission(page) {
  await button(page, 'Start').click({ timeout: 60000 });
  await page.keyboard.down('Enter');
  try {
    await page.waitForFunction(() => window.__game?.ctx?.snapshot?.tick >= 20 && !window.__game.ctx.film?.holds);
  } finally { await page.keyboard.up('Enter'); }
  console.log('Player control at tick', await page.evaluate(() => window.__game.ctx.snapshot.tick));
}
async function fight(page, name) {
  console.log(name, 'size', await page.evaluate(() => [innerWidth,innerHeight,devicePixelRatio]));
  await startMission(page);
  await page.evaluate(() => { window.tape.go = true; });
  const report = setInterval(() => page.evaluate(() => [window.tape.tick, window.__game.ctx.snapshot.objective?.id]).then(s => console.log('playing', ...s)).catch(() => {}), 12000);
  try { await page.waitForFunction((n) => window.tape.tick >= n, tape.frames.length - 35, { timeout: 85000, polling: 500 }); }
  finally { clearInterval(report); }
  const t = await page.evaluate(() => ({ fight: window.tape.fight, times: window.tape.times.slice(5) })), now = await state(page);
  console.log(`${name}: first fight ${JSON.stringify(t.fight)}, now ${JSON.stringify(now)}\n${name}: ${pace(t.times)}`); assert(t.fight, 'no fight');
  return now;
}
async function leave(page) {
  await page.keyboard.press('Escape');
  await delay(500);
  // CDP may send a key event without the browser's native release of pointer lock.
  if (!await button(page, 'Leave').isVisible()) {
    const locked = await page.evaluate(() => Boolean(document.pointerLockElement));
    console.log('After Escape, pointer locked:', locked);
    if (locked) await page.evaluate(() => document.exitPointerLock());
  }
  await press(page, 'Leave');
  await button(page, 'Play alone').waitFor();
}
const field = (page, name) => page.getByLabel(name, { exact: true });

const end = await takeTurn(part === 'window' || part === 'resume' ? 'picture' : 'timing', 240000);
console.log('GPU ready', new Date().toISOString());
const limit = setTimeout(() => { console.error('End of active test window'); process.exit(1); }, 95000);
const watcher = setInterval(check, 1500);
async function fullscreen(page, value) {
  await press(page, 'Settings');
  const box = field(page, 'Full screen');
  await box.waitFor();
  await delay(300);
  assert.equal(await box.isChecked(), !value);
  await page.bringToFront();
  await box.click();
  console.log('Toggle requested', value, 'checked', await box.isChecked(), 'focused', await page.evaluate(() => document.hasFocus()));
  await until(async () => await page.evaluate(() => window.desktop.fullscreen()) === value, 12, 'window mode switch');
  await delay(1500);
  console.log('Switched full screen', value, await page.evaluate(() => [innerWidth, innerHeight]));
  await press(page, 'Back');
}
process.once('exit', () => { if (child && child.exitCode === null) child.kill('SIGTERM'); });
try {
  const slow = Math.max(0, tape.fight - Number(option('--sample', 450)));
  let app = await start(), { page } = app;
  if (part === 'opening' || part === 'first' || part === 'all') {
    assert(await page.evaluate(() => window.desktop.fullscreen()));
    await press(page, 'Settings');
    await press(page, tier[0].toUpperCase() + tier.slice(1));
    for (const [name, value] of [['Volume', '0.35'], ['Mouse', '1.4'], ['Field of view', '61']]) await page.locator('label', { hasText: new RegExp(`^${name}[\\d.]*$`) }).locator('input').fill(value);
    await press(page, 'Back');
    await feed(page, slow);
    await press(page, 'Play alone'); await press(page, 'Start mission');
    if (part === 'opening') {
      // Leave acceleration off and run the first ten seconds at one ordinary input per simulation step.
      await startMission(page);
      await page.waitForFunction(() => window.tape.tick >= 300, null, { timeout: 25000 });
      console.log('Opening at normal speed', JSON.stringify(await state(page)));
    } else await fight(page, 'App');
    if (option('--shot')) await page.screenshot({ path: option('--shot') });
    await leave(page); await app.quit(); console.log('left and quit, nothing of it runs');

    if (part === 'all') { limit.refresh(); app = await start(); page = app.page; }
  }
  if (part !== 'first' && part !== 'opening') {
    const kept = await page.evaluate(() => JSON.parse(localStorage.getItem('kom-settings')));
    if (part !== 'window') {
      assert.deepEqual([kept.tier, kept.volume, kept.sensitivity, kept.fov], [tier, 0.35, 1.4, 61]);
      console.log('settings kept', kept.tier, kept.volume, kept.sensitivity, kept.fov);
    }
    if (args.includes('--chrome') || part === 'chrome') {
      limit.refresh();
      const dimensions = await page.evaluate(() => {
        document.querySelectorAll('video').forEach(video => video.pause());
        return { viewport: { width: innerWidth, height: innerHeight }, deviceScaleFactor: devicePixelRatio };
      });
      const chrome = await chromium.launch({ channel: 'chrome', headless: false, args: ['--mute-audio', '--start-fullscreen', '--disable-http-cache', '--disable-background-networking', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1', '--proxy-server=127.0.0.1:1', '--proxy-bypass-list=127.0.0.1'] }), other = await (await chrome.newContext(dimensions)).newPage(); listen(other);
      try { await other.addInitScript((s) => localStorage.setItem('kom-settings', s), JSON.stringify(kept)); await feed(other, slow); await other.goto(`${new URL(page.url()).origin}/?mission=${tape.mission ?? '01-quiet-hours'}`); await fight(other, 'Chrome'); } finally { await chrome.close(); limit.refresh(); }
    }
    if (part === 'window') {
      const original = await page.evaluate(() => window.desktop.fullscreen());
      await delay(1800);
      await fullscreen(page, !original);
      await app.quit();
      app = await start();
      assert.equal(await app.page.evaluate(() => window.desktop.fullscreen()), !original);
      await app.quit();
      console.log('window setting kept on restart');
    } else if (part === 'chrome') await app.quit();
    else {
    const checkpoint = await page.evaluate(() => new Promise((resolve, reject) => {
      const request = indexedDB.open('kom-solo');
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const read = request.result.transaction('campaign').objectStore('campaign').get('summary');
        read.onsuccess = () => resolve(read.result);
        read.onerror = () => reject(read.error);
      };
    }));
    console.log('checkpoint', checkpoint?.mission, checkpoint?.tick);
    await press(page, 'Play alone'); await press(page, 'Continue'); await button(page, 'Start').click({ timeout: 60000 }); await page.waitForFunction(() => window.__game?.ctx?.snapshot);
    const back = await state(page); console.log('continued', JSON.stringify(back)); assert(checkpoint?.tick > 300 && back.tick >= checkpoint.tick && back.tick < checkpoint.tick + 120, 'not at the saved checkpoint');
    await page.keyboard.down('KeyW'); await delay(2000); await page.keyboard.up('KeyW'); assert((await state(page)).tick > back.tick + 30);
    await leave(page);
    await fullscreen(page, false);
    await app.quit();
    app = await start();
    assert.equal(await app.page.evaluate(() => window.desktop.fullscreen()), false, 'the window was forgotten');
    await delay(1800);
    await fullscreen(app.page, true);
    await app.quit();
    console.log('window kept, quit cleanly');
    }
  }
  console.log('errors:', JSON.stringify([...new Set(errors)].slice(0, 8)));
  assert.equal(errors.length, 0);
} finally { clearTimeout(limit); clearInterval(watcher); if (child && child.exitCode === null) child.kill('SIGTERM'); await end(); }
