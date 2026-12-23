// Renders scripted sound scenes to WAV with the game's own engine, faster than real time and without a sound device.
// tools/heavy.sh node tools/audio/listen/scenes.mjs --out ~/Movies/x [--scenes fight,library:fx,library:music] [--tier low]
import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const args = Object.fromEntries(process.argv.slice(2).join('\0').split('--').filter(Boolean).map((p) => { const [k, ...v] = p.split('\0'); return [k, v.filter(Boolean).join(' ') || 'true']; }));
const out = resolve(args.out ?? 'tools/audio/out');
mkdirSync(out, { recursive: true });
const server = await createServer({ logLevel: 'error', server: { port: 6100 + Math.floor(Math.random() * 300), hmr: false } });
await server.listen();
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
try {
  // A job is a scene, or scene:fx / scene:music for one side of the mix. Three pages work at once.
  const url = `http://localhost:${server.config.server.port}/tools/audio/listen/scenes.html?tier=${args.tier ?? 'high'}`;
  const open = async () => {
    const page = await browser.newPage();
    page.on('console', (m) => { if (m.type() !== 'debug' && !m.text().includes('[vite]') && !m.text().includes('404')) console.log('  page:', m.text()); });
    page.on('pageerror', (e) => console.log('  error:', String(e)));
    await page.exposeFunction('__write', (name, data) => (data ? appendFileSync(raw(name), Buffer.from(data, 'base64')) : writeFileSync(raw(name), '')));
    return page;
  };
  const raw = (name) => join(out, `${name}.f32`);
  const load = async (page) => { await page.goto(url); await page.waitForFunction(() => window.__scenes); };
  const pages = await Promise.all(Array.from({ length: Number(args.jobs ?? 3) }, open));
  await load(pages[0]);
  const jobs = args.scenes?.split(',') ?? (await pages[0].evaluate(() => window.__scenes.names));
  await Promise.all(pages.map(async (page) => {
    for (let job; (job = jobs.shift());) {
      await load(page);
      const [name, only = args.only ?? 'all'] = job.split(':'), file = only === 'all' ? name : `${name}.${only}`;
      const info = await page.evaluate(([n, o, v, f]) => window.__scenes.save(n, o, v, f), [name, only, Number(args.volume ?? 1), file]);
      const wav = join(out, `${file}.wav`);
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', '48000', '-ac', '2', '-i', raw(file), '-c:a', 'pcm_s16le', wav]);
      rmSync(raw(file));
      const text = execFileSync('sh', ['-c', `ffmpeg -hide_banner -nostats -i "${wav}" -af ebur128=peak=true -f null - 2>&1 | tail -16`]).toString();
      const get = (k) => text.match(new RegExp(`${k}:\\s+(-?[\\d.]+|-inf)`))?.[1];
      console.log(file, JSON.stringify({ lufs: get('I'), range: get('LRA'), truePeak: get('Peak'), ...info }));
    }
  }));
} finally { await browser.close(); await server.close(); }
