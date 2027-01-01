// A new visitor in a clean browser: menu, Play, Alone, download, title card, playing. Then the same again with the network off.
// node tests/net/first-visit.mjs [address] [tier] [folder for pictures]
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { takeTurn } from '../../tools/bench/page.mjs';

const [address = 'http://localhost:8080', tier = 'low', out = tmpdir()] = process.argv.slice(2);
const profile = await mkdtemp(join(tmpdir(), 'kom-visit-')), end = await takeTurn('picture', 3_600_000), errors = [], since = Date.now(), log = (what) => console.log(`${((Date.now() - since) / 1000).toFixed(1).padStart(6)} s  ${what}`);
const context = await chromium.launchPersistentContext(profile, { channel: 'chrome', headless: true, viewport: { width: 1440, height: 810 }, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--mute-audio'] });
// The server forbids eval in the page, which waitForFunction needs. Asking from outside leaves that rule in force.
const until = async (page, what, test, limit) => {
  for (const stop = Date.now() + limit; Date.now() < stop; await page.waitForTimeout(250)) if (await page.evaluate(test)) return;
  throw new Error(`Waited ${limit / 1000} s for: ${what}`);
};
const visit = async (name) => {
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(`${name}: ${e}`));
  page.on('console', (m) => { if (m.type() === 'error' && !(name === 'offline' && m.text().includes('ERR_INTERNET_DISCONNECTED'))) errors.push(`${name}: ${m.text().slice(0, 300)}`); });
  await page.goto(address);
  await page.waitForSelector('text=Settings');
  await page.evaluate((t) => localStorage.setItem('kom-settings', JSON.stringify({ tier: t })), tier);
  await page.reload();
  await page.click('text=Play');
  await page.click('text=Start solo');
  log(`${name}: clicked Alone`);
  await until(page, 'the game to load', () => window.__game?.ready === true, 90_000);
  log(`${name}: loaded`);
  await until(page, 'the title card', () => [...document.querySelectorAll('.card .pick')].some((b) => b.textContent === 'Start'), 40_000);
  log(`${name}: title card ready`);
  await page.screenshot({ path: join(out, `visit-${name}-card.png`) });
  await page.click('text=Start');
  await page.waitForTimeout(2500);
  await page.screenshot({ path: join(out, `visit-${name}-play.png`) });
  log(`${name}: ${JSON.stringify(await page.evaluate(() => ({ tick: window.__game.ctx.snapshot.tick, tier: window.__game.ctx.tier, goal: window.__game.ctx.snapshot.objective?.id })))}`);
  return page;
};
try {
  const first = await visit('first');
  await until(first, 'the full install', async () => (await window.__game.ctx.assets.missing()) === 0, 90_000);
  log('whole game stored on this machine');
  await first.waitForTimeout(1500);
  await first.close();
  await context.setOffline(true);
  await visit('offline');
} catch (error) { errors.push(String(error).slice(0, 500)); } finally { await context.close(); await end(); await rm(profile, { recursive: true, force: true }); }
console.log(JSON.stringify({ errors }, null, 1));
process.exit(errors.length ? 1 : 0);
