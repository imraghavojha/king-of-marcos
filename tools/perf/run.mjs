import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import { resolve } from 'node:path';
import { preview } from 'vite';
import { chromium } from 'playwright';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { arguments_, takeTurn } from '../bench/page.mjs';
import { install, measure } from './page.mjs';

const args = arguments_(), dist = resolve(args.dist ?? 'refs/perf/dist'), out = args.out ?? 'refs/perf/current';
const sizes = { low: [1280, 800], medium: [1600, 1000], high: [1920, 1200] };
const frames = Number(args.frames ?? 120), warm = Number(args.warm ?? 50);
const ids = CAMPAIGN.filter(id => !args.missions || args.missions.split(',').map(Number).includes(Number(id.slice(0, 2))));
const tiers = (args.tiers ?? 'low,medium,high').split(',');
if (!ids.length || !tiers.every(t => sizes[t]) || !Number.isInteger(frames) || frames < 2 || frames > 600 || !(warm > 0 && Number.isInteger(warm))) throw Error('Check missions, tiers, frames (2-600) and warm');
const build = JSON.parse(await readFile(dist + '/packs/manifest.json')).build;
await mkdir(out, { recursive: true });

async function heaps(browserCDP, main) {
  const { targetInfos } = await browserCDP.send('Target.getTargets');
  const workers = [];
  for (const target of targetInfos.filter(t => t.type === 'worker')) {
    const { sessionId } = await browserCDP.send('Target.attachToTarget', { targetId: target.targetId });
    try {
      const result = new Promise((resolve, reject) => {
        const stop = () => browserCDP.off('Target.receivedMessageFromTarget', read);
        const timer = setTimeout(() => { stop(); reject(Error('Worker memory timeout')); }, 3000);
        function read(e) {
          if (e.sessionId !== sessionId) return;
          const msg = JSON.parse(e.message);
          if (msg.id !== 1) return;
          clearTimeout(timer); stop(); resolve(msg.result);
        }
        browserCDP.on('Target.receivedMessageFromTarget', read);
      });
      await browserCDP.send('Target.sendMessageToTarget', { sessionId, message: JSON.stringify({ id: 1, method: 'Runtime.getHeapUsage' }) });
      workers.push({ url: target.url.split('/').pop(), ...await result });
    } finally { await browserCDP.send('Target.detachFromTarget', { sessionId }); }
  }
  return { workers, main: await main.send('Runtime.getHeapUsage') };
}

async function run(page, cdp, browserCDP, url, tier, id, data) {
  const errors = new Set(), trace = [];
  page.on('pageerror', e => errors.add(e.message));
  page.on('console', msg => { if (msg.type() === 'error' || /not in this tier|Missing asset|Playing without|install incomplete/.test(msg.text())) errors.add(msg.text().slice(0, 300)); });
  page.on('request', req => { if (req.url().endsWith('.pack')) errors.add('Unexpected pack request during installed load ' + new URL(req.url()).pathname); });
  await page.addInitScript(install);
  const [width, height] = sizes[tier];
  const quality = args.drs ? '' : '&res=' + width + 'x' + height + '&drs=0';
  await page.goto(url + '?play&mission=' + id + '&tier=' + tier + quality);
  await page.waitForFunction(() => window.loadMs, null, { timeout: 45000 }).catch(e => { throw Error([...errors].join(' ') || e.message); });
  await page.waitForTimeout(100);
  cdp.on('Tracing.dataCollected', ({ value }) => {
    for (const e of value) if (e.name === 'MinorGC' || e.name === 'MajorGC' || /^(start|crowd|effects)-(start|end)$/.test(e.name)) trace.push(e);
  });
  await cdp.send('Tracing.start', { categories: 'devtools.timeline,blink.user_timing', transferMode: 'ReportEvents' });
  const rows = [];
  if (args.profile) {
    await cdp.send('Profiler.enable');
    await cdp.send('Profiler.setSamplingInterval', { interval: 250 });
  }
  try {
    for (const [name, clip] of Object.entries(data.clips)) {
      if (args.profile) await cdp.send('Profiler.start');
      const row = await page.evaluate(measure, { name, source: JSON.stringify(clip.slice(0, Math.ceil(frames / 2))), frames, warm, profile: !!args.profile });
      if (args.profile) {
        const { profile } = await cdp.send('Profiler.stop');
        await writeFile(out + '/' + id + '-' + tier + '-' + name + '.cpuprofile', JSON.stringify(profile));
      }
      row.memory = await heaps(browserCDP, cdp);
      rows.push(row);
      if (!args.noShots) await page.screenshot({ path: out + '/' + id + '-' + tier + '-' + name + '.png', timeout: 15000 });
    }
  } finally {
    const complete = new Promise(done => cdp.once('Tracing.tracingComplete', done));
    await cdp.send('Tracing.end');
    await complete;
  }
  for (const row of rows) {
    const a = trace.find(e => e.name === row.name + '-start'), b = trace.find(e => e.name === row.name + '-end');
    if (args.profile && a && b) row.sampleWindow = [a.ts,b.ts];
    row.gc = a && b ? trace.filter(e => e.pid === a.pid && e.tid === a.tid && e.ts >= a.ts && e.ts < b.ts && e.name.endsWith('GC')).map(e => ({ name: e.name, ms: e.dur / 1000 })) : null;
  }
  return { id, tier, done: data.done, last: data.last, ticks: data.ticks.length, seed: data.seed, players: data.players, errors: [...errors], rows };
}

