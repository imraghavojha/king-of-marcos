// Stills in motion, for comparing two builds: does anything that moves smear? Pictures and no clock, so it shares the graphics chip with others.
// node tools/perf/smear.mjs --builds old=http://127.0.0.1:8149/,new=http://127.0.0.1:8150/ --out refs/perf/smear [--only drive|still]
// Every picture adds exactly a 60th of a second to the game, however busy the computer is, so two builds show the same moment after the same number of pictures.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'; import { chromium } from 'playwright'; import { takeTurn } from '../bench/page.mjs';
const args = {}; for (let i = 2; i < process.argv.length; i += 2) args[process.argv[i].slice(2)] = process.argv[i + 1]; mkdirSync(args.out, { recursive: true });
const FILM = 'reports/films/01-quiet-hours/20261224-215459/film.json', STEP = 17896, builds = args.builds.split(',').map((b) => b.split('=')), only = (name) => !args.only || args.only.split(',').includes(name);
for (const [name] of builds) mkdirSync(`${args.out}/${name}`, { recursive: true });
const leave = await takeTurn('picture', 3 * 3_600_000), began = Date.now(), say = (...a) => console.log(`${((Date.now() - began) / 1000).toFixed(0)} s`, ...a); let browser;
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
  const open = async (url, query) => {
    const page = await (await browser.newContext({ viewport: { width: 1920, height: 1080 } })).newPage(); page.on('pageerror', (e) => say('!', String(e).slice(0, 300))); page.on('console', (m) => { if (m.type() === 'error') say('!', m.text().slice(0, 300)); });
    await page.goto(`${url}?lab&play&film&loose&tier=high&drs=0&${query}`); await page.waitForFunction(() => window.__game?.ready && window.__render && window.__lab, null, { timeout: 240_000 });
    await page.evaluate(() => { __lab.time = () => (__lab.speed ? 1 / 60 : 0); const { ctx } = __game; if (ctx.film) { ctx.film.stop(ctx); ctx.film.play = () => false; ctx.film.camera = () => {}; } document.querySelectorAll('.hud,#hud,#ui').forEach((e) => { e.style.display = 'none'; }); }); await page.waitForTimeout(1500); return page;
  };
  /** Lets the game run, by steps or by pictures, and takes the canvas while everything still moves: once it stands, the picture settles and hides the fault. */
  const take = async (page, name, { step = 0, pictures = 0, at, scale = 1 }) => {
    const got = await page.evaluate(({ step, pictures }) => new Promise((done) => {
      const lab = __lab, canvas = __game.ctx.renderer.domElement, drawn = lab.drawn; let n = 0; lab.until = Infinity; lab.speed = 1;
      lab.drawn = function (...a) { drawn.apply(lab, a); n++; if (step ? lab.tick < step : n < pictures) return; lab.drawn = drawn; const tick = lab.tick; canvas.toBlob(async (b) => { const bytes = new Uint8Array(await b.arrayBuffer()); let t = ''; for (let i = 0; i < bytes.length; i += 8192) t += String.fromCharCode(...bytes.subarray(i, i + 8192)); const c = __game.ctx.camera.position; done({ at: [c.x, c.y, c.z].map((v) => +v.toFixed(1)), tick, n, scale: +__render.scale.toFixed(2), gpu: __render.gpu.webgpu, png: btoa(t) }); }, 'image/png'); lab.speed = 0; };
    }), { step, pictures }); writeFileSync(`${args.out}/${name}.png`, Buffer.from(got.png, 'base64')); if (Math.hypot(got.at[0] - at[0], got.at[2] - at[1]) > 1 || got.scale !== scale) throw new Error(`${name}: the camera is at ${got.at} and the scale ${got.scale}, wanted ${at} and ${scale}`); say(`${name}: step ${got.tick}, ${got.n} pictures, scale ${got.scale}, ${got.gpu ? 'WebGPU' : 'WebGL2'}`);
  };
  /** The street around the camera has arrived. */
  const settled = (page) => page.waitForFunction(() => __game.modules.every((m) => (typeof m.settled === 'function' ? m.settled(__game.ctx) : m.settled ?? true)), null, { timeout: 25_000 }).catch(() => say('not everything has arrived'));
  // The builds load side by side, that saves half of the turn. They run one after the other.
  const each = async (scene, query, play) => { if (!only(scene)) return; const pages = await Promise.all(builds.map(([, url]) => open(url, query))); say(`${scene}: loaded`); for (const [i, page] of pages.entries()) { await play(page, builds[i][0]).catch((e) => say(`FAILED ${builds[i][0]} ${scene}: ${String(e).slice(0, 300)}`)); await page.context().close(); } };
  // The camera of a filmed drive, picture by picture, over the street as it stands. Playing the recording itself would show something else on every build.
  const path = JSON.parse(readFileSync(FILM, 'utf8')).rows.filter((r) => r[1] >= STEP - 70 && r[1] <= STEP).map((r) => [r[0], ...r.slice(2, 7)]);
  await each('drive', 'scale=1&mission=01-quiet-hours&act=drive', async (page, build) => {
    await page.evaluate(() => __render.jump({ hour: 7.4, weather: 'sunrise', wetness: 0.5, snow: 0 }));
    for (const scale of ['1', '0.65']) {
      await page.evaluate(([path, scale]) => { const { ctx, view } = __game, c = ctx.camera; ctx.params.set('scale', scale); let n = 0; view.update = () => { const t = Math.min(path[0][0] + (__lab.speed ? n++ : n) / 60, path.at(-1)[0]); let i = 1; while (i < path.length - 1 && path[i][0] < t) i++; const a = path[i - 1], b = path[i], k = Math.max(0, Math.min(1, (t - a[0]) / Math.max(1e-6, b[0] - a[0]))), at = (q) => a[q] + (b[q] - a[q]) * k; c.position.set(at(1), at(2), at(3)); c.rotation.set(at(5), at(4), 0, 'YXZ'); c.fov = 62; c.updateProjectionMatrix(); c.updateMatrixWorld(); }; }, [path, scale]);
      await page.waitForTimeout(2500); await settled(page); await take(page, `${build}/drive-${scale}`, { pictures: Math.floor((path.at(-1)[0] - path[0][0]) * 60) - 2, at: [path.at(-1)[1], path.at(-1)[3]], scale: Number(scale) });
    }
  });
  await each('still', 'scale=1&mission=13-bus-loop', async (page, build) => {
    const look = (x, z, tx, tz) => page.evaluate(([x, z, tx, tz]) => { const { camera: c, world } = __game.ctx; if (__game.view) __game.view.update = () => {}; c.position.set(x, world.groundHeight(x, z) + 2.6, z); c.fov = 62; c.updateProjectionMatrix(); c.lookAt(tx, world.groundHeight(tx, tz) + 0.8, tz); c.updateMatrixWorld(); }, [x, z, tx, tz]);
    const weather = (w) => page.evaluate((w) => __render.jump({ hour: 14.5, weather: w, wetness: 0.2, snow: 0 }), w);
    await weather('overcast'); await look(-1189, 178, -1189, 158); await page.waitForTimeout(1500); await settled(page); await take(page, `${build}/d`, { pictures: 100, at: [-1189, 178] });
    await look(-480, 125, -500, 100); await page.waitForTimeout(1500); await settled(page); await take(page, `${build}/elliott`, { pictures: 100, at: [-480, 125] });
    // The same wall in full sun, half a second apart: do the shadows of the leaves live?
    await weather('clear'); await page.waitForTimeout(500); await take(page, `${build}/sun-a`, { pictures: 80, at: [-480, 125] }); await take(page, `${build}/sun-b`, { pictures: 30, at: [-480, 125] });
  });
} finally { await browser?.close(); await leave(); say('done'); }
