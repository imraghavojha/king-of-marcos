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
import { person } from '../lab/person.ts';
import { contender } from '../lab/plays.ts';
import { led } from '../../src/lab/adapter.ts';
import { Button as B } from '../../src/shared/types.ts';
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
    await page.getByLabel('5-character code or invite link').fill(room.code);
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
// The person of the lab (tools/lab/person.ts) at the real keys and mouse of every page. He thinks with the room's own state, so he knows the way:
// this shows what two screens make of the same game, not whether anybody finds through it.
const PRESS = { [B.fire]: 'lmb', [B.aim]: 'rmb', [B.jump]: 'space', [B.sprint]: 'shift', [B.crouch]: 'c', [B.reload]: 'r', [B.melee]: 'f', [B.use]: 'e', [B.throwItem]: 'g', [B.swapShoulder]: 'q', [B.dive]: 'x' };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
async function bots(length) {
  const label = String(++shots).padStart(3, '0'), truths = new Map(), told = new Map(), last = [], bare = [];
  let mind = null, brains = [], act = '', shot = -999, next = Date.now() + 60_000;
  const pages_ = pages.map(() => ({ down: new Set(), view: null, slot: 0 }));
  const say = (what, more) => {
    const n = (told.get(what) ?? 0) + 1; told.set(what, n);
    if (n <= 6 || n % 100 === 0) { const row = { label, bots: what, n, frame, gameTick: game.s.time, act: game.s.objective?.id, ...more }; console.log(JSON.stringify(row)); appendFileSync(join(out, 'bots.jsonl'), JSON.stringify(row) + '\n'); }
  };
  const picture = async (why) => { if (frame - shot < 60 || shots > 60) return; shot = frame; const name = `${label}-${frame}-${why.replace(/\W+/g, '_').slice(0, 40)}`; await all((page, i) => shoot(page, name + '-' + i)); console.log('picture', name); };
  for (let j = 0; j < length * 30; j++) {
    if (Date.now() > next) { await globalThis.passTurn?.(); next = Date.now() + 60_000; }
    time.to(1000 + ++frame * FRAME);
    room.step();
    time.to(time.now);
    const s = room.latest, why = [];
    if (s) {
      truths.set(s.tick, structuredClone({ players: s.players, vehicles: s.vehicles, objective: s.objective && { id: s.objective.id, goal: s.objective.goal }, props: s.props })); truths.delete(s.tick - 90);
      for (const e of game.events) if (['playerDowned', 'playerRevived', 'brought', 'moved'].includes(e.type) || (e.type === 'mission' && /^(restore|complete|film)/.test(e.phase))) { say(`${e.type} ${e.phase ?? e.player}`); why.push(e.phase ?? e.type); }
      if ((s.objective?.id ?? 'over') !== act) { act = s.objective?.id ?? 'over'; say('act ' + act, { goal: s.objective?.goal }); why.push('act_' + act); }
    }
    // Everybody whose page is here has to have a body.
    if (s) for (const [i, v] of last.entries()) if (v && pages[i] && !s.players.some((q) => q.id === v.me)) { bare[i] = (bare[i] ?? 0) + 1; if (bare[i] === 150) { say(`P${v.me} has had no body for five seconds`); why.push('no body'); } } else bare[i] = 0;
    if (mind !== game) { mind = game; brains = pages.map(() => null); }
    await all(async (page, i) => {
      const me = pages_[i], id = me.view?.me ?? i, k = game.playerIndex(id), p = game.s.players[k];
      let keys = new Set(), x = 0, y = 0;
      if (me.view?.holds) { if (me.view.filmTime > 2 + i) keys.add('space'); }
      else if (p && s?.objective && s.players[k]?.id === id && me.view && !me.view.away) {
        const b = brains[i] ??= { who: person(game, 1 + id * 31, k), win: contender(game, k) };
        const f0 = b.who.play(led(game, s)); b.who.gaze = null;
        const f = b.win(f0, (yaw) => { b.who.gaze = [yaw, 0]; });
        for (const [bit, key] of Object.entries(PRESS)) if (f.buttons & bit) keys.add(key);
        if (Math.hypot(f.moveX, f.moveY) > 0.2) { const a = Math.atan2(f.moveX, f.moveY); if (Math.cos(a) > 0.38) keys.add('w'); if (Math.cos(a) < -0.38) keys.add('s'); if (Math.sin(a) > 0.38) keys.add('d'); if (Math.sin(a) < -0.38) keys.add('a'); }
        x = -wrap(f.yaw - me.view.yaw) / PIXEL; y = -(f.pitch - me.view.pitch) / PIXEL;
        if (f.weaponSlot && f.weaponSlot !== me.slot && j - (me.chose ?? -99) > 12) { me.slot = f.weaponSlot; me.chose = j; await page.keyboard.press('Digit' + f.weaponSlot); }
      }
      for (const key of [...me.down]) if (!keys.has(key)) { me.down.delete(key); await (key in KEYS ? page.keyboard.up(KEYS[key]) : page.mouse.up({ button: MOUSE[key] })); }
      for (const key of keys) if (!me.down.has(key)) { me.down.add(key); await (key in KEYS ? page.keyboard.down(KEYS[key]) : page.mouse.down({ button: MOUSE[key] })); }
      me.view = await page.evaluate(async ([ms, x, y, full]) => {
        await window.__sync();
        if (x || y) window.dispatchEvent(new MouseEvent('mousemove', { movementX: x, movementY: y }));
        window.__at(ms); window.__clock.step(0);
        await window.__sync();
        const { net, ctx, predictor, view } = window.__game, s = ctx.snapshot;
        if (!predictor.__told) { predictor.__told = []; const answer = predictor.answer.bind(predictor); predictor.answer = (state, led) => { const was = predictor.current; predictor.lastError = 0; answer(state, led); const now = predictor.current; /* In a seat he is drawn with the vehicle, and his place in the world counts for nothing. */ if (was && !led && predictor.lastError > 0.3 && was.vehicle === null && now.vehicle === null) { predictor.__told.push([+predictor.lastError.toFixed(2), now.stunt?.kind ?? (now.swept || was.swept ? 'pushed' : now.floored || was.floored ? 'thrown' : now.boards || was.boards ? 'to a door' : now.deck !== undefined ? 'on a vehicle' : now.swimming ? 'swimming' : now.stance), now.position.map((v) => +v.toFixed(1))]); } }; }
        return { me: net.playerId, yaw: view.yaw, pitch: view.pitch, holds: !!ctx.film?.holds, film: !!ctx.film?.active, filmTime: ctx.film?.time ?? 0, over: document.querySelector('#ui').classList.contains('over'), pulls: predictor.__told.splice(0), status: net.status,
          own: predictor.current?.position, shown: ctx.local?.position && [...ctx.local.position], tick: s?.tick,
          ...(full && s && { players: s.players.map(({ id, position, health, stance, weapon, unarmed, ammo, vehicle }) => ({ id, position, health, stance, weapon, unarmed, ammo, vehicle })), vehicles: s.vehicles.map(({ id, kind, position, occupants }) => ({ id, kind, position, occupants })), props: s.props?.map(({ id, active, position }) => ({ id, active, position })), objective: s.objective && { id: s.objective.id, goal: s.objective.goal } }) };
      }, [time.now, x, y, j % 10 === 0]);
      const v = me.view, t = truths.get(v.tick);
      for (const [m, what, at] of v.pulls) { say(`P${id} corrected: ${what}`, { metres: m, at }); if (m > 0.8) why.push('corrected ' + what); }
      if (v.players && t) {
        for (const q of t.players) { const o = v.players.find((z) => z.id === q.id), on = (q.behind ?? 0) / 30, d = o && far(o.position, [q.position[0] + q.velocity[0] * on, q.position[1], q.position[2] + q.velocity[2] * on]);
          if (!o) say(`P${id} does not see player ${q.id}`); /* His own state is newer than the picture. */ else if (q.id !== id) { if (d > 0.5) say(`P${id} sees player ${q.id} elsewhere`, { metres: +d.toFixed(2) });
            for (const f of ['stance', 'weapon', 'vehicle', 'unarmed']) if ((o[f] ?? null) !== (q[f] ?? null)) say(`P${id} sees another ${f} of player ${q.id}`, { sees: o[f], is: q[f] });
            if (Math.abs(o.health - q.health) > 1.5) say(`P${id} sees another health of player ${q.id}`, { sees: o.health, is: q.health }); } }
        for (const c of t.vehicles) { const o = v.vehicles.find((z) => z.id === c.id); if (c.occupants[0] === id) continue; if (!o) say(`P${id} does not see a ${c.kind}`); else { const d = far(o.position, c.position); if (d > 1) say(`P${id} sees the ${c.kind} elsewhere`, { metres: +d.toFixed(2) }); if (String(o.occupants) !== String(c.occupants)) say(`P${id} sees others in the ${c.kind}`, { sees: o.occupants, is: c.occupants }); } }
        if (t.objective?.goal !== v.objective?.goal || t.objective?.id !== v.objective?.id) say(`P${id} sees another goal`, { sees: v.objective?.goal, is: t.objective?.goal });
        for (const o of t.props ?? []) { const q = v.props?.find((z) => z.id === o.id); if (!q || q.active !== o.active || far(q.position, o.position) > 0.5) say(`P${id} sees another prop ${o.id}`); }
      }
      last[i] = v;
    });
    // The picture and the wire can only be compared at the same tick. This is what stays apart for longer than any line: where his own machine has him.
    if (j % 30 === 0) for (const [i, v] of last.entries()) { const p = v && pages[i] && game.s.players.find((q) => q.id === v.me); if (p && v.own && p.stance !== 'dead') { const d = far(p.position, v.own); if (d > 6) { say(`P${v.me} stands elsewhere on his own machine`, { metres: +d.toFixed(1) }); why.push('elsewhere'); } } }
    if (why.length) await picture(why[0]);
    else if (j % 900 === 450) await picture('on the way');
    if (room.completed) { say('complete'); break; }
  }
  await all(async (page, i) => { for (const key of pages_[i].down) await (key in KEYS ? page.keyboard.up(KEYS[key]) : page.mouse.up({ button: MOUSE[key] })); });
  const sum = { label, sum: [...told] }; console.log(JSON.stringify(sum)); appendFileSync(join(out, 'bots.jsonl'), JSON.stringify(sum) + '\n');
  await capture(label);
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
    if (arg === '--bots') await bots(+value);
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
