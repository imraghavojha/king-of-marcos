// Plays the real game turn by turn, with keys, mouse and pictures only. For players who do not know the way: see README.md here.
//
//   node tools/play/play.mjs start <name> --mission 03-dine-in [--act lane] [--tier high] [--size 1280x720] [--menu] [--beside pickup]   --beside: only for whoever checks, he starts at that vehicle. --at 599.3,-36.1,62.5: the same, at that place's left door; glassBoat:water beside it in the water, glassBoat.2 at the second of them, dirtBike:broken behind one that breaks as he comes, sedan:side at one that lies on its side
//   node tools/play/play.mjs do <name> "w+shift 2 turn 45 0; e; rmb+lmb 0.4; wait 1" [--every 0.5] [--film]
//   node tools/play/play.mjs facts <name> [--last 20]      what the simulation knows, for whoever checks a session and never for whoever plays it
//   node tools/play/play.mjs stop <name>
//
// Time stands still between two orders. The page is the one people get: same loop, same worker, same renderer, same listeners for keys and mouse.
import { execFileSync, spawn } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createConnection, createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HOME = join(process.env.PLAY_HOME ?? tmpdir(), 'king-of-marcos-play'), [order, name, ...rest] = process.argv.slice(2);
const option = (key, or) => { const i = rest.indexOf(`--${key}`); return i < 0 ? or : rest[i + 1]?.startsWith('--') || rest[i + 1] === undefined ? 'true' : rest[i + 1]; };
if (!['start', 'do', 'beside', 'facts', 'stop', 'serve'].includes(order) || !/^[\w-]{1,24}$/.test(name ?? '')) { console.error('start | do | facts | stop, and a short name. See the top of tools/play/play.mjs'); process.exit(2); }
const dir = join(HOME, name), socket = join(HOME, `${name}.sock`), log = join(dir, 'log.jsonl');

const ask = (message) => new Promise((resolve, reject) => {
  const line = createConnection(socket); let out = '';
  line.on('error', reject); line.on('data', (d) => { out += d; }); line.on('end', () => { try { resolve(JSON.parse(out)); } catch (error) { reject(error); } });
  line.write(`${JSON.stringify(message)}\n`);
});
if (order === 'start') {
  if (existsSync(socket)) { await ask({ stop: true }).catch(() => {}); rmSync(socket, { force: true }); }
  rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const out = openSync(join(dir, 'server.txt'), 'a');
  spawn(process.execPath, [fileURLToPath(import.meta.url), 'serve', name, ...rest], { detached: true, stdio: ['ignore', out, out] }).unref();
  const until = Date.now() + 9 * 60_000;
  while (!existsSync(socket)) {
    if (existsSync(join(dir, 'failed'))) { console.error(readFileSync(join(dir, 'server.txt'), 'utf8').slice(-1500)); process.exit(1); }
    if (Date.now() > until) { console.error(`Still loading or waiting for the GPU. Its log: ${join(dir, 'server.txt')}. Ask again with: do ${name} "wait 0.1"`); process.exit(75); }
    await new Promise((r) => setTimeout(r, 300));
  }
  console.log(JSON.stringify(await ask({ say: 'wait 0.1' }), null, 1));
} else if (order === 'do') console.log(JSON.stringify(await ask({ say: rest[0] ?? 'wait 0.1', every: Number(option('every', 0.5)), film: option('film') === 'true' }).catch((error) => ({ error: `No session called ${name}: ${error.message}` })), null, 1));
else if (order === 'beside') console.log(JSON.stringify(await ask({ beside: rest[0] }).catch((error) => ({ error: `No session called ${name}: ${error.message}` }))));
else if (order === 'facts') console.log(readFileSync(log, 'utf8').trim().split('\n').slice(-Number(option('last', 20))).join('\n'));
else if (order === 'stop') { await ask({ stop: true }).catch(() => {}); rmSync(socket, { force: true }); console.log(`Over. Pictures and log: ${dir}`); }
else await serve().catch((error) => { console.error(error); writeFileSync(join(dir, 'failed'), ''); process.exit(1); });

