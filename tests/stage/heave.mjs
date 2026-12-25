// node tests/stage/heave.mjs --mission yard-tower --play tower --seconds 36 --out refs/shots/stage/heave/tower [--size 1280x720] [--stills 6,14]
// Plays a big moment with a scripted player and records it without sound, one drawn frame at a time on a clock of our own.
import { mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { players } from './heave/players.mjs';
// A cache of its own. All servers share node_modules/.vite and replace its libraries under each other: a page that opens in that moment gets
// error 504 for three.js, the game never starts and the page stands still, with its turn on the graphics chip.
// page.mjs reads this while it is being imported, so it has to come first.
if (!process.env.GAME_CACHE) {
  process.env.GAME_ROOT ??= process.cwd();
  const cache = (process.env.GAME_CACHE = `${process.cwd()}/refs/shots/stage/heave/.vite-${process.pid}`);
  process.on('exit', () => rmSync(cache, { recursive: true, force: true }));
}
const { arguments_, open, takeTurn } = await import('../../tools/bench/page.mjs');
const args = arguments_(), fps = 30, name = args.play ?? 'tower', out = args.out ?? `refs/shots/stage/heave/${name}`, dir = `${out}.frames`;
const clock = () => {
  const real = performance.now.bind(performance), native = window.requestAnimationFrame.bind(window); let on = false, at = 0, queue = new Map(), next = 1e6;
  performance.now = () => (on ? at : real());
  window.requestAnimationFrame = (f) => { if (!on) return native((t) => { if (on) { queue.set(++next, f); } else f(t); }); queue.set(++next, f); return next; };
  window.cancelAnimationFrame = (n) => { queue.delete(n); };
  window.__clock = { start() { at = real(); on = true; }, step(ms) { at += ms; const now = [...queue.values()]; queue.clear(); for (const f of now) f(at); } };
};
// An hour, which open() waits by itself, is not enough with twenty in line: it gave up and had waited for nothing. Six, as the lab does.
const leave = await takeTurn('picture', 6 * 3_600_000);
const session = await open({ held: true, query: `play&mission=${args.mission ?? 'yard-tower'}&tier=${args.tier ?? 'high'}&drs=0${args.query ? `&${args.query}` : ''}`, size: args.size ?? '1280x720', ready: 150_000, before: (page) => page.addInitScript(clock) }).catch(async (error) => { await leave(); throw error; });
try {
  const { page } = session;
  page.setDefaultTimeout(120_000);
  const runs = () => page.waitForFunction(() => window.__game?.ctx.snapshot, null, { timeout: 60_000 }).then(() => true, () => false);
  if (!(await runs())) {
    console.log('The game did not start, once more from the beginning:', session.errors().slice(0, 6).join(' | ').slice(0, 900));
    await page.reload();
    if (!(await runs())) throw new Error('The game does not start: ' + session.errors().slice(0, 6).join(' | ').slice(0, 900));
  }
  rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  await page.evaluate(() => window.__game?.pause(true));
  await page.waitForFunction(() => window.__game?.ctx.snapshot && window.__game.modules.find((m) => m.name === 'buildings')?.settled !== false, null, { timeout: 90_000 }).catch(() => console.log('buildings still loading'));
  await page.waitForTimeout(Number(args.settle ?? 3000));
  await page.evaluate(() => { window.__clock.start(); window.__game.pause(false); });
  const stills = args.stills?.split(',').map(Number), total = Math.round(Number(args.seconds ?? 36) * fps), log = [];
  let n = 0, last = 0;
  for (let i = 0; i < total; i++) {
    const info = await page.evaluate(async ({ ms, play, name }) => {
      const g = window.__game, was = g.ctx.snapshot, said = new Function(`return ({ ${play} })`)()[name](window.__game);
      const began = Date.now(); window.__clock.step(ms); (window.__slow ??= []).push(Date.now() - began); const until = Date.now() + 250; while (g.ctx.snapshot === was && Date.now() < until) await new Promise((r) => setTimeout(r, 2));
      return said;
    }, { ms: 1000 / fps, play: players[name].toString(), name });
    if (i % 15 === 0) log.push(`${(i / fps).toFixed(1)} ${info}`);
    if (stills) { const t = i / fps, due = stills.find((s) => s > last && s <= t); if (due === undefined) continue; last = due; await page.screenshot({ path: `${out}-${due.toFixed(1)}.png` }); continue; }
    // tools/guard may have frozen all of this in the middle of a picture. The clock on the wall went on, so it is taken again.
    const shot = { path: `${dir}/${String(n++).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 90, timeout: 30_000 };
    await page.screenshot(shot).catch(() => page.screenshot(shot));
  }
  const slow = await page.evaluate(() => window.__slow.map((ms, i) => [ms, i / 30]).sort((a, b) => b[0] - a[0]).slice(0, 6).map(([ms, t]) => `${ms} ms at ${t.toFixed(2)} s`));
  console.log(log.join('\n')); console.log('slowest pictures on the main thread:', slow.join(', ')); console.log(JSON.stringify({ frames: n, errors: session.errors().slice(0, 8) }));
  if (n) {
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', String(fps), '-i', `${dir}/%05d.jpg`, '-an', '-c:v', 'libx264', '-crf', '19', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `${out}.mp4`]);
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', `${out}.mp4`, '-vf', `fps=1,scale=480:-1,tile=6x${Math.ceil(total / fps / 6)}`, '-frames:v', '1', `${out}-sheet.jpg`]);
  }
} finally { rmSync(dir, { recursive: true, force: true }); await session.close(); await leave(); }
