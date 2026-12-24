// Which renderer should Medium get: the lean one with a larger picture, or the full one on Medium? The same frozen moments of the same fight at the size of a
// 13-inch MacBook Air (1280 by 800, two pixels a point), on this Mac. An Air's chip has about a quarter of the cores of an M1 Max: multiply by three to four.
// node tools/lean/medium.mjs --url http://127.0.0.1:8143/ --lean http://127.0.0.1:8145/ --pilot refs/perf/pass10/pilot.js --out refs/perf/pass10/medium [--acts truck,drive] [--at 10,20]
import { execFileSync } from 'node:child_process'; import { mkdirSync, readFileSync } from 'node:fs'; import { chromium } from 'playwright'; import { arguments_, takeTurn } from '../bench/page.mjs';
const args = arguments_(), out = args.out, at = String(args.at ?? '10,20').split(',').map(Number), sizes = { '1600x1000': 1.6e6, '2048x1280': 2048 * 1280, '2560x1600': 2560 * 1600 }; mkdirSync(out, { recursive: true });
const leave = await takeTurn('timing'); const cores = () => execFileSync('/usr/sbin/sysctl', ['-n', 'kern.sched_recommended_cores'], { encoding: 'utf8' }).trim(); console.log('cores at the start', cores(), '(1023 is all of them)'); let browser; const mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1] ?? 0;
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist', '--mute-audio'] });
  for (const act of String(args.acts ?? 'truck,drive').split(',')) for (const kind of ['lean', 'medium']) {
    const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, serviceWorkers: 'block' })).newPage(), seen = new Set(); page.on('pageerror', (e) => { const s = String(e).slice(0, 200); if (!seen.has(s)) { seen.add(s); console.log('!!', s); } });
    try {
      await page.goto(`${kind === 'lean' ? args.lean ?? args.url : args.url}?play&loose&lab&go&mission=01-quiet-hours&seed=1&act=${act}${kind === 'lean' ? '&lean&share=1&pixels=4096000' : '&tier=medium&drs=0'}`); await page.waitForFunction(() => window.__game?.ready && window.__lab && window.__game.ctx.snapshot && (window.__lean || window.__render), null, { timeout: 100_000 }); await page.waitForTimeout(2500);
      await page.addScriptTag({ content: readFileSync(args.pilot, 'utf8') }); await page.evaluate(() => { window.hand = window.__pilot.start('good'); __lab.speed = 1; window.__first = __game.ctx.snapshot.tick; const c = __game.ctx, d = c.draw; window.__cpu = []; c.draw = () => { const t = performance.now(); d(); __cpu.push(performance.now() - t); }; });
      for (const s of at) {
        await page.waitForFunction((t) => __game.ctx.snapshot.tick >= __first + t, s * 30, { timeout: 60_000 }); await page.evaluate(() => { __lab.speed = 0; }); await page.waitForTimeout(700); const state = await page.evaluate(() => hand.state());
        const line = (name, r) => console.log(`${act} ${s} s, ${state.men} men, at ${state.at} | ${name.padEnd(16)} chip ${r.chip.toFixed(2)} ms, draw ${r.cpu.toFixed(1)} ms, picture ${r.size}`);
        if (kind === 'lean') for (const [name, pixels] of Object.entries(sizes)) {
          const r = await page.evaluate(async (pixels) => { const l = __lean.lean; l.knobs.pixels = pixels; __lean.resize(innerWidth, innerHeight); await new Promise((f) => setTimeout(f, 500)); for (const v of l.clock.times.values()) v.length = 0; __cpu.length = 0; await new Promise((f) => setTimeout(f, 1500)); const sum = [...l.clock.times.values()].filter((v) => v.length).map((v) => v.reduce((a, b) => a + b, 0) / v.length).reduce((a, b) => a + b, 0); return { chip: sum, cpu: [...__cpu], size: `${l.width}x${l.height}` }; }, pixels); line(`lean ${name}`, { ...r, cpu: mid(r.cpu) }); await page.screenshot({ path: `${out}/${act}-${s}-lean-${name}.png` });
        } else {
          const r = await page.evaluate(async () => { const g = __render.gpu; g.timings.clear(); __cpu.length = 0; g.profiling = true; await new Promise((f) => setTimeout(f, 2000)); g.profiling = false; await new Promise((f) => setTimeout(f, 200)); const q = document.querySelector('canvas'); return { chip: [...g.timings.get('frame') ?? []], cpu: [...__cpu], size: `${q.width}x${q.height}` }; }); line('full, Medium', { chip: mid(r.chip), cpu: mid(r.cpu), size: r.size }); await page.screenshot({ path: `${out}/${act}-${s}-full.png` });
        }
        await page.evaluate(() => { __lab.speed = 1; });
      }
    } catch (e) { console.log('FAILED', act, kind, String(e).slice(0, 300)); } finally { await page.context().close(); }
  }
} finally { await browser?.close(); console.log('cores at the end', cores()); await leave(); }
