// How large High really draws in a stretch of a recorded game, alone on the graphics chip, and what costs the most there.
// node tools/perf/scale.mjs --url http://127.0.0.1:8149/ --report film-01-quiet-hours-20261224-215459 --from 17100 --to 18450 [--still 17896 --scales 1,0.8,0.65] --out refs/perf/scale
// The recording is read from reports/, so a plain file server with a build is enough. The stills are taken in motion: the game runs up to them and is stopped.
import { execFileSync } from 'node:child_process'; import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'; import { chromium } from 'playwright'; import { takeTurn } from '../bench/page.mjs';
const args = {}; for (let i = 2; i < process.argv.length; i += 2) args[process.argv[i].slice(2)] = process.argv[i + 1];
const from = Number(args.from), to = Number(args.to), LEAD = 300, cores = () => execFileSync('/usr/sbin/sysctl', ['-n', 'kern.sched_recommended_cores'], { encoding: 'utf8' }).trim(); mkdirSync(args.out, { recursive: true });
const leave = await takeTurn('timing'), before = cores(); let browser;
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
  /** Opens the recording shortly before a step and runs to it in real time. */
  const open = async (tick, more = '') => {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } }); page.on('pageerror', (e) => console.log('!', String(e).slice(0, 200)));
    await page.route('**/lab/reports/**', (r) => { const m = /reports\/([\w-]+)\/([\w.]+)$/.exec(new URL(r.request().url()).pathname); try { return r.fulfill({ body: readFileSync(`reports/${m[1]}/${m[2]}`), contentType: 'application/json' }); } catch { return r.fulfill({ status: 404, body: '' }); } });
    await page.goto(`${args.url}?lab&play&film&loose&mission=${args.report.replace(/^film-|-\d{8}-\d{6}$/g, '')}&report=${args.report}&tier=high&from=${Math.max(0, tick - LEAD) / 30}${more}`);
    await page.waitForFunction(() => window.__game?.ready && window.__render, null, { timeout: 240_000 }); await page.waitForTimeout(2500); await run(page, tick); return page;
  };
  const run = async (page, tick) => { await page.evaluate((t) => { __lab.until = t; __lab.speed = 1; }, tick); await page.waitForFunction((t) => __lab.tick >= t, tick, { timeout: 120_000, polling: 50 }); };
  for (const profiling of [false, true]) {
    // First as a player has it. Then once more with a clock on every pass, which costs a little itself.
    const page = await open(from); await page.evaluate((on) => { __lab.film.length = 0; __render.gpu.profiling = on; __render.gpu.timings.clear(); window.__sums = []; if (on) setInterval(() => { const g = __render.gpu, n = g.timings.get('frame')?.length; if (n) window.__sums.push([__lab.tick, Object.fromEntries([...g.timings].map(([k, l]) => [k, l.reduce((a, b) => a + b, 0) / n]))]); g.timings.clear(); }, 1000); }, profiling);
    await run(page, to); const { rows, sums } = await page.evaluate(() => ({ rows: __lab.film.map((r) => [r[0], r[1], r[2], r[3], r[12], r[13]]), sums: __sums })), list = rows.slice(1), order = (k) => list.map((r) => r[k]).sort((a, b) => a - b), at = (l, q) => l[Math.floor((l.length - 1) * q)], gaps = order(2), scale = order(4), chip = order(5);
    writeFileSync(`${args.out}/${profiling ? 'passes' : 'play'}.json`, JSON.stringify({ before, rows, sums }));
    console.log(`${profiling ? 'with a clock on every pass' : 'as played'}: ${(list.length / (list.at(-1)[0] - list[0][0]) * 1000).toFixed(1)} fps, 95% within ${at(gaps, 0.95).toFixed(1)} ms; scale ${at(scale, 0).toFixed(2)} to ${at(scale, 1).toFixed(2)}, median ${at(scale, 0.5).toFixed(2)}, below 0.8 for ${(scale.filter((x) => x < 0.8).length / scale.length * 100).toFixed(0)}% of the pictures; chip median ${at(chip, 0.5).toFixed(1)}, 95% ${at(chip, 0.95).toFixed(1)} ms`);
    if (profiling) { const total = new Map(); for (const [, s] of sums) for (const [k, v] of Object.entries(s)) total.set(k, (total.get(k) ?? 0) + v / sums.length); console.log('passes:', [...total].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', ')); }
    await page.close();
  }
  if (args.still) for (const s of (args.scales ?? '1,0.8,0.65').split(',')) {
    // Once the game stands still the picture settles and shows nothing of the fault, so it is taken from the canvas while everything moves.
    const page = await open(Number(args.still) - 90, `&drs=0&scale=${s}`), shot = await page.evaluate((still) => new Promise((done) => {
      const lab = __lab; lab.until = Infinity; lab.speed = 1; let tick = 0, asked = false;
      (function look() { if (!asked && lab.tick >= still) { asked = true; tick = lab.tick; const canvas = __game.ctx.renderer.domElement, drawn = lab.drawn.bind(lab); lab.drawn = (...a) => { lab.drawn = drawn; canvas.toBlob(async (b) => { const bytes = new Uint8Array(await b.arrayBuffer()); let t = ''; for (let i = 0; i < bytes.length; i += 8192) t += String.fromCharCode(...bytes.subarray(i, i + 8192)); lab.speed = 0; done({ tick, scale: __render.scale, png: btoa(t) }); }, 'image/png'); drawn(...a); }; return; } requestAnimationFrame(look); })();
    }), Number(args.still)); writeFileSync(`${args.out}/still-${s}.png`, Buffer.from(shot.png, 'base64')); console.log(`still at ${s}: step ${shot.tick}, drawn at ${shot.scale}`); await page.close();
  }
} finally { console.log(`cores ${before} before, ${cores()} after`); await browser?.close(); await leave(); }
