// Plays the real game turn by turn, with keys, mouse and pictures only. For players who do not know the way: see README.md here.
//
//   node tools/play/play.mjs start <name> --mission 03-dine-in [--act lane] [--tier high] [--size 1280x720] [--menu] [--beside pickup]   --beside: only for whoever checks, he starts at that vehicle's left door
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
if (!['start', 'do', 'facts', 'stop', 'serve'].includes(order) || !/^[\w-]{1,24}$/.test(name ?? '')) { console.error('start | do | facts | stop, and a short name. See the top of tools/play/play.mjs'); process.exit(2); }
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
else if (order === 'facts') console.log(readFileSync(log, 'utf8').trim().split('\n').slice(-Number(option('last', 20))).join('\n'));
else if (order === 'stop') { await ask({ stop: true }).catch(() => {}); rmSync(socket, { force: true }); console.log(`Over. Pictures and log: ${dir}`); }
else if (option('reuse-batch')) {
  const {runs} = await import('../reuse-c/routes.mjs');
  for (const [key,args] of runs(option('course'), option('solver'))) {
    const out=join(HOME,key);
    if (existsSync(join(out,'0002.mp4'))) continue;
    if (existsSync(join(out,'trace.jsonl'))) throw Error('Move unfinished capture aside: '+out);
    mkdirSync(out,{recursive:true});
    rest.splice(0,rest.length,...args);
    console.log(key);
    await serve(out,join(out,'log.jsonl'));
  }
}
else await serve(dir,log).catch((error) => { console.error(error); writeFileSync(join(dir, 'failed'), ''); process.exit(1); });

