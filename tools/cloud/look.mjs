// Pictures of the real game on a machine without a graphics chip. The processor draws them, so everything that only costs time is off.
//   node tools/cloud/look.mjs --stage north-colorado,north-pecos --views views.json --out <folder>
// views.json: [{ "id", "from": [x,y,z], "to": [x,y,z], "fov": 60, "hour": 14, "day": 5, "weather": "clear", "set": { "north-colorado": "occupied" }, "lamps": true }]
// How to use it and what it cannot show: tools/cloud/README.md.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { availableParallelism, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const repo = fileURLToPath(new URL('../../', import.meta.url)).replace(/\/$/, ''), started = performance.now();
const seconds = (from = started) => `${((performance.now() - from) / 1000).toFixed(1)} s`, say = (text) => console.log(`[${seconds()}] ${text}`);
const args = { size: '960x600', samples: '4', detail: '0.67', tier: 'low' };
for (let i = 2; i < process.argv.length; i++) if (process.argv[i].startsWith('--')) args[process.argv[i].slice(2)] = process.argv[i + 1]?.startsWith('--') ?? true ? true : process.argv[++i];
if (!args.views || !args.out) { console.error('node tools/cloud/look.mjs [--stage slug,slug] --views views.json --out folder [--size 960x600] [--samples 4] [--detail 0.67] [--no-plants] [--time]'); process.exit(2); }
const views = JSON.parse(await readFile(args.views, 'utf8')), out = resolve(args.out), slugs = typeof args.stage === 'string' ? args.stage.split(',').filter(Boolean) : [];
await mkdir(out, { recursive: true });

const run = (command, list, env = {}) => new Promise((done, fail) => {
  const child = spawn(command, list, { cwd: repo, env: { ...process.env, ...env } }); let text = '';
  child.stdout.on('data', (d) => { text += d; }); child.stderr.on('data', (d) => { text += d; });
  child.on('close', (code) => (code ? fail(new Error(`${command} ${list.join(' ')}\n${text.slice(-2000)}`)) : done(text)));
});

/** A private copy of the city with these buildings in it. One folder per set of buildings, so that two runs never mix. */
async function stage() {
  if (!slugs.length) return null;
  const root = join(tmpdir(), `king-of-marcos-look-${createHash('sha1').update(repo + [...slugs].sort().join()).digest('hex').slice(0, 10)}`), queue = [...slugs];
  await Promise.all(Array.from({ length: Math.max(1, availableParallelism() - 1) }, async () => { for (let s; (s = queue.shift());) await run('python3', [`tools/city/heroes/${s}/model.py`]); }));
  const text = await run('node', ['--experimental-strip-types', '--no-warnings', 'tools/city/heroes/quad-kit/stage.ts', ...slugs], { GAME_ROOT: root });
  if (text.includes('BROKEN')) throw new Error(text);
  return root;
}

/** While the pack `looks` is not here: every material plain, in its true colour, a little rough. BC7 mode 6 with one colour per block. */
function plain(url) {
  const kind = url.match(/city\/buildings\/textures\/(low|medium\/high|preview)\/([ab])\.bc7$/);
  if (!kind) return null;
  const layers = JSON.parse(readFileSync(join(repo, 'src/client/world/buildings/palette.json'), 'utf8')).layers.length, size = { low: 512, 'medium/high': 1024, preview: 256 }[kind[1]];
  let bytes = 0; for (let n = size; n >= 1; n >>= 1) bytes += Math.max(n, 4) ** 2 * layers;
  let bits = 64n, at = 7n; const put = (value, width) => { bits |= BigInt(value) << at; at += BigInt(width); };
  for (const v of kind[2] === 'a' ? [160, 160, 160, 128] : [128, 128, 205, 255]) { put(v >> 1, 7); put(v >> 1, 7); }
  const block = Buffer.alloc(16); block.writeBigUInt64LE(bits & 0xffffffffffffffffn, 0); block.writeBigUInt64LE(bits >> 64n, 8);
  return Buffer.alloc(bytes, block);
}

const root = await stage(); say(slugs.length ? `staged ${slugs.join(', ')}` : 'the city as it is built');
const built = join(root ?? repo, 'assets/built'), textures = existsSync(join(built, 'city/buildings/textures')), plants = !args['no-plants'] && existsSync(join(built, 'vegetation/plants.json'));
if (!textures) say('no wall textures here (tools/cloud/setup.sh --looks): walls are plain in their true colours');
if (!plants) say('no plants in these pictures');

