// From one mission to the next with a friend, in one real page, muted, on Low. The friend has no picture.
//   node tests/net/onward-browser.mjs        One job in the picture queue, about two minutes.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { takeTurn } from '../../tools/bench/page.mjs';
import { connect } from '../../src/client/core/transport.ts';

const port = 9640 + Math.floor(Math.random() * 40), FROM = '04-new-year', NEXT = '05-still-water', began = Date.now();
const note = (text) => console.log(`${((Date.now() - began) / 1000).toFixed(1).padStart(6)} s  ${text}`);
let vite, browser, end, game, friend;
try {
  rmSync('end-now', { force: true });
  end = await takeTurn('picture');
  game = spawn(process.execPath, ['--experimental-strip-types', '--no-warnings', 'tests/net/campaign-server.ts', FROM], { env: { ...process.env, PORT: String(port), HOST: '127.0.0.1' }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((ok, no) => { game.stdout.once('data', ok); game.once('exit', (code) => no(new Error(`Server stopped with ${code}`))); });
  vite = await createServer({ logLevel: 'error', server: { port: port + 100, strictPort: false, hmr: false, proxy: { '/ws': { target: `ws://127.0.0.1:${port}`, ws: true } } } });
  await vite.listen();
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--mute-audio'] });
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(), errors = new Set(), base = `http://localhost:${vite.config.server.port}/`;
  page.on('pageerror', (e) => errors.add(String(e)));
  page.setDefaultTimeout(60_000);
  await page.addInitScript(() => {
    if (location.protocol !== 'http:') return;
    if (!localStorage.getItem('kom-settings')) localStorage.setItem('kom-settings', JSON.stringify({ tier: 'low' }));
    // Every new thing a player could read, from the first picture of each page on.
    const seen = JSON.parse(sessionStorage.getItem('seen') ?? '[]'), first = performance.now();
    seen.push('PAGE');
    const look = () => {
      const card = document.querySelector('#ui > .card:not(.off)')?.innerText.replace(/\s+/g, ' ').trim(), menu = document.querySelector('#ui > .screen:not(.card):not([hidden])')?.innerText.replace(/\s+/g, ' ').trim(), now = `${card ?? '-'} | ${menu ?? '-'}`;
      if (document.querySelector('#ui') && seen.at(-1) !== now) { seen.push(now); sessionStorage.setItem('seen', JSON.stringify(seen)); }
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  const seen = () => page.evaluate(() => { const s = JSON.parse(sessionStorage.getItem('seen') ?? '[]'); sessionStorage.setItem('seen', '[]'); return s; });
  const inside = (mission) => page.waitForFunction((m) => window.__game?.ctx.level?.mission.id === m && window.__game.ctx.snapshot && !document.querySelector('#ui > .card:not(.off)'), mission, { timeout: 240_000 });
  const onward = page.locator('.screen .menu .pick').filter({ hasNotText: 'Leave' }).first();

  await page.goto(`${base}?host=${FROM}&lobby=1`);
  const start = page.getByRole('button', { name: 'Start game' });
  await start.waitFor({ timeout: 120_000 });
  const code = await page.evaluate(() => JSON.parse(localStorage.getItem('kom-room')).code);
  // The friend loads for as long as he is told to.
  let slow = 0, timer, seq = 0;
  const joined = connect({ url: `ws://127.0.0.1:${port}/ws`, code, name: 'Robin', syncStart: true, lobby: true, onLobby: (m, send) => { if (!m.ready.includes(m.playerId)) setTimeout(() => send({ t: 'ready', ready: true }), 200); } })
    .then((net) => { friend = net; net.onStart((s) => setTimeout(() => net.loaded(s.mission), slow)); timer = setInterval(() => net.send({ seq: ++seq, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }), 33); });
  await page.waitForFunction(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent === 'Start game'); return b && !b.disabled && /Robin/.test(document.body.innerText); });
  await start.click();
  await joined;
  await inside(FROM);
  note('both in ' + FROM);
  await seen();

  writeFileSync('end-now', '');
  await onward.waitFor({ timeout: 90_000 });
  rmSync('end-now', { force: true });
  slow = 25_000;
  await onward.click();
  await page.getByText('Waiting for Robin…').waitFor({ timeout: 120_000 }).catch(() => note('nobody waited for Robin'));
  await inside(NEXT);
  const change = await seen();
  note('seen: ' + JSON.stringify(change));
  const tick = await page.evaluate(() => window.__game.ctx.snapshot.players.length);
  await page.keyboard.press('KeyW');
  await page.waitForTimeout(500);
  const locked = await page.evaluate(() => !!document.pointerLockElement);

  // The window of the host is closed at the last picture, and opened again.
  writeFileSync('end-now', '');
  await onward.waitFor({ timeout: 90_000 });
  rmSync('end-now', { force: true });
  await page.goto('about:blank');
  await new Promise((ok) => setTimeout(ok, 1500));
  const away = friend.hostAway;
  await page.goto(`${base}?join=${code}`);
  await onward.waitFor({ timeout: 60_000 });
  const back = await page.evaluate(() => ({ game: !!window.__game, saved: JSON.parse(localStorage.getItem('kom-save')).done }));
  await seen();
  await onward.click();
  await page.waitForFunction(() => /January 2/.test(document.querySelector('#ui > .card:not(.off)')?.innerText ?? ''), null, { timeout: 60_000 });
  note(JSON.stringify({ locked, players: tick, away, back, after: await seen(), errors: [...errors] }));
  clearInterval(timer);

  // Before its script runs the new page is empty, and as dark as the card. Then the card has to be the first thing on it.
  const reload = change.lastIndexOf('PAGE'), first = change.slice(reload + 1).find((s) => s !== '- | -');
  assert.ok(reload > 0 && /^January 1/.test(change[reload - 1]) && /^January 1/.test(first), 'the same card before and behind the new page');
  assert.ok(change.slice(reload).every((s) => s === 'PAGE' || /^(January 1 Spring Lake|- \| -)/.test(s)), 'nothing else is seen until it begins');
  assert.ok(!change.slice(reload).join().includes('Start'), 'nobody is asked again');
  assert.equal(tick, 2);
  assert.ok(locked, 'the first key takes the mouse');
  assert.ok(away, 'the friend knows that the host is gone');
  assert.ok(!back.game && back.saved.includes(NEXT), 'nothing is loaded for a mission that is over');
  assert.deepEqual([...errors], []);
} finally { rmSync('end-now', { force: true }); friend?.close(); await browser?.close(); await vite?.close(); game?.kill(); await end?.(); }
process.exit(process.exitCode ?? 0);
