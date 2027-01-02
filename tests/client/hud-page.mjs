// The game's own signs on the screen in a real page, without a picture behind them and without a graphics chip. What the game would say is in window.__ctx, and every drawn frame asks it.
import { chromium } from 'playwright';
import { createServer } from 'vite';

export async function hudPage(name, height = 720) {
  const vite = await createServer({ cacheDir: `node_modules/.vite-${name}`, logLevel: 'error', server: { host: '127.0.0.1', port: 0, strictPort: false, hmr: false } });
  let browser;
  const close = async () => { await browser?.close(); await vite.close(); };
  await vite.listen();
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--disable-gpu'] });
  const page = await browser.newPage({ viewport: { width: 1280, height } }), errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`http://127.0.0.1:${vite.httpServer.address().port}/`);
  await page.locator('#ui button').first().waitFor({ timeout: 60_000 });
  await page.evaluate(async () => {
    const { create } = await import('/src/client/ui/index.ts'), T = await import('/node_modules/three/build/three.webgpu.js');
    const ui = document.querySelector('#ui'), camera = new T.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 900), hud = create();
    camera.position.set(0.5, 2, 4); camera.lookAt(0, 1.4, -10); camera.updateMatrixWorld();
    const player = (id, character, position) => ({ id, character, position, velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'pistol', ammo: 15, reserve: 0, vehicle: null, aiming: false, reloading: false });
    const me = player(0, 'raghav', [0, 0, 0]), army = { count: 0, id: [], x: [], y: [], z: [], anim: [] };
    const snapshot = { tick: 1, players: [me, player(1, 'aadin', [0, 0, -9]), player(2, 'mohit', [0.1, 0, -10]), player(3, 'dhruv', [-0.1, 0, -11])], soldiers: army, vehicles: [], props: [{ id: 'lamp', position: [0, 1, -1.5], active: true }], people: [], pickups: [], objective: { id: 'a', goal: 'Load the truck', target: [0, 0, -60] } };
    const film = { names: true, holds: false };
    const ctx = window.__ctx = { ui, camera, film, snapshot, previous: null, alpha: 1, local: { state: me }, transport: { playerId: 0 }, level: { mission: { id: 'x', areas: {}, props: [{ id: 'lamp', says: 'Hold: light the lamp', via: 'use', work: 1 }] } } };
    window.__hud = hud; ui.replaceChildren(); hud.init(ctx);
    // Every drawn frame is looked at, not only the moment a test asks for: two texts in one corner may be there for a second only.
    const seen = window.__seen = { both: 0, frames: 0 }, has = (q) => +getComputedStyle(document.querySelector(q) ?? document.body).opacity;
    const name = document.createElement('div'); name.className = 'name'; ui.append(name);
    (function frame() { hud.update(1 / 60, ctx); seen.frames++; if (film.names && has('.goal') > 0.02) seen.both++; requestAnimationFrame(frame); })();
  });
  const shot = (file) => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/${file}.png` });
  return { page, errors, close, shot, has: (q, c) => page.evaluate(([q, c]) => document.querySelector(q).classList.contains(c), [q, c]), text: (q) => page.locator(q).innerText(), shown: () => page.evaluate(() => document.querySelector('.mark').style.display === '') };
}
