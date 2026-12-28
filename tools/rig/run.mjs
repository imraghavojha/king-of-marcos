import { picture, lot, flips } from '../stay/lens.mjs';
import { chromium } from 'playwright';
import { statfsSync, mkdirSync, realpathSync, writeFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { serve } from './serve.mjs';
import { takeTurn } from '../bench/page.mjs';
import { places, hand } from './tapes.mjs';
import { mux } from './mux.mjs';
import { personal } from './personal.mjs';
import { capture } from './capture.mjs';
const [tree, source = 'street', output = 'rig-films', query = ''] = process.argv.slice(2);
const root = realpathSync(tree),
  out = resolve(output);
const offscreen = process.env.RIG_OFFSCREEN === '1';
const probe = source.startsWith('turn-');
const samples = probe ? source.split(',') : [source.endsWith('.json') ? 'personal' : source];
if (samples.length > 4 || (probe && samples.some(s => !/^turn-\d\d-[a-z0-9-]+$/.test(s)))) throw Error('Expected up to four mission names');
const release = await takeTurn(probe && offscreen ? 'picture' : 'timing');
try {
  for (const name of samples) {
    try { await record(name); }
    catch (e) {
      if (samples.length === 1) throw e;
      console.error(name, e);
      process.exitCode = 1;
    }
  }
} finally {
  await release();
}
if (!probe) mux(join(out, samples[0]));

async function record(place) {
const fixture = probe ? {mission:place.slice(5), stay:true} : place === 'turn' ? { ...lot, stay:true } : place === 'personal' ? personal(source, Number(process.env.RIG_MARK ?? -1)) : places[place];
if (!fixture) throw Error('Unknown tape ' + place);
const params = new URLSearchParams({
  mission: fixture.mission ?? '01-quiet-hours',
  tier: fixture.header?.tier ?? 'high',
  drs: fixture.header?.drs ?? '0',
});
if (fixture.header) params.set('seed', fixture.header.seed);
for (const [k, v] of new URLSearchParams(query)) params.set(k, v);
const url = 'http://localhost:8080/?' + params;
mkdirSync(out, { recursive: true });
const profile = join(out, '.rig-' + process.pid);
const clean = () => rmSync(profile, { recursive: true, force: true, maxRetries: 2 });
process.once('exit', () => {
  try {
    clean();
  } catch {}
});
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), place, ...a);
let server, browser, watch;
try {
  function disk() {
    const s = statfsSync(out);
    return (s.bsize * s.bavail) / 1e9;
  }
  if (disk() < 30.85) throw Error('Need at least 30.85 GB available');
  server = await serve(root, fixture, join(profile, 'vite'));
  const args = [
    ...(offscreen ? ['--enable-gpu','--force-device-scale-factor=2'] : ['--app=' + url.replace('/?', '?')]),
    '--no-first-run',
    '--no-default-browser-check',
    '--mute-audio',
    '--window-size=1280,800',
    '--disk-cache-size=64000000',
    '--host-resolver-rules=MAP localhost:8080 127.0.0.1:' + server.port,
  ];
  browser = await chromium.launchPersistentContext(profile, {
    channel: 'chrome',
    headless: offscreen,
    ...(offscreen ? { viewport:{width:1280,height:712}, deviceScaleFactor:2 } : {viewport:null}),
    args,
    ignoreDefaultArgs: ['--enable-automation'],
    serviceWorkers: 'block',
  });
  watch = setInterval(() => {
    if (disk() < 30.65) void browser.close();
  }, 2000);
  if (offscreen) {
    const tab = browser.pages()[0] ?? await browser.newPage();
    await tab.goto(url, {waitUntil: 'domcontentloaded'});
  }
  const page = browser.pages().find((p) => p.url().includes('localhost:8080')) ?? (await browser.waitForEvent('page', { timeout: 3000 }));
  await page.bringToFront();
  let invalid = '',
    logged = 0;
  page.on('pageerror', (e) => log('error', e.message.slice(0, 140)));
  page.on('console', (m) => {
    if (/GPUValidationError|Render pipeline creation failed|THREE.TSL: No stack|Arba is empty/.test(m.text())) invalid = m.text().slice(0, 200);
    if ((m.type() === 'error' && logged++ < 5) || m.text().startsWith('RIG')) log(m.text().slice(0, 200));
  });
  await page.waitForURL(url, { waitUntil: 'domcontentloaded' });
  log('page', await page.evaluate(() => [location.href, outerWidth, outerHeight, innerWidth, innerHeight, devicePixelRatio]));
  const geometry = await page.evaluate(() => [outerWidth, outerHeight, devicePixelRatio]);
  if (offscreen) {
    const actual = await page.evaluate(() => [innerWidth,innerHeight,devicePixelRatio]);
    if (actual.join(',') !== '1280,712,2') throw Error('Wrong viewport ' + actual);
  } else if (geometry.join(',') !== '1280,800,2') throw Error('Wrong window ' + geometry.join(','));
  const load = await page.waitForFunction(() => window.__game?.ready || document.querySelector('vite-error-overlay'), null, { timeout: 90000 });
  if (!(await page.evaluate(() => window.__game?.ready))) throw Error('Game did not initialize');
  await load.dispose();
  log('ready', await page.evaluate(() => [document.body.innerText.slice(-120), !!window.__game.ctx.draw]));
  await page.getByText('Start', { exact: true }).click({ timeout: 45000 });
  if (!(await page.waitForFunction(() => !!document.pointerLockElement, null, { timeout: 4000 }).catch(() => false))) {
    await page.mouse.click(600, 420);
    await page.waitForFunction(() => !!document.pointerLockElement, null, { timeout: 5000 });
  }
  await page.keyboard.down('Space');
  await page.waitForTimeout(1100);
  await page.keyboard.up('Space');
  await page.waitForFunction(() => !window.__game.ctx.film?.active && window.__rigActors?.get(0), null, { timeout: 30000 });
  await page.waitForTimeout(1500);
  if (invalid) throw Error('Invalid GPU run ' + invalid);
  log('playing');
  if (fixture.stay) await page.evaluate(p => window.__picture = eval('(' + p + ')'), picture.toString());
  await capture(page, join(out, place), fixture.stay ? flips() : fixture.rows ? [] : hand(place), fixture, log);
  if (invalid) throw Error('Invalid GPU run ' + invalid);
} finally {
  clearInterval(watch);
  await browser?.close();
  await server?.close();
  clean();
}
if (probe) rmSync(join(out, place) + '.h264');
}