/** An open page holds 6 GB, also while it does nothing. Nine of them held up everybody's work on 31 December. Whoever began first goes first; the number is in /tmp/king-of-marcos-pages.jobs. */
async function room() {
  const age = (t) => t.split(/[-:]/).reverse().reduce((n, x, i) => n + Number(x) * [1, 60, 3600, 86400][i], 0);
  for (let told = false; ; await new Promise((r) => setTimeout(r, 2000))) {
    const all = execFileSync('ps', ['-axo', 'pid=,etime=,command='], { encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n').map((l) => l.trim().split(/\s+/)).filter((w) => /(^|\/)node$/.test(w[2] ?? '') && w.some((x, i) => x.endsWith('play.mjs') && w[i + 1] === 'serve')).map(([pid, t]) => ({ pid: Number(pid), age: age(t) }));
    const mine = all.find((o) => o.pid === process.pid)?.age ?? 0, before = all.filter((o) => o.age > mine || (o.age === mine && o.pid < process.pid)).length;
    let most = 6; try { most = Number(readFileSync('/tmp/king-of-marcos-pages.jobs', 'utf8')) || most; } catch { /* nobody has set it */ }
    if (before < most) return;
    if (!told) { told = true; console.log(`Waiting: ${before} pages are open on this Mac, ${most} may be. Stop your own when you do not need them.`); }
  }
}
async function serve(dir,log) {
  await room();
  const { open, takeTurn } = await import('../bench/page.mjs');
  const KEYS = { w: 'KeyW', a: 'KeyA', s: 'KeyS', d: 'KeyD', shift: 'ShiftLeft', space: 'Space', c: 'KeyC', x: 'KeyX', r: 'KeyR', b: 'KeyB', f: 'KeyF', e: 'KeyE', g: 'KeyG', q: 'KeyQ', p: 'KeyP', tab: 'Tab', esc: 'Escape', enter: 'Enter', up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => [n, `Digit${n}`])) }, MOUSE = { lmb: 'left', rmb: 'right' };
  const FRAME = 1000 / 30, IDLE = 12 * 60_000, LONGEST = 30, FILMED = 12, PIXEL = 0.0021, menu = option('menu') === 'true';
  /** The clock of the page is ours, and a hidden browser may not capture the mouse. Everything else is as in a visible one. */
  const before = (page) => page.addInitScript(() => {
    const real = performance.now.bind(performance), native = window.requestAnimationFrame.bind(window); let on = false, at = 0, queue = new Map(), next = 1e6, held = null;
    performance.now = () => (on ? at : real());
    window.requestAnimationFrame = (f) => { if (!on) return native((t) => { if (on) queue.set(++next, f); else f(t); }); queue.set(++next, f); return next; };
    window.cancelAnimationFrame = (n) => { queue.delete(n); };
    window.__clock = { real, start() { at = real(); on = true; }, step(ms) { at += ms; const now = [...queue.values()]; queue.clear(); for (const f of now) f(at); } };
    Object.defineProperty(document, 'pointerLockElement', { get: () => held });
    const tell = () => document.dispatchEvent(new Event('pointerlockchange'));
    Element.prototype.requestPointerLock = async function () { held = this; tell(); };
    document.exitPointerLock = () => { if (held) { held = null; tell(); } };
    // A browser takes Escape for itself while it holds the mouse: it gives the mouse back, and the page hears only of that. So the pause opens here as it does for people.
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && held) { e.stopImmediatePropagation(); e.preventDefault(); document.exitPointerLock(); } }, true);
  });
  const beside = option('beside'), query = menu ? '' : `${option('act') || beside ? 'lab&go&' : ''}play&person&mission=${option('mission', '01-quiet-hours')}&tier=${option('tier', 'high')}&drs=0${option('act') ? `&act=${option('act')}` : ''}${option('query') ? `&${option('query')}` : ''}`;
  // One short scripted film, one GPU turn including load and close. Interactive sessions
  // keep yielding the GPU between orders while their player decides what to try.
  const one = option('film-order'), release = one && await takeTurn('picture');
  const turn = async (work) => { if (one) return work(); const end = await takeTurn('picture'); try { return await work(); } finally { await end(); } };
  const session = await turn(async () => {
    const opened = await open({ query, size: option('size', '1280x720'), ready: menu ? 5000 : 150_000, held: true, before });
    if (menu) return opened;
    if (!(await opened.page.evaluate(() => !!window.__game))) throw new Error(`The game did not start: ${opened.errors().slice(0, 3).join(' | ')}`);
    await opened.page.evaluate(() => window.__game.pause(true));
    await opened.page.waitForFunction(() => window.__game.ctx.snapshot && window.__game.modules.find((m) => m.name === 'buildings')?.settled !== false, null, { timeout: 120_000 }).catch(() => {});
    await opened.page.waitForTimeout(3000);
    if (beside) await opened.page.evaluate((want) => {
      const { ctx, view, lab } = window.__game, v = ctx.snapshot.vehicles.find((o) => o.kind === want); if (!v) throw new Error(`No ${want} here: ${ctx.snapshot.vehicles.map((o) => o.kind).join(' ')}`);
      const x = Math.cos(v.yaw), z = -Math.sin(v.yaw); lab.command({ do: 'teleport', player: 0, to: [v.position[0] - x * 2.4, v.position[1] + 0.1, v.position[2] - z * 2.4] }); view.yaw = v.yaw - Math.PI / 2;
    }, beside);
    if (option('compare-hand')) writeFileSync(join(dir,'browser.json'), JSON.stringify(await opened.page.evaluate(async () => (await import('/tools/reuse-c/course.ts')).course())));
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
    return { tick: s.tick, act: s.objective?.id, goal: s.objective?.goal, at: me.position.map(f), v: f(Math.hypot(me.velocity[0], me.velocity[2])), yaw: f(me.yaw), health: Math.round(me.health), stance: me.stance, weapon: me.weapon, ammo: me.ammo, vehicle: me.vehicle, use: me.use ?? null, on: me.on, no: me.no, around: me.around, marks: document.querySelectorAll('.usable.on').length, aiming: !!me.aiming, stunt: me.stunt?.kind ?? null, film: !!g.ctx.film?.active, lens: f(Math.hypot(c.x - me.position[0], c.y - me.position[1] - 1.5, c.z - me.position[2])), target: s.objective?.target?.map(f) };
  });
  const read = (text) => text.split(';').map((part) => part.trim()).filter(Boolean).map((part) => {
    const words = part.split(/\s+/), i = words.indexOf('turn'), by = i < 0 ? [0, 0] : words.splice(i, 3).slice(1).map(Number);
    if (words[0] === 'click') return { click: words.slice(1, 3).map(Number), seconds: Number(words[3] ?? 0.4), by: [0, 0], keys: [] };
    if (words[0] === 'wheel') return { wheel: Number(words[1] ?? 1), seconds: Number(words[2] ?? 0.2), by: [0, 0], keys: [] };
    const keys = !words.length || words[0] === 'wait' ? [] : words[0].toLowerCase().split('+'), wrong = keys.find((k) => !(k in KEYS) && !(k in MOUSE));
    if (wrong) throw new Error(`"${wrong}" is no key. Keys: ${Object.keys(KEYS).join(' ')} lmb rmb. Also: wait 1 · click x y · wheel 1 · turn <degrees right> <degrees up>`);
    const seconds = Number(words[1] ?? (i < 0 ? 0.12 : 0.3)); if (!(seconds > 0 && seconds <= LONGEST) || by.some((v) => !Number.isFinite(v)) || by.length !== 2) throw new Error(`Not understood: "${part}"`);
    return { keys, seconds, by };
  });
  async function play(text, every = 0.5, film = false) {
    const steps = read(text), total = steps.reduce((a, b) => a + b.seconds, 0); if (total > LONGEST) throw new Error(`At most ${LONGEST} seconds in one order`); if (film && total > FILMED) throw new Error(`At most ${FILMED} seconds in one order with --film`);
    return turn(async () => {
      const shots = [], from = at, first = await facts(); n++;
      const shoot = async (path) => { await page.screenshot({ path, type: 'jpeg', quality: 86, timeout: 120_000 }); return path; };
      const each = `${String(n).padStart(4, '0')}-f`; let next = every, frame = 0; if (film) next = Infinity;
      for (const { keys, seconds, by, click, wheel } of steps) {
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
          if (film && (process.env.KOM_LENS || process.env.KOM_HAND)) {
            const row = await page.evaluate(() => {
              const g = window.__game, s = g.ctx.snapshot, p = s.players[0], key = document.querySelector('.prompts .use.on');
              const anchor = p.on?.[0] === 'prop' && s.props?.[p.on[1]]?.position;
              const v = anchor && g.ctx.camera.position.clone().fromArray(anchor).project(g.ctx.camera);
              const error = key && v && key.classList.contains('there') ? Math.hypot(parseFloat(key.style.left) - (1 + v.x)*innerWidth/2, parseFloat(key.style.top) - (1 - v.y)*innerHeight/2)*720/innerHeight : null;
              return { tick:s.tick, film:!!g.ctx.film?.active, at:p.position, on:p.on, done:p.done, label:key?.textContent, error, lens:window.__reuseLens };
            });
            appendFileSync(join(dir,'trace.jsonl'), JSON.stringify(row) + '\n');
          }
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
  if (one) {
    try {
      if (option('at-cut')) {
        await play('wait 0.2; space 0.7; wait 0.6');
        await page.evaluate(() => {
          const {ctx, view, lab} = window.__game;
          const [x,y,z] = ctx.snapshot.props[0].position;
          lab.command({do:'teleport',player:0,to:[x,ctx.level.world.groundHeight(x,z+1.2,y+0.2),z+1.2]});
          view.yaw = 0; view.pitch = -0.35;
        });
      } else await play('wait 0.1');
      const result = await play(one, 0.5, true);
      console.log(JSON.stringify(result));
      if (result.errors.length) process.exitCode = 1;
    } finally { await session.close(); await release(); }
    return;
  }
  const over = async () => { rmSync(socket, { force: true }); await session.close().catch(() => {}); process.exit(0); };
  let busy = Promise.resolve();
  createServer((line) => {
    let text = ''; line.on('error', () => {});
    line.on('data', (d) => {
      text += d; if (!text.includes('\n')) return;
      const message = JSON.parse(text); last = Date.now();
      if (message.stop) { line.end('{}'); void over(); return; }
      busy = busy.then(() => play(message.say, message.every, message.film)).then((answer) => line.end(JSON.stringify(answer)), (error) => line.end(JSON.stringify({ error: String(error.message ?? error) }))).then(() => { last = Date.now(); });
    });
  }).listen(socket);
  setInterval(() => { if (Date.now() - last > IDLE) void over(); }, 30_000);
}
