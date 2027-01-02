// The card of a mission and the pause, with its opening film behind them, in a real page with real keys and without a graphics chip.
//   KOM_QUICK=1 sh tools/heavy.sh node tests/client/start-keys-browser.mjs        ALL=1 lists everything that fails.
import assert from './assert-all.mjs';
import { hudPage } from './hud-page.mjs';

const { page, errors, close } = await hudPage('start-keys');
try {
  await page.evaluate(async () => {
    const [{ Film }, { titleCard, pauseScreen }, T] = await Promise.all([import('/src/client/stage/film/film.ts'), import('/src/client/ui/menu.ts'), import('/node_modules/three/build/three.webgpu.js')]);
    const ui = document.querySelector('#ui'), me = { id: 0, position: [0, 0, 0], health: 100, stance: 'stand' };
    const ctx = { ui, scene: new T.Scene(), camera: new T.PerspectiveCamera(60, 1.6), snapshot: { tick: 1, players: [me], soldiers: { count: 0, x: [], y: [], z: [], anim: [], pose: [] } }, transport: { playerId: 0 }, local: { state: me, position: me.position, yaw: 0, pitch: 0 } };
    const film = new Film(); film.init(ctx);
    const scene = { place: { origin: [0, 0, 0], yaw: 0 }, control: 60, home: [60, 61], facing: [0, 0], shots: [{ at: 0, eye: [[0, [0, 1, 0]]], look: [[0, [0, 1, -2]]], lens: [[0, 25]] }] };
    let last = performance.now();
    (function frame(now) { ctx.snapshot.tick++; film.camera(Math.min(0.1, Math.max(0, (now ?? last) - last) / 1000), ctx); last = now ?? last; requestAnimationFrame(frame); })();
    window.__begin = () => { film.play(scene, ctx); window.__started = false; const card = titleCard(ui, '01-quiet-hours'); void card.start().then(() => { window.__started = true; card.open(); }); };
    window.__pause = () => { window.__menu ??= pauseScreen(ui, { resume() { window.__menu.show(false); }, code: () => null, leave() {}, again() {} }); window.__menu.show(true); };
    window.__state = () => ({ started: window.__started, film: film.holds, menu: !!window.__menu?.open });
  });
  const state = () => page.evaluate(() => window.__state());
  for (const key of ['Enter', 'Space', 'KeyE', 'NumpadEnter']) {
    await page.evaluate(() => window.__begin()); await page.waitForTimeout(150);
    // He holds it a little: that starts the mission and does not skip its film as well.
    await page.keyboard.down(key); for (let i = 0; i < 12; i++) { await page.waitForTimeout(55); if (key !== 'Space') await page.keyboard.down(key); } await page.keyboard.up(key); await page.waitForTimeout(100);
    assert.deepEqual(await state(), { started: true, film: true, menu: false }, `${key} on Start`);
    await page.evaluate(() => window.__pause()); await page.waitForTimeout(100);
    await page.keyboard.press(key); await page.waitForTimeout(100); assert.deepEqual(await state(), { started: true, film: true, menu: false }, `${key} on Resume`);
    await page.evaluate(() => window.__pause()); await page.keyboard.press('Escape'); assert.equal((await state()).menu, false, 'Esc in the pause');
    await page.evaluate(() => window.__pause()); await page.keyboard.press('KeyS'); await page.keyboard.press(key); await page.waitForTimeout(60);
    assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Cancel', `${key} on Last checkpoint`); await page.evaluate(() => window.__menu.show(false));
  }
  // And without anything in front of it the film is skipped as before.
  await page.keyboard.down('Space'); await page.waitForTimeout(700); await page.keyboard.up('Space'); assert.equal((await state()).film, false, 'a held key skips');
  assert.deepEqual(errors, []);
  console.log('ok');
} finally { await close(); }
