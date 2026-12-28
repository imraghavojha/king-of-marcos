// One real page, alone and muted: a part of the picture that fails, another size, a lost graphics device and the way back to the act.
//   node tests/client/stability-browser.mjs        One job in the picture queue, about two minutes on Low.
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
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(), errors = [], told = {};
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript(() => { if (!localStorage.getItem('kom-settings')) localStorage.setItem('kom-settings', JSON.stringify({ tier: 'low' })); });
  const start = async () => {
    await page.getByRole('button', { name: 'Start', exact: true }).click({ timeout: 240_000 });
    await page.waitForFunction(() => window.__game?.ctx.snapshot?.tick > 0);
  };
  const tick = () => page.evaluate(() => __game.ctx.snapshot.tick);
  await page.goto(`http://localhost:${vite.config.server.port}/?mission=04-new-year`);
  await start();
  await page.waitForURL(/resume=1/, { timeout: 30_000 });

  // One part fails in every picture, and the game goes on.
  const before = await tick();
  await page.evaluate(() => { const m = __game.modules.find((m) => m.name === 'stage'); window.__was = m.update; m.update = () => { throw new Error('nobody there'); }; });
  await page.waitForTimeout(2000);
  told.after = (await tick()) - before;
  told.said = errors.filter((e) => /nobody there/.test(e)).length;
  await page.evaluate(() => { __game.modules.find((m) => m.name === 'stage').update = window.__was; __game.view.pitch = NaN; });
  await page.waitForTimeout(500);
  told.camera = await page.evaluate(() => __game.ctx.camera.position.toArray().every(Number.isFinite));

  await page.setViewportSize({ width: 800, height: 600 });
  await page.waitForTimeout(500);
  told.aspect = await page.evaluate(() => __game.ctx.camera.aspect);

  await page.evaluate(() => __game.ctx.renderer.onDeviceLost({ api: 'WebGPU', message: 'taken away by the test' }));
  await page.waitForEvent('load', { timeout: 30_000 });
  await start();
  told.back = await page.evaluate(() => ({ url: location.search, act: __game.ctx.snapshot.objective?.id }));
  console.log(JSON.stringify({ ...told, errors }));
  assert.ok(told.after > 40, 'the simulation and the picture went on');
  assert.equal(told.said, 1);
  assert.ok(told.camera);
  assert.ok(Math.abs(told.aspect - 800 / 600) < 0.01);
  assert.match(told.back.url, /resume=1/);
} finally { await browser?.close(); await vite?.close(); await end?.(); }
