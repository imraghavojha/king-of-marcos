// Installs a made-up game in real Chrome over a server that misbehaves on request.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cp, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer, request, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pipeline, Transform } from 'node:stream';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { chromium, type Browser, type Page } from 'playwright';
import { build } from 'vite';
import { startServer } from '../../server/main.ts';
import { pack, type PackOptions } from '../../tools/pack/pack.ts';

const work = await mkdtemp(join(tmpdir(), 'kom-install-')), root = fileURLToPath(new URL('../../', import.meta.url));
const rules: PackOptions['rules'] = { exclude: [], rules: [{ match: '^plants/.*_big', tiers: ['high'] }], areas: {} };
const sums = new Map<string, string>();
let browser: Browser | null = null, page0 = '', manifest0: Awaited<ReturnType<typeof pack>>;

/** Repeatable bytes that do not compress. */
function noise(seed: number, size: number) {
  const out = new Uint32Array(size >> 2);
  let x = seed | 1;
  for (let i = 0; i < out.length; i++) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; out[i] = x; }
  return Buffer.from(out.buffer);
}
const put = async (dir: string, path: string, data: Buffer) => { await mkdir(join(dir, path, '..'), { recursive: true }); await writeFile(join(dir, path), data); return createHash('sha256').update(data).digest('hex'); };

before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] }).catch(() => null);
  if (!browser) return;
  const built = join(work, 'built');
  for (let i = 0; i < 24; i++) sums.set(`city/tiles/${i}.bin`, await put(built, `city/tiles/${i}.bin`, noise(i + 1, 1.5e6)));
  sums.set('plants/list.json', await put(built, 'plants/list.json', Buffer.from(JSON.stringify(Array(20000).fill('oak')))));
  sums.set('plants/leaf_big.bin', await put(built, 'plants/leaf_big.bin', noise(99, 2e6)));
  page0 = join(work, 'page');
  await build({ root: join(root, 'tests/net/install-page'), configFile: false, logLevel: 'error', build: { outDir: page0, target: 'es2023' }, worker: { format: 'es' } });
  // Packed once. Every site gets a copy of its own.
  manifest0 = await pack({ built, dist: page0, rules, log: () => {} });
});
// Also closes what a failed test left open.
const sites: { close(): Promise<void> }[] = [];
after(async () => { for (const s of sites) await s.close(); await browser?.close(); await rm(work, { recursive: true, force: true }); });

