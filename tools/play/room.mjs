import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { WebSocketServer } from 'ws';
import { Room } from '../../server/room.ts';
import { hosted, listMissions, loadGame } from '../../server/host-sim.ts';
import { hurt } from '../../src/sim/combat.ts';
import { place, startAt } from '../../src/sim/start-at.ts';
import { Time } from '../../tests/net/time.ts';
import { before, read, KEYS, MOUSE, FRAME, PIXEL, FILMED, LONGEST } from './hands.mjs';

const args = process.argv.slice(2), opt = (name, fallback) => args.includes(name) ? args[args.indexOf(name) + 1] : fallback;
const count = +opt('--players', 2), out = opt('--out', 'reports/together/run'), mission = opt('--mission', '01-quiet-hours');
let ping = +opt('--ping', 0), loss = +opt('--loss', 0);
let seed = +opt('--seed', 1);
if (!Number.isSafeInteger(seed) || seed < 0 || seed > 2147483646 || ![2, 3, 4].includes(count) || !(ping >= 0 && ping < 5000 && loss >= 0 && loss < 1)) throw Error('Check players, ping (ms) and loss (fraction)');
mkdirSync(out, { recursive: true });
const started = Date.now(), seconds = () => +((Date.now() - started) / 1000).toFixed(1);
const time = new Time(), clients = new Map(), pages = [], errors = [];
let browser, vite, room, game, serial = 0, frame = 0, shots = 0, retries = 0;

