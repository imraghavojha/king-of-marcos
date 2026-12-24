// What the first seconds of a mission after its title card spend the processor on, on the lean renderer: a profile, and which pictures were long. Runs on the laptop itself.
// node opening.mjs --url http://127.0.0.1:8112/ --missions 10-epiphany,09-top-down --out out/opening [--seconds 10] [--pilot pilot.js: somebody plays]
// Then on the Mac: node opening.mjs --read out/opening/10-epiphany.json --maps <folder with the built scripts and maps> [--over 60] [--worst 6]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'; import { SourceMap } from 'node:module';
const args = {}; for (let i = 2; i < process.argv.length; i += 2) args[process.argv[i].slice(2)] = process.argv[i + 1];
if (args.read) {
  const { profile: p, mark, frames } = JSON.parse(readFileSync(args.read)), over = Number(args.over ?? 60), maps = new Map(), up = new Map(), nodes = new Map(p.nodes.map((n) => [n.id, n])); for (const n of p.nodes) for (const c of n.children ?? []) up.set(c, n.id);
  const name = new Map(p.nodes.map((n) => { const c = n.callFrame, f = c.url.split('/').pop(), m = `${args.maps}/${f}.map`; if (!f || !existsSync(m)) return [n.id, c.functionName || '(?)']; if (!maps.has(f)) maps.set(f, new SourceMap(JSON.parse(readFileSync(m, 'utf8')))); const o = maps.get(f).findEntry(c.lineNumber, c.columnNumber); return [n.id, `${o.name ?? c.functionName ?? ''} ${o.originalSource?.split('/').slice(-2).join('/') ?? f}:${(o.originalLine ?? 0) + 1}`]; }));
  let t = 0; const at = p.samples.map((_, i) => (t += p.timeDeltas[i] / 1000)), zero = at[p.samples.findIndex((id) => nodes.get(id).callFrame.functionName === '__openingMark')] - mark;
  const spans = frames.filter(([, gap]) => gap > over).map(([end, gap]) => [end - gap, end]), sums = [new Map(), new Map()]; let all = 0;
  p.samples.forEach((id, i) => { const now = at[i] - zero; if (!spans.some(([a, b]) => now >= a && now < b)) return; const dt = p.timeDeltas[i] / 1000; all += dt; sums[0].set(name.get(id), (sums[0].get(name.get(id)) ?? 0) + dt); const seen = new Set(); for (let q = id; q; q = up.get(q)) { const n = name.get(q); if (seen.has(n)) continue; seen.add(n); sums[1].set(n, (sums[1].get(n) ?? 0) + dt); } });
  console.log(`${spans.length} of ${frames.length} pictures over ${over} ms:`, spans.map(([a, b]) => `${((a - frames[0][0]) / 1000).toFixed(1)}s ${(b - a).toFixed(0)}`).join(', ')); ['own', 'with what it calls'].forEach((title, k) => { console.log(`--- ${title}, ms of ${all.toFixed(0)}`); for (const [n, ms] of [...sums[k]].sort((a, b) => b[1] - a[1]).slice(0, k ? 44 : 22)) console.log(`${ms.toFixed(0).padStart(6)}  ${n}`); });
  // The longest ones by themselves: the way down to where most of the time went.
  for (const [a, b] of spans.filter(([a]) => a > mark).sort((x, y) => y[1] - y[0] - x[1] + x[0]).slice(0, Number(args.worst ?? 6))) {
    const own = new Map(); p.samples.forEach((id, i) => { const now = at[i] - zero; if (now < a || now >= b) return; const path = []; for (let q = id; q && path.length < 40; q = up.get(q)) path.push(name.get(q)); const k = path.filter((n) => !/^\(root|three\.core|^\s*\w* ?\(/.test(n)).slice(0, 5).join(' < '); own.set(k, (own.get(k) ?? 0) + p.timeDeltas[i] / 1000); });
    console.log(`--- ${((a - mark) / 1000).toFixed(1)} s, ${(b - a).toFixed(0)} ms`); for (const [k, ms] of [...own].sort((x, y) => y[1] - x[1]).slice(0, 6)) console.log(`${ms.toFixed(0).padStart(6)}  ${k}`);
  }
} else {
  mkdirSync(args.out, { recursive: true }); const { chromium } = await import('playwright-core').catch(() => import('playwright')), linux = process.platform === 'linux';
  const browser = await chromium.launch({ ...(linux ? { executablePath: '/usr/bin/google-chrome' } : { channel: 'chrome' }), headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', ...(linux ? ['--use-gl=angle', '--use-angle=gl-egl'] : ['--use-angle=metal'])] });
  for (const mission of args.missions.split(',')) {
    const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block' })).newPage();
    try {
      await page.goto(`${args.url}?lean&loose&lab&go&mission=${mission}&seed=1`); await page.waitForFunction(() => window.__game?.ready && window.__lean, null, { timeout: 90_000, polling: 100 }); const start = page.locator('.pick', { hasText: 'Start' }).first(); await start.waitFor({ timeout: 200_000 }); if (args.pilot) await page.addScriptTag({ content: readFileSync(args.pilot, 'utf8') });
      const cdp = await page.context().newCDPSession(page); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 }); await cdp.send('Profiler.start');
      const mark = await page.evaluate(() => { __lean.rows.length = 0; const t = performance.now(); (function __openingMark() { while (performance.now() < t + 6); })(); __lab.speed = 1; return t; }); await start.click(); if (args.pilot) await page.evaluate(() => { window.hand = window.__pilot.start('good'); });
      await page.waitForTimeout(Number(args.seconds ?? 10) * 1000); const { profile } = await cdp.send('Profiler.stop'), frames = await page.evaluate(() => __lean.rows.map((r) => [r[0], r[1]]));
      writeFileSync(`${args.out}/${mission}.json`, JSON.stringify({ profile, mark, frames })); console.log(mission, frames.length, 'pictures', Math.max(...frames.map((f) => f[1])), 'ms at most');
    } catch (e) { console.log('FAILED', mission, String(e).slice(0, 200)); } finally { await page.context().close(); }
  }
  await browser.close();
}
