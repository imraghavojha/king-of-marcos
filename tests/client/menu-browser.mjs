// The menu in a real page without a picture: keys, pad, a new campaign, and what stands there once everything is finished.
//   sh tools/heavy.sh node tests/client/menu-browser.mjs        Half a minute, no graphics chip.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const vite = await createServer({ cacheDir: 'node_modules/.vite-menu', logLevel: 'error', server: { host: '127.0.0.1', port: 0, strictPort: false, hmr: false } });
let browser;
try {
  await vite.listen();
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--disable-gpu'] });
  const base = `http://127.0.0.1:${vite.httpServer.address().port}/`, errors = [];
  const open = async (save) => {
    const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage();
    page.setDefaultTimeout(20_000);
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.addInitScript((kept) => {
      if (kept && !localStorage.getItem('kom-save')) localStorage.setItem('kom-save', JSON.stringify(kept));
      localStorage.setItem('kom-settings', JSON.stringify({ tier: 'low' }));
      window.desktop = { quit() {} };
      const pad = window.__pad = { mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
      navigator.getGamepads = () => [pad];
      window.__press = async (i) => { for (const on of [true, false]) { pad.buttons[i].pressed = on; await new Promise((r) => setTimeout(r, 60)); } };
    }, save);
    await page.goto(base);
    await page.getByRole('button', { name: 'Play alone' }).waitFor();
    return page;
  };
  const names = (page) => page.locator('#ui .screen button').allInnerTexts(), press = (page, i) => page.evaluate((n) => window.__press(n), i);

  // Never played. With the pad alone into the controls and back, and to the first mission.
  const first = await open(null);
  assert.deepEqual(await names(first), ['Play alone', 'Play with friends', 'Settings', 'Controls', 'Credits', 'Quit']);
  for (let i = 0; i < 3; i++) await press(first, 13);
  await press(first, 0);
  await first.getByText('Keys and mouse').waitFor();
  assert.ok(await first.evaluate(() => { const c = document.querySelector('.controls').getBoundingClientRect(), b = [...document.querySelectorAll('button')].at(-1).getBoundingClientRect(); return c.top >= 0 && b.bottom <= innerHeight && c.right <= innerWidth; }), 'the whole table is on the screen');
  await press(first, 1);
  await first.getByRole('button', { name: 'Play alone' }).waitFor();
  await press(first, 0);
  await first.getByRole('button', { name: 'Start mission' }).waitFor();
  const start = await names(first);
  assert.ok(!start.includes('New campaign') && !start.includes('Continue') && start.filter((n) => /December|January/.test(n)).length === 1, start.join());
  await first.context().close();

  // Lines and choices: down goes from line to line, right along a line and chooses, and no key loses its place.
  const keys = await open({ version: 2, done: ['01-quiet-hours'], campaign: {}, at: '02-toll-road', character: 'raghav', name: '', difficulty: 'regular' });
  const at = () => keys.evaluate(() => [document.activeElement?.textContent, document.activeElement?.getAttribute('aria-pressed')]);
  await keys.getByRole('button', { name: 'Play alone' }).click();
  await keys.getByRole('button', { name: 'Start mission' }).waitFor();
  await keys.getByRole('button', { name: 'Raghav' }).focus();
  await keys.keyboard.press('ArrowRight'); assert.deepEqual(await at(), ['Aadin', 'true']);
  await keys.keyboard.press('ArrowDown'); assert.deepEqual(await at(), ['Regular', 'true'], 'one line further, at what is chosen there');
  await keys.keyboard.press('KeyD'); assert.deepEqual(await at(), ['Hard', 'true']);
  await keys.keyboard.press('KeyS'); assert.deepEqual(await at(), ['Start mission', null]);
  await press(keys, 12); await press(keys, 14); assert.deepEqual(await at(), ['Regular', 'true'], 'the pad goes the same ways');
  if (process.env.SHOTS) await keys.screenshot({ path: `${process.env.SHOTS}/play.png` });
  await keys.keyboard.press('Escape'); await keys.getByRole('button', { name: 'Settings' }).click();
  if (process.env.SHOTS) await keys.screenshot({ path: `${process.env.SHOTS}/settings.png` });
  await keys.keyboard.press('Escape'); await keys.getByRole('button', { name: 'Play alone' }).waitFor();

  // The pause and the end, as the game opens them.
  const paused = await keys.evaluate(async () => {
    const { pauseScreen, endScreen } = await import('/src/client/ui/menu.ts'), ui = document.querySelector('#ui'), calls = [], hud = document.createElement('div'); hud.className = 'hud'; hud.textContent = 'said'; ui.replaceChildren(hud);
    window.__pause = pauseScreen(ui, { resume: () => { calls.push('resume'); window.__pause.show(false); }, code: () => null, leave: () => calls.push('leave'), again: () => calls.push('again') });
    window.__calls = calls; window.__end = () => endScreen(ui, '02-toll-road', () => calls.push('next'), () => calls.push('leave'))(true); window.__pause.show(true);
    return [...ui.querySelectorAll('button')].map((b) => b.textContent);
  });
  assert.deepEqual(paused, ['Resume', 'Last checkpoint', 'Settings', 'Controls', 'Leave']);
  if (process.env.SHOTS) await keys.screenshot({ path: `${process.env.SHOTS}/pause.png` });
  assert.equal(await keys.locator('.hud').isVisible(), false, 'cross, marker and what is said do not stand behind the settings');
  assert.equal((await at())[0], 'Resume');
  await keys.keyboard.press('ArrowDown'); await keys.keyboard.press('Enter'); assert.equal((await at())[0], 'Go back');
  await keys.keyboard.press('Escape'); assert.equal((await at())[0], 'Resume', 'out of the question, not out of the pause');
  await press(keys, 13); await press(keys, 13); await press(keys, 0); await keys.getByText('Field of view').waitFor();
  await press(keys, 1); assert.equal((await at())[0], 'Resume');
  await keys.keyboard.press('Escape'); assert.deepEqual(await keys.evaluate(() => window.__calls), ['resume']);
  assert.equal(await keys.locator('.hud').isVisible(), true);
  await keys.evaluate(() => window.__end());
  assert.match((await at())[0], /December 30/, 'the next mission is one key away');
  await keys.keyboard.press('Enter'); assert.deepEqual(await keys.evaluate(() => window.__calls), ['resume', 'next']);
  await keys.context().close();

  // All sixteen are finished.
  const done = (await import('../../content/missions/index.ts')).CAMPAIGN;
  const last = await open({ version: 2, done, campaign: { freed: { kitchen: true } }, at: done.at(-1), character: 'raghav', name: '', difficulty: 'regular' });
  await last.getByRole('button', { name: 'Play alone' }).click();
  await last.getByRole('button', { name: 'New campaign' }).click();
  await last.getByText('You begin again on December 29.').waitFor();
  await last.getByRole('button', { name: 'Begin again' }).click();
  await last.waitForURL(/mission=01-quiet-hours/);
  const saved = await last.evaluate(() => JSON.parse(localStorage.getItem('kom-save')));
  assert.deepEqual([saved.campaign, saved.at, saved.done.length], [{}, '01-quiet-hours', 16]);
  assert.deepEqual(errors, []);
  console.log('ok', JSON.stringify(start));
} finally { await browser?.close(); await vite.close(); }
