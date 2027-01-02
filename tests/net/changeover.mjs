// A player who has one release whole, and then the next one lies at the same address. With the real game and the real folders.
//
//   node tests/net/changeover.mjs install <profile> <release>                 loads the release whole, campaign at mission 3
//   node tests/net/changeover.mjs change  <profile> <release>                 the next one at the same address, opened three times
//   node tests/net/changeover.mjs cut     <profile> <release> [megabytes] [seconds]   the same, and the line is cut after that many;
//                                                                             the player looks at the menu for so long
//
// <profile> is a new folder for the browser; copy it after `install` to try both. Each step is one job in the picture queue.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { connect, createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright';
import { takeTurn } from '../../tools/bench/page.mjs';

const [step, profile, release, megabytes = '40', menu = '0'] = process.argv.slice(2);
if (!['install', 'change', 'cut'].includes(step) || !release) { console.error('See the top of this file.'); process.exit(2); }
const PORT = 9731, BEHIND = 9732, base = `http://localhost:${PORT}`, began = Date.now();
const note = (text) => console.log(`${((Date.now() - began) / 1000).toFixed(1).padStart(6)} s  ${text}`);
const buildOf = (folder) => JSON.parse(readFileSync(join(folder, 'dist/packs/manifest.json'), 'utf8')).build;

// The address stays the same, and the line behind it can be cut at any byte.
const line = { cut: false, bytes: 0, limit: Infinity, open: new Set() };
const relay = createServer((socket) => {
  if (line.cut) return socket.destroy();
  const back = connect(BEHIND, '127.0.0.1');
  for (const s of [socket, back]) { line.open.add(s); s.on('error', () => {}); s.on('close', () => { line.open.delete(s); socket.destroy(); back.destroy(); }); }
  back.on('data', (d) => { if ((line.bytes += d.length) > line.limit && !line.cut) { cut(); } });
  socket.pipe(back); back.pipe(socket);
});
const cut = () => { line.cut = true; note(`the line is cut after ${(line.bytes / 1e6).toFixed(0)} MB`); for (const s of line.open) s.destroy(); };

let server, end, context;
try {
  mkdirSync(profile, { recursive: true });
  end = await takeTurn('picture');
  server = spawn(process.execPath, ['--experimental-strip-types', '--no-warnings', 'server/main.ts'], { cwd: resolve(release), env: { ...process.env, PORT: String(BEHIND), HOST: '127.0.0.1', LAB_REPORTS: join(tmpdir(), 'kom-changeover') }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((ok, no) => { server.stdout.once('data', ok); server.once('exit', (code) => no(new Error(`Server stopped with ${code}`))); });
  await new Promise((ok, no) => relay.once('error', no).listen(PORT, '127.0.0.1', ok));
  note(`${step}: build ${buildOf(release)} at ${base}`);
  context = await chromium.launchPersistentContext(resolve(profile), { channel: 'chrome', headless: true, viewport: { width: 960, height: 540 }, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist', '--mute-audio'] });

  const saved = (page) => page.evaluate(async () => { const m = await caches.open('kom-meta'), get = async (k) => (await m.match(k))?.text() ?? null; return { opens: await get('/current'), before: await get('/previous'), done: JSON.parse(localStorage.getItem('kom-save') ?? '{}').done?.length ?? 0 }; });
  /** The menu, the mission it offers, and until somebody can play. */
  const play = async (name, wait = 150_000) => {
    // Nobody clicks through the menu in a blink. The browser needs a moment there to find the new worker.
    const page = await context.newPage(), t = Date.now(), moves = [];
    page.on('framenavigated', (f) => { if (f === page.mainFrame()) moves.push(((Date.now() - t) / 1000).toFixed(1)); });
    page.on('pageerror', (e) => note(`  error: ${String(e).slice(0, 200)}`));
    await page.goto(base);
    await page.getByRole('button', { name: 'Play', exact: true }).click({ timeout: 30_000 });
    const offered = await page.locator('.days [aria-pressed=true], .days .chosen, .days [aria-checked=true]').first().innerText({ timeout: 3000 }).catch(() => page.locator('.days').innerText());
    await page.waitForTimeout(menu * 1000);
    await page.getByRole('button', { name: 'Start solo', exact: true }).click();
    const clicked = Date.now();
    const start = page.getByRole('button', { name: 'Start', exact: true }), alert = page.getByRole('alert');
    await start.or(alert).first().waitFor({ timeout: wait });
    const said = await alert.count() ? await alert.first().innerText() : null, ready = ((Date.now() - clicked) / 1000).toFixed(1);
    const build = await page.evaluate(() => window.__game?.ctx.assets.build ?? null);
    note(`${name}: ${said ? `it says "${said}"` : `ready ${ready} s after the click`}, plays build ${build}, mission ${new URL(page.url()).searchParams.get('mission')}, offered "${offered.replace(/\s+/g, ' ')}", page loads at ${moves.join(', ')} s, saved ${JSON.stringify(await saved(page))}`);
    return { page, build, said, start, moves };
  };
  /** Until the whole build is on the disk, watching that nobody is thrown out of the mission. */
  const whole = async (who, build, wait) => {
    const loads = who.moves.length, until = Date.now() + wait;
    await who.start.click();
    while (Date.now() < until && (await saved(who.page)).opens !== build) await who.page.waitForTimeout(1000);
    note(`  in the mission: ${JSON.stringify(await saved(who.page))}, page loads since Start: ${who.moves.length - loads}`);
  };

  if (step === 'install') {
    const first = await context.newPage();
    await first.goto(base);
    await first.evaluate(() => { localStorage.setItem('kom-settings', JSON.stringify({ tier: 'low' })); localStorage.setItem('kom-save', JSON.stringify({ version: 2, done: ['01-quiet-hours', '02-toll-road'], campaign: {}, character: 'raghav', name: '', difficulty: 'regular' })); });
    await first.close();
    await whole(await play('first visit'), buildOf(release), 200_000);
  } else {
    if (step === 'cut') line.limit = Number(megabytes) * 1e6;
    for (const name of ['first start', 'second start', 'third start']) {
      const who = await play(name).catch((e) => note(`${name}: ${String(e.message).split('\n')[0]}`));
      if (who && !who.said) await whole(who, buildOf(release), step === 'cut' ? 15_000 : name === 'first start' ? 45_000 : 5000);
      for (const page of context.pages().slice(1)) await page.close();
    }
    if (step === 'cut') {
      line.cut = false; line.limit = Infinity; note('the line is back');
      const who = await play('after that').catch((e) => note(String(e.message).split('\n')[0]));
      if (who && !who.said) await whole(who, buildOf(release), 60_000);
    }
  }
} catch (error) { note(`FAILED ${String(error.stack ?? error).slice(0, 900)}`); process.exitCode = 1; } finally {
  await context?.close().catch(() => {}); server?.kill(); relay.close(); for (const s of line.open) s.destroy(); await end?.();
}
process.exit(process.exitCode ?? 0);
