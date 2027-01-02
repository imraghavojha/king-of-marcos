// What starts is the date he is on, he sees it when he starts, and a checkpoint is never lost without a question. Real page, real keys, a simulated pad, no graphics chip.
//   KOM_QUICK=1 sh tools/heavy.sh node tests/client/dates-browser.mjs        ALL=1 lists everything that fails, SHOTS=folder keeps pictures.
import { chromium } from 'playwright';
import { createServer } from 'vite';
import assert from './assert-all.mjs';

const { CAMPAIGN } = await import('../../content/missions/index.ts'), { TITLES } = await import('../../content/missions/titles.ts');
const vite = await createServer({ cacheDir: 'node_modules/.vite-dates', logLevel: 'error', server: { host: '127.0.0.1', port: 0, hmr: false, watch: null } }); await vite.listen();
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--disable-gpu'] }), address = `http://127.0.0.1:${vite.httpServer.address().port}/`;
const line = (id) => TITLES[id].date + TITLES[id].place, id = (n) => CAMPAIGN.find((m) => m.startsWith(n));
/** The title, with what he has finished and, if `slot`, a checkpoint to go on from. Where the menu leads is written down and not gone to. */
async function open({ app = true, done, at, slot, host }) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } }); page.setDefaultTimeout(8000);
  await page.route(/friends\/(continue|host|nearby)/, (r) => r.fulfill({ json: r.request().url().endsWith('continue') ? host ?? null : null }));
  await page.addInitScript(([app, save]) => {
    if (app) window.desktop = { quit() {} };
    localStorage.setItem('kom-save', JSON.stringify(save)); localStorage.setItem('kom-settings', '{"tier":"low"}');
    const pad = { mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false })) }; navigator.getGamepads = () => [pad];
    window.__press = async (b) => { for (const on of [true, false]) { pad.buttons[b].pressed = on; for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame); } };
  }, [app, { version: 2, done: CAMPAIGN.slice(0, done), campaign: {}, at, character: 'raghav', name: '', difficulty: 'regular' }]);
  await page.goto(address); await page.locator('#ui button').first().waitFor();
  if (slot) { await page.evaluate((summary) => new Promise((ok, no) => { const r = indexedDB.open('kom-solo', 1); r.onupgradeneeded = () => r.result.createObjectStore('campaign'); r.onerror = no; r.onsuccess = () => { const tx = r.result.transaction('campaign', 'readwrite'); tx.objectStore('campaign').put(summary, 'summary'); tx.oncomplete = () => { r.result.close(); ok(); }; }; }), { build: 'older', mission: slot, character: 'raghav', difficulty: 'regular', tick: 900, act: 'lane', choices: [] }); await page.reload(); await page.locator('#ui button', { hasText: 'Continue' }).first().waitFor(); }
  const lit = () => page.evaluate(() => document.activeElement?.textContent), press = async (...keys) => { for (const k of keys) await (typeof k === 'number' ? page.evaluate((b) => window.__press(b), k) : page.keyboard.press(k)); };
  const pick = (name) => page.getByRole('button', { name, exact: true }).first().click();
  /** The chosen date, and whether it is wholly in sight together with the line that is lit. */
  const chosen = () => page.evaluate(() => { const on = [...document.querySelectorAll('.days .pick.on')], r = on[0].getBoundingClientRect(), b = on[0].parentElement.getBoundingClientRect(), l = document.activeElement.getBoundingClientRect(); return [on.length, on[0].textContent, r.top >= b.top - 1 && r.bottom <= b.bottom + 1 && r.top >= 0 && r.bottom <= innerHeight && l.top >= 0 && l.bottom <= innerHeight]; });
  const leads = async (want) => { const url = await page.waitForURL((u) => u.search.length > 1, { timeout: 3000, waitUntil: 'commit' }).then(() => page.url(), () => page.url()); assert.ok(new URL(url).search.includes(want), `${want}: ${new URL(url).search}`); };
  return { page, lit, press, pick, chosen, leads, shot: (n) => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/${n}.png` }) };
}
const A = 0, B = 1, UP = 12, DOWN = 13;
const keys = { down: 'ArrowDown', up: 'ArrowUp', take: 'Enter', back: 'Escape' }, pad = { down: DOWN, up: UP, take: A, back: B };
try {
  // As the review did it: fifteen finished, The Arena chosen, twice down to The Theatre, and start.
  await Promise.all([['keys', keys, [1280, 800]], ['pad', pad, [1920, 1080]], ['low', keys, [1280, 720]], ['small', pad, [960, 540]]].map(async ([name, k, [width, height]]) => {
    const t = await open({ done: 15, at: id('06') }); await t.page.setViewportSize({ width, height }); await t.pick('Play alone'); await t.page.getByRole('button', { name: 'Start mission' }).waitFor();
    assert.equal(await t.lit(), line(id('06'))); await t.press(k.down, k.down); assert.deepEqual(await t.chosen(), [1, line(id('08')), true], `${name}: twice down`); assert.equal(await t.lit(), line(id('08')));
    await t.press(k.take); assert.equal(await t.lit(), 'Start mission', name); assert.deepEqual(await t.chosen(), [1, line(id('08')), true], `${name}: in sight when he starts`); await t.shot(`dates-${name}`);
    // Up again through the rows is the chosen one, and not the last of the list.
    await t.press(k.up, k.up, k.up); assert.equal(await t.lit(), line(id('08')), `${name}: back into the list`); await t.press(k.take, k.take); await t.leads('mission=08'); await t.page.close();
  }));
  // A checkpoint in Tapo Bell, and another date: it asks once and begins with what loses nothing. Back keeps the date. And Continue needs no question.
  const lose = await open({ done: 15, at: id('03'), slot: id('03') });
  await lose.pick('Play alone'); await lose.page.getByRole('button', { name: 'Start mission' }).waitFor(); await lose.press('Enter'); assert.equal(await lose.lit(), 'Continue', 'on the date of his checkpoint he goes on');
  await lose.page.locator('.days .pick.on').focus(); await lose.press('ArrowUp', 'Enter', 'Enter'); await lose.page.getByText(`You lose your checkpoint in ${TITLES[id('03')].place}.`).waitFor(); await lose.shot('lose'); assert.equal(await lose.lit(), 'Back');
  await lose.press('Enter'); await lose.page.getByRole('button', { name: 'Start mission' }).waitFor(); assert.deepEqual(await lose.chosen(), [1, line(id('02')), true], 'Back keeps the date');
  await lose.pick('Start mission'); await lose.press(DOWN, A); await lose.leads('mission=02'); await lose.page.close();
  // The same for the game with friends that waits on this computer.
  const host = await open({ done: 3, at: id('04'), host: id('03') }); await host.pick('Play with friends'); await host.pick('Open my game'); await host.page.locator('.days').waitFor(); await host.press('ArrowUp', 'Enter', 'Enter');
  await host.page.getByText(`You lose your checkpoint in ${TITLES[id('03')].place}.`).waitFor(); assert.equal(await host.lit(), 'Back'); await host.press('ArrowDown', 'Enter'); await host.leads('host=03'); await host.page.close();
  // The mouse only passes over the dates. A click chooses.
  const mouse = await open({ app: false, done: 5, at: id('04') }); await mouse.pick('Play'); await mouse.page.locator('.days').waitFor(); const rows = mouse.page.locator('.days .pick');
  await rows.nth(0).hover(); await rows.nth(1).hover(); assert.equal((await mouse.chosen())[1], line(id('04'))); await rows.nth(1).click(); assert.equal((await mouse.chosen())[1], line(id('02'))); await mouse.pick('Start solo'); await mouse.leads('mission=02'); await mouse.page.close();
  // Explore has the same list.
  const walk = await open({ app: false, done: 0, at: id('01') }); await walk.pick('Explore'); await walk.page.locator('.days').waitFor(); await walk.press('ArrowDown', 'ArrowDown'); const [n, place, seen] = await walk.chosen(); assert.ok(n === 1 && seen && place === await walk.lit()); await walk.press('Enter'); assert.equal(await walk.lit(), 'Start solo'); await walk.page.close();
  console.log('ok');
} finally { await browser.close(); await vite.close(); }
