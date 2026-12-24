// node tools/audio/listen/built.mjs : does the sound also work as it is shipped? Bundles a scene like the game itself and serves it
// with the headers of the real server, whose rules are stricter than those of the dev server. Prints how loud it got.
import { createReadStream, existsSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { build } from 'vite';
import { chrome, options, pack } from './pages.mjs';
const { PAGE_HEADERS } = await import('../../../server/static.ts');

const args = options(), base = pack(args), out = mkdtempSync(join(tmpdir(), 'kom-sound-'));
await build({ configFile: false, logLevel: 'error', publicDir: false, worker: { format: 'es' }, build: { outDir: out, emptyOutDir: true, rollupOptions: { input: 'tools/audio/listen/scenes.html' } } });
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = createServer((q, r) => {
  const path = decodeURIComponent(q.url.split('?')[0]), file = [join(out, path), path.startsWith('/@fs/') ? path.slice(4) : join(resolve('.'), path)].find((f) => existsSync(f));
  for (const [k, v] of Object.entries(PAGE_HEADERS)) r.setHeader(k, v);
  if (!file) { r.statusCode = 404; r.end(); return; }
  r.setHeader('Content-Type', TYPE[extname(file)] ?? 'application/octet-stream'); createReadStream(file).pipe(r);
});
await new Promise((go) => server.listen(0, '127.0.0.1', go));
const browser = await chrome(); let bad = 0;
try {
  const page = await browser.newPage();
  page.on('console', (m) => { if (m.type() !== 'log' && !m.text().includes('404')) { console.log('  page:', m.text().slice(0, 300)); if (m.type() === 'error') bad++; } });
  page.on('pageerror', (e) => { bad++; console.log('  error:', String(e).slice(0, 300)); });
  for (const tier of ['low', 'medium']) {
    await page.goto(`http://localhost:${server.address().port}/tools/audio/listen/scenes.html?tier=${tier}&pack=${encodeURIComponent(base)}`);
    await page.waitForFunction(() => window.__scenes, null, { timeout: 30_000 });
    const r = await page.evaluate(() => window.__scenes.render('battle', 'all', 1, 4).then(({ pcm, info }) => { let s = 0, peak = 0; for (const v of pcm) { s += v * v; peak = Math.max(peak, Math.abs(v)); } return { level: 10 * Math.log10(s / pcm.length + 1e-12), peak, info, alone: crossOriginIsolated, ring: typeof SharedArrayBuffer }; }));
    if (!(r.level > -45) || !r.alone) bad++;
    console.log(`${tier}: ${r.level.toFixed(1)} dB mean, peak ${r.peak.toFixed(2)}, ${r.info.played} sounds, shared memory ${r.alone}${r.info.errors.length ? ', ' + r.info.errors[0] : ''}`);
  }
} finally { await browser.close(); server.close(); rmSync(out, { recursive: true, force: true }); }
console.log(bad ? 'NOT RIGHT' : 'right'); process.exitCode = bad ? 1 : 0;
