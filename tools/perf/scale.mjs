// How large High really draws in an act, alone on the graphics chip, and what costs the most there. The test pilot plays, because a recording shows something else on every build.
// node tools/perf/scale.mjs --url http://127.0.0.1:8149/ --mission 01-quiet-hours --act drive --pilot refs/perf/pass10/pilot.js --out refs/perf/scale [--seconds 45]
import { execFileSync } from 'node:child_process'; import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'; import { chromium } from 'playwright'; import { takeTurn } from '../bench/page.mjs';
const args = {}; for (let i = 2; i < process.argv.length; i += 2) args[process.argv[i].slice(2)] = process.argv[i + 1];
args.mission ??= '01-quiet-hours'; args.act ??= 'drive'; args.pilot ??= 'refs/perf/pass10/pilot.js';
const cores = () => execFileSync('/usr/sbin/sysctl', ['-n', 'kern.sched_recommended_cores'], { encoding: 'utf8' }).trim(), SPAN = Number(args.seconds ?? 45); mkdirSync(args.out, { recursive: true });
const leave = await takeTurn('timing'), before = cores(); let browser;
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
  for (const profiling of [false, true]) {
    // First as a player has it. Then once more with a clock on every pass, which costs a little itself.
    const page = await (await browser.newContext({ viewport: { width: 1920, height: 1080 } })).newPage(); page.on('pageerror', (e) => console.log('!', String(e).slice(0, 200)));
    await page.goto(`${args.url}?lab&go&loose&tier=high&seed=1&mission=${args.mission}&act=${args.act}`); await page.waitForFunction(() => window.__game?.ready && window.__render, null, { timeout: 240_000 }); const start = page.locator('.pick', { hasText: 'Start' }).first(); await start.waitFor({ timeout: 240_000 });
    await page.addScriptTag({ content: readFileSync(args.pilot, 'utf8') }); await start.click(); await page.evaluate((on) => {
      window.hand = __pilot.start('good'); __lab.speed = 1; const g = __render.gpu, rows = window.__rows = [], from = __game.ctx.camera.position.clone(); g.profiling = on; g.timings.clear(); window.__sums = []; let last = performance.now();
      (function look() { const now = performance.now(); rows.push([now, now - last, __render.scale, g.total, __game.ctx.camera.position.distanceTo(from)]); last = now; requestAnimationFrame(look); })();
      if (on) setInterval(() => { const n = g.timings.get('frame')?.length; if (n) window.__sums.push(Object.fromEntries([...g.timings].map(([k, l]) => [k, l.reduce((a, b) => a + b, 0) / n]))); g.timings.clear(); }, 1000);
    }, profiling);
    await page.waitForTimeout(SPAN * 1000 + 3000); const { rows, sums } = await page.evaluate(() => ({ rows: __rows, sums: __sums })), list = rows.filter((r) => r[0] > rows[0][0] + 3000), order = (k) => list.map((r) => r[k]).sort((a, b) => a - b), at = (l, q) => l[Math.floor((l.length - 1) * q)], gaps = order(1), scale = order(2), chip = order(3);
    writeFileSync(`${args.out}/${profiling ? 'passes' : 'play'}.json`, JSON.stringify({ before, rows, sums })); await page.screenshot({ path: `${args.out}/${profiling ? 'passes' : 'play'}.png` });
    console.log(`${profiling ? 'with a clock on every pass' : 'as played'}: ${(list.length / (list.at(-1)[0] - list[0][0]) * 1000).toFixed(1)} fps, 95% within ${at(gaps, 0.95).toFixed(1)} ms; scale ${at(scale, 0).toFixed(2)} to ${at(scale, 1).toFixed(2)}, median ${at(scale, 0.5).toFixed(2)}, below 0.8 for ${(scale.filter((x) => x < 0.8).length / scale.length * 100).toFixed(0)}% of the pictures; chip median ${at(chip, 0.5).toFixed(1)}, 95% ${at(chip, 0.95).toFixed(1)} ms; went ${list.at(-1)[4].toFixed(0)} m`);
    if (profiling) { const total = new Map(); for (const s of sums) for (const [k, v] of Object.entries(s)) total.set(k, (total.get(k) ?? 0) + v / sums.length); console.log('passes:', [...total].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', ')); }
    await page.context().close();
  }
} finally { console.log(`cores ${before} before, ${cores()} after`); await browser?.close(); await leave(); }