const [width, height] = args.size.split('x').map(Number), [w, h] = [width, height].map((n) => Math.round(n * Number(args.detail) / 8) * 8);
const server = await createServer({
  ...(root ? { root, cacheDir: join(root, '.vite'), resolve: { preserveSymlinks: true } } : {}), configFile: `${root ?? repo}/vite.config.ts`, logLevel: 'silent',
  server: { port: 5900 + process.pid % 90, strictPort: false, hmr: false, watch: null, fs: { strict: false } },
  plugins: [{ name: 'plain-walls', configureServer(s) { s.middlewares.use((request, response, next) => { const data = textures ? null : plain(request.url ?? ''); if (data) response.end(data); else next(); }); } }],
});
let browser, failed = false;
try {
  await server.listen();
  browser = await chromium.launch({
    executablePath: existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, headless: true,
    args: ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
  });
  const page = await browser.newPage({ viewport: { width: w, height: h } }), problems = new Map(), note = (text) => problems.set(text, (problems.get(text) ?? 0) + 1);
  page.on('console', (m) => { if (m.type() === 'error') note(m.text().slice(0, 400)); else if (m.text().startsWith('LOOK')) say(m.text().slice(5)); });
  page.on('pageerror', (e) => note(String(e).slice(0, 400)));
  // The game starts drawing as soon as it is ready. Every frame of that would cost seconds and nobody sees it.
  await page.addInitScript(() => { let game; Object.defineProperty(window, '__game', { get: () => game, set(value) { game = value; window.lookDraw = game.ctx.draw; game.ctx.draw = () => {}; } }); });
  const first = views[0], start = first.from.map((v) => +v.toFixed(2)).join();
  await page.goto(`http://localhost:${server.config.server.port}/?only=render,terrain,buildings${plants ? ',vegetation' : ''}&play&mission=walk:${start}&tier=${args.tier}&seed=1&nojitter&res=${w}x${h}&hour=${first.hour ?? 14}&day=${first.day ?? 5}&weather=${first.weather ?? 'clear'}${args.gl ? '&webgl' : ''}`);
  await page.waitForFunction(() => window.__game?.ready, null, { timeout: 90_000, polling: 100 }).catch(() => { throw new Error(`The game did not start.\n${[...problems.keys()].join('\n')}`); });
  say('the game runs');
  // Lamps as the game hangs them, from every building in the stage that has a lights.json.
  const lamps = slugs.flatMap((slug) => { const file = join(repo, 'tools/city/heroes', slug, 'lights.json'); return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).lights : []; });
  await page.addScriptTag({ content: `window.lookLamps = ${JSON.stringify(lamps)};` });
  await page.evaluate(prepare, { first: [first.hour ?? 14, first.day ?? 5, first.weather ?? 'clear'].join(), samples: Number(args.samples), width, height, time: !!args.time });
  for (const view of views) {
    const begun = performance.now(), result = await page.evaluate((v) => window.look(v), view);
    await writeFile(join(out, `${view.id}.png`), Buffer.from(result.png.split(',')[1], 'base64'));
    say(`${view.id}.png  ${seconds(begun)}: ${result.text}`);
  }
  for (const [text, count] of problems) { failed = true; console.log(`error${count > 1 ? ` (${count} times)` : ''}: ${text}`); }
} catch (error) { failed = true; console.error(String(error?.message ?? error).replace(/\n\s+at [^]*/, '')); } finally { await browser?.close(); await server.close(); }
say('done');
process.exit(failed ? 1 : 0);

