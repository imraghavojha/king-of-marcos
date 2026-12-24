// What a friend in the same home gets to see: over http, and over https with a certificate made on this Mac.
// Nothing is opened to the network. A made-up name points to this machine, and for the browser that is as foreign as any address at home.
//
//   node tests/net/home-page.mjs        One job in the picture queue.
import { execFileSync, spawn } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { takeTurn } from '../../tools/bench/page.mjs';

const out = process.argv[2] ?? 'reports/net/home-page', port = 9600 + Math.floor(Math.random() * 300), folder = await mkdtemp(join(tmpdir(), 'kom-home-')), closers = [];
await mkdir(out, { recursive: true });
let browser, end, game;
try {
  end = await takeTurn('picture');
  // The line from the manual page, word by word but for the address.
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '365', '-subj', '/CN=marcos', '-addext', 'subjectAltName=DNS:friend.home', '-keyout', join(folder, 'key.pem'), '-out', join(folder, 'cert.pem')], { stdio: 'ignore' });
  game = spawn(process.execPath, ['--experimental-strip-types', '--no-warnings', 'server/main.ts'], { env: { ...process.env, PORT: String(port), HOST: '127.0.0.1' }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((resolve, reject) => { game.stdout.once('data', resolve); game.once('exit', (code) => reject(new Error(`Server stopped with ${code}`))); });
  const https = { key: await readFile(join(folder, 'key.pem')), cert: await readFile(join(folder, 'cert.pem')) };
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--host-resolver-rules=MAP friend.home 127.0.0.1', '--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist', '--mute-audio'] });
  for (const kind of ['http', 'https']) {
    const vite = await createServer({ logLevel: 'error', server: { host: '127.0.0.1', port: port + (kind === 'http' ? 1 : 2), hmr: false, allowedHosts: ['friend.home'], ...(kind === 'https' && { https }), proxy: { '/ws': { target: `ws://127.0.0.1:${port}`, ws: true } } } });
    await vite.listen();
    closers.push(() => vite.close());
    // As somebody who has clicked "Advanced" and "Proceed".
    const context = await browser.newContext({ viewport: { width: 960, height: 540 }, ignoreHTTPSErrors: true }), page = await context.newPage(), errors = new Set();
    await context.addInitScript(() => { if (!localStorage.getItem('kom-settings')) localStorage.setItem('kom-settings', JSON.stringify({ tier: 'low' })); });
    page.on('pageerror', (e) => errors.add(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.add(m.text()); });
    await page.goto(`${kind}://friend.home:${vite.config.server.port}/?host=01-quiet-hours`);
    const allows = await page.evaluate(() => ({ secure: isSecureContext, webgpu: !!navigator.gpu, isolated: crossOriginIsolated, folder: !!navigator.storage?.getDirectory, offline: 'serviceWorker' in navigator, clipboard: !!navigator.clipboard }));
    let started = '', frames = 0;
    try {
      await page.getByRole('button', { name: 'Start', exact: true }).click({ timeout: 240_000 });
      await page.waitForFunction(() => window.__game?.ctx.snapshot, null, { timeout: 60_000 });
      await page.waitForTimeout(4000);
      ({ started, frames } = await page.evaluate(async () => { let n = 0; const until = performance.now() + 3000; await new Promise((r) => { const f = () => { n++; performance.now() < until ? requestAnimationFrame(f) : r(); }; f(); }); return { started: window.__game.ctx.renderer.backend?.isWebGPUBackend ? 'WebGPU' : 'WebGL 2', frames: Math.round(n / 3) }; }));
    } catch (error) { started = 'does not start: ' + String(error).slice(0, 200) + ' | page says: ' + (await page.evaluate(() => document.querySelector('#ui')?.textContent?.slice(0, 200))); }
    await page.screenshot({ path: `${out}/${kind}.png` });
    console.log(JSON.stringify({ kind, ...allows, started, frames, errors: [...errors].slice(0, 6).map((e) => e.slice(0, 220)) }));
    await context.close();
  }
} catch (error) { console.log('FAILED ' + String(error.stack ?? error).slice(0, 900)); process.exitCode = 1; } finally {
  await browser?.close(); for (const close of closers) await close(); await end?.(); game?.kill(); await rm(folder, { recursive: true, force: true });
}
process.exit(process.exitCode ?? 0);
