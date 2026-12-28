// Starts the extracted Linux or Windows game for real, under Xvfb or Wine, where try.mjs cannot run.
//   node foreign.mjs <folder> --with '<launcher and its arguments, split at |>' --shots <folder> [--profiles <folder as the game sees it>] [--extra '--flag|--flag'] [--address 127.0.0.1] [--play]
// Opens the window, uses the menu, opens a room, lets a second copy of the game join it, quits both and looks for what is left.
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const option = (name, or = '') => { const i = args.indexOf('--' + name); return i < 0 ? or : args[i + 1]; };
const folder = resolve(args[0]), list = text => text.split('|').filter(Boolean);
const shots = resolve(option('shots', 'shots')), profiles = option('profiles', join(shots, 'profiles')), wait = Number(option('wait', '90')) * 1000;
const [launcher, ...first] = list(option('with'));
mkdirSync(shots, { recursive: true });
const clock = Date.now(), say = (...text) => console.log(((Date.now() - clock) / 1000).toFixed(1).padStart(6), ...text);
const until = async (check, what, time = wait) => {
  for (const end = Date.now() + time; Date.now() < end; await delay(250)) { const got = await check(); if (got) return got; }
  throw Error('Timed out: ' + what);
};
const running = () => execFileSync('ps', ['-axww', '-o', 'pid=,stat=,command='], { encoding: 'utf8', maxBuffer: 32e6 }).split('\n')
  .filter(line => /King of Marcos/.test(line) && !/foreign\.mjs|^\s*\d+\s+Z|\/bin\/(ba|z)?sh /.test(line));
const games = [];

async function start(name, port) {
  const child = spawn(launcher, [...first, '--mute-audio', '--kom-test-window', '--remote-debugging-port=' + port, '--user-data-dir=' + profiles + (profiles.includes('\\') ? '\\' : '/') + name, ...list(option('extra'))],
    { cwd: folder, stdio: ['ignore', 'inherit', 'inherit'] });
  const game = { name, child, code: null };
  child.once('exit', (code, signal) => { game.code = code ?? signal; say(name, 'exit', game.code); });
  games.push(game);
  await until(async () => { if (game.code !== null) throw Error(name + ' exited ' + game.code); return (await fetch(`http://127.0.0.1:${port}/json/version`).catch(() => null))?.ok; }, name + ' has a debugging port');
  game.browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`);
  const page = game.page = await until(() => game.browser.contexts()[0]?.pages().find(p => p.url().startsWith('http://127.0.0.1:')), name + ' shows its page');
  page.setDefaultTimeout(wait);
  page.on('pageerror', error => say(name, 'page error', error.message));
  page.on('console', msg => { if (msg.type() === 'error') say(name, 'console', msg.text().slice(0, 240)); });
  page.on('response', r => { if (r.status() >= 400) say(name, r.status(), r.url()); });
  await page.getByRole('button', { name: 'Play alone', exact: true }).waitFor();
  const info = await page.evaluate(async () => ({ platform: navigator.platform, agent: navigator.userAgent.match(/Electron\S+/)?.[0], secure: isSecureContext && crossOriginIsolated,
    gpu: await Promise.race([navigator.gpu?.requestAdapter(), new Promise(go => setTimeout(go, 15000))]).then(a => a && (a.info.vendor + ' ' + a.info.description)).catch(e => String(e)) ?? null,
    webgl: !!document.createElement('canvas').getContext('webgl2'), buttons: [...document.querySelectorAll('button')].map(b => b.textContent) }));
  say(name, 'menu', JSON.stringify(info));
  await page.evaluate(() => localStorage.setItem('kom-settings', JSON.stringify({ tier: 'low', volume: 0 })));
  await shot(game, 'menu');
  return game;
}
const shot = async (game, what) => { await game.page.screenshot({ path: join(shots, `${game.name}-${what}.png`), timeout: 20000 }).catch(e => say(game.name, 'no picture of', what, e.message.split('\n')[0])); };
const press = (game, name) => game.page.getByRole('button', { name, exact: true }).click();

try {
  const host = await start('host', 9331);
  for (const name of ['Settings', 'Controls', 'Credits']) { await press(host, name); await shot(host, name.toLowerCase()); await press(host, 'Back'); }
  await press(host, 'Play with friends');
  await press(host, 'Open my game');
  await press(host, 'Open my game');
  const game = await until(() => host.page.evaluate(async () => { const r = await fetch('/friends/host', { headers: { 'x-kom': 'friends' } }); const g = r.ok ? await r.json() : null; return g?.port ? g : null; }).catch(() => null) /* the page is just changing */, 'the room opens');
  say('room', JSON.stringify(game));
  const guest = await start('guest', 9332);
  await press(guest, 'Play with friends');
  await press(guest, 'Join');
  await guest.page.getByRole('textbox').fill(`${option('address', game.address)}:${game.port} ${game.code}`);
  await press(guest, 'Join');
  await press(guest, 'Ready');
  await host.page.getByRole('button', { name: 'Start game', exact: true }).waitFor();
  await shot(host, 'room'); await shot(guest, 'room');
  say('two in the room, the host may start');
  if (args.includes('--play')) {
    await press(host, 'Start game');
    for (const g of [host, guest]) {
      const at = await until(() => g.page.evaluate(() => { const s = window.__game?.ctx?.snapshot; return s?.tick > 60 ? { tick: s.tick, players: s.players.length, tier: window.__game.ctx.tier } : null; }).catch(() => null), g.name + ' plays');
      say(g.name, 'plays', JSON.stringify(at)); await shot(g, 'play');
    }
  }
  // Leaving through the window's own channel: the same one the Quit button uses.
  for (const g of [guest, host]) { await g.page.evaluate(() => window.desktop.quit()).catch(() => {}); await until(() => g.code !== null, g.name + ' quits', 20000); }
  for (const g of games) assert.equal(g.code, 0);
  await delay(1500);
  assert.deepEqual(running(), []);
  say('GOOD: both quit, nothing left running');
} catch (error) {
  say('NOT GOOD', error.message);
  for (const g of games) if (g.page && g.code === null) { await shot(g, 'failed'); say(g.name, await g.page.evaluate(() => location.href + ' ' + document.body.innerText.slice(0, 300)).catch(() => 'no page')); }
  process.exitCode = 1;
} finally {
  for (const g of games) { if (g.code === null) g.child.kill('SIGTERM'); }
  const end = setTimeout(() => process.exit(), 4000); end.unref();
  await Promise.all(games.map(g => g.browser?.close().catch(() => {})));
}