/** A server with a faulty line in front of it. */
async function site(name: string, prepare?: (dist: string) => Promise<void>) {
  const dist = join(work, name);
  await cp(page0, dist, { recursive: true });
  await prepare?.(dist);
  const manifest = manifest0;
  let real = await startServer({ port: 0, host: '127.0.0.1', site: dist, log: () => {} });
  const state = { packBytes: 0, ranges: 0, bytesPerSecond: 0, cutEvery: 0, corrupt: 0, requests: 0, dead: false };
  const front: Server = createServer((req, res) => {
    if (state.dead) { req.socket.destroy(); return; }
    const isPack = req.url!.includes('.pack');
    if (isPack) { state.requests++; if (req.headers.range) state.ranges++; }
    // Capture the ordinal before the asynchronous response. With four parallel
    // downloads the third response often sees the fourth request's counter.
    const cut = isPack && state.cutEvery && state.requests % state.cutEvery === 0 ? 3e6 : Infinity;
    const ask = request({ port: real.port, host: '127.0.0.1', path: req.url, headers: req.headers }, (answer) => {
      res.writeHead(answer.statusCode!, answer.headers);
      if (!isPack) { answer.pipe(res); return; }
      let sent = 0;
      const line = new Transform({
        transform(chunk: Buffer, _, done) {
          if (state.corrupt > 0) { state.corrupt--; chunk[0] ^= 1; }
          state.packBytes += chunk.length;
          if ((sent += chunk.length) > cut) { done(new Error('cut')); return; }
          if (state.bytesPerSecond) setTimeout(() => done(null, chunk), (chunk.length / state.bytesPerSecond) * 1000); else done(null, chunk);
        },
      });
      pipeline(answer, line, res, () => {});
    });
    ask.on('error', () => res.destroy());
    ask.end();
    res.on('close', () => ask.destroy());
  });
  await new Promise<void>((r) => front.listen(0, '127.0.0.1', r));
  const port = (front.address() as AddressInfo).port, context = await browser!.newContext();
  context.setDefaultTimeout(20_000);
  const visit = async (query = '') => { const p = await context.newPage(); if (process.env.VERBOSE) { p.on('console', (m) => console.log(name, m.text())); p.on('pageerror', (e) => console.log(name, String(e))); } await p.goto(`http://localhost:${port}/${query}`); await p.waitForFunction(() => 'api' in window); return p; };
  const out = {
    dist, manifest, state, context, visit, origin: `http://localhost:${port}`,
    total: manifest.shards.filter((_, i) => manifest.packs.some((p) => p.tier === 'all' && p.shards.includes(i))).reduce((n, s) => n + s.size, 0),
    async stopServer() { front.closeAllConnections(); await new Promise((r) => front.close(r)); await real.close(); },
    /** Publishes a changed game at the same address. */
    async publish(change: (built: string, dist: string) => Promise<void>) {
      const built = join(work, `${name}-built`);
      await cp(join(work, 'built'), built, { recursive: true });
      await change(built, dist);
      const next = await pack({ built, dist, rules, log: () => {} });
      await real.close();
      real = await startServer({ port: 0, host: '127.0.0.1', site: dist, log: () => {} });
      return next;
    },
    async close() { await context.close(); if (front.listening) await out.stopServer(); },
  };
  sites.push(out);
  return out;
}
type Api = { api: any };
const open = (p: Page, tier = 'medium') => p.evaluate((t) => (window as unknown as Api).api.open(t), tier);
const install = (p: Page): Promise<string> => p.evaluate(() => (window as unknown as Api).api.install());
const check = async (p: Page, paths = [...sums.keys()].filter((k) => !k.includes('big'))) => {
  for (const path of paths) assert.equal((await p.evaluate((x) => (window as unknown as Api).api.sum(x), path))[1], sums.get(path), path);
};
const offlineReload = async (s: Awaited<ReturnType<typeof site>>, p: Page, paths?: string[]) => {
  await s.stopServer();
  await s.context.setOffline(true);
  await p.reload();
  await p.waitForFunction(() => 'api' in window);
  const opened = await open(p);
  assert.equal(opened.missing, 0);
  assert.equal(opened.mode, 'installed');
  await check(p, paths);
  assert.ok(await p.evaluate(() => (window as unknown as Api).api.solo()) >= 10, 'solo play runs');
};

