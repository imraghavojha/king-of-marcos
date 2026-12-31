// node tools/clip/capture.mjs 01-wake [02-tray ...] [--every 1] [--seconds 20] [--skip 0] [--place /tools/clip/proof.js --as other-name]     Films recordings made by plan.ts in the real page, one drawn picture at a time, and
// writes down what was drawn: reports/clip/raw/<name>/raw.bin and a picture for each. Waits in the same line for the graphics chip as every other film. All names share one turn.
import { createServer } from 'node:http';
import { createWriteStream, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statfsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chrome, takeTurn } from '../bench/page.mjs';
import { createServer as vite } from 'vite';

const root = fileURLToPath(new URL('../../', import.meta.url)), home = join(root, 'reports/clip');
const args = process.argv.slice(2), option = (n, or) => { const i = args.indexOf(`--${n}`); return i < 0 ? or : args[i + 1]; }, names = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));
const jobs = names.filter((n) => existsSync(join(home, 'jobs', `${n}.json`)) || console.error(`${n}: no job, plan it first (tools/clip/plan.ts). The others are filmed.`)).map((n) => JSON.parse(readFileSync(join(home, 'jobs', `${n}.json`), 'utf8'))), EVERY = Number(option('every', 1)), FPS = 30; if (!jobs.length) process.exit(2);
const free = () => { const s = statfsSync(root); return (s.bavail * s.bsize) / 1e9; };
// A fresh worktree has not got these three, git leaves them out. Without them Mission 1 has no furniture, and nobody can be inside of it.
const kit = ['library', 'colour', 'surface'].filter((f) => !existsSync(join(root, `tools/city/heroes/arba-props/${f}.bin`))); if (kit.length) { console.error(`Mission 1 would have no furniture: link ${kit.map((f) => `tools/city/heroes/arba-props/${f}.bin`).join(', ')} from the main checkout. Not filmed.`); process.exit(3); }
// The owner wants 30 GB to stay free.
if (free() < 33) { console.error(`Only ${free().toFixed(0)} GB free, 30 have to stay. Not filmed.`); process.exit(3); }

const clock = () => {
  const real = performance.now.bind(performance), native = window.requestAnimationFrame.bind(window); let on = false, at = 0, queue = new Map(), next = 1e6;
  performance.now = () => (on ? at : real());
  window.requestAnimationFrame = (f) => { if (!on) return native((t) => { if (on) queue.set(++next, f); else f(t); }); queue.set(++next, f); return next; };
  window.cancelAnimationFrame = (n) => { queue.delete(n); };
  window.__clock = { start() { at = real(); on = true; }, step(ms) { at += ms; const now = [...queue.values()]; queue.clear(); for (const f of now) f(at); return now.length; } };
};

/** Scenes of the kind `Walk` (src/client/stage/film/walk.ts): the player walks through them himself and the page does not say that a film is on. They get 18 s. */
const WALKS = new Set(['tunnel']);
let out = null, bytes = 0; const sink = createServer((req, res) => { req.on('data', (d) => { bytes += d.length; if (out && !out.write(d)) { req.pause(); out.once('drain', () => req.resume()); } }); req.on('end', () => { res.writeHead(200, { 'Access-Control-Allow-Origin': '*', 'Cross-Origin-Resource-Policy': 'cross-origin' }); res.end(); }); });
await new Promise((r) => sink.listen(0, '127.0.0.1', r));
let server, loading; const load = async () => { server = await vite({ root, configFile: join(root, 'vite.config.ts'), logLevel: 'error', server: { port: 5200 + Math.floor(Math.random() * 700), strictPort: false, hmr: false } }); await server.listen(); await server.warmupRequest('/src/client/core/main.ts').catch(() => {}); };
const end = await takeTurn('picture', undefined, () => { loading = load(); loading.catch(() => {}); }); await loading;
let code = 0;
try { for (const job of jobs) { const from = Date.now(); try { await film(job); console.log(`${job.name}: done in ${((Date.now() - from) / 1000).toFixed(0)} s, ${free().toFixed(0)} GB free`); } catch (error) { code = 1; console.error(`${job.name}: ${String(error).split('\n').slice(0, 3).join(' ')}`); } if (free() < 32) { console.error('Stopped: the disk'); break; } } }
finally { await server.close(); sink.close(); await end(); }
process.exit(code);

