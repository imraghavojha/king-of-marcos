// What somebody sees who opens a place for the very first time: an empty browser, a limited line, and the bar.
//   node tools/perf/first-visit.mjs --dist refs/perf/dist --mission explore:far,10,clear [--rate 50] [--tier low]
// Prints how the bar moved, when Start appeared and what was downloaded by then. Any error counts.
import { createServer } from 'node:http';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { once } from 'node:events';
import { chromium } from 'playwright';
import { arguments_, takeTurn } from '../bench/page.mjs';

const args = arguments_(), dist = args.dist ?? 'refs/perf/dist', limit = Number(args.rate ?? 50) * 125;
const manifest = JSON.parse(readFileSync(join(dist, 'packs/manifest.json'), 'utf8'));
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json', '.woff2': 'font/woff2' };
let next = 0, bytes = 0;
const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname).replace(/^\/$/, '/index.html'), file = join(dist, path);
  if (path.includes('..') || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404).end(); return; }
  const size = statSync(file).size, m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? ''), start = m ? Number(m[1]) : 0, end = m && m[2] ? Number(m[2]) : size - 1;
  res.writeHead(m ? 206 : 200, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream', 'Content-Length': end - start + 1, 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp', ...(m ? { 'Content-Range': `bytes ${start}-${end}/${size}` } : {}) });
  try {
    for await (const chunk of createReadStream(file, { start, end, highWaterMark: 65536 })) {
      next = Math.max(performance.now(), next) + chunk.length / limit;
      await new Promise((done) => setTimeout(done, next - performance.now()));
      if (res.destroyed) return;
      bytes += chunk.length;
      if (!res.write(chunk)) await once(res, 'drain', { signal: AbortSignal.timeout(20_000) });
    }
    res.end();
  } catch { res.destroy(); }
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const leave = await takeTurn('picture');
let browser, failed = false;
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist'] });
  for (const mission of (args.mission ?? 'explore:hill,10,clear').split(' ')) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await context.newPage(), errors = new Set();
    page.on('pageerror', (e) => errors.add(e.message));
    page.on('console', (m) => { if (m.type() === 'error' || /not in this tier|Missing asset|Playing without/.test(m.text())) errors.add(m.text().slice(0, 200)); });
    bytes = next = 0;
    const began = Date.now(), steps = [];
    await page.goto(`http://127.0.0.1:${server.address().port}/?mission=${mission}&tier=${args.tier ?? 'low'}`);
    const start = page.getByRole('button', { name: 'Start', exact: true });
    let ready = false;
    while (!ready && Date.now() - began < 240_000) {
      const now = await page.evaluate(() => ({ bar: document.querySelector('.bar')?.style.width ?? '', alert: document.querySelector('[role=alert]')?.textContent ?? '' }));
      if (now.alert) { errors.add('The card says: ' + now.alert); break; }
      if (now.bar && now.bar !== steps.at(-1)?.[1]) steps.push([Date.now() - began, now.bar]);
      ready = await start.isVisible();
      await page.waitForTimeout(250);
    }
    const seconds = (Date.now() - began) / 1000, before = bytes;
    // The longest time in which the bar told nothing new.
    let still = 0;
    steps.forEach(([t], i) => { still = Math.max(still, (steps[i + 1]?.[0] ?? seconds * 1000) - t); });
    if (args.out) await page.screenshot({ path: `${args.out}/${mission.replace(/\W+/g, '-')}.png` });
    let tick = 0;
    if (ready) { await start.click(); await page.waitForTimeout(3000); tick = await page.evaluate(() => window.__game?.ctx.snapshot?.tick ?? 0); }
    failed ||= !ready || !tick || errors.size > 0;
    console.log(JSON.stringify({ build: manifest.build, mission, ready, seconds: +seconds.toFixed(1), megabytes: +(before / 1e6).toFixed(1), steps: steps.length, longestStillSeconds: +(still / 1000).toFixed(1), bar: steps.filter((_, i) => i % Math.max(1, Math.ceil(steps.length / 8)) === 0).map(([t, w]) => `${(t / 1000).toFixed(0)}s ${parseFloat(w).toFixed(0)}%`), tick, errors: [...errors].slice(0, 4) }));
    await context.close();
  }
} finally { await browser?.close(); await leave(); server.close(); server.closeAllConnections(); }
process.exit(failed ? 1 : 0);
