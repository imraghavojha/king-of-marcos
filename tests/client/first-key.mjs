// Every mission as a player gets it: the card, Start with a key, its opening film, Escape, Resume with a key. Real page, real clock, real keys, Low.
//   node tests/client/first-key.mjs 01,02,03 [folder]        One page and one job in the picture queue, about 15 s a mission.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createServer } from 'vite';
import { chrome, takeTurn } from '../../tools/bench/page.mjs';
import { room } from '../../tools/play/pages.mjs';
import { CAMPAIGN } from '../../content/missions/index.ts';

const ids = process.argv[2].split(',').map((n) => CAMPAIGN.find((m) => m.startsWith(n))), out = process.argv[3] ?? 'reports/first-key', KEYS = ['Enter', 'Space', 'KeyE'];
mkdirSync(out, { recursive: true });
let server, browser, end, red = 0;
try {
  await room(1); end = await takeTurn('picture');
  server = await createServer({ cacheDir: `node_modules/.vite-first-key-${ids[0].slice(0, 2)}`, logLevel: 'error', server: { host: '127.0.0.1', port: 0, hmr: false, watch: null, forwardConsole: false } }); await server.listen();
  browser = await chrome(); const page = await browser.newPage({ viewport: { width: 1280, height: 800 } }); page.setDefaultTimeout(20_000);
  const state = () => page.evaluate(() => { const { ctx } = window.__game, f = ctx.film; return { tick: ctx.snapshot?.tick ?? 0, film: !!f?.holds, at: +(f?.time ?? 0).toFixed(1), card: !!document.querySelector('#ui > .card:not(.off)'), menu: !!document.querySelector('#ui > .screen.shade:not([hidden])') }; });
  for (const [i, id] of ids.entries()) {
    const key = KEYS[(Number(id.slice(0, 2)) - 1) % 3], began = Date.now(), says = [];
    try {
      await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?mission=${id}&tier=low`);
      await page.waitForFunction(() => document.activeElement?.textContent === 'Start' && window.__game?.ctx.snapshot, null, { timeout: 90_000, polling: 100 });
      await page.waitForTimeout(600); const card = await state();
      await page.keyboard.press(key, { delay: 90 }); await page.waitForFunction(() => !document.querySelector('#ui > .card:not(.off)'), null, { timeout: 3000 }).catch(() => { throw Error(`${key} on Start does nothing`); });
      await page.waitForTimeout(900); const first = await state(); says.push(`${key}: tick ${card.tick} to ${first.tick}, film ${card.film} to ${first.film} at ${first.at} s`);
      assert.ok(first.tick > card.tick, 'the time stands still'); if (card.film) assert.ok(first.film, 'the key that started it has skipped the film');
      await page.keyboard.press('Escape'); await page.waitForTimeout(250);
      if (!(await state()).menu) await page.evaluate(() => document.exitPointerLock()); await page.waitForTimeout(250);
      const still = await state(); assert.ok(still.menu, 'no pause'); await page.screenshot({ path: join(out, `${id.slice(0, 2)}-pause.jpg`), type: 'jpeg', quality: 80 });
      await page.keyboard.press(key, { delay: 90 }); await page.waitForTimeout(700); const on = await state();
      assert.ok(!on.menu, `${key} on Resume does nothing`); assert.ok(on.tick > still.tick, 'it does not go on'); if (still.film) assert.ok(on.film, 'Resume has skipped the film');
      says.push(`pause with the film ${still.film ? 'running' : 'over'}, ${key}: goes on`);
      await page.screenshot({ path: join(out, `${id.slice(0, 2)}.jpg`), type: 'jpeg', quality: 80 });
    } catch (error) { red++; says.push(`RED ${String(error.message).split('\n')[0]} ${JSON.stringify(await state().catch(() => null))}`); await page.screenshot({ path: join(out, `${id.slice(0, 2)}-red.jpg`), type: 'jpeg' }).catch(() => {}); }
    console.log(`${id} ${((Date.now() - began) / 1000).toFixed(0)} s  ${says.join('; ')}`);
  }
} finally { await browser?.close(); await server?.close(); await end?.(); }
console.log(red ? `${red} red` : 'ok'); process.exit(red ? 1 : 0);
