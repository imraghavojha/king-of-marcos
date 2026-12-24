// Opens the real game on the lean renderer, says what goes wrong, and takes pictures.
// node tools/lean/play.mjs --url http://127.0.0.1:8130/ [--mission 01-quiet-hours] [--wait 4] [--shots name:x,y,z,yaw,pitch;...] [--out /tmp/lean] [--extra '&hour=7']
import { mkdirSync } from 'node:fs';
// On the laptop it runs by itself, on the Mac it waits for its turn at the graphics chip.
const linux = process.platform === 'linux', { chromium } = await import(linux ? 'playwright-core' : 'playwright'), { takeTurn } = linux ? { takeTurn: async () => async () => {} } : await import('../bench/page.mjs');
const arguments_ = () => { const a = {}; for (let i = 2, key; i < process.argv.length; i++) { const v = process.argv[i]; if (v.startsWith('--')) a[key = v.slice(2)] = true; else a[key] = v; } return a; };
const args = arguments_(), out = args.out ?? '/tmp/lean', leave = await takeTurn('picture'); mkdirSync(out, { recursive: true }); let browser;
const t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(5), ...a);
try {
  browser = await chromium.launch({ ...(linux ? { executablePath: '/usr/bin/google-chrome' } : { channel: 'chrome' }), headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', ...(linux ? ['--use-gl=angle', '--use-angle=gl-egl'] : ['--use-angle=metal', '--enable-unsafe-webgpu'])] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }), said = new Map(), say = (s) => { const k = s.slice(0, Number(args.long ?? 420)); said.set(k, (said.get(k) ?? 0) + 1); };
  page.on('pageerror', (e) => say('ERROR ' + (e.stack ?? e))); page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) say(m.type() + ' ' + m.text()); });
  await page.goto(`${args.url}?${args.high ? 'play&tier=high&drs=0' : 'lean&play'}&mission=${args.mission ?? '01-quiet-hours'}${args.extra ?? ''}`);
  const ready = await page.waitForFunction(() => window.__game?.ready, null, { timeout: 45_000 }).then(() => true, () => false); log(ready ? 'ready' : 'NOT ready');
  if (ready) {
    await page.waitForFunction(() => (window.__lean ? window.__lean.settled() : window.__game.modules.every((m) => (typeof m.settled === 'function' ? m.settled(window.__game.ctx) : m.settled ?? true))), null, { timeout: 20_000 }).then(() => log('settled'), () => log('not settled')); await page.waitForTimeout(Number(args.wait ?? 2) * 1000);
    await page.screenshot({ path: `${out}/start.png` }); if (args.do) { log(await page.evaluate((code) => String(eval(code)), args.do)); await page.waitForTimeout(150); await page.screenshot({ path: `${out}/after.png` }); }
    for (const shot of (args.shots ?? '').split(';').filter(Boolean)) {
      const [name, at] = shot.split(':'), [x, y, z, yaw, pitch] = at.split(',').map(Number);
      await page.evaluate(({ x, y, z, yaw, pitch }) => { const { ctx, modules } = window.__game; if (!window.__stand) modules.unshift({ name: 'tripod', update() { const [x, y, z, yaw, pitch] = window.__stand; ctx.camera.position.set(x, y, z); ctx.camera.rotation.set(pitch, yaw, 0, 'YXZ'); ctx.camera.updateMatrixWorld(); } }); window.__stand = [x, y, z, yaw, pitch]; }, { x, y, z, yaw, pitch }); await page.waitForTimeout(1300); await page.screenshot({ path: `${out}/${name}.png` }); log(name, await page.evaluate(() => (window.__lean ? __lean.meter.map((v) => +v.toFixed(3)) : []).join(' ')));
    }
    if (args.dump) log(await page.evaluate((code) => JSON.stringify(eval(code)), args.dump));
  if (!args.high) log(await page.evaluate(() => { const r = __lean.rows.slice(-60), m = (i) => +(r.reduce((n, x) => n + x[i], 0) / r.length).toFixed(2); return JSON.stringify({ frames: __lean.rows.length, gap: m(1), script: m(2), draws: m(3), triangles: m(4), men: m(5), objects: m(6), chip: Object.fromEntries([...__lean.lean.clock.times].map(([k, l]) => [k, +(l.slice(-60).reduce((a, b) => a + b, 0) / Math.min(60, l.length)).toFixed(2)])) }); }));
  }
  for (const [s, n] of [...said].slice(0, 14)) log(`${n}x`, s);
} catch (e) { log('FAILED', String(e).slice(0, 500)); process.exitCode = 1; } finally { await browser?.close(); await leave(); }
