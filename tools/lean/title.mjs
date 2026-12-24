// Starts a mission the way a player does, through the title card, on the lean renderer: when Start appears, what goes wrong, pictures of the card and of the first seconds.
// node title.mjs --url http://127.0.0.1:8111/ [--mission 01-quiet-hours] [--extra '&lean'] --out out/title
import { mkdirSync } from 'node:fs'; const { chromium } = await import('playwright-core').catch(() => import('playwright'));
const args = {}; for (let i = 2, key; i < process.argv.length; i++) { const a = process.argv[i]; if (a.startsWith('--')) args[key = a.slice(2)] = true; else args[key] = a; }
const linux = process.platform === 'linux', leave = linux ? async () => {} : await (await import('../bench/page.mjs')).takeTurn('picture'); let browser; mkdirSync(args.out, { recursive: true });
try {
  browser = await chromium.launch({ ...(linux ? { executablePath: '/usr/bin/google-chrome' } : { channel: 'chrome' }), headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', ...(linux ? ['--use-gl=angle', '--use-angle=gl-egl'] : ['--use-angle=metal', '--enable-unsafe-webgpu'])] });
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block' })).newPage(), seen = new Set(), bad = (s) => { if (!seen.has(s)) { seen.add(s); console.log('!!', s.slice(0, 700)); } }; page.on('pageerror', (e) => bad(String(e.stack ?? e))); page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) bad(m.text()); });
  const t0 = Date.now(), at = () => ((Date.now() - t0) / 1000).toFixed(1), start = page.getByRole('button', { name: 'Start', exact: true });
  await page.goto(`${args.url}?tier=low&mission=${args.mission ?? '01-quiet-hours'}${args.extra ?? '&lean'}`); await page.waitForTimeout(700); await page.screenshot({ path: `${args.out}/0-loading.png` });
  await start.waitFor({ state: 'visible', timeout: 90_000 }); console.log(`Start after ${at()} s, lean ${await page.evaluate(() => !!window.__lean)}, alert: ${await page.evaluate(() => document.querySelector('[role=alert]')?.textContent ?? 'none')}`); await page.screenshot({ path: `${args.out}/1-title.png` });
  await start.click(); for (const s of [1, 5, 12]) { await page.waitForTimeout(s === 1 ? 1000 : s === 5 ? 4000 : 7000); await page.screenshot({ path: `${args.out}/2-after-${s}.png` }); }
  console.log(`tick ${await page.evaluate(() => window.__game?.ctx.snapshot?.tick ?? 0)}, frames ${await page.evaluate(() => { const r = window.__lean?.rows ?? []; const l = r.slice(-120); return l.length ? (1000 / (l.reduce((a, b) => a + b[1], 0) / l.length)).toFixed(0) + ' fps' : 'no rows'; })}`);
} catch (e) { console.log('FAILED', String(e).slice(0, 500)); process.exitCode = 1; } finally { await browser?.close(); await leave(); }
