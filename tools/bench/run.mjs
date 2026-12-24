// Real cost of a frame: GPU time per pass from timestamp queries, main-thread time per module, memory, along a fixed flight.
// npm run bench -- --query "only=render,terrain" [--tiers low,high] [--frames 240] [--path flight.json] [--out folder] [--ref photo.jpg]
//   --path   [{ "at": [x, y, z], "to": [x, y, z], "fov": 60 }, ...]  Default: turns once around and moves 40 m ahead from the start view.
//   --still  Keeps the camera of the game instead of flying.
//   --paced  Keeps the display's 60 Hz. The GPU then lowers its clock, so the same work takes longer. For comparison only.
//   --out    Saves report.json and one picture per tier. With --ref, also a side-by-side picture.
// The route is flown once first, so that shader compiling is not counted. Vsync is off, resolution is fixed and the GPU always has
// the next frame waiting, so its clock stays up. GPU passes are charged only from where the pass before them ended: they add up.
// Other programs that use the GPU still show up. Repeat a run before trusting a difference under 10%.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { arguments_, open } from './page.mjs';

const args = arguments_();
const REFERENCE = { low: '1280x800', medium: '1600x1000', high: '1920x1200' };
const BUDGET = { low: { gpu: 5, cpu: 6 }, medium: { gpu: 14, cpu: 8 }, high: { gpu: 14, cpu: 8 } };
const FLAGS = ['--disable-gpu-vsync', '--disable-frame-rate-limit', '--enable-webgpu-developer-features', '--enable-precise-memory-info', '--js-flags=--expose-gc'];
const frames = Math.min(Number(args.frames ?? 240), 2000);
const path = args.path ? JSON.parse(await readFile(args.path, 'utf8')) : null;
const report = [];
let failed = false;

/** Runs inside the page. */
async function measure({ frames, path, still }) {
  const game = window.__game, r = window.__render;
  if (!game?.ready) return { error: 'The game did not start' };
  if (!r?.screen) return { error: 'The render module is not loaded' };
  const { ctx, modules, THREE } = game, { camera, renderer } = ctx, cpu = new Map(), wrapped = [];
  const note = (name, ms) => { if (!cpu.has(name)) cpu.set(name, []); cpu.get(name).push(ms); };
  let spent = 0, on = false, frame = 0;
  for (const module of modules) {
    if (!module.update) continue;
    const update = module.update;
    wrapped.push(() => { module.update = update; });
    module.update = (...a) => { const t = performance.now(); update.apply(module, a); const ms = performance.now() - t; spent += ms; if (on) note(module.name, ms); };
  }
  const from = { at: camera.getWorldPosition(new THREE.Vector3()), look: camera.getWorldDirection(new THREE.Vector3()), fov: camera.fov };
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  const place = (t) => {
    if (still) return;
    if (path) {
      const x = t * (path.length - 1), i = Math.min(Math.floor(x), path.length - 2), k = x - i, p = path[Math.max(i, 0)], q = path[Math.min(i + 1, path.length - 1)];
      camera.position.fromArray(p.at).lerp(a.fromArray(q.at), k); camera.fov = p.fov ?? 60;
      camera.lookAt(b.fromArray(p.to).lerp(a.fromArray(q.to), k));
    } else {
      const turn = t * Math.PI * 2, c = Math.cos(turn), s = Math.sin(turn);
      camera.position.copy(from.at).addScaledVector(from.look, 40 * Math.sin(t * Math.PI));
      camera.lookAt(a.set(from.look.x * c - from.look.z * s, from.look.y, from.look.x * s + from.look.z * c).add(camera.position));
    }
    camera.updateProjectionMatrix();
  };
  const draw = ctx.draw, warm = 80, calls = [], triangles = [], total = [];
  await new Promise((done) => {
    const limit = performance.now() + 50_000;
    ctx.draw = () => {
      if (r.gpu.backlog > 1) { spent = 0; return; }
      if (frame === warm) { r.gpu.profiling = true; on = true; }
      place(frame < warm ? frame / warm : (frame - warm) / frames);
      const t = performance.now(), before = { calls: renderer.info.render.drawCalls, tris: renderer.info.render.triangles };
      draw();
      const ms = performance.now() - t;
      if (on) { note('drawing', ms); total.push(spent + ms); }
      const now = renderer.info.render;
      if (on) { calls.push(now.drawCalls >= before.calls ? now.drawCalls : now.drawCalls); triangles.push(now.triangles); }
      spent = 0;
      if (++frame >= frames + warm || performance.now() > limit) { ctx.draw = draw; done(); }
    };
  });
  await new Promise((d) => setTimeout(d, 300));
  r.gpu.profiling = false;
  for (const undo of wrapped) undo();
  const sum = (list) => { const s = [...list].sort((x, y) => x - y); return s.length ? { median: +s[s.length >> 1].toFixed(3), p95: +s[Math.floor(s.length * 0.95)].toFixed(3), most: +s[s.length - 1].toFixed(3) } : null; };
  const gpu = Object.fromEntries([...r.gpu.timings].map(([name, list]) => {
    // Work that is spread over many frames, such as clouds, is shown as its average per frame.
    const spread = list.length < (frame - warm) * 0.8, v = sum(list);
    return [name, spread ? { ...v, median: +(list.reduce((x, y) => x + y, 0) / Math.max(1, frame - warm)).toFixed(3), spread } : v];
  }));
  const memory = renderer.info.memory, plain = {};
  for (const key in memory) if (typeof memory[key] === 'number') plain[key] = memory[key];
  return {
    backend: renderer.backend.isWebGPUBackend ? 'webgpu' : 'webgl2', frames: frame - warm,
    size: r.frame.size.value.toArray().join('x'), output: r.frame.outputSize.value.toArray().join('x'),
    gpu, main: { all: sum(total), ...Object.fromEntries([...cpu].map(([name, list]) => [name, sum(list)])) },
    draws: sum(calls), triangles: sum(triangles), memory: plain, heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
  };
}

