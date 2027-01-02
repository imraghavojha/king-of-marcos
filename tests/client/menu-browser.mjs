// The menu in a real page without a picture: keys, pad, a new campaign, and what stands there once everything is finished.
//   sh tools/heavy.sh node tests/client/menu-browser.mjs        Half a minute, no graphics chip.
import assert from './assert-all.mjs';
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
  // Which build it is stands in the lower corner, clear of the lines.
  { const { VERSION } = await import('../../src/shared/version.ts'), b = await first.evaluate(() => { const n = document.querySelector('.version'), r = n.getBoundingClientRect(); return { text: n.textContent, right: innerWidth - r.right, bottom: innerHeight - r.bottom, on: [...document.querySelectorAll('.pick')].some((p) => { const q = p.getBoundingClientRect(); return q.right > r.left && q.bottom > r.top; }) }; }); assert.ok(b.text === VERSION && b.right >= 0 && b.right < 40 && b.bottom >= 0 && b.bottom < 40 && !b.on, JSON.stringify(b)); if (process.env.SHOTS) await first.screenshot({ path: `${process.env.SHOTS}/title-version.png` }); }
  for (let i = 0; i < 3; i++) await press(first, 13);
  await press(first, 0);
  await first.getByText('Keys and mouse').waitFor();
  assert.ok(await first.evaluate(() => { const c = document.querySelector('.controls').getBoundingClientRect(), b = [...document.querySelectorAll('button')].at(-1).getBoundingClientRect(); return c.top >= 0 && b.bottom <= innerHeight && c.right <= innerWidth; }), 'the whole table is on the screen');
  await press(first, 1);
  await first.getByRole('button', { name: 'Play alone' }).waitFor();
  assert.equal(await first.evaluate(() => document.activeElement?.textContent), 'Controls', 'back to the line he came from');
  for (let i = 0; i < 3; i++) await press(first, 12);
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
  // The hand goes to another date, and the choice with it: one line is lit, and there is no second one that looks chosen.
  { await keys.locator('.days .pick.on').focus(); await keys.keyboard.press('ArrowUp');
    const looks = await keys.evaluate(() => [...document.querySelectorAll('.days .pick')].map((n) => [n.classList.contains('on'), getComputedStyle(n).backgroundColor !== 'rgba(0, 0, 0, 0)', n === document.activeElement]));
    assert.deepEqual(looks, [[true, true, true], [false, false, false]]);
    if (process.env.SHOTS) await keys.screenshot({ path: `${process.env.SHOTS}/dates.png` }); }
  await keys.keyboard.press('Escape'); await keys.getByRole('button', { name: 'Settings' }).click();
  assert.deepEqual(await keys.locator('.menu label').allInnerTexts().then((t) => t.map((x) => x.split('\n')[0].trim()).filter((x) => /Mouse|Look|Aim/i.test(x))), ['Look', 'Aim', 'Invert look']);
  if (process.env.SHOTS) await keys.screenshot({ path: `${process.env.SHOTS}/settings.png` });
  await keys.keyboard.press('Escape'); await keys.getByRole('button', { name: 'Play alone' }).waitFor();

  // With Enter alone: on every page one line is lit, it is the one that is chosen there, and back again he stands where he left.
  const lit = () => keys.evaluate(() => {
    const n = document.activeElement, r = n.getBoundingClientRect(), s = getComputedStyle(n), box = n.closest('.days')?.getBoundingClientRect() ?? { left: 0 };
    // The stroke before a line lies left of its words, and a list that scrolls must not cut it off.
    return { text: n.textContent, seen: n.matches('#ui .screen .pick') && (s.backgroundImage !== 'none' || s.boxShadow !== 'none') && r.left >= box.left - 0.5, on: n.classList.contains('on') || ![...document.querySelectorAll('.screen .pick.on')].length, high: n.textContent };
  });
  const to = async (name) => { for (let i = 0; i < 24 && (await lit()).text !== name; i++) await keys.keyboard.press('ArrowDown'); assert.equal((await lit()).text, name); await keys.keyboard.press('Enter'); await keys.waitForTimeout(150); };
  await keys.evaluate(async () => { const { saveSettings } = await import('/src/client/core/settings.ts'); saveSettings({ tier: 'high' }); });
  for (const page of ['Settings', 'Controls', 'Credits']) {
    await to(page); const l = await lit(); assert.ok(l.seen && l.on, `${page}: ${JSON.stringify(l)}`); if (page === 'Settings') assert.equal(l.text, 'High');
    if (process.env.SHOTS) await keys.screenshot({ path: `${process.env.SHOTS}/${page}.png` });
    await keys.keyboard.press('Escape'); await keys.waitForTimeout(100); assert.equal((await lit()).text, page, `back from ${page}`);
  }
  await to('Play alone'); { const l = await lit(); assert.ok(l.seen && l.on && /December 30/.test(l.text), JSON.stringify(l)); }
  if (process.env.SHOTS) await keys.screenshot({ path: `${process.env.SHOTS}/play-enter.png` });
  await to('Explore'); { const l = await lit(); assert.ok(l.seen && l.on, JSON.stringify(l)); }
  if (process.env.SHOTS) await keys.screenshot({ path: `${process.env.SHOTS}/explore.png` });
  await keys.keyboard.press('Escape'); await keys.waitForTimeout(200); assert.equal((await lit()).text, 'Explore');
  await keys.keyboard.press('Escape'); await keys.waitForTimeout(200); assert.equal((await lit()).text, 'Play alone');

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
  await keys.keyboard.press('ArrowDown'); await keys.keyboard.press('Enter'); assert.equal((await at())[0], 'Cancel', 'what throws nothing away comes first');
  assert.deepEqual(await names(keys), ['Cancel', 'Restart checkpoint']); if (process.env.SHOTS) await keys.screenshot({ path: `${process.env.SHOTS}/checkpoint.png` });
  await keys.keyboard.press('Enter'); assert.deepEqual([(await at())[0], await keys.evaluate(() => window.__calls.length)], ['Last checkpoint', 0]); await keys.keyboard.press('Enter');
  await keys.keyboard.press('Escape'); assert.equal((await at())[0], 'Last checkpoint', 'out of the question, not out of the pause');
  await press(keys, 13); await press(keys, 0); await keys.getByText('Field of view').waitFor();
  await press(keys, 1); assert.equal((await at())[0], 'Settings', 'back to the line he came from');
  for (let i = 0; i < 2; i++) await press(keys, 12);
  await keys.keyboard.press('Escape'); assert.deepEqual(await keys.evaluate(() => window.__calls), ['resume']);
  assert.equal(await keys.locator('.hud').isVisible(), true);
  await keys.evaluate(() => window.__end());
  assert.match((await at())[0], /December 30/, 'the next mission is one key away');
  await keys.keyboard.press('Enter'); assert.deepEqual(await keys.evaluate(() => window.__calls), ['resume', 'next']);
  // The host's computer takes its time: it says so, keeps the light, and a second press neither asks again nor leaves. If nothing comes of it, he can try again at once.
  await keys.waitForTimeout(900); assert.equal((await at())[0], 'Starting…'); if (process.env.SHOTS) await keys.screenshot({ path: `${process.env.SHOTS}/starting.png` });
  await keys.keyboard.press('Enter'); await press(keys, 0); assert.deepEqual(await keys.evaluate(() => window.__calls), ['resume', 'next']);
  await keys.waitForTimeout(7600); assert.match((await at())[0], /December 30/, 'the light is back on the next mission'); await keys.keyboard.press('Enter'); assert.deepEqual(await keys.evaluate(() => window.__calls), ['resume', 'next', 'next']);
  await keys.context().close();

  // All sixteen are finished.
  const done = (await import('../../content/missions/index.ts')).CAMPAIGN;
  const last = await open({ version: 2, done, campaign: { freed: { kitchen: true } }, at: done.at(-1), character: 'raghav', name: '', difficulty: 'regular' });
  await last.getByRole('button', { name: 'Play alone' }).click(); await last.locator('.days').waitFor();
  // Sixteen dates: whichever way the list is scrolled, no line is cut in half, and what stands below it is on the screen.
  for (const [width, height] of [[1280, 800], [1920, 1080], [960, 540]]) for (const end of [0, 1e4]) {
    await last.setViewportSize({ width, height });
    const cut = await last.evaluate((end) => { const d = document.querySelector('.days'); d.scrollTop = end; const b = d.getBoundingClientRect(); return { cut: [...d.children].map((n) => n.getBoundingClientRect()).filter((r) => r.bottom > b.top + 1 && r.top < b.bottom - 1 && (r.top < b.top - 1 || r.bottom > b.bottom + 1)).length, top: b.top, back: [...document.querySelectorAll('.screen button')].at(-1).getBoundingClientRect().bottom - innerHeight }; }, end);
    assert.ok(!cut.cut && cut.top >= 0 && (height < 800 || cut.back <= 0), `${width} ${end}: ${JSON.stringify(cut)}`);
  }
  await last.getByRole('button', { name: 'New campaign' }).click();
  await last.getByText('You begin again on December 29.').waitFor();
  assert.equal(await last.evaluate(() => document.activeElement?.textContent), 'Back', 'what throws nothing away comes first');
  await last.getByRole('button', { name: 'Begin again' }).click();
  await last.waitForURL(/mission=01-quiet-hours/);
  const saved = await last.evaluate(() => JSON.parse(localStorage.getItem('kom-save')));
  assert.deepEqual([saved.campaign, saved.at, saved.done.length], [{}, '01-quiet-hours', 16]);
  assert.deepEqual(errors, []);
  console.log('ok', JSON.stringify(start));
} finally { await browser?.close(); await vite.close(); }