/** Runs in the page. Stops the game and gives `look(view)`, which returns one picture. */
async function prepare({ first, samples, width, height, time }) {
  const { render } = await import('/src/client/render/api.ts'), { city } = await import('/src/client/world/buildings/api.ts');
  const { ctx, view, input, modules } = window.__game, inner = window.__render, cam = ctx.camera, canvas = ctx.renderer.domElement, tick = () => new Promise((done) => requestAnimationFrame(done));
  while (!ctx.snapshot || !ctx.local) await tick();
  window.__game.pause(true);
  input.scripted = { moveX: 0, moveY: 0, yaw: 0, pitch: 0 };
  render.motionBlur = false;
  // The world gets ready without drawing anything. Only the frames of a picture are drawn.
  const draw = window.lookDraw, idle = () => {};
  let shown = first;
  // Shaders are made when something is first seen, not for everything in the city in advance.
  inner.parade.active = false; inner.parade.queue.length = 0;
  inner.gpu.profiling = time;
  const wait = inner.gpu.webgpu ? () => ctx.renderer.backend.device.queue.onSubmittedWorkDone() : async () => { const gl = ctx.renderer.backend.gl; gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); };
  const dressed = new Map();
  let burning = [], shift = [0, 0];
  const settled = () => modules.every((m) => m.name === 'render' || (typeof m.settled === 'function' ? m.settled(ctx) : m.settled ?? true));
  window.look = async (v) => {
    const t0 = performance.now(), { from, to, fov = 60, hour = 14, day = 5, weather = 'clear', set = null, lamps = true } = v;
    shift = [0, 0];
    view.update = () => { cam.position.fromArray(from); cam.lookAt(...to); cam.fov = fov; cam.setViewOffset(canvas.width, canvas.height, ...shift, canvas.width, canvas.height); cam.updateMatrixWorld(); };
    view.update();
    const light = [hour, day, weather].join();
    if (light !== shown) { shown = light; Object.assign(ctx.environment, { hour, day, weather }); await inner.jump({ hour, day, weather }); }
    // Sets are the occupation's things in a building. Only those a view asks for are there: { "north-colorado": "occupied" }, or true for every one.
    for (const [slug, names] of Object.entries(ctx.level.cityIndex.sets ?? {})) {
      const wanted = set === true ? Object.keys(names) : [set?.[slug] ?? []].flat();
      for (const name of wanted) if (!names[name]) throw new Error(`${slug} has no set ${name}. It has: ${Object.keys(names).join(', ')}`);
      for (const name of Object.keys(names)) { const key = `${slug}/${name}`, on = wanted.includes(name); if (dressed.get(key) !== on) { dressed.set(key, on); if (on) city.showSet(slug, name); else city.hideSet(slug, name); } }
    }
    burning.forEach((l) => l.remove());
    burning = (Array.isArray(lamps) ? lamps : lamps ? window.lookLamps : []).filter((l) => Math.hypot(...l.position.map((p, i) => p - from[i])) < l.radius + 60)
      .map(({ position, color, candela, radius }) => render.lights.add({ position, color, candela, radius }));
    if (v.eval) await new Function('game', `return (async () => { ${v.eval} })()`)(window.__game);
    const tj = performance.now(), slow = {}; let still = 0, frames = 0;
    if (time) for (const m of modules) if (!m.timed) { m.timed = true; const update = m.update; m.update = (dt, c) => { const t = performance.now(); update?.call(m, dt, c); slow[m.name] = (slow[m.name] ?? 0) + performance.now() - t; }; }
    while (still < 4 && frames < 2400) { await tick(); frames++; still = frames > 12 && settled() ? still + 1 : 0; }
    const t1 = performance.now(), parts = [];
    if (time) console.log(`LOOK light ${Math.round(tj - t0)} ms, settling ${Math.round(t1 - tj)} ms, of that ${JSON.stringify(slow, (k, x) => typeof x === 'number' ? Math.round(x) : x)}`);
    render.staticChanged(); if (render.sun) render.sun.always = true;
    inner.post.reset();
    const paper = new OffscreenCanvas(width, height), pen = paper.getContext('2d', { willReadFrequently: true }), sum = new Float32Array(width * height * 4);
    pen.imageSmoothingQuality = 'high';
    const paint = async () => { const t = performance.now(); let done; ctx.draw = () => { ctx.draw = idle; draw(); done = createImageBitmap(canvas); }; while (!done) await tick(); const picture = await done; await wait(); parts.push(Math.round(performance.now() - t)); return picture; };
    ctx.params.set('scale', '0.2');
    // Three small frames for the eye to get used to the light, then the picture: the mean of a few frames, each shifted by part of a pixel.
    for (let i = 0; i < 3 && (inner.post.measured?.id ?? 0) < 2; i++) { (await paint()).close(); await new Promise((done) => setTimeout(done, 30)); if (render.sun) render.sun.always = false; }
    ctx.params.set('scale', '1');
    for (let i = 0; i < samples; i++) {
      // Evenly spread over the pixel, whatever their number.
      shift = [(i + 0.5) / samples - 0.5, ((i * 0.618034 + 0.5) % 1) - 0.5];
      render.cut();
      const picture = await paint(), x = shift[0] * width / canvas.width, y = shift[1] * height / canvas.height;
      pen.drawImage(picture, 0, 0, width, height); pen.drawImage(picture, x, y, width, height); picture.close();
      const { data } = pen.getImageData(0, 0, paper.width, paper.height); for (let k = 0; k < data.length; k++) sum[k] += data[k];
    }
    const image = pen.createImageData(paper.width, paper.height); for (let k = 0; k < sum.length; k++) image.data[k] = sum[k] / samples + 0.5; pen.putImageData(image, 0, 0);
    const blob = await paper.convertToBlob({ type: 'image/png' }), png = await new Promise((done) => { const r = new FileReader(); r.onload = () => done(r.result); r.readAsDataURL(blob); });
    if (time) { const list = [...inner.gpu.timings].map(([name, ms]) => [name, ms.reduce((a, b) => a + b, 0) / ms.length, ms.length]).sort((a, b) => b[1] - a[1]); console.log(`LOOK ${list.map(([n, ms, c]) => `${n} ${ms.toFixed(0)}x${c}`).join(', ')}`); inner.gpu.timings.clear(); }
    return { png, text: `world ready after ${((t1 - t0) / 1000).toFixed(1)} s (${frames} turns${frames >= 2400 ? ', NOT SETTLED' : ''}), frames ${parts.join(' ')} ms` };
  };
}