// One real WebSocket per page. As in tests/net/friends.ts, loss holds the stream until retransmission.
// The clock is stopped for the handshake, asset loading and disk writes.
function line() {
  let free = 0;
  return (deliver) => {
    let at = time.now + ping / 2;
    while ((seed = (seed * 16807 + 1) % 2147483647) / 2147483647 < loss) { at += ping + 100; retries++; }
    free = Math.max(at, free);
    time.at(free, deliver);
  };
}
function connect(ws) {
  const id = ++serial, up = line(), down = line();
  clients.set(id, { ws, down });
  ws.on('close', () => { clients.delete(id); room?.drop(id); });
  ws.on('message', (bytes, binary) => {
    if (binary) return up(() => room.message(id, bytes));
    const text = bytes.toString();
    if (text === '@') return ws.send('@'); // all earlier packets have crossed in both directions
    const hello = JSON.parse(text);
    if (hello.t !== 'hello') return room.message(id, text);
    if (!room && hello.action === 'create') room = new Room({
      code: 'ABCDE', mission: hello.mission, campaign: hello.campaign, difficulty: hello.difficulty,
      missions: listMissions(), now: () => time.now, seed: () => +opt('--seed', 1),
      createSim: async config => {
        game = await loadGame(config);
        return hosted(game);
      },
      out: {
        send(i, data) {
          const c = clients.get(i);
          if (!c) return;
          if (typeof data === 'string') c.ws.send(data);
          else { const copy = data.slice(); c.down(() => { c.ws.send('@' + time.now); c.ws.send(copy); }); }
        },
        close(i, code, reason) { clients.get(i)?.ws.close(code, reason); },
      },
    });
    if (!room || (hello.action !== 'create' && hello.code !== room.code)) return ws.close(4000, 'unknown room');
    void room.join(id, hello);
  });
}
const all = fn => Promise.all(pages.map((page, i) => page && fn(page, i)));
const button = (p, name) => p.getByRole('button', { name, exact: true }).click({ timeout: 30000 });
const shoot = (page, name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 84, timeout: 60000 });
async function sit(i, returning) {
  const page = pages[i] ??= await browser.newPage({ viewport: { width: 800, height: 450 } });
  console.log(seconds(), 'loading', i);
  if (!returning) {
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
    await before(page);
    await page.addInitScript(() => {
      if (location.protocol !== 'http:') return;
      localStorage.setItem('kom-settings', JSON.stringify({ tier: 'low' }));
      window.WebSocket = class extends WebSocket {
        constructor(...args) {
          super(...args);
          if (!this.url.endsWith('/ws')) return;
          window.__clock.hold();
          let offset;
          window.__at = ms => window.__clock.set(offset + ms);
          window.__origin = ms => { offset = performance.now() - ms; };
          this.addEventListener('message', e => {
            if (typeof e.data !== 'string' || !e.data.startsWith('@')) return;
            e.stopImmediatePropagation();
            if (e.data === '@') window.__ack();
            else window.__at(+e.data.slice(1));
          });
          window.__sync = () => new Promise(resolve => { window.__ack = resolve; this.send('@'); });
        }
      };
    });
  }
  const base = 'http://127.0.0.1:' + vite.httpServer.address().port + '/';
  if (returning) await page.goto(base + '?join=' + room.code);
  else if (!i && args.includes('--menu')) {
    await page.goto(base);
    await button(page, 'Play');
    await shoot(page, 'menu');
    await button(page, 'With friends');
  } else if (i && args.includes('--menu')) {
    await page.goto(base);
    await button(page, 'Join');
    await page.getByLabel('Code', { exact: true }).fill(room.code);
    await shoot(page, 'join-' + i);
    await button(page, 'Join');
  } else await page.goto(base + (i ? '?join=' + room.code : '?host=' + mission));
  await ready(page, i);
}
async function ready(page, i) {
  await page.waitForFunction(() => window.__game?.ready, null, { polling: 100, timeout: 180000 });
  await page.evaluate(ms => { window.__origin(ms); window.__clock.start(); }, time.now);
  void page.getByRole('button', { name: 'Start', exact: true }).click({ force: true }).catch(() => {});
  await page.waitForFunction(() => window.__game?.ready && document.pointerLockElement, null, { polling: 100, timeout: 180000 });
  console.log(seconds(), 'ready', i);
}
async function capture(label) {
  const views = await all(async (page, i) => {
    await shoot(page, label + '-' + i);
    return page.evaluate(() => {
      const { net, ctx, predictor } = window.__game, s = ctx.snapshot;
      return { me: net.playerId, shown: ctx.local?.position, shownWeapon: ctx.local?.state.weapon, mission: net.mission, status: net.status, ping: Math.round(net.latencyMs), backend: ctx.renderer.backend.isLean ? 'lean' : ctx.renderer.backend.constructor.name,
        tick: s?.tick, act: s?.objective?.id, film: !!ctx.film?.active, filmTime: ctx.film?.time, own: predictor.current?.position, yaw: window.__game.view.yaw,
        people: s?.players.map(({ id, position, health, stance, weapon, unarmed, ammo, vehicle, use }) => ({ id, position, health, stance, weapon: unarmed ? '-' : weapon, ammo, vehicle, use })),
        cars: s?.vehicles.filter(v => v.occupants.length).map(({id, kind, occupants, position}) => ({id, kind, occupants, position})),
        goal: s?.objective?.goal, text: document.querySelector('#ui').innerText.slice(0, 600) };
    });
  });
  const pids = new Set([process.pid]);
  const rows = execFileSync('ps', ['-axo', 'pid=,ppid=,rss='], { encoding: 'utf8' }).trim().split('\n').map(r => r.trim().split(/\s+/).map(Number));
  for (let size = 0; size !== pids.size;) { size = pids.size; for (const [pid, parent] of rows) if (pids.has(parent)) pids.add(pid); }
  const rssMiB = Math.round(rows.reduce((sum, [pid,, rss]) => sum + (pids.has(pid) ? rss : 0), 0) / 1024);
  // A retry restores the most recent checkpoint, which may be later than the start of the act.
  const saved = game.savedCheckpoint()?.state;
  const checkpoint = saved && { tick: saved.time, seats: saved.players.map(p => [p.id, p.vehicle]), at: saved.players.map(p => p.position) };
  const row = { label, seconds: seconds(), frame, ping, loss, retries, rssMiB, gameTick: game.s.time, checkpoint, views };
  console.log(JSON.stringify(row));
  appendFileSync(join(out, 'views.jsonl'), JSON.stringify(row) + '\n');
}
async function play(order, film = false) {
  const tracks = order.split('|').map(t => read(t).flatMap(step => {
    const n = Math.max(1, Math.round(step.seconds * 30));
    return Array.from({ length: n }, (_, j) => ({ ...step, begin: !j, end: j === n - 1, x: step.by[0] * Math.PI / 180 / PIXEL / n, y: -step.by[1] * Math.PI / 180 / PIXEL / n }));
  }));
  const length = Math.max(...tracks.map(t => t.length)), label = String(++shots).padStart(3, '0');
  if (!Number.isFinite(length) || !length || tracks.length > count || length > 30 * (film ? FILMED : LONGEST)) throw Error('Too many tracks or seconds');
  console.log(seconds(), label, order);
  for (let j = 0; j < length; j++) {
    time.to(1000 + ++frame * FRAME);
    room.step();
    time.to(time.now);
    await all(async (page, i) => {
      const step = tracks[i]?.[j], key = (k, op) => k in KEYS ? page.keyboard[op](KEYS[k]) : page.mouse[op]({ button: MOUSE[k] });
      if (step?.begin) {
        for (const k of step.keys) await key(k, 'down');
        if (step.click) await page.mouse.click(...step.click);
        if (step.wheel) await page.mouse.wheel(0, 100 * step.wheel);
      }
      await page.evaluate(async ([ms, x, y]) => {
        await window.__sync();
        if (x || y) window.dispatchEvent(new MouseEvent('mousemove', { movementX: x, movementY: y }));
        window.__at(ms); window.__clock.step(0);
        await window.__sync();
      }, [time.now, step?.x, step?.y]);
      if (step?.end) for (const k of step.keys) await key(k, 'up');
      if (film) await shoot(page, label + '-' + i + '-' + String(j).padStart(4, '0'));
    });
  }
  await capture(label);
  if (film) for (const i of pages.keys()) {
    if (!pages[i]) continue;
    const path = join(out, label + '-' + i);
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', '30', '-i', path + '-%04d.jpg', '-frames:v', String(length), '-c:v', 'libx264', '-threads', '2', '-pix_fmt', 'yuv420p', path + '.mp4']);
    for (let j = 0; j < length; j++) rmSync(path + '-' + String(j).padStart(4, '0') + '.jpg');
  }
}
try {
  vite = await createServer({ logLevel: 'error', server: { host: '127.0.0.1', port: 5200 + Math.floor(Math.random() * 700), strictPort: false, hmr: false, watch: null } });
  await vite.listen();
  const sockets = new WebSocketServer({ noServer: true });
  vite.httpServer.on('upgrade', (req, socket, head) => {
    if (req.url !== '/ws') return;
    if (req.headers.origin !== 'http://127.0.0.1:' + vite.httpServer.address().port) return socket.destroy();
    sockets.handleUpgrade(req, socket, head, connect);
  });
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist', '--mute-audio', '--disk-cache-size=50000000'] });
  await sit(0);
  if (args.includes('--menu')) {
    if (opt('--act')) throw Error('--menu waits for the host before joining. Use --act with --mission instead.');
    await play('wait 0.6');
    await pages[0].keyboard.press('Escape');
    await shoot(pages[0], 'code');
    await pages[0].keyboard.press('Escape');
  }
  for (let i = 1; i < count; i++) await sit(i);
  // Before tick one, join() uses the mission's original spawn. Move the whole group once it is assembled.
  if (opt('--act')) startAt(game, opt('--act'));
  await play('wait 0.6');
  const ids = await all(page => page.evaluate(() => window.__game.predictor.current?.id));
  if (new Set(ids).size !== count || ids.includes(undefined)) throw Error('One or more pages did not draw a player');
  const away = new Map();
  for (const [j, arg] of args.entries()) {
    const value = args[j + 1], i = Number(value);
    if (arg === '--do' || arg === '--film') await play(value, arg === '--film');
    if (arg === '--line') {
      [ping, loss] = value.split(',').map(Number);
      if (!(ping >= 0 && ping < 5000 && loss >= 0 && loss < 1)) throw Error('--line ping,loss');
    }
    if (arg === '--away') {
      await pages[i].goto('about:blank');
      away.set(i, pages[i]); pages[i] = null;
    }
    if (arg === '--back') {
      pages[i] = away.get(i); away.delete(i);
      await sit(i, true);
    }
    if (arg === '--next') {
      const next = pages[0].locator('.shade.comes .menu button').first();
      for (let n = 0; n < 30 && !await next.isVisible(); n++) await play('wait 1');
      if (!await next.isVisible()) throw Error('No end screen after 30 seconds');
      await capture('end');
      await Promise.all([all(p => p.waitForEvent('domcontentloaded', { timeout: 120000 })), next.click({ force: true })]);
      await all(ready);
    }
    if (arg === '--down') {
      for (const p of game.s.players) if (value === 'all' || i === p.id) hurt(game, p, 999, p.position, true);
    }
    if (arg === '--place') {
      const [who, x, y, z] = value.split(',').map(Number);
      if (![who, x, y, z].every(Number.isFinite)) throw Error('--place player,x,y,z');
      place(game, game.playerIndex(who), [x, y, z]);
    }
  }
} catch (error) {
  await all((p, i) => shoot(p, 'failed-' + i).catch(() => {}));
  throw error;
} finally {
  console.log(seconds(), 'errors', [...new Set(errors)].slice(0, 10));
  try { await browser?.close(); } finally { await vite?.close(); }
}