const show = (result, tier) => {
  const { gpu, main } = result, budget = BUDGET[tier], line = (name, v, limit) => `  ${name.padEnd(24)}${v.median.toFixed(2).padStart(8)}${v.p95.toFixed(2).padStart(8)}${limit ? `   budget ${limit}` : ''}`;
  console.log(`\n${tier}  ${result.backend}  ${result.size} shown at ${result.output}  ${result.frames} frames  ${result.draws?.median} draws  ${result.triangles?.median} triangles  heap ${result.heapMB} MB`);
  console.log(`  ${'GPU ms'.padEnd(24)}  median     p95`);
  if (gpu.frame) console.log(line('all passes', gpu.frame, budget.gpu)); else console.log('  no timestamps on this backend');
  for (const [name, v] of Object.entries(gpu).filter(([name]) => name !== 'frame').sort((x, y) => y[1].median - x[1].median)) console.log(line(`  ${name}`, v));
  console.log(`  ${'Main thread ms'.padEnd(24)}  median     p95`);
  console.log(line('whole frame', main.all, budget.cpu));
  for (const [name, v] of Object.entries(main).filter(([name]) => name !== 'all').sort((x, y) => y[1].median - x[1].median)) console.log(line(`  ${name}`, v));
};

for (const tier of (args.tiers ?? 'low,high').split(',')) {
  const size = args.size ?? REFERENCE[tier] ?? REFERENCE.high;
  const session = await open({ query: `${args.query ?? ''}&tier=${tier}&res=${size}&drs=0`, size, flags: 'paced' in args ? FLAGS.slice(2) : FLAGS, kind: 'timing' });
  try {
    const result = await session.page.evaluate(measure, { frames, path, still: 'still' in args });
    const errors = session.errors();
    if (result.error) errors.push(result.error);
    report.push({ tier, ...result, errors });
    if (errors.length) { failed = true; console.log(`${tier}: ${errors.join('\n').slice(0, 2000)}`); }
    if (!result.error) show(result, tier);
    if (args.out) {
      await mkdir(args.out, { recursive: true });
      const picture = join(args.out, `${tier}.png`);
      await session.page.screenshot({ path: picture });
      if (args.ref) {
        const embed = async (file) => `data:image/${extname(file).slice(1).replace('jpg', 'jpeg')};base64,${(await readFile(file)).toString('base64')}`;
        const [ours, theirs] = await Promise.all([embed(picture), embed(args.ref)]);
        const sheet = await session.page.context().browser().newPage({ viewport: { width: 1920, height: 620 } });
        await sheet.setContent(`<body style="margin:0;display:flex;gap:4px;background:#000;height:100vh">${[ours, theirs].map((src) => `<img src="${src}" style="width:50%;height:100%;object-fit:contain">`).join('')}`);
        await sheet.waitForFunction(() => [...document.images].every((i) => i.complete));
        await sheet.screenshot({ path: join(args.out, `${tier}-beside.png`) });
      }
    }
  } finally { await session.close(); }
}
if (args.out) await writeFile(join(args.out, 'report.json'), JSON.stringify(report, null, 2));
// On this system a pipe loses what has not been read yet when the program ends.
process.stdout.write('', () => process.exit(failed ? 1 : 0));