async function serve() {
  const { room } = await import('./pages.mjs');
  await room();
  const { open, takeTurn } = await import('../bench/page.mjs');
  const { KEYS, MOUSE, FRAME, IDLE, LONGEST, FILMED, PIXEL, before, read, withPad } = await import('./hands.mjs');
  const menu = option('menu') === 'true', pads = option('pad') === 'true';
  const beside = option('beside'), place = option('at'), query = menu ? '' : `${option('act') || beside || place ? 'lab&go&' : ''}play&person&mission=${option('mission', '01-quiet-hours')}&tier=${option('tier', 'high')}&drs=0${option('act') ? `&act=${option('act')}` : ''}${option('query') ? `&${option('query')}` : ''}`;
  const standAt = (asked) => {
    // Before a thing one uses: prop:<id>[:metres[:degrees round it]], and a gun that lies there is prop:gun.leverAction. Without an angle from wherever there is a floor and nothing between.
    if (asked === 'unhurt') return window.__game.lab.command({ do: 'god', on: true });
    if (asked === 'alone') return window.__game.lab.command({ do: 'alone', on: true });
    // Theirs, on the ground straight ahead of where he looks: spawn:cavalry:22, spawn:levy:10, or eight in two rows: spawn:cavalry*8:20. They stand until something wakes them.
    if (asked.startsWith('spawn:')) { const [, who, far = 12] = asked.split(':'), [unit, n = 1] = who.split('*'), { ctx, lab, view } = window.__game, [x, y, z] = ctx.snapshot.players[0].position, X = x - Math.sin(view.yaw) * far, Z = z - Math.cos(view.yaw) * far;
      return lab.command({ do: 'spawn', here: true, units: Array(+n).fill(unit), at: [X + (+n < 2 ? 2.4 : 0), ctx.level.world.groundHeight(X, Z, y + 1.5), Z] }); }
    const [, id, far = 1.6, round] = asked.split(':'), { ctx, view, lab } = window.__game, { world } = ctx.level, q = (ctx.snapshot.props ?? []).find((o) => o.id === id) ?? ctx.snapshot.pickups?.find((o) => 'gun.' + o.reward === id); if (!q) throw new Error(`No ${id} here: ${ctx.snapshot.props.map((o) => o.id).join(' ')}`);
    const [X, Y, Z] = q.position, stand = (a) => { const x = X + Math.sin(a) * far, z = Z + Math.cos(a) * far; return [x, world.groundHeight(x, z, Y + 0.3), z]; }, all = Array.from({ length: 16 }, (_, k) => (k * Math.PI) / 8);
    const a = round === undefined ? all.find((b) => { const [x, y, z] = stand(b); return Y - y < 2 && !world.covered(x, y + 1, z, X, Y, Z) && !world.covered(x, y + 0.5, z, X, y + 0.5, Z); }) ?? 0 : (round * Math.PI) / 180, to = stand(a);
    lab.command({ do: 'teleport', player: 0, to: [to[0], to[1] + 0.05, to[2]] }); view.yaw = a; view.pitch = Math.max(-0.7, Math.min(0.5, Math.atan2(Y - to[1] - 1.5, +far + 1.2)));
  };
  const turn = async (work) => { const end = await takeTurn('picture'); try { return await work(); } finally { await end(); } };
  const session = await turn(async () => {
    const opened = await open({ query, size: option('size', '1280x720'), ready: menu ? 5000 : 150_000, held: true, before: pads ? async (page) => { await before(page); await withPad(page); } : before });
    if (menu) return opened;
    if (!(await opened.page.evaluate(() => !!window.__game))) throw new Error(`The game did not start: ${opened.errors().slice(0, 3).join(' | ')}`);
    await opened.page.evaluate(() => window.__game.pause(true));
    await opened.page.waitForFunction(() => window.__game.ctx.snapshot && window.__game.modules.find((m) => m.name === 'buildings')?.settled !== false, null, { timeout: 120_000 }).catch(() => {});
    await opened.page.waitForTimeout(3000);
    if (beside?.startsWith('prop:')) await opened.page.evaluate(standAt, beside);
    else if (beside) await opened.page.evaluate((asked) => {
      const [named, where] = asked.split(':'), [want, nth = 1] = named.split('.'), { ctx, view, lab } = window.__game, v = ctx.snapshot.vehicles.filter((o) => o.kind === want)[nth - 1]; if (!v) throw new Error(`No ${want} here: ${ctx.snapshot.vehicles.map((o) => o.kind).join(' ')}`);
      const x = Math.cos(v.yaw), z = -Math.sin(v.yaw), [X, Y, Z] = v.position, floor = (a, c) => ctx.level.world.groundHeight(a, c, Y + 0.6);
      // Left of it, else right: where there is a floor at its height. A boat has water beside it, and he began at the bottom of the lake: there he starts aboard.
      const side = [-1, 1].find((k) => Math.abs(floor(X + k * x * 2.4, Z + k * z * 2.4) - Y) < 0.8), aboard = where !== 'water' && (side === undefined || want === 'glassBoat');
      const to = where === 'broken' ? [X + Math.sin(v.yaw) * 3.4, Y + 0.1, Z + Math.cos(v.yaw) * 3.4] : where === 'water' ? [X - x * 2.9, Y - 1.2, Z - z * 2.9] : aboard ? [X + Math.sin(v.yaw) * 1.2, Y + 0.5, Z + Math.cos(v.yaw) * 1.2] : [X + side * x * 2.4, Y + 0.1, Z + side * z * 2.4];
      if (where === 'broken') lab.command({ do: 'wreck', vehicle: ctx.snapshot.vehicles.indexOf(v) });
      if (where === 'side') lab.command({ do: 'lay', vehicle: ctx.snapshot.vehicles.indexOf(v) });
      lab.command({ do: 'teleport', player: 0, to }); view.yaw = where === 'water' ? v.yaw - Math.PI / 2 : aboard || where === 'broken' ? v.yaw : v.yaw + side * (Math.PI / 2);
    }, beside);
    // For a crash: --wall sedan.2 stands that one broadside 0.3 m before the nearest wall with a free, level way of 14 to 45 m to it, and the one named in --beside looks at it. sedan.2:0.7:65 stands 0.7 m further to the right and at 65 degrees to its way.
    if (option('wall')) console.error(await opened.page.evaluate(([from, other]) => {
      const { ctx, lab, view } = window.__game, { world } = ctx.level, all = ctx.snapshot.vehicles, find = (q) => { const [want, nth = 1] = q.split(':')[0].split('.'); return all.indexOf(all.filter((o) => o.kind === want)[nth - 1]); }, a = find(from), b = find(other), [X, Y, Z] = all[a].position;
      let best;
      for (let k = 0; k < 144; k++) { const yaw = (k * Math.PI) / 72, x = -Math.sin(yaw), z = -Math.cos(yaw), ways = [-1.1, 0, 1.1].map((s) => {
          for (let d = 3, y = Y; d < 45; d += 0.15) { const px = X + x * d - z * s, pz = Z + z * d + x * s, floor = world.groundHeight(px, pz, y + 0.8); if (Math.abs(floor - y) > (d === 3 ? 0.7 : 0.25)) return 0; y = floor; if (world.blocked(px, y + 0.6, pz, 0.1, 0.4)) return d; } return 0; }), d = Math.min(...ways);
        if (d > 14 && Math.max(...ways) - d < 0.5 && (!best || d < best.d)) best = { d, yaw, to: [X + x * (d - 1.35), world.groundHeight(X + x * (d - 1.35), Z + z * (d - 1.35), Y + 1) + 0.05, Z + z * (d - 1.35)] }; }
      if (!best) throw new Error('No wall near ' + from);
      const [, side = 0, turn = 90] = other.split(':').map(Number), r = (turn * Math.PI) / 180, more = Math.abs(Math.cos(r)) * 2.45 + Math.abs(Math.sin(r)) * 0.9 - 0.9;
      best.to = [best.to[0] + Math.sin(best.yaw) * more + Math.cos(best.yaw) * side, best.to[1], best.to[2] + Math.cos(best.yaw) * more - Math.sin(best.yaw) * side]; lab.command({ do: 'park', vehicle: b, to: best.to, yaw: best.yaw + r }); lab.command({ do: 'park', vehicle: a, to: [X, Y + 0.05, Z], yaw: best.yaw });
      const c = Math.cos(best.yaw), n = -Math.sin(best.yaw); lab.command({ do: 'teleport', player: 0, to: [X - c * 2.4, Y + 0.1, Z - n * 2.4] }); view.yaw = best.yaw - Math.PI / 2; return `a wall ${best.d.toFixed(1)} m ahead, car at ${best.to.map((q) => q.toFixed(1))}`;
    }, [beside, option('wall')]));
    if (place) await opened.page.evaluate((to) => window.__game.lab.command({ do: 'teleport', player: 0, to }), place.split(',').map(Number));
    await opened.page.evaluate(() => { document.querySelector('canvas').requestPointerLock(); window.__clock.start(); window.__game.pause(false); });
    return opened;
  });
  const { page } = session; let n = 0, last = Date.now(), at = 0;
  /** What stands on the screen as text, and can be read: top to bottom. */
  const reads = () => page.evaluate(() => {
    const out = [], walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let t; (t = walk.nextNode());) {
      const text = t.textContent.trim(), box = t.parentElement; if (!text || ['SCRIPT', 'STYLE', 'NOSCRIPT'].includes(box.tagName)) continue;
      const range = document.createRange(); range.selectNodeContents(t); const r = range.getBoundingClientRect(); if (r.width < 1 || r.bottom < 0 || r.right < 0 || r.top > innerHeight || r.left > innerWidth) continue;
      let clear = 1; for (let e = box; e; e = e.parentElement) { const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden') clear = 0; clear *= Number(s.opacity); }
      if (clear > 0.25) out.push([Math.round(r.top), Math.round(r.left), text]);
    }
    return out.sort((a, b) => a[0] - b[0]).map(([y, x, text]) => `${text} (${x},${y})`);
  });
  const facts = () => page.evaluate(() => {
    const g = window.__game, s = g?.ctx?.snapshot, me = s?.players.find((p) => p.id === g.ctx.transport?.playerId) ?? s?.players[0]; if (!me) return null;
    const c = g.ctx.camera.position, f = (v) => +v.toFixed(2);
    return { tick: s.tick, act: s.objective?.id, goal: s.objective?.goal, at: me.position.map(f), v: f(Math.hypot(me.velocity[0], me.velocity[2])), yaw: f(me.yaw), health: Math.round(me.health), stance: me.stance, weapon: me.weapon, ammo: me.ammo, vehicle: me.vehicle, use: me.use ?? null, on: me.on, no: me.no, around: me.around, marks: document.querySelectorAll('.usable.on').length, aiming: !!me.aiming, stunt: me.stunt?.kind ?? null, film: !!g.ctx.film?.active, lens: f(Math.hypot(c.x - me.position[0], c.y - me.position[1] - 1.5, c.z - me.position[2])), target: s.objective?.target?.map(f), way: me.way?.map(f), far: me.far };
  });
  async function play(text, every = 0.5, film = false) {
    const steps = read(text, pads), total = steps.reduce((a, b) => a + b.seconds, 0); if (total > LONGEST) throw new Error(`At most ${LONGEST} seconds in one order`); if (film && total > FILMED) throw new Error(`At most ${FILMED} seconds in one order with --film`);
    return turn(async () => {
      const shots = [], from = at, first = await facts(); n++;
      const shoot = async (path) => { await page.screenshot({ path, type: 'jpeg', quality: 86, timeout: 120_000 }); return path; };
      const each = `${String(n).padStart(4, '0')}-f`; let next = every, frame = 0; if (film) next = Infinity;
      for (const { keys, seconds, by, click, wheel, pad } of steps) {
        if (pad) await page.evaluate((held) => window.__hold(...held), pad);
        for (const k of keys) await (k in KEYS ? page.keyboard.down(KEYS[k]) : page.mouse.down({ button: MOUSE[k] }));
        if (click) await page.mouse.click(...click);
        if (wheel) await page.mouse.wheel(0, 100 * wheel);
        const frames = Math.max(1, Math.round((seconds * 1000) / FRAME));
        for (let i = 0; i < frames; i++) {
          if (menu && !(await page.evaluate(() => !!window.__game?.ready).catch(() => false))) { await page.waitForTimeout(FRAME); at += FRAME / 1000; continue; }
          await page.evaluate(async ({ ms, x, y }) => {
            const g = window.__game, was = g.ctx.snapshot;
            if (x || y) window.dispatchEvent(new MouseEvent('mousemove', { movementX: x, movementY: y }));
            window.__clock.step(ms); const until = Date.now() + 250; while (g.ctx.snapshot === was && Date.now() < until) await new Promise((r) => setTimeout(r, 2));
          }, { ms: FRAME, x: (by[0] * Math.PI) / 180 / PIXEL / frames, y: (-by[1] * Math.PI) / 180 / PIXEL / frames });
          at += FRAME / 1000;
          if (film) await shoot(join(dir, `${each}${String(frame++).padStart(4, '0')}.jpg`));
          if (at - from >= next - 1e-6 && shots.length < 12) { shots.push(await shoot(join(dir, `${String(n).padStart(4, '0')}-${shots.length}.jpg`))); next += Math.max(every, total / 12); }
          if (i % 5 === 0) appendFileSync(log, `${JSON.stringify({ order: n, at: +at.toFixed(2), ...(await facts()) })}\n`);
        }
        for (const k of keys) await (k in KEYS ? page.keyboard.up(KEYS[k]) : page.mouse.up({ button: MOUSE[k] }));
      }
      const picture = await shoot(join(dir, `${String(n).padStart(4, '0')}.jpg`)); let sheet;
      if (shots.length > 1) { sheet = join(dir, `${String(n).padStart(4, '0')}-sheet.jpg`); execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', '1', '-i', join(dir, `${String(n).padStart(4, '0')}-%d.jpg`), '-vf', `scale=640:-1,tile=${Math.min(3, shots.length)}x${Math.ceil(shots.length / 3)}`, '-frames:v', '1', sheet]); }
      for (const s of shots) rmSync(s, { force: true });
      // Every step of the game as one frame of the film, at the speed the player sees; and for eyes that see only pictures, every third frame side by side.
      const reel = {}; if (film && frame) {
        const frames = ['-loglevel', 'error', '-y', '-framerate', '30', '-i', join(dir, `${each}%04d.jpg`)]; reel.film = join(dir, `${String(n).padStart(4, '0')}.mp4`);
        execFileSync('ffmpeg', [...frames, '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', reel.film]);
        execFileSync('ffmpeg', [...frames, '-vf', "select='not(mod(n,3))',scale=426:-1,tile=4x5:padding=4", '-fps_mode', 'vfr', join(dir, `${String(n).padStart(4, '0')}-strip-%d.jpg`)]);
        reel.strips = Array.from({ length: Math.ceil(Math.ceil(frame / 3) / 20) }, (_, i) => join(dir, `${String(n).padStart(4, '0')}-strip-${i + 1}.jpg`));
        for (let i = 0; i < frame; i++) rmSync(join(dir, `${each}${String(i).padStart(4, '0')}.jpg`), { force: true });
      }
      const now = await facts(); appendFileSync(log, `${JSON.stringify({ order: n, at: +at.toFixed(2), say: text, ...now })}\n`);
      return { played: `${total.toFixed(1)} s, ${at.toFixed(1)} s in all`, picture, ...(sheet && { sheet }), ...reel, reads: await reads(), ...(now?.act === undefined || first?.film === now?.film ? {} : { film: now.film }), errors: session.errors().slice(-3) };
    });
  }
  const over = async () => { rmSync(socket, { force: true }); await session.close().catch(() => {}); process.exit(0); };
  // An order that waits for the graphics chip is no silence: on a full evening that alone took more than twelve minutes, and the game was closed before the first key.
  let busy = Promise.resolve(), orders = 0;
  createServer((line) => {
    let text = ''; line.on('error', () => {});
    line.on('data', (d) => {
      text += d; if (!text.includes('\n')) return;
      const message = JSON.parse(text); last = Date.now();
      if (message.stop) { line.end('{}'); void over(); return; }
      orders++;
      busy = busy.then(() => (message.beside ? page.evaluate(standAt, message.beside).then(() => play('wait 0.2')) : play(message.say, message.every, message.film))).then((answer) => line.end(JSON.stringify(answer)), (error) => line.end(JSON.stringify({ error: String(error.message ?? error) }))).then(() => { orders--; last = Date.now(); });
    });
  }).listen(socket);
  setInterval(() => { if (Date.now() - last > (orders ? 4 * IDLE : IDLE)) void over(); }, 30_000);
}
