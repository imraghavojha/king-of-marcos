// The small things of the menus: the credits by pad and keys, the waiting room in a small window and its way back, the pad whose cable comes out (docs/evidence/review-menus-1.md, faults 10 and 12).
//   KOM_QUICK=1 sh tools/heavy.sh node tests/client/small-browser.mjs        Half a minute, no graphics chip, no server. SHOTS=folder keeps pictures.
import assert from './assert-all.mjs';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const vite = await createServer({ cacheDir: 'node_modules/.vite-small', logLevel: 'error', server: { host: '127.0.0.1', port: 0, strictPort: false, hmr: false, watch: null } });
let browser;
try {
  await vite.listen();
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--disable-gpu'] });
  const errors = [], open = async (width = 1280, height = 720) => {
    const context = await browser.newContext({ viewport: { width, height } }), page = await context.newPage(); page.setDefaultTimeout(15_000); page.on('pageerror', (e) => errors.push(String(e)));
    await page.addInitScript(() => {
      localStorage.setItem('kom-settings', JSON.stringify({ tier: 'low' })); window.desktop = { quit() {} };
      const pad = { index: 0, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; let pads = [pad]; navigator.getGamepads = () => pads;
      window.__press = async (i, ms = 40) => { pad.buttons[i].pressed = true; await new Promise((r) => setTimeout(r, ms)); pad.buttons[i].pressed = false; await new Promise((r) => setTimeout(r, 40)); };
      window.__stick = async (y, ms) => { pad.axes[3] = y; await new Promise((r) => setTimeout(r, ms)); pad.axes[3] = 0; };
      window.__out = () => { pads = [null]; window.dispatchEvent(Object.assign(new Event('gamepaddisconnected'), { gamepad: pad })); };
    });
    await page.goto(`http://127.0.0.1:${vite.httpServer.address().port}`); await page.locator('#ui button').first().waitFor(); return page;
  };
  const lit = (page) => page.evaluate(() => document.activeElement?.textContent), shot = (page, name) => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/${name}.png` });
  {
    const page = await open(), list = () => page.evaluate(() => { const n = document.querySelector('.credits'); return { top: Math.round(n.scrollTop), end: Math.round(n.scrollHeight - n.clientHeight - n.scrollTop), below: n.classList.contains('below'), above: n.classList.contains('above') }; });
    await page.getByRole('button', { name: 'Credits' }).click(); await page.waitForFunction(() => document.querySelectorAll('.credits p').length > 20); await page.waitForTimeout(100);
    let at = await list(); assert.ok(at.end > 2000 && at.below && !at.above, `nothing shows that there is more: ${JSON.stringify(at)}`); assert.equal(await lit(page), 'Back'); await shot(page, 'credits');
    await page.keyboard.press('ArrowDown'); await page.waitForTimeout(500); let next = await list(); assert.ok(next.top > at.top + 60, `Down ${next.top}`); at = next; assert.ok(at.above);
    await page.keyboard.press('PageDown'); await page.waitForTimeout(600); next = await list(); assert.ok(next.top > at.top + 200, `Page down ${next.top}`); at = next;
    await page.keyboard.press('ArrowUp'); await page.waitForTimeout(500); next = await list(); assert.ok(next.top < at.top - 60, `Up ${next.top}`); at = next;
    await page.evaluate(() => window.__press(13, 900)); await page.waitForTimeout(400); next = await list(); assert.ok(next.top > at.top + 200, `D-pad ${next.top}`); at = next;
    await page.evaluate(() => window.__stick(1, 600)); next = await list(); assert.ok(next.top > at.top + 200, `right stick ${next.top}`);
    await page.keyboard.press('End'); await page.waitForTimeout(1500); next = await list(); assert.ok(next.end < 5 && !next.below, `End ${JSON.stringify(next)}`); assert.equal(await lit(page), 'Back');
    await page.evaluate(() => window.__press(1)); await page.getByRole('button', { name: 'Play alone' }).waitFor(); assert.equal(await lit(page), 'Credits'); await page.context().close();
  }
  {
    const page = await open(640, 400);
    await page.evaluate(async () => {
      const { waitingRoom } = await import('/src/client/ui/friends.ts'); document.querySelector('#ui').replaceChildren(); const room = waitingRoom(document.querySelector('#ui')); window.__sent = [];
      window.fetch = async () => new Response(JSON.stringify({ code: 'K7MQ2', address: '192.168.1.8', port: 43870 }), { headers: { 'content-type': 'application/json' } });
      window.__room = (me, roster, ready) => room.show({ t: 'lobby', code: 'K7MQ2', playerId: me, token: 't', mission: '01-quiet-hours', roster: roster.map((character, id) => ({ id, name: '', character, connected: true })), ready }, (a) => window.__sent.push(a.t === 'ready' ? `ready ${a.ready}` : a.t));
    });
    const room = (...args) => page.evaluate((args) => window.__room(...args), args), sent = () => page.evaluate(() => window.__sent.splice(0)), near = () => page.getByText('Friends on this network').isVisible();
    const inside = () => page.evaluate(() => { const r = document.activeElement.getBoundingClientRect(); return r.height > 0 && r.top >= 0 && r.bottom <= innerHeight; });
    await room(0, ['raghav'], []); await page.getByText('192.168.1.8:43870', { exact: false }).first().waitFor(); assert.ok(await near(), 'alone he is told how they come'); await shot(page, 'room-small-alone');
    await room(0, ['raghav', 'dhruv'], [1]); assert.ok(!(await near()), 'somebody is there, and the sentences still are'); assert.equal(await lit(page), 'Start game'); assert.ok(await inside(), 'the lit line is below the edge'); await shot(page, 'room-small');
    // His own name is his, not taken. The one of a friend is.
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.seats button')].slice(0, 1).concat([...document.querySelectorAll('.seats button')].filter((b) => b.textContent === 'Dhruv')).map((b) => b.disabled)), [false, true]);
    // Where he is stays where he is when somebody else does something.
    await page.locator('.seats .on').focus(); await room(0, ['raghav', 'dhruv'], []); assert.equal(await lit(page), 'Raghav'); await page.keyboard.press('Enter'); assert.deepEqual(await sent(), [], 'he has chosen himself again');
    // Escape and B: first not ready any more, then the host's question.
    await room(1, ['raghav', 'dhruv'], [1]); await page.keyboard.press('Escape'); assert.deepEqual(await sent(), ['ready false']);
    await room(0, ['raghav', 'dhruv'], []); await page.evaluate(() => window.__press(1)); await page.getByText('This ends the game for your friends.').waitFor(); assert.deepEqual(await sent(), []); await page.context().close();
  }
  {
    // The pad goes while he plays with it: the pause. Under a menu, or when he plays with the keys, nothing happens.
    const page = await open(), out = async (pad, menu) => page.evaluate(([pad, menu]) => { const ui = document.querySelector('#ui'); ui.replaceChildren(); if (menu) { const s = document.createElement('div'); s.className = 'screen'; ui.append(s); } ui.classList.toggle('pad', pad); let n = 0; const on = () => n++; window.addEventListener('kom-pause', on); window.__out(); window.removeEventListener('kom-pause', on); return [n, ui.classList.contains('pad')]; }, [pad, menu]);
    assert.deepEqual([await out(true, false), await out(true, true), await out(false, false)], [[1, false], [0, false], [0, false]]); await page.context().close();
  }
  assert.deepEqual(errors, []);
  console.log('ok');
} finally { await browser?.close(); await vite.close(); }
