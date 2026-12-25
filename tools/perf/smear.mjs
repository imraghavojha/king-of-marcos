// Stills in motion, for comparing two builds: does anything that moves smear? Pictures and no clock, so it shares the graphics chip with others.
// node tools/perf/smear.mjs --url http://127.0.0.1:8150/ --out refs/perf/smear/new
// Every picture adds exactly a 60th of a second to the game, however busy the computer is, so two builds show the same moment after the same number of pictures.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'; import { chromium } from 'playwright'; import { takeTurn } from '../bench/page.mjs';
const args = {}; for (let i = 2; i < process.argv.length; i += 2) args[process.argv[i].slice(2)] = process.argv[i + 1]; mkdirSync(args.out, { recursive: true });
const REPORT = 'film-01-quiet-hours-20261224-215459', STEP = 17896, only = (name) => !args.only || args.only.split(',').includes(name);
const leave = await takeTurn('picture', 3 * 3_600_000), began = Date.now(), say = (...a) => console.log(`${((Date.now() - began) / 1000).toFixed(0)} s`, ...a); let browser;
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
  const open = async (query) => {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } }); page.on('pageerror', (e) => say('!', String(e).slice(0, 300))); page.on('console', (m) => { if (m.type() === 'error') say('!', m.text().slice(0, 300)); });
    await page.route('**/lab/reports/**', (r) => { const m = /reports\/([\w-]+)\/([\w.]+)$/.exec(new URL(r.request().url()).pathname); try { return r.fulfill({ body: readFileSync(`reports/${m[1]}/${m[2]}`), contentType: 'application/json' }); } catch { return r.fulfill({ status: 404, body: '' }); } });
    await page.goto(`${args.url}?lab&play&film&loose&tier=high&drs=0&${query}`); await page.waitForFunction(() => window.__game?.ready && window.__render && window.__lab, null, { timeout: 240_000 });
    await page.evaluate(() => { __lab.time = () => (__lab.speed ? 1 / 60 : 0); document.querySelectorAll('.hud,#hud,#ui').forEach((e) => { e.style.display = 'none'; }); }); await page.waitForTimeout(1500); return page;
  };
  /** Lets the game run, by steps or by pictures, and takes the canvas while everything still moves: once it stands, the picture settles and hides the fault. */
  const take = async (page, name, { step = 0, pictures = 0 }) => {
    const got = await page.evaluate(({ step, pictures }) => new Promise((done) => {
      const lab = __lab, canvas = __game.ctx.renderer.domElement, drawn = lab.drawn; let n = 0; lab.until = Infinity; lab.speed = 1;
      lab.drawn = function (...a) { drawn.apply(lab, a); n++; if (step ? lab.tick < step : n < pictures) return; lab.drawn = drawn; const tick = lab.tick; canvas.toBlob(async (b) => { const bytes = new Uint8Array(await b.arrayBuffer()); let t = ''; for (let i = 0; i < bytes.length; i += 8192) t += String.fromCharCode(...bytes.subarray(i, i + 8192)); done({ tick, n, scale: __render.scale, gpu: __render.gpu.webgpu, png: btoa(t) }); }, 'image/png'); lab.speed = 0; };
    }), { step, pictures }); writeFileSync(`${args.out}/${name}.png`, Buffer.from(got.png, 'base64')); say(`${name}: step ${got.tick}, ${got.n} pictures, scale ${got.scale}, ${got.gpu ? 'WebGPU' : 'WebGL2'}`);
  };
  for (const s of ['1', '0.65']) if (only(`drive-${s}`)) { const page = await open(`scale=${s}&mission=01-quiet-hours&report=${REPORT}&from=${(STEP - 120) / 30}`); await take(page, `drive-${s}`, { step: STEP }); await page.close(); }
  if (only('still')) {
    const page = await open('scale=1&mission=13-bus-loop'), look = (x, z, tx, tz) => page.evaluate(([x, z, tx, tz]) => { const { camera: c, world } = __game.ctx; if (__game.view) __game.view.update = () => {}; c.position.set(x, world.groundHeight(x, z) + 2.6, z); c.fov = 62; c.updateProjectionMatrix(); c.lookAt(tx, world.groundHeight(tx, tz) + 0.8, tz); c.updateMatrixWorld(); }, [x, z, tx, tz]);
    const weather = (w) => page.evaluate((w) => __render.jump({ hour: 14.5, weather: w, wetness: 0.2, snow: 0 }), w);
    await weather('overcast'); await look(-1189, 178, -1189, 158); await page.waitForTimeout(2500); await take(page, 'd', { pictures: 120 });
    await look(-480, 125, -500, 100); await page.waitForTimeout(2500); await take(page, 'elliott', { pictures: 120 });
    // The same wall in full sun, half a second apart: do the shadows of the leaves live?
    await weather('clear'); await page.waitForTimeout(1000); await take(page, 'sun-a', { pictures: 90 }); await take(page, 'sun-b', { pictures: 30 }); await page.close();
  }
} finally { await browser?.close(); await leave(); say('done'); }