const server = await preview({ logLevel: 'error', build: { outDir: dist }, preview: { host: '127.0.0.1', port: 0, strictPort: false } });
const url = server.resolvedUrls.local[0];
let browser, leave, deadline, failed = false;
try {
  for (const tier of tiers) {
    let installed = false;
    for (const id of ids) {
      const file = out + '/' + id + '-' + tier + '.json';
      if (args.resume && await access(file).then(() => true, () => false)) {
        const previous = JSON.parse(await readFile(file));
        const complete = previous.rows.length === 3 && previous.rows.every(row =>
          row.build === build && row.frames === frames && (!args.profile || row.sampleWindow));
        if (!previous.errors.length && complete) continue;
      }
      const data = JSON.parse(await readFile((args.clips ?? 'refs/perf/clips') + '/' + id + '.json'));
      if (!leave || Date.now() >= deadline) {
        await leave?.();
        leave = undefined;
        leave = await takeTurn('timing', Number(args.waitSeconds ?? 3600) * 1000);
        // Chrome can evict the origin while all game tabs are closed in the queue.
        installed = false;
        deadline = Date.now() + Number(args.batchSeconds ?? 30) * 1000;
      }
      if (!browser) browser = await chromium.launch({ channel: 'chrome', args: [
        '--mute-audio', '--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--enable-webgpu-developer-features', '--enable-precise-memory-info',
        ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
        ...(args.paced ? [] : ['--disable-gpu-vsync', '--disable-frame-rate-limit']),
      ] });
      const [width, height] = sizes[tier];
      let context = browser.contexts()[0] ?? await browser.newContext();
      for (let attempt = 0; !installed; attempt++) {
        const p = await context.newPage();
        try {
          await p.goto(url + '?only=&tier=' + tier);
          await p.waitForFunction(() => window.__game?.ready);
          await p.evaluate(async () => {
            const { assets, renderer } = window.__game.ctx;
            await renderer.setAnimationLoop(null);
            if (assets.mode !== 'installed') throw Error('Browser storage unavailable');
            let last = performance.now(), progress = 'opening', timer;
            const idle = new Promise((_, reject) => {
              timer = setInterval(() => {
                if (performance.now() - last > 25000) reject(Error('Install stalled at ' + progress));
              }, 1000);
            });
            try {
              await Promise.race([assets.ensureAll((done, total) => {
                last = performance.now();
                progress = done + '/' + total;
              }), idle]);
            } finally { clearInterval(timer); }
            if (await assets.missing()) throw Error('Incomplete install');
          });
          installed = true;
        } catch (error) {
          if (attempt >= 2) throw error;
          if (error.message.includes('install the game: storage')) {
            // A long wait with no tabs can invalidate the temporary profile.
            await context.close();
            context = await browser.newContext();
          } else if (!error.message.includes('Install stalled')) throw error;
          console.warn(error.message, 'Resuming the install in a new tab');
        } finally { await p.close(); }
      }
      const page = await context.newPage(), cdp = await context.newCDPSession(page), root = await browser.newBrowserCDPSession();
      await page.setViewportSize({ width, height });
      try {
        console.log(new Date().toISOString(), id, tier);
        const report = await run(page, cdp, root, url, tier, id, data);
        report.chrome = browser.version();
        await writeFile(file, JSON.stringify(report));
        if (report.errors.length) { failed = true; console.error(report.errors.slice(0, 3)); }
      } catch (e) { failed = true; installed = false; console.error(id, tier, e.message.slice(0, 1200)); }
      finally { await root.detach(); await page.close(); }
    }
  }
} finally { await browser?.close(); await leave?.(); await server.close(); }
if (failed) process.exitCode = 1;