async function film(job) {
  const dir = join(home, 'raw', option('as', job.name)), half = `${dir}.half`; rmSync(half, { recursive: true, force: true }); mkdirSync(half, { recursive: true });
  const browser = await chrome(), page = await browser.newPage({ viewport: { width: 1280, height: 720 } }), wrong = new Map(), note = (t) => wrong.set(t, (wrong.get(t) ?? 0) + 1);
  try {
    page.on('console', (m) => { if (m.type() === 'error') note(m.text().slice(0, 300)); }); page.on('pageerror', (e) => note(String(e).slice(0, 300)));
    await page.addInitScript(clock);
    await page.goto(`http://localhost:${server.config.server.port}/?lab&play&film&preroll&mission=${job.mission}&report=${job.report}&tier=high&drs=0&from=${Math.max(0, job.from - 30) / 30}`);
    await page.waitForFunction(() => window.__game?.ready, null, { timeout: 180_000 });
    await page.waitForFunction(() => !window.__game.ctx.preroll, null, { timeout: 240_000 });
    await page.waitForFunction(() => window.__game.modules.find((m) => m.name === 'buildings')?.settled !== false, null, { timeout: 60_000 }).catch(() => console.log(`${job.name}: buildings still loading`));
    await page.waitForTimeout(1500);
    await page.evaluate(async ({ port, place }) => {
      const probe = (window.__probe = await import('/tools/clip/probe.js')); probe.open(port); window.__place = place ? (await import(place)).place : null; window.__clock.start(); window.__lab.until = Infinity; window.__lab.speed = 1;
    }, { port: sink.address().port, place: option('place', '') });
    out = createWriteStream(join(half, 'raw.bin')); bytes = 0; const begun = Date.now();
    const step = (n, look) => page.evaluate(async ({ n, look }) => {
      const g = window.__game, was = g.ctx.snapshot; if (look) window.__place?.(g.ctx, n); window.__clock.step(1000 / 30); const until = Date.now() + 300;
      const film = g.ctx.film?.active ? g.ctx.film.time ?? 0 : null, seen = look ? await window.__probe.picture(n, { lab: window.__lab.tick }) : null; while (g.ctx.snapshot === was && Date.now() < until) await new Promise((r) => setTimeout(r, 1));
      return { tick: window.__lab.tick, film, seen, apart: window.__lab.apart, act: g.ctx.snapshot.objective?.id };
    }, { n, look });
    // Up to the beginning without looking.
    let info = await step(-1, false); while (info.tick < job.from) info = await step(-1, false);
    const most = Math.min(Number(option('seconds', 999)) * FPS, job.to - job.from); let n = 0, over = 0, was = false; const skip = Number(option('skip', 0)) * FPS;
    for (let i = 0; i < most; i++) {
      const look = i >= skip && i % EVERY === 0; info = await step(i, look); if (look) { await page.screenshot({ path: join(half, `${String(i).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 80, timeout: 120_000 }); n++; }
      if (job.film) { if (info.film !== null) { was = true; over = 0; } else if (was && ++over > 45) break; if (!was && i > (WALKS.has(job.film) ? 540 : 300) && !option('place', '')) { if (!WALKS.has(job.film)) note('the scene never began'); break; } }
      if (i % 150 === 149) console.log(`  ${job.name} ${i + 1}: ${JSON.stringify(info.seen)} ${(bytes / 1e6).toFixed(0)} MB ${((i + 1) / ((Date.now() - begun) / 1000)).toFixed(1)} a second`);
    }
    await new Promise((r) => out.end(r)); out = null;
    writeFileSync(join(half, 'job.json'), JSON.stringify({ ...job, pictures: n, fps: FPS / EVERY, every: EVERY, apart: info.apart, proof: await page.evaluate(() => window.__proof), errors: [...wrong].map(([t, k]) => `${t}${k > 1 ? ` (${k} times)` : ''}`) }, null, 1));
    if (existsSync(dir)) rmSync(dir, { recursive: true, force: true }); renameSync(half, dir); for (const [t, k] of wrong) console.log(`  page: ${t} ${k}`);
  } finally { out = null; await browser.close(); }
}
