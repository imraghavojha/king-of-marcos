// A new player's very first minute: a fresh browser, nothing cached, the real title card. Counts what stutters after Start.
// node tools/perf/cold.mjs --url http://127.0.0.1:8231/ [--missions 01-quiet-hours,16-quad] [--tier high] [--seconds 20] [--query plain=rim]
// Exit code 1 if a frame after Start took longer than --most ms (100), or a shader was made then.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { arguments_, takeTurn } from '../bench/page.mjs';
const args = arguments_(), seconds = Number(args.seconds ?? 20), most = Number(args.most ?? 100), leave = await takeTurn('timing'), all = [];
/** Before the page: every shader and pipeline that is asked for, and the time between pictures. */
function watch() {
  const made = window.madeAt = [], gaps = window.gaps = [], gpu = window.GPUDevice?.prototype;
  for (const n of ['createShaderModule', 'createRenderPipeline', 'createRenderPipelineAsync', 'createComputePipeline', 'createComputePipelineAsync']) { const was = gpu?.[n]; if (was) gpu[n] = function (d) { made.push([performance.now(), n, d?.label ?? '']); return was.call(this, d); }; }
  let last = performance.now(); const beat = (t) => { gaps.push([last, t - last]); last = t; requestAnimationFrame(beat); }; requestAnimationFrame(beat);
  // When the chip has really finished what it was sent, asked four times a second.
  window.lags = []; const ask = async () => { const d = window.__game?.ctx.renderer.backend.device; if (d) { const t = performance.now(); await d.queue.onSubmittedWorkDone(); window.lags.push([t, performance.now() - t]); } setTimeout(ask, 250); }; ask();
}
try {
  for (const mission of (args.missions ?? '01-quiet-hours').split(',')) {
    const profile = mkdtempSync(join(tmpdir(), 'kom-cold-'));
    const context = await chromium.launchPersistentContext(profile, { channel: 'chrome', headless: true, viewport: { width: 1728, height: 1080 }, deviceScaleFactor: 2, args: ['--mute-audio', '--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist'] });
    try {
      const page = await context.newPage(), errors = new Set(); page.on('pageerror', (e) => errors.add(String(e).slice(0, 200))); await page.addInitScript(watch);
      const t0 = Date.now(); await page.goto(`${args.url}?mission=${mission}&tier=${args.tier ?? 'high'}${args.query ? `&${args.query}` : ''}`);
      const button = page.getByRole('button', { name: 'Start', exact: true }); let open = false; for (let i = 0; !open && Date.now() - t0 < 400_000; i++) {
        await page.waitForTimeout(250); open = await button.isVisible();
        if (i % 40 === 39) console.log('  ', Math.round((Date.now() - t0) / 1000), 's', JSON.stringify(await page.evaluate(() => ({ bar: document.querySelector('.bar')?.style.width, made: window.madeAt.length, waitsFor: window.__game?.modules.filter((m) => !(typeof m.settled === 'function' ? m.settled(window.__game.ctx) : m.settled ?? true)).map((m) => m.name), chip: Math.round(window.__render?.gpu.lag ?? -1), building: window.__render?.forge?.pending }))));
      }
      if (!open) throw Error(`No Start in ${mission} after 400 s`);
      const start = (Date.now() - t0) / 1000, clicked = await page.evaluate(() => performance.now()); await button.click(); await page.waitForTimeout(seconds * 1000);
      const r = await page.evaluate(([from]) => ({ gaps: window.gaps.filter(([t]) => t >= from), before: window.gaps.filter(([t, g]) => t < from && g > 400).length, late: window.madeAt.filter(([t]) => t >= from), made: window.madeAt.length, lags: window.lags.filter(([t, l]) => t + l >= from).map(([t, l]) => [Math.round(t - from), Math.round(l)]) }), [clicked]);
      const long = r.gaps.filter(([, g]) => g > 50).sort((a, b) => b[1] - a[1]), row = { mission, start, frames: r.gaps.length, worst: Math.round(long[0]?.[1] ?? 0), over50: long.length, over500: long.filter(([, g]) => g > 500).length, lost: Math.round(long.reduce((n, [, g]) => n + g, 0)), late: r.late.length, made: r.made, waits: r.lags.filter(([, l]) => l > 200).slice(0, 8), errors: [...errors] };
      all.push(row); console.log(JSON.stringify(row)); console.log('  longest', long.slice(0, 8).map(([t, g]) => `${Math.round(g)} ms at ${((t - clicked) / 1000).toFixed(1)} s`).join(', '), '\n  late', r.late.slice(0, 8).map(([t, n, l]) => `${n} ${l} at ${((t - clicked) / 1000).toFixed(1)}`).join('; '));
    } finally { await context.close(); rmSync(profile, { recursive: true, force: true }); }
  }
} finally { await leave(); }
if (args.out) writeFileSync(args.out, JSON.stringify(all));
process.exit(all.some((r) => r.worst > most || r.late || r.errors.length) ? 1 : 0);
