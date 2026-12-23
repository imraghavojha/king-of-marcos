// Two real Chrome pages in one room: they must see each other, move, and agree on where everyone stands.
// node tests/net/coop-browser.mjs
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { takeTurn } from '../../tools/bench/page.mjs';

const port = 9100 + Math.floor(Math.random() * 500);
const game = spawn(process.execPath, ['--experimental-strip-types', '--no-warnings', 'server/main.ts'], { env: { ...process.env, PORT: String(port), HOST: '127.0.0.1' }, stdio: ['ignore', 'pipe', 'inherit'] });
let vite, browser, end;
try {
  await new Promise((resolve, reject) => { game.stdout.once('data', resolve); game.once('exit', (code) => reject(new Error(`Server stopped with ${code}`))); });
  vite = await createServer({ logLevel: 'error', server: { port: port + 600, strictPort: false, hmr: false } });
  await vite.listen();
  end = await takeTurn('picture');
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--mute-audio'] });
  const errors = [], base = `http://localhost:${vite.config.server.port}/?only=ui&play&server=${encodeURIComponent(`ws://127.0.0.1:${port}/ws`)}`;
  const open = async (query) => {
    const page = await (await browser.newContext({ viewport: { width: 640, height: 360 } })).newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(`${base}&${query}`);
    await page.waitForFunction(() => window.__game?.ctx.snapshot, null, { timeout: 40_000 });
    return page;
  };
  const host = await open('host=yard'), code = await host.evaluate(() => window.__game.net.code), guest = await open(`join=${code}`);
  await host.waitForFunction(() => window.__game.ctx.snapshot.players.length === 2, null, { timeout: 8000 });
  await guest.evaluate(() => { window.__worst = 0; const g = window.__game; g.input.scripted = { moveX: 0, moveY: 1, yaw: 0, pitch: 0 }; setInterval(() => { window.__worst = Math.max(window.__worst, g.predictor.lastError); }, 5); });
  await guest.waitForTimeout(2000);
  await guest.evaluate(() => { window.__game.input.scripted.moveY = 0; });
  await guest.waitForTimeout(800);
  const where = (page, id) => page.evaluate((who) => window.__game.ctx.snapshot.players.find((p) => p.id === who).position, id);
  const id = await guest.evaluate(() => window.__game.ctx.transport.playerId), seen = await where(host, id), own = await guest.evaluate(() => window.__game.predictor.current.position);
  const start = await guest.evaluate(() => window.__game.ctx.level.mission.start), apart = Math.hypot(...seen.map((v, i) => v - own[i])), walked = Math.hypot(own[0] - start[0], own[2] - start[2]);
  const report = { code, players: await guest.evaluate(() => window.__game.ctx.snapshot.players.length), walked: +walked.toFixed(2), apart: +apart.toFixed(3), worstCorrection: +(await guest.evaluate(() => window.__worst)).toFixed(3), soldiers: await guest.evaluate(() => window.__game.ctx.snapshot.soldiers.count), latency: await guest.evaluate(() => Math.round(window.__game.net.latencyMs)), errors };
  console.log(JSON.stringify(report));
  assert.ok(walked > 6, 'the guest walked');
  assert.ok(apart < 0.1, 'both pages agree where the guest is');
  assert.ok(report.worstCorrection < 0.3, 'prediction holds online');
  assert.deepEqual(errors, []);
} finally {
  await browser?.close(); await vite?.close(); await end?.(); game.kill();
}
process.exit(0);
