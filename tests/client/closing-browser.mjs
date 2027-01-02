// Ending a game with friends, leaving one and joining with a wrong code: nobody takes the game from the others by one press, and what is said is true (docs/evidence/review-menus-1.md, faults 6 to 8).
//   KOM_QUICK=1 sh tools/heavy.sh node tests/client/closing-browser.mjs        Under a minute, no graphics chip, no server. SHOTS=folder keeps pictures.
import assert from './assert-all.mjs';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const vite = await createServer({ cacheDir: 'node_modules/.vite-closing', logLevel: 'error', server: { host: '127.0.0.1', port: 0, strictPort: false, hmr: false, watch: null } });
let browser;
try {
  await vite.listen();
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--disable-gpu'] });
  const base = `http://127.0.0.1:${vite.httpServer.address().port}`, errors = [];
  const open = async (app, more = '') => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await context.newPage(); page.setDefaultTimeout(15_000);
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.addInitScript((app) => {
      localStorage.setItem('kom-settings', JSON.stringify({ tier: 'low' })); if (app) window.desktop = { quit() {} };
      if (/^\?(host|join)=/.test(location.search)) history.replaceState(null, '', `${location.search}&tier=low&only=ui&play`);
    }, app);
    await page.goto(base + more); await page.locator('#ui button').first().waitFor(); return page;
  };
  const lit = (page) => page.evaluate(() => document.activeElement?.textContent), lines = (page) => page.evaluate(() => [...document.querySelectorAll('.screen:not([hidden]) .pick')].filter((n) => n.offsetParent).map((n) => n.textContent));
  const shot = (page, name) => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/${name}.png` }), ENDS = 'This ends the game for your friends.';

  {
    const page = await open(true);
    await page.evaluate(async () => {
      const { waitingRoom } = await import('/src/client/ui/friends.ts'); document.querySelector('#ui').replaceChildren(); const room = waitingRoom(document.querySelector('#ui')); window.__sent = [];
      const who = (id, character) => ({ id, name: '', character, connected: true });
      window.__room = (me, roster, ready) => room.show({ t: 'lobby', code: 'K7MQ2', playerId: me, token: 't', mission: '01-quiet-hours', roster: roster.map((c, i) => who(i, c)), ready }, (a) => window.__sent.push(a.t));
    });
    const room = (...args) => page.evaluate((args) => window.__room(...args), args), sent = () => page.evaluate(() => window.__sent);
    // The host with a friend: one press asks, and the harmless line comes first. Whoever comes in meanwhile does not take the question away.
    await room(0, ['raghav', 'dhruv'], []); await page.getByRole('button', { name: 'Close game' }).click();
    await page.getByText(ENDS).waitFor(); assert.equal(await lit(page), 'Back'); assert.deepEqual(await sent(), []); await shot(page, 'close-asks');
    await room(0, ['raghav', 'dhruv', 'mohit'], [1]); assert.ok(await page.getByText(ENDS).isVisible(), 'the question is gone when somebody comes in');
    await page.keyboard.press('Enter'); await page.getByText('Ready', { exact: true }).waitFor(); assert.deepEqual(await sent(), [], 'Back has closed the game'); assert.equal((await lines(page)).filter((t) => t === 'Waiting for friends…').length, 1, 'the newest state stands there after Back');
    // The guest who is ready is told what comes next.
    await room(1, ['raghav', 'dhruv'], []); assert.equal(await page.getByText('starts the game').count(), 0); await room(1, ['raghav', 'dhruv'], [1]); await page.getByText('Raghav starts the game.').waitFor(); await shot(page, 'ready-guest');
    await page.context().close();
  }
  {
    // In the pause and after the mission. Alone in his own game nobody is asked, and a guest or somebody alone only leaves.
    const page = await open(true);
    const pause = (ends) => page.evaluate(async (ends) => { const { pauseScreen } = await import('/src/client/ui/menu.ts'); document.querySelector('#ui').replaceChildren(); window.__left = 0; pauseScreen(document.querySelector('#ui'), { resume() {}, code: () => null, leave: () => { window.__left++; }, ends: () => ends }).show(true); }, ends), left = () => page.evaluate(() => window.__left);
    await pause('others'); assert.equal((await lines(page)).at(-1), 'Close game'); await page.getByRole('button', { name: 'Close game' }).click(); await page.getByText(ENDS).waitFor(); assert.deepEqual([await lit(page), await left()], ['Back', 0]); await shot(page, 'pause-asks');
    await page.keyboard.press('Escape'); await page.getByRole('button', { name: 'Resume' }).waitFor(); await page.getByRole('button', { name: 'Close game' }).click(); await page.getByText(ENDS).waitFor(); await page.getByRole('button', { name: 'Close game' }).click(); assert.equal(await left(), 1);
    await pause('alone'); await page.getByRole('button', { name: 'Close game' }).click(); assert.equal(await left(), 1); await pause(null); await page.getByRole('button', { name: 'Leave' }).click(); assert.equal(await left(), 1);
    await page.evaluate(async () => { const { endScreen } = await import('/src/client/ui/menu.ts'); document.querySelector('#ui').replaceChildren(); window.__left = 0; endScreen(document.querySelector('#ui'), '02-toll-road', () => {}, () => { window.__left++; }, () => 'others')(true); });
    await page.getByRole('button', { name: 'Close game' }).click(); await page.getByText(ENDS).waitFor(); assert.equal(await lit(page), 'Back'); await page.keyboard.press('Enter'); assert.equal(await lit(page), 'Close game'); assert.equal(await left(), 0);
    await page.context().close();
  }
  {
    // A code that cannot be one is not searched for. Of one that is not there is said what is true of a game that has been closed as well.
    const app = await open(true); await app.getByRole('button', { name: 'Play with friends' }).click(); await app.getByRole('button', { name: 'Join' }).click();
    const field = app.getByLabel('5-character code or invite link', { exact: true }); await field.fill('K7M02'); await app.keyboard.press('Enter'); await app.getByText('No code has a 0, 1, I, L or O in it.').waitFor({ timeout: 1000 });
    await field.fill('K7MQ2'); await app.keyboard.press('Enter'); await app.getByText('Looking for K7MQ2…').waitFor(); await app.getByText(/^No game K7MQ2 is open on this network\. Each time a game is opened it has a new code\./).waitFor(); await shot(app, 'no-such-game');
    await app.context().close();
    // In the browser, and no server answers: it says at once that it tries, and the way back leads to what he wrote.
    const page = await open(false); await page.getByRole('button', { name: 'Join' }).click(); await page.getByLabel('5-character code or invite link', { exact: true }).fill('K7MQ2'); const began = Date.now(); await page.keyboard.press('Enter');
    await page.getByText('Connecting…').waitFor(); console.log('"Connecting…" after', Date.now() - began, 'ms'); await shot(page, 'connecting');
    await page.getByRole('button', { name: 'Back' }).click({ timeout: 30_000 }); const again = page.getByLabel('5-character code or invite link', { exact: true }); await again.waitFor(); assert.equal(await again.inputValue(), 'K7MQ2'); await shot(page, 'code-kept');
    await page.getByRole('button', { name: 'Back' }).click(); await page.reload(); await page.getByRole('button', { name: 'Explore' }).waitFor(); await page.context().close();
  }
  {
    // The notice stays until he has read it.
    const page = await open(true); await page.evaluate(async () => { const { titleCard } = await import('/src/client/ui/menu.ts'); titleCard(document.querySelector('#ui'), '').fail('The host closed the game.'); });
    assert.equal(await lit(page), 'Back'); await page.context().close();
  }
  assert.deepEqual(errors, []);
  console.log('ok');
} finally { await browser?.close(); await vite.close(); }
