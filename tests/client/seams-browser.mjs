// One real page, alone and muted: the dark before a checkpoint, the pause, the end of a mission, the way out and the credits.
//   node tests/client/seams-browser.mjs        One job in the picture queue, about a minute on Low.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { takeTurn } from '../../tools/bench/page.mjs';

let vite, browser, end;
try {
  end = await takeTurn('picture');
  vite = await createServer({ logLevel: 'error', server: { port: 9900 + Math.floor(Math.random() * 90), strictPort: false, hmr: false } });
  await vite.listen();
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--mute-audio'] });
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(), errors = new Set(), base = `http://localhost:${vite.config.server.port}/`;
  page.on('pageerror', (e) => errors.add(String(e)));
  await page.addInitScript(() => {
    if (!localStorage.getItem('kom-settings')) localStorage.setItem('kom-settings', JSON.stringify({ tier: 'low' }));
    // What the simulation says goes past here, and one may put a word in.
    const Real = Worker;
    globalThis.Worker = class extends Real {
      constructor(...a) { super(...a); this.addEventListener('message', (e) => { if (e.data?.type !== 'tick') return; globalThis.__sim = this; globalThis.__last = e.data; if (globalThis.__fallen) for (const p of e.data.snapshot.players) p.health = 0; }); }
    };
    globalThis.__say = (phase) => __sim.dispatchEvent(new MessageEvent('message', { data: { ...__last, broken: phase === 'restore' ? {} : undefined, events: [{ type: 'mission', id: '04-new-year', phase }] } }));
  });
  const dark = () => page.evaluate(() => Math.max(0, ...[...document.querySelectorAll('#ui > div')].filter((d) => d.style.zIndex === '1').map((d) => Number(d.style.opacity)))), told = {};
  await page.goto(`${base}?mission=04-new-year`);
  await page.getByRole('button', { name: 'Start', exact: true }).click({ timeout: 240_000 });
  await page.waitForFunction(() => window.__last?.snapshot.tick > 60, null, { timeout: 60_000 });
  told.start = await dark();
  await page.evaluate(() => { window.__fallen = true; });
  await page.waitForFunction(() => [...document.querySelectorAll('#ui > div')].some((d) => d.style.zIndex === '1' && Number(d.style.opacity) > 0.9), null, { timeout: 15_000, polling: 'raf' });
  await page.evaluate(() => { window.__fallen = false; __say('restore'); });
  await page.waitForTimeout(60);
  told.behind = await dark();
  await page.waitForTimeout(2000);
  told.after = await dark();
  await page.evaluate(() => document.exitPointerLock());
  told.pause = await page.getByRole('button', { name: 'Resume' }).isVisible().catch(() => false);
  if (told.pause) await page.getByRole('button', { name: 'Resume' }).click();
  await page.evaluate(() => __say('complete'));
  const next = page.getByRole('button', { name: /January 1, Spring Lake/ });
  await next.waitFor({ timeout: 15_000 });
  told.end = await dark();
  await page.getByRole('button', { name: 'Leave' }).click();
  await page.getByRole('button', { name: 'Credits' }).waitFor({ timeout: 15_000 });
  await page.getByRole('button', { name: 'Credits' }).click();
  await page.getByText('OpenStreetMap contributors').waitFor({ timeout: 10_000 });
  told.credits = await page.locator('.credits > *').count();
  await page.getByRole('button', { name: 'Back' }).click();
  await page.getByRole('button', { name: 'Settings' }).waitFor();
  console.log(JSON.stringify({ ...told, errors: [...errors] }));
  assert.deepEqual([told.start, told.after], [0, 0], 'open while he plays');
  assert.ok(told.behind > 0.9 && told.end === 1, 'dark at the seams');
  assert.ok(told.credits > 50);
  assert.deepEqual([...errors], []);
} finally { await browser?.close(); await vite?.close(); await end?.(); }
