// What two sets of plants cost on the lean renderer, from the same places, in the order old, new, new, old. Runs on the laptop itself.
// node plants.mjs --old http://127.0.0.1:8112/ --new http://127.0.0.1:8113/ --out out/plants [--at 'x,z;x,z']
import { mkdirSync } from 'node:fs'; const { chromium } = await import('playwright-core').catch(() => import('playwright'));
const args = {}; for (let i = 2; i < process.argv.length; i += 2) args[process.argv[i].slice(2)] = process.argv[i + 1]; mkdirSync(args.out, { recursive: true });
const places = (args.at ?? '3188,-460;1690,-572;3585,-335;0,0').split(';').flatMap((p) => { const [x, z] = p.split(',').map(Number); return [0.6, 3.7].map((yaw) => [x, z, yaw]); }), linux = process.platform === 'linux', sums = {};
for (const [turn, which] of ['old', 'new', 'new', 'old'].entries()) {
  const browser = await chromium.launch({ ...(linux ? { executablePath: '/usr/bin/google-chrome' } : { channel: 'chrome' }), headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', ...(linux ? ['--use-gl=angle', '--use-angle=gl-egl'] : ['--use-angle=metal'])] });
  try {
    const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block' })).newPage(); page.on('pageerror', (e) => console.log('!!', String(e).slice(0, 300)));
    await page.goto(`${args[which]}?lean&play&loose&lab&go&share=1&mission=01-quiet-hours&seed=1&hour=15&weather=clear`); await page.waitForFunction(() => window.__game?.ready && window.__lean, null, { timeout: 120_000 });
    await page.evaluate(() => { __lab.speed = 0; __lean.lean.knobs.split = 1; __game.modules.unshift({ name: 'tripod', update() { if (!window.__stand) return; const [x, z, yaw] = window.__stand, c = __game.ctx.camera, y = __game.ctx.world.groundHeight(x, z) + 1.65; c.position.set(x, y, z); c.rotation.set(-0.05, yaw, 0, 'YXZ'); c.updateMatrixWorld(); } }); });
    for (const [i, p] of places.entries()) {
      await page.evaluate((s) => { window.__stand = s; }, p); await page.waitForTimeout(i % 2 ? 1500 : 5000);
      const r = await page.evaluate(async () => { const l = __lean, mean = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length); l.rows.splice(0); for (const v of l.lean.clock.times.values()) v.length = 0; await new Promise((d) => setTimeout(d, 2000)); const rows = l.rows.splice(0); return { gap: mean(rows.map((x) => x[1])), page: mean(rows.map((x) => x[2])), parts: Object.fromEntries([...l.lean.clock.times].map(([k, v]) => [k, mean(v)])), triangles: rows.at(-1)?.[4] }; });
      const chip = Object.values(r.parts).reduce((x, y) => x + y, 0), plants = Object.entries(r.parts).filter(([k]) => /plant|card/.test(k)).reduce((s, [, v]) => s + v, 0); ((sums[p] ??= {})[which] ??= []).push([chip, plants, r.gap, r.page]);
      console.log(which, p.join(' '), 'chip', chip.toFixed(1), 'plants', plants.toFixed(2), 'picture', r.gap.toFixed(1), 'page', r.page.toFixed(1), 'triangles', r.triangles, turn ? '' : Object.keys(r.parts).join(','));
      if (turn < 2) await page.screenshot({ path: `${args.out}/${i}-${which}.jpg`, type: 'jpeg', quality: 88 });
    }
  } catch (e) { console.log('FAILED', which, String(e).slice(0, 300)); } finally { await browser.close(); }
}
const mean = (l, i) => l ? (l.reduce((s, r) => s + r[i], 0) / l.length).toFixed(2) : '-'; console.log('\nplace: chip ms old > new | plants old > new | page old > new'); for (const [p, s] of Object.entries(sums)) console.log(`  ${p}: ${mean(s.old, 0)} > ${mean(s.new, 0)} | ${mean(s.old, 1)} > ${mean(s.new, 1)} | ${mean(s.old, 3)} > ${mean(s.new, 3)}`);
