// node tools/lab/hands.mjs [play|panel|report|machine --report <id>] [--port 8080] [--out /tmp/hands]
// Uses the lab the way a person does, with keys, clicks and a captured mouse, and checks that every control does what it says. Silent.
// How long something may take is counted in steps of the game (30 a second), not in seconds of this Mac: a busy machine is slow, but it is not broken.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { arguments_, takeTurn } from '../bench/page.mjs';

const part = process.argv[2] ?? 'play', args = arguments_(), out = args.out ?? '/tmp/hands';
mkdirSync(out, { recursive: true });
let server, serving, origin = `http://localhost:${args.port}`;
const serve = async () => { server = await createServer({ logLevel: 'error', server: { port: 5200 + Math.floor(Math.random() * 700), strictPort: false, hmr: false } }); await server.listen(); origin = `http://localhost:${server.config.server.port}`; };
// The server holds half a gigabyte, so it starts late. A mistake in it is thrown below.
const end = await takeTurn('picture', undefined, args.port ? null : () => { serving = serve(); serving.catch(() => {}); });
await serving;
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist', '--mute-audio'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 810 } }), errors = [], results = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
// A hidden browser may not capture the mouse. Everything else about the capture is as in a visible one.
await page.addInitScript(() => {
  let held = null;
  Object.defineProperty(navigator, 'webdriver', { get: () => false });
  Object.defineProperty(document, 'pointerLockElement', { get: () => held });
  const tell = () => document.dispatchEvent(new Event('pointerlockchange'));
  Element.prototype.requestPointerLock = async function () { held = this; tell(); };
  document.exitPointerLock = () => { if (held) { held = null; tell(); } };
  window.__turn = (x, y = 0) => window.dispatchEvent(Object.assign(new MouseEvent('mousemove'), {}) && new MouseEvent('mousemove', { movementX: x, movementY: y }));
});
const wait = (ms) => page.waitForTimeout(ms), shot = (name) => page.screenshot({ path: `${out}/${part}-${name}.jpg`, type: 'jpeg', quality: 80 });
const check = (what, ok, more = '') => { results.push(ok); console.log(`${ok ? 'ok  ' : 'FAIL'} ${what} ${more}`); };
const now = () => page.evaluate(() => { const { ctx, view } = window.__game, s = ctx.snapshot, p = s?.players[0]; return s && { tick: s.tick, act: s.objective?.id ?? '', at: p.position, hp: p.health, stance: p.stance, weapon: p.weapon, vehicle: p.vehicle, men: s.soldiers.count, camera: ctx.camera.position.toArray(), yaw: view.yaw, hour: ctx.environment.hour, weather: ctx.environment.weather, men3: Array.from({ length: Math.min(60, s.soldiers.count) }, (_, i) => [s.soldiers.x[i], s.soldiers.z[i], s.soldiers.anim[i]]) }; });
/** Lets the game play so many steps and says where it stands then. Only a game that does not move at all for so long gives up, and the check after it fails. */
const PATIENCE = 45_000;
const steps = async (n, to = 0) => { to ||= (await now()).tick + n; await page.waitForFunction((t) => window.__game.ctx.snapshot.tick >= t, to, { timeout: PATIENCE, polling: 30 }).catch(() => {}); return now(); };
/** Waits until the last steps under way have arrived and time stands still for half a second. If it never does, the check after it fails. */
const still = async () => { const until = Date.now() + PATIENCE; for (let a = await now(); ;) { await wait(500); const b = await now(); if (a.tick === b.tick || Date.now() > until) return b; a = b; } };
const far = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]), said = () => page.evaluate(() => document.querySelector('.lab-say')?.textContent ?? '');
const ready = () => page.waitForFunction(() => window.__game?.ready && window.__game.ctx.snapshot, null, { timeout: 110_000 });
const press = (text) => page.locator('.panel .pick', { hasText: new RegExp(`^${text}$`) }).click();
const turn = (x, y) => page.evaluate(([a, b]) => window.__turn(a, b), [x, y]);
const parts = {
  async play() {
    await page.goto(`${origin}/`);
    await page.locator('.pick', { hasText: /^Lab$/ }).click(); await page.waitForSelector('.lab .acts .pick');
    check('the menu leads to the lab', new URL(page.url()).search === '?lab');
    for (const t of ['High', 'Night', 'Rain', '200']) await page.locator('.options .pick', { hasText: new RegExp(`^${t}$`) }).first().click();
    await page.locator('.options .pick', { hasText: /^Pump shotgun$/ }).click();
    await page.locator('.lab .days .pick').nth(0).click(); await wait(400); await shot('lab');
    await page.locator('.lab .acts .pick').nth(2).click(); await ready();
    const a = await now(); await wait(700); const b = await now();
    check('nothing moves before the first click', a.tick === b.tick && /Click to start/.test(await said()), `${a.tick} ${b.tick}`);
    await page.mouse.click(600, 400);
    const c = await steps(16);
    check('a click starts it', c.tick > b.tick + 15, `${c.tick - b.tick} steps`);
    check('act, weapon, hour, weather and soldiers are as chosen', c.act === 'armed' && c.weapon === 'pumpShotgun' && c.hour === 23 && c.weather === 'rain' && c.men >= 190, JSON.stringify({ act: c.act, weapon: c.weapon, hour: c.hour, weather: c.weather, men: c.men }));
    await page.keyboard.down('KeyW'); const d = await steps(45); await page.keyboard.up('KeyW'); await turn(300); await wait(200); const e = await now();
    check('W walks and the mouse turns', far(c.at, d.at) > 1 && Math.abs(d.yaw - e.yaw) > 0.3, `${far(c.at, d.at).toFixed(1)} m in ${d.tick - c.tick} steps`);
    await page.keyboard.press('KeyP'); const f = await still(); await wait(500); const g = await now();
    check('P stops time', f.tick === g.tick);
    for (let i = 0; i < 3; i++) { await page.keyboard.press('Period'); await wait(150); }
    await steps(0, g.tick + 3); const h = await still(); check('. takes one step each', h.tick === g.tick + 3, `${h.tick - g.tick}`);
    await page.keyboard.press('KeyP'); check('P goes on', (await steps(9)).tick > h.tick + 8); await shot('end');
  },
  async panel() {
    await page.goto(`${origin}/?lab&play&mission=01-quiet-hours&act=armed&tier=${args.tier ?? 'high'}`); await ready();
    await page.mouse.click(600, 400); await wait(500); await page.keyboard.press('KeyL'); await wait(200);
    check('L opens the panel and frees the mouse', await page.locator('.panel').isVisible() && await page.evaluate(() => !document.pointerLockElement));
    await press('Invincible'); await press('Endless ammunition'); await turn(0, 0);
    await page.evaluate(() => { window.__game.view.pitch = -0.25; }); await wait(300);
    const a = await now(); await press('Levies'); const b = await steps(10);
    check('a squad appears where I look', b.men >= a.men + 8, `${a.men} to ${b.men}  ${await said()}`);
    await press('Freeze the army'); const c = await steps(8), d = await steps(20);
    const moved = c.men3.filter((m, i) => d.men3[i] && m[2] !== 21 && Math.hypot(m[0] - d.men3[i][0], m[1] - d.men3[i][1]) > 0.01).length;
    check('the frozen army stands still while time runs', d.tick > c.tick + 15 && moved === 0, `${moved} moved in ${d.tick - c.tick} steps`); await shot('frozen');
    await press('Freeze the army'); const e = await steps(40);
    check('and moves again', d.men3.some((m, i) => e.men3[i] && Math.hypot(m[0] - e.men3[i][0], m[1] - e.men3[i][1]) > 0.05));
    const rate = async () => { const a = await now(), t = Date.now(); await wait(2000); return (((await now()).tick - a.tick) * 1000) / (Date.now() - t); };
    // Next to the full speed of this minute. On a busy machine both are lower.
    const full = await rate(); await press('¼'); await wait(200); const slow = await rate();
    check('quarter speed', slow > 0 && slow < full * 0.45, `${slow.toFixed(1)} steps a second, ${full.toFixed(1)} at full speed`);
    await press('Stop'); const h = await still(); await press('Step'); await steps(0, h.tick + 1); check('Step', (await still()).tick === h.tick + 1); await press('1');
    await press('Fly'); await page.keyboard.press('KeyL'); await wait(200); const i = await now();
    await page.evaluate(() => { window.__game.view.pitch = 0.5; }); await page.keyboard.down('KeyW'); await page.keyboard.down('ShiftLeft'); await wait(900); await page.keyboard.up('KeyW'); await page.keyboard.up('ShiftLeft'); const j = await now();
    check('flying moves the camera and not the player', far(i.camera, j.camera) > 8 && far(i.at, j.at) < 0.5, `camera ${far(i.camera, j.camera).toFixed(0)} m, player ${far(i.at, j.at).toFixed(1)} m`);
    await page.evaluate(() => { window.__game.view.pitch = -0.9; }); await wait(300); await shot('fly');
    await page.keyboard.press('KeyL'); await press('Teleport to where I look'); const k = await steps(15);
    check('teleport goes there, and the camera comes back to the player', far(k.at, j.at) > 4 && far(k.camera, k.at) < 4, `${far(k.at, j.at).toFixed(0)} m, camera ${far(k.camera, k.at).toFixed(1)} m  ${await said()}`);
    for (const n of ['Region', 'Paths', 'Director', 'Triggers', 'Collision', 'Frames']) await press(n);
    await wait(900); await shot('shows'); for (const n of ['Region', 'Paths', 'Director', 'Triggers', 'Collision', 'Frames']) await press(n);
    await wait(200); check('the overlays go away', await page.evaluate(() => document.querySelector('.lab-canvas').width === 0));
    await press('Restart act'); await wait(900); const l = await now(); check('Restart act', l.act === 'armed' && l.tick < 60, `${l.act} ${l.tick}`);
    await press('Next act'); await wait(900); const m = await now(); check('Next act', m.act === 'truck' && m.tick < 60, `${m.act} ${m.tick}`);
    await press('Next act'); await wait(900); const n = await now(); check('and the next', n.act === 'drive' && n.tick < 60, `${n.act} ${n.tick}`); await shot('drive');
  },
  /** A failure that a machine player found, opened with one click. */
  async machine() {
    await page.goto(`${origin}/?lab`); await page.waitForSelector('.reports .pick');
    const note = await page.evaluate((id) => fetch(`/lab/reports/${id}/meta.json`).then((r) => r.json()).then((m) => m.note), args.report);
    await shot('list'); await page.locator('.reports .pick', { hasText: note }).first().click(); await ready();
    check('it says how far it is', /of \d+:\d\d/.test(await page.locator('.lab-watch span').textContent()));
    await page.waitForFunction(() => /Identical|Different|stopped/.test(document.querySelector('.lab-say')?.textContent ?? ''), null, { timeout: 90_000 });
    check('a machine report replays with one click', /Identical/.test(await said()), `${note}: ${await said()}`); await shot('moment');
  },
  async report() {
    await page.goto(`${origin}/?lab&play&mission=01-quiet-hours&act=armed&tier=${args.tier ?? 'high'}`); await ready();
    await page.mouse.click(600, 400); await page.keyboard.down('KeyW'); await wait(900); await page.mouse.down(); await wait(500); await page.mouse.up(); await turn(400); await wait(900); await page.keyboard.up('KeyW');
    const a = await now(); await page.keyboard.press('F8'); await wait(500); const b = await now(); await wait(300);
    check('F8 stops time and asks one thing', (await now()).tick === b.tick && await page.locator('.lab-line input').evaluate((x) => x === document.activeElement));
    const saved = page.waitForResponse((r) => r.url().endsWith('/note') && r.ok(), { timeout: 20_000 });
    await page.keyboard.type('hands: please press l. or p'); await shot('line'); await page.keyboard.press('Enter');
    const { id, note } = await (await saved).json();
    check('the line is kept as typed, and the keys in it do nothing else', note === 'hands: please press l. or p' && !(await page.locator('.panel').isVisible()), note);
    check('play goes on after Enter', (await steps(9)).tick > b.tick + 8 && a.tick > 0);
    await page.goto(`${origin}/?lab`); await page.locator('.reports .pick', { hasText: 'please press l' }).first().click(); await ready();
    await page.waitForFunction(() => /Identical|Different|stopped/.test(document.querySelector('.lab-say')?.textContent ?? ''), null, { timeout: 60_000 });
    const c = await now(); check('one click replays it to the same moment', /Identical/.test(await said()) && far(c.at, b.at) < 0.01, `${await said()} ${far(c.at, b.at).toFixed(3)} m`); await shot('moment');
    await page.locator('.lab-watch .pick', { hasText: 'Play on from here' }).click(); await wait(300);
    await page.keyboard.down('KeyS'); const d = await steps(40); await page.keyboard.up('KeyS');
    check('Play on from here', d.tick > c.tick + 25 && far(c.at, d.at) > 0.8, `${d.tick - c.tick} steps, ${far(c.at, d.at).toFixed(1)} m`);
    const second = page.waitForResponse((r) => r.url().endsWith('/lab/reports') && r.request().method() === 'POST', { timeout: 20_000 });
    await page.keyboard.press('F8'); await wait(300); await page.keyboard.type('hands: after taking over'); await page.keyboard.press('Enter');
    const next = await (await second).json(); await wait(1200); console.log('REPORTS', id, next.id);
    await page.goto(`${origin}/?lab`); await page.locator('.reports .pick', { hasText: 'after taking over' }).first().click(); await ready();
    await page.waitForFunction(() => /Identical|Different|stopped/.test(document.querySelector('.lab-say')?.textContent ?? ''), null, { timeout: 60_000 });
    check('a report made after taking over replays too', /Identical/.test(await said()), await said());
  },
};
try { await parts[part](); } catch (error) { check('the check itself', false, String(error).split('\n').slice(0, 3).join(' ')); await shot('broken').catch(() => {}); }
check('no errors on the page', !errors.length, [...new Set(errors)].slice(0, 5).join(' | '));
await browser.close(); await server?.close(); await end();
process.exit(results.every(Boolean) ? 0 : 1);
