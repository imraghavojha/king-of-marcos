// The worst half minute of every act of a mission on the lean renderer, played by the pilot, started through the title card. Runs on the laptop itself.
// node worst.mjs --url http://127.0.0.1:8112/ --pilot pilot.js --plan 01-quiet-hours:truck+drive,04-new-year:... --out out/worst [--seconds 42] [--extra '&weather=rain']
// Pictures the pilot held up by thinking are counted without its share, and the share is told. The clock is per picture, also for passes that are only drawn now and then.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
const args = {}; for (let i = 2; i < process.argv.length; i += 2) args[process.argv[i].slice(2)] = process.argv[i + 1];
const { chromium } = await import('playwright-core').catch(() => import('playwright')), linux = process.platform === 'linux', SPAN = 30_000; mkdirSync(args.out, { recursive: true });
const heat = () => { try { return Math.max(...readdirSync('/sys/class/thermal').filter((d) => d.startsWith('thermal_zone')).map((d) => { try { return Number(readFileSync(`/sys/class/thermal/${d}/temp`, 'utf8')) / 1000; } catch { return 0; } })); } catch { return 0; } };
const browser = await chromium.launch({ ...(linux ? { executablePath: '/usr/bin/google-chrome' } : { channel: 'chrome' }), headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', ...(linux ? ['--use-gl=angle', '--use-angle=gl-egl'] : ['--use-angle=metal'])] });
for (const part of args.plan.split(',')) {
  const [mission, acts] = part.split(':'), rows = []; console.log(`\n${mission}`);
  for (const act of acts.split('+')) {
    const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block' })).newPage();
    try {
      await page.goto(`${args.url}?lean&loose&lab&go&mission=${mission}&act=${encodeURIComponent(act)}&seed=1${args.extra ?? ''}`); await page.waitForFunction(() => window.__game?.ready && window.__lean, null, { timeout: 90_000 }); const start = page.locator('.pick', { hasText: 'Start' }).first(); await start.waitFor({ timeout: 200_000 });
      await page.addScriptTag({ content: readFileSync(args.pilot, 'utf8') });
      await page.evaluate(() => { window.__long = []; new PerformanceObserver((l) => window.__long.push(...l.getEntries().map((e) => ({ from: e.startTime, to: e.startTime + e.duration, scripts: e.scripts.filter((x) => x.duration > 15).map((x) => `${x.duration.toFixed(0)} ms ${x.sourceFunctionName || x.invoker} in ${x.sourceURL.split('/').at(-1)}:${x.sourceCharPosition}`) })))).observe({ type: 'long-animation-frame' }); __lean.rows.length = 0; });
      await start.click(); await page.evaluate(() => { window.hand = window.__pilot.start('good'); __lab.speed = 1; window.__men = []; __lean.lean.clock.times.clear(); __lean.rows.length = 0; setInterval(() => window.__men.push(hand.state().men), 1000); }); await page.waitForTimeout(Number(args.seconds ?? 42) * 1000);
      const r = await page.evaluate(() => ({ rows: __lean.rows.map((x) => x.slice(0, 3)), thought: window.__thought, men: Math.max(...__men), goal: hand.state().goal, share: __lean.lean.share, chip: [...__lean.lean.clock.times].map(([k, v]) => [k, v.reduce((a, b) => a + b, 0) / Math.max(1, __lean.rows.length)]).sort((a, b) => b[1] - a[1]).slice(0, 5), notes: __lean.notes ?? [], long: __long }));
      // The first second belongs to the click. A picture that ends at t began `gap` before.
      const zero = r.rows[0][0], list = r.rows.filter(([t]) => t > zero + 1000).map(([t, gap, own]) => { const bot = r.thought.filter(([from]) => from >= t - gap - 5 && from < t).reduce((a, [, ms]) => a + ms, 0); return { t, own, bot, ms: Math.max(1, gap - bot) }; });
      let worst = null; for (let a = 0, b = 0, sum = 0; b < list.length; b++) { sum += list[b].ms; while (sum - list[a].ms >= SPAN) sum -= list[a++].ms; if (sum >= SPAN * 0.98) { const fps = (b - a + 1) / sum * 1000; if (!worst || fps < worst.fps) worst = { fps, a, b }; } }
      if (!worst) worst = { fps: list.length / list.reduce((a, x) => a + x.ms, 0) * 1000, a: 0, b: list.length - 1 };
      const span = list.slice(worst.a, worst.b + 1), sorted = span.map((x) => x.ms).sort((x, y) => y - x), over = (ms) => sorted.filter((x) => x > ms).length, slow = 1000 / (sorted.slice(0, Math.ceil(sorted.length / 100)).reduce((a, x) => a + x, 0) / Math.ceil(sorted.length / 100));
      const row = { act, fps: worst.fps, slow, longest: sorted[0], over50: over(50), over100: over(100), men: r.men, share: r.share, heat: heat(), bot: Math.max(0, ...r.thought.map((x) => x[1])), chip: r.chip }; rows.push(row);
      console.log(`  ${act.padEnd(11)} ${row.fps.toFixed(0).padStart(3)} fps, slowest hundredth ${slow.toFixed(0)}, longest ${row.longest.toFixed(0)} ms, over 50: ${row.over50}, over 100: ${row.over100}, ${row.men} men, picture ${(row.share * 100).toFixed(0)}%, ${row.heat.toFixed(0)} C, pilot up to ${row.bot.toFixed(0)} ms | ${r.chip.map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ')}`);
      for (const x of span.filter((y) => y.ms > 100).slice(0, 5)) console.log(`      ${x.ms.toFixed(0)} ms (drawing ${x.own.toFixed(0)}, pilot ${x.bot.toFixed(0)}): ${r.notes.filter(([at]) => at > x.t - x.ms - x.bot - 100 && at < x.t + 20).slice(0, 8).map(([, what]) => what).join(' | ') || 'nothing new'} || ${r.long.filter((e) => e.to > x.t - x.ms && e.from < x.t).flatMap((e) => e.scripts).slice(0, 4).join(' + ')}`);
      await page.screenshot({ path: `${args.out}/${mission.slice(0, 2)}-${act.replace(/\W+/g, '-')}.png` });
    } catch (e) { console.log('  FAILED', act, String(e).slice(0, 200)); } finally { await page.context().close(); }
  }
  writeFileSync(`${args.out}/${mission}.json`, JSON.stringify(rows)); const bad = rows.sort((a, b) => a.fps - b.fps)[0]; if (bad) console.log(`  == worst 30 s: ${bad.act}, ${bad.fps.toFixed(0)} fps`);
}
await browser.close();