describe('install', { concurrency: 3 }, () => {
  test('on a small computer the whole game comes slowly while somebody plays, and what the game asks for comes at once', async (t) => {
    if (!browser) return t.skip('Chrome is not installed');
    const s = await site('calm');
    await s.context.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'hardwareConcurrency', { get: () => 4 }); });
    const p = await s.visit(), began = Date.now(), whole = open(p).then(() => install(p)); await p.waitForTimeout(3000);
    assert.equal(s.state.packBytes, 0, 'the first seconds of play belong to the game');
    await p.waitForTimeout(15_000);
    assert.ok(s.state.packBytes > 0 && s.state.packBytes < s.total * 0.6, `${s.state.packBytes} of ${s.total} bytes after a few seconds`);
    const asked = Date.now(); await check(p, ['city/tiles/23.bin', 'city/tiles/11.bin']);
    assert.ok(Date.now() - asked < 2500, `the game waited ${Date.now() - asked} ms`);
    assert.equal(await whole, 'ok'); assert.ok(Date.now() - began > 20_000);
    await check(p);
  });
  test('a broken line and a corrupted copy still end in a verified install that opens offline', async (t) => {
    if (!browser) return t.skip('Chrome is not installed');
    const s = await site('faults');
    Object.assign(s.state, { cutEvery: 3, corrupt: 1, bytesPerSecond: 3e7 });
    const p = await s.visit(), opened = await open(p);
    assert.deepEqual([opened.mode, opened.missing, opened.update], ['installed', s.total, null]);
    assert.equal(await install(p), 'ok');
    assert.ok(s.state.ranges > 0, 'cut downloads continued where they stopped');
    const [done, total] = await p.evaluate(() => (window as unknown as Api).api.progress);
    assert.deepEqual([done, total], [s.total, s.total]);
    await check(p);
    await offlineReload(s, p);
    await s.close();
  });

  test('closing the tab keeps what arrived, and two tabs share the work', async (t) => {
    if (!browser) return t.skip('Chrome is not installed');
    const s = await site('tabs');
    s.state.bytesPerSecond = 4e6;
    const first = await s.visit();
    await open(first);
    void install(first).catch(() => {});
    await first.waitForFunction(() => (window as unknown as Api).api.progress[0] > 12e6);
    await first.close();
    await new Promise((r) => setTimeout(r, 500));
    const early = s.state.packBytes;
    s.state.bytesPerSecond = 0;
    const [a, b] = await Promise.all([s.visit(), s.visit()]);
    await Promise.all([open(a), open(b)]);
    assert.ok(early > 12e6);
    assert.deepEqual(await Promise.all([install(a), install(b)]), ['ok', 'ok']);
    // Some bytes were on their way when the tab closed. Anything near double would mean a tab ignored the other.
    assert.ok(s.state.packBytes < s.total * 1.15, `${s.state.packBytes} bytes for ${s.total}, ${early} before closing`);
    await Promise.all([check(a), check(b)]);
    await s.close();
  });

  test('an update downloads only what changed and swaps in one step', async (t) => {
    if (!browser) return t.skip('Chrome is not installed');
    const s = await site('update'), p = await s.visit();
    await open(p);
    assert.equal(await install(p), 'ok');
    let changed = '';
    const next = await s.publish(async (built, dist) => {
      changed = await put(built, 'city/tiles/7.bin', noise(1234, 1.5e6));
      const [script] = (await readdir(join(dist, 'assets'))).filter((f) => f.startsWith('index-') && f.endsWith('.js'));
      await writeFile(join(dist, 'assets', script.replace('index-', 'index-2')), (await readFile(join(dist, 'assets', script), 'utf8')).replace('VERSION', 'NEXT'));
      await writeFile(join(dist, 'index.html'), (await readFile(join(dist, 'index.html'), 'utf8')).replace(script, script.replace('index-', 'index-2')));
      await rm(join(dist, 'assets', script));
    });
    await p.reload();
    await p.waitForFunction(() => 'api' in window);
    const opened = await open(p);
    assert.equal(opened.build, s.manifest.build, 'the old version still opens');
    assert.equal(await p.evaluate(() => (window as unknown as Api).api.version), 'VERSION');
    await check(p);
    assert.ok(opened.update > 1.4e6 && opened.update < s.total / 2, `${opened.update} of ${s.total} bytes`);
    await Promise.all([p.waitForNavigation(), p.evaluate(() => { void (window as unknown as Api).api.assets.update.apply(); })]);
    await p.waitForFunction(() => 'api' in window);
    assert.equal(await p.evaluate(() => (window as unknown as Api).api.version), 'NEXT');
    const after = await open(p);
    assert.deepEqual([after.build, after.missing, after.update], [next.build, 0, null]);
    assert.equal((await p.evaluate(() => (window as unknown as Api).api.sum('city/tiles/7.bin')))[1], changed);
    assert.equal(await install(p), 'ok');
    const kept = await p.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle('packs'); const out = []; for await (const k of (d as any).keys()) if (k.endsWith('.ok')) out.push(k.split('.')[0]); return out; });
    assert.deepEqual(kept.filter((id) => !next.shards.some((x) => x.id === id)), [], 'old packs were deleted');
    await s.close();
  });

  test('an installed game opens the new version at once, and only the changed files follow', async (t) => {
    if (!browser) return t.skip('Chrome is not installed');
    const s = await site('open'), p = await s.visit();
    await open(p); assert.equal(await install(p), 'ok');
    let changed = ''; const next = await s.publish(async (built) => { changed = await put(built, 'city/tiles/7.bin', noise(77, 1.5e6)); });
    await p.reload(); await p.waitForFunction(() => 'api' in window);
    assert.equal((await open(p)).build, s.manifest.build, 'without a word it stays with the old one for ever');
    const before = s.state.packBytes;
    await Promise.all([p.waitForNavigation(), p.evaluate(() => { void (window as unknown as Api).api.assets.update.open(); })]);
    await p.waitForFunction(() => 'api' in window);
    const after = await open(p);
    assert.deepEqual([after.build, after.update], [next.build, null]);
    assert.ok(after.missing > 1.4e6 && after.missing < s.total / 2, `${after.missing} of ${s.total} bytes are still to come`);
    assert.equal(await install(p), 'ok');
    assert.ok(s.state.packBytes - before < s.total / 2, 'what had not changed was not fetched again');
    await offlineReload(s, p, [...sums.keys()].filter((k) => !k.includes('big') && k !== 'city/tiles/7.bin'));
    assert.equal((await p.evaluate(() => (window as unknown as Api).api.sum('city/tiles/7.bin')))[1], changed, 'the new wall, also without a connection');
    await s.close();
  });

  test('a new version that arrives too late never reloads the page of somebody who plays', async (t) => {
    if (!browser) return t.skip('Chrome is not installed');
    const s = await site('late'), p = await s.visit();
    await open(p); assert.equal(await install(p), 'ok');
    const next = await s.publish(async (built) => { await put(built, 'city/tiles/7.bin', noise(79, 1.5e6)); });
    await p.reload(); await p.waitForFunction(() => 'api' in window); await open(p);
    await p.evaluate(() => { (window as unknown as { mine: boolean }).mine = true; });
    assert.equal(await p.evaluate(() => (window as unknown as Api).api.assets.update.open(0).then(() => 'opened', (e: { reason: string }) => e.reason)), 'offline');
    // By now everything of the new page has long arrived.
    await new Promise((r) => setTimeout(r, 3000));
    assert.equal(await p.evaluate(() => (window as unknown as { mine?: boolean }).mine), true, 'still the same page');
    await check(p);
    // The game he plays finishes its own download now. That must not bring the old version back for the next start.
    assert.equal(await install(p), 'ok');
    await p.reload(); await p.waitForFunction(() => 'api' in window);
    assert.equal((await open(p)).build, next.build);
    await s.close();
  });

  test('the network fails after the page of a new version and before its files: the old game opens, whole', async (t) => {
    if (!browser) return t.skip('Chrome is not installed');
    const s = await site('halfway'), p = await s.visit();
    await open(p); assert.equal(await install(p), 'ok');
    await s.publish(async (built) => { await put(built, 'city/tiles/7.bin', noise(78, 1.5e6)); });
    await p.reload(); await p.waitForFunction(() => 'api' in window); await open(p);
    await Promise.all([p.waitForNavigation(), p.evaluate(() => { void (window as unknown as Api).api.assets.update.open(); })]);
    await s.stopServer(); await s.context.setOffline(true);
    await p.reload(); await p.waitForFunction(() => 'api' in window);
    await Promise.all([p.waitForNavigation(), open(p).catch(() => {})]);
    await p.waitForFunction(() => 'api' in window);
    const opened = await open(p);
    assert.deepEqual([opened.build, opened.missing], [s.manifest.build, 0]);
    assert.ok(await p.evaluate(() => (window as unknown as Api).api.solo()) >= 10, 'solo play runs');
    await s.close();
  });

  test('a saved game that never looks for a newer one gets it through the worker of the new release', async (t) => {
    if (!browser) return t.skip('Chrome is not installed');
    // As the releases before 24 December 2026 were: the old worker, and a saved page without the mark.
    const s = await site('stuck', async (dist) => {
      const worker = join(dist, 'sw.js'), now = await readFile(worker, 'utf8'), then = now.replace(/    if \(hit && request\.mode[\s\S]*?\n    }\n/, '');
      assert.notEqual(then, now); await writeFile(worker, then);
    });
    const p = await s.visit();
    await open(p); assert.equal(await install(p), 'ok');
    assert.ok(await p.evaluate(async (b) => (await caches.open('kom-shell-' + b)).delete('/opens-newer'), s.manifest.build));
    const next = await s.publish(async (built, dist) => {
      await put(built, 'city/tiles/7.bin', noise(80, 1.5e6));
      const html = await readFile(join(dist, 'index.html'), 'utf8'), name = html.match(/assets\/index-[^"]+\.js/)![0];
      await writeFile(join(dist, 'assets/index-newer.js'), await readFile(join(dist, name)));
      await writeFile(join(dist, 'index.html'), html.replace(name, 'assets/index-newer.js'));
    });
    const script = (q: Page) => q.evaluate(() => document.querySelector<HTMLScriptElement>('script[src]')!.src.split('/').pop());
    // The first visit is still the old worker's. Whoever plays on it is left alone.
    const playing = await s.visit();
    assert.equal((await open(playing)).build, s.manifest.build);
    await playing.evaluate(() => { (window as any).stays = true; });
    // Chrome asks for a newer worker a moment after a page has opened, when the worker has nothing else to do.
    let q = await s.visit();
    for (let i = 0; i < 6 && await script(q) !== 'index-newer.js'; i++) { await q.close(); await new Promise((r) => setTimeout(r, 3000)); q = await s.visit(); }
    assert.equal(await script(q), 'index-newer.js', 'the new page');
    const opened = await open(q);
    assert.deepEqual([opened.build, opened.update], [next.build, null], 'and with its own files');
    assert.ok(opened.missing > 1.4e6 && opened.missing < s.total / 2);
    assert.ok(await playing.evaluate(() => (window as any).stays), 'nobody was reloaded');
    // The line goes dead before those files came.
    await playing.close(); s.state.dead = true;
    await q.reload(); await q.waitForFunction(() => 'api' in window);
    const old = await open(q);
    assert.deepEqual([old.build, old.missing], [s.manifest.build, 0], 'the old game, whole');
    s.state.dead = false;
    await q.reload(); await q.waitForFunction(() => 'api' in window);
    assert.equal((await open(q)).build, next.build);
    assert.equal(await install(q), 'ok');
    // From now on the saved copy opens, without asking the network first.
    s.state.dead = true;
    await q.reload(); await q.waitForFunction(() => 'api' in window);
    const last = await open(q);
    assert.deepEqual([last.build, last.missing, await script(q)], [next.build, 0, 'index-newer.js']);
    await s.close();
  });
  test('a full disk is reported, and freeing space lets the install finish', async (t) => {
    if (!browser) return t.skip('Chrome is not installed');
    const s = await site('full'), p = await s.visit(), devtools = await s.context.newCDPSession(p);
    await open(p);
    await devtools.send('Storage.overrideQuotaForOrigin', { origin: s.origin, quotaSize: 20e6 });
    assert.equal(await install(p), 'disk-full:true');
    await devtools.send('Storage.overrideQuotaForOrigin', { origin: s.origin });
    assert.equal(await install(p), 'ok');
    await check(p);
    await s.close();
  });

  test('without file storage the packs go into cache storage', async (t) => {
    if (!browser) return t.skip('Chrome is not installed');
    const s = await site('cache');
    s.state.cutEvery = 2;
    const p = await s.visit('?store=cache');
    await open(p);
    assert.equal(await install(p), 'ok');
    assert.ok(await p.evaluate(async () => (await (await caches.open('kom-packs')).keys()).length) > 5);
    await offlineReload(s, p);
    await s.close();
  });
});
