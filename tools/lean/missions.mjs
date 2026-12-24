// Opens one mission after the other on the lean renderer and plays its first seconds: errors, materials nobody told it about, speed, and pictures. Runs on the laptop itself.
// node missions.mjs --url http://127.0.0.1:8112/ --pilot pilot.js --missions 01-quiet-hours,02-toll-road --out out/all [--at 4,14,26: seconds of play with a picture] [--extra '&act=x']
import { mkdirSync, readFileSync } from 'node:fs'; const { chromium } = await import('playwright-core').catch(() => import('playwright'));
const args = {}; for (let i = 2, key; i < process.argv.length; i++) { const a = process.argv[i]; if (a.startsWith('--')) args[key = a.slice(2)] = true; else args[key] = a; }
const linux = process.platform === 'linux', at = String(args.at ?? '4,14,26').split(',').map(Number); mkdirSync(args.out, { recursive: true });
const browser = await chromium.launch({ ...(linux ? { executablePath: '/usr/bin/google-chrome' } : { channel: 'chrome' }), headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', ...(linux ? ['--use-gl=angle', '--use-angle=gl-egl'] : ['--use-angle=metal'])] });
for (const mission of args.missions.split(',')) {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block' })).newPage(), seen = new Set(), bad = (s) => { if (!seen.has(s) && !/404/.test(s)) { seen.add(s); console.log('  !!', s.slice(0, 500)); } }; page.on('pageerror', (e) => bad(String(e.stack ?? e))); page.on('console', (m) => { if (m.type() === 'error') bad(m.text()); }); const t0 = Date.now();
  try {
    await page.goto(`${args.url}?lean&play&loose&lab&go&mission=${mission}&seed=1${args.extra ?? ''}`); await page.waitForFunction(() => window.__game?.ready && window.__lean, null, { timeout: 90_000 }); console.log(`\n${mission}: ready after ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    await page.addScriptTag({ content: readFileSync(args.pilot, 'utf8') }); await page.evaluate(() => { window.hand = window.__pilot.start('good'); __lab.speed = 1; __lean.lean.knobs.split = 1; }); let last = 0;
    for (const s of at) {
      await page.waitForTimeout(Math.max(0, (s - last - 3) * 1000)); last = s; await page.evaluate(() => { const l = __lean; l.rows.splice(0); for (const v of l.lean.clock.times.values()) v.length = 0; }); await page.waitForTimeout(3000);
      const r = await page.evaluate(() => { const l = __lean, rows = l.rows.splice(0), n = Math.max(1, rows.length), mean = (a) => a.reduce((x, y) => x + y, 0) / n; return { fps: 1000 / mean(rows.map((x) => x[1])), worst: Math.max(...rows.map((x) => x[1])), page: mean(rows.map((x) => x[2])), draws: rows.at(-1)?.[3], share: l.lean.share, chip: [...l.lean.clock.times].map(([k, v]) => [k, mean(v)]).sort((a, b) => b[1] - a[1]), ...hand.state(), weather: `${__game.ctx.environment.weather} ${__game.ctx.environment.hour?.toFixed(2)}` }; });
      console.log(`  ${s} s ${r.goal} ${r.weather}: ${r.fps.toFixed(0)} fps, worst ${r.worst.toFixed(0)}, page ${r.page.toFixed(1)}, chip ${r.chip.reduce((a, [, v]) => a + v, 0).toFixed(1)} at ${(r.share * 100).toFixed(0)}%, ${r.draws} draws, ${r.men} men | ${r.chip.slice(0, 7).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ')}`); await page.screenshot({ path: `${args.out}/${mission.slice(0, 2)}-${s}.png` });
    }
    const unknown = await page.evaluate(() => [...__lean.lean.bridge.unknown]); if (unknown.length) console.log(`  not told: ${[...new Set(unknown)].slice(0, 24).join(' | ')}`);
  } catch (e) { console.log('  FAILED', mission, String(e).slice(0, 300)); await page.screenshot({ path: `${args.out}/${mission.slice(0, 2)}-failed.png` }).catch(() => {}); } finally { await page.context().close(); }
}
await browser.close();
