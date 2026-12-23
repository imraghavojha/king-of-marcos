// Renders whole bot playthroughs to WAV with a log of everything heard, without a sound device.
// tools/heavy.sh node tools/audio/listen/play.mjs --out DIR [--missions 1,5,8,11,15] [--cap 720] [--seed 1] [--skill 1] [--tier high] [--old tools/audio/out/old]
// --old DIR plays the sound code in DIR/client with the assets in DIR/built, so two versions can be compared on the same simulation.
import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const args = Object.fromEntries(process.argv.slice(2).join('\0').split('--').filter(Boolean).map((p) => { const [k, ...v] = p.split('\0'); return [k, v.filter(Boolean).join(' ') || 'true']; }));
const out = resolve(args.out ?? 'tools/audio/out'), ids = readdirSync('content/missions').filter((d) => /^\d\d-/.test(d)).sort();
mkdirSync(out, { recursive: true });
const old = args.old && resolve(args.old), here = resolve('src/client/audio');
// The kept copy of the code imports its neighbours as if it still stood in src/client/audio.
const swap = { name: 'old-sound', enforce: 'pre', async resolveId(id, from) { if (!old || !from) return null; if (id.endsWith('src/client/audio/engine.ts')) return join(old, 'client/engine.ts'); if (from.startsWith(join(old, 'client')) && id.startsWith('../')) return resolve(here, id); return null; } };
const server = await createServer({ plugins: [swap], logLevel: 'error', optimizeDeps: { entries: ['tools/audio/listen/play.html'] }, server: { port: 6500 + Math.floor(Math.random() * 400), hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--js-flags=--max-old-space-size=8192'] });
const jobs = (args.missions ?? '1,5,8,11,15').split(',').map((n) => ids[Number(n) - 1]);
const options = { seed: Number(args.seed ?? 1), skill: Number(args.skill ?? 1), cap: Number(args.cap ?? 720), tier: args.tier ?? 'high', audio: old ? `/${relative(process.cwd(), old)}/built/` : '', from: Number(args.from ?? 0) };
try {
  await Promise.all(Array.from({ length: Math.min(jobs.length, Number(args.jobs ?? 3)) }, async () => {
    for (let id; (id = jobs.shift());) {
      const page = await browser.newPage();
      page.setDefaultTimeout(0);
      page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(id, 'page:', m.text().slice(0, 300)); });
      page.on('pageerror', (e) => console.log(id, 'error:', String(e).slice(0, 400)));
      await page.exposeFunction('__write', (name, data) => (data ? appendFileSync(join(out, name), Buffer.from(data, 'base64')) : writeFileSync(join(out, name), '')));
      await page.goto(`http://localhost:${server.config.server.port}/tools/audio/listen/play.html`);
      await page.waitForFunction(() => window.__play, null, { timeout: 60_000 });
      const info = await page.evaluate(([i, o]) => window.__play(i, i, o), [id, options]).catch((e) => ({ failed: String(e).slice(0, 500) }));
      console.log(id, JSON.stringify(info));
      if (!info.failed) { execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 's16le', '-ar', '48000', '-ac', '2', '-i', join(out, `${id}.s16`), join(out, `${id}.wav`)]); rmSync(join(out, `${id}.s16`)); }
      await page.close();
    }
  }));
} finally { await browser.close(); await server.close(); }
