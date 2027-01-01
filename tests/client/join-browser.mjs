// Joining a friend with the pad alone, with the keys and by Paste, on both pages where one can join. A real page without a picture.
//   KOM_QUICK=1 sh tools/heavy.sh node tests/client/join-browser.mjs        Half a minute, no graphics chip. SHOTS=folder keeps pictures.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const vite = await createServer({ cacheDir: 'node_modules/.vite-join', logLevel: 'error', server: { host: '127.0.0.1', port: 0, strictPort: false, hmr: false } });
let browser;
try {
  await vite.listen();
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--disable-gpu'] });
  const base = `http://127.0.0.1:${vite.httpServer.address().port}`, errors = [];
  const open = async (app, clip = true) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, permissions: clip ? ['clipboard-read', 'clipboard-write'] : [] }), page = await context.newPage();
    page.setDefaultTimeout(15_000);
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.addInitScript((app) => {
      localStorage.setItem('kom-settings', JSON.stringify({ tier: 'low' }));
      if (app) window.desktop = { quit() {} };
      const pad = { mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
      navigator.getGamepads = () => [pad];
      window.__press = async (i) => { for (const on of [true, false]) { pad.buttons[i].pressed = on; await new Promise((r) => setTimeout(r, 40)); } };
    }, app);
    await page.goto(base);
    await page.locator('#ui button').first().waitFor();
    return page;
  };
  const A = 0, B = 1, X = 2, UP = 12, DOWN = 13, RIGHT = 15, LEFT = 14;
  const press = async (page, ...buttons) => { for (const b of buttons) await page.evaluate((n) => window.__press(n), b); };
  const on = (page) => page.evaluate(() => document.activeElement?.textContent), written = (page) => page.locator('.code input').inputValue(), letters = (page) => page.locator('.letters').isVisible();
  /** Down until the line with this word is lit, as somebody does who sees the menu, and then A. */
  const choose = async (page, word) => { for (let i = 0; i < 12 && (await on(page)) !== word; i++) await press(page, DOWN); assert.equal(await on(page), word); await press(page, A); };
  /** Over the letters with the arrows alone. */
  const spell = async (page, code) => {
    const all = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    for (const c of code) {
      const from = all.indexOf(await on(page)), to = all.indexOf(c); assert.ok(from >= 0, `the pad stands on "${await on(page)}"`);
      const rows = Math.floor(to / 8) - Math.floor(from / 8), cols = (to % 8) - (from % 8);
      await press(page, ...Array(Math.abs(rows)).fill(rows > 0 ? DOWN : UP), ...Array(Math.abs(cols)).fill(cols > 0 ? RIGHT : LEFT), A);
    }
  };
  const field = (page) => page.getByLabel('5-character code or invite link', { exact: true });

  for (const app of [false, true]) {
    // With the pad alone, from the title to the room.
    const page = await open(app), where = app ? 'app' : 'browser';
    if (app) await choose(page, 'Play with friends');
    await choose(page, 'Join');
    await field(page).waitFor();
    assert.ok(await page.getByText('5-character code or invite link').isVisible(), 'what goes into the field stands beside it');
    assert.ok(await letters(page), 'no way to write with the pad'); assert.equal(await on(page), 'A');
    await spell(page, 'K7'); await press(page, X); assert.equal(await written(page), 'K', 'X takes the last one back'); await spell(page, '7MQ2');
    assert.equal(await written(page), 'K7MQ2'); assert.equal(await on(page), 'Join', 'the code is whole, the next press joins');
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/join-pad-${where}.png` });
    const box = await page.evaluate(() => { const r = [...document.querySelectorAll('.screen button')].at(-1).getBoundingClientRect(); return r.bottom <= innerHeight; }); assert.ok(box, 'everything is on the screen');
    // Up from the line below he comes back to the letters, and out of them above.
    for (let i = 0; i < 6 && !(await page.evaluate(() => document.activeElement.matches('.letter'))); i++) await press(page, UP);
    assert.equal(await on(page), '3', 'the last line of letters'); await press(page, UP, UP, UP, UP); assert.ok(!(await page.evaluate(() => document.activeElement.matches('.letter'))));
    // Somebody takes the keys: the letters go, and what he types arrives.
    for (let i = 0; i < 6 && !(await page.evaluate(() => document.activeElement.matches('.letter'))); i++) await press(page, DOWN);
    await press(page, X, X); await page.keyboard.press('a'); assert.ok(!(await letters(page))); assert.equal(await written(page), 'K7Ma'); await page.keyboard.press('b');
    if (app) {
      await page.keyboard.press('Enter'); await page.getByText('Looking for K7MAB…').waitFor();
      await press(page, B); await page.getByRole('button', { name: 'Open my game' }).waitFor();
    } else {
      await press(page, DOWN); for (let i = 0; i < 8 && (await on(page)) !== 'Join'; i++) await press(page, DOWN);
      await press(page, A); await page.waitForURL(/\?join=K7MAB$/);
    }
    await page.context().close();
  }

  // Keys and mouse: no letters to click on. Paste takes a whole link, and what is no code is said at the field.
  const page = await open(false);
  await page.getByRole('button', { name: 'Join' }).click(); await field(page).waitFor();
  assert.ok(!(await letters(page))); assert.equal(await page.evaluate(() => document.activeElement === document.querySelector('.code input')), true, 'he can write at once');
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/join-keys.png` });
  await page.keyboard.type('hell'); await page.keyboard.press('Enter'); await page.getByText('That code does not look right.').waitFor();
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/join-wrong.png` });
  await page.evaluate(() => navigator.clipboard.writeText(' http://192.168.1.8:45000/?join=K7MQ2\n'));
  await page.getByRole('button', { name: 'Paste' }).click(); await page.waitForFunction(() => document.activeElement.textContent === 'Join');
  assert.equal(await written(page), 'http://192.168.1.8:45000/?join=K7MQ2'); assert.equal(await page.locator('.code [role=alert]').innerText(), '');
  await page.keyboard.press('Enter'); await page.waitForURL((u) => u.searchParams.get('join') === 'K7MQ2' && u.searchParams.get('server') === 'ws://192.168.1.8:45000/ws');
  await page.context().close();
  // Tab goes from line to line here too, also out of the field.
  const tabs = await open(false, false); await tabs.getByRole('button', { name: 'Join' }).click(); await field(tabs).waitFor();
  const way = []; for (let i = 0; i < 4; i++) { await tabs.keyboard.press('Tab'); way.push(await on(tabs)); }
  assert.deepEqual(way, ['Paste', 'Raghav', 'Join', 'Back']);
  // The browser keeps the clipboard to itself: then he is told which keys do it.
  await tabs.evaluate(() => { navigator.clipboard.readText = () => Promise.reject(new Error('no')); });
  await tabs.getByRole('button', { name: 'Paste' }).click(); await tabs.getByText(/^Press (⌘|Ctrl )V\.$/).waitFor();
  assert.deepEqual(errors, []);
  console.log('ok');
} finally { await browser?.close(); await vite.close(); }
