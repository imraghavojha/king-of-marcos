// Plays a recorded fight (inputs.mjs) in a real Chrome with the real simulation worker, and says where the time goes: every pass on
// the graphics chip, every module on the main thread, every thread of the browser, garbage collection, clocks, heat and power.
// Needs only playwright-core, so it also runs on a laptop without the checkout. On the shared Mac, hold a turn (bench/page.mjs) first.
// node live.mjs --inputs 04-new-year.json --from 4500 --seconds 12 --backend gl|gpu --tier low --size 1280x720 --url http://127.0.0.1:8090/
//   --query "res=960x540&drs=0"  --passes (time single passes)  --cpu (sampling profile)  --shot file.png  --out file.json  --minutes 5  --freeze (stop time at --from, for pictures)
//   --knock (with --freeze: hides one kind of thing after the other and says what each costs)
import { execFile, spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const args = {};
for (let i = 2, key; i < process.argv.length; i++) { const a = process.argv[i]; if (a.startsWith('--')) args[key = a.slice(2)] = true; else args[key] = a; }
const linux = process.platform === 'linux', tier = args.tier ?? 'low', backend = args.backend ?? 'gl', [width, height] = (args.size ?? '1280x720').split('x').map(Number);
const url = args.url ?? 'http://127.0.0.1:8090/', record = JSON.parse(readFileSync(args.inputs)), from = Number(args.from ?? 0);
const seconds = args.minutes ? Number(args.minutes) * 60 : Number(args.seconds ?? 12);
const flags = [...(args.unpaced ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : []), '--mute-audio', '--ignore-gpu-blocklist', '--enable-precise-memory-info', '--autoplay-policy=no-user-gesture-required',
  ...(linux ? ['--use-gl=angle', '--use-angle=gl-egl', ...(backend === 'gpu' ? ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-vulkan=native', '--use-webgpu-adapter=default'] : [])] : ['--enable-unsafe-webgpu', '--use-angle=metal'])];
let gone = '';
const context = await chromium.launchPersistentContext(args.profile ?? `profiles/${backend}`, { ...(linux ? { executablePath: '/usr/bin/google-chrome' } : { channel: 'chrome' }), headless: true, serviceWorkers: 'block', args: flags, viewport: { width, height }, deviceScaleFactor: Number(args.dpr ?? 1) });
const errors = new Map(), started = Date.now(), log = (...a) => console.log(((Date.now() - started) / 1000).toFixed(1).padStart(6), ...a);
context.on('close', () => { gone = 'the browser closed'; });
const watch = (page) => { page.on('crash', () => { gone = 'the page crashed'; }); const note = (t) => errors.set(t.slice(0, 300), (errors.get(t.slice(0, 300)) ?? 0) + 1); page.on('pageerror', (e) => note(String(e))); page.on('console', (m) => { if (m.type() === 'error') note(m.text()); }); };

/** In the page, before the game: the pilot's inputs replace the keyboard, tick for tick. */
function replay({ inputs }) {
  const wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x));
  // The game takes a few steps before its first picture. They get the first inputs, and `base` moves on once forward() has caught up.
  let game, at = 0, base = 0;
  const row = (n) => inputs[Math.min(Math.max(n, 0), inputs.length - 1)];
  const frame = (f) => { const [moveX, moveY, yaw, pitch, buttons, weaponSlot] = row(base + f.seq - 1); return { seq: f.seq, moveX, moveY, yaw, pitch, buttons, weaponSlot }; };
  Object.defineProperty(window, '__game', { configurable: true, get: () => game, set(g) {
    game = g;
    // Every shader three.js writes, with what asked for it and how long the writing took.
    const { renderer } = g.ctx, made = window.made = [];
    renderer.debug.onNodeBuilderCreated = (builder, target) => {
      const build = builder.build, { object, material, camera } = target ?? {}, path = [];
      for (let o = object; o && o !== g.ctx.scene; o = o.parent) if (o.name) path.unshift(o.name);
      builder.build = function (...a) { const t = performance.now(), out = build.apply(this, a); made.push([+t.toFixed(1), +(performance.now() - t).toFixed(1), window.pass ?? '', path.slice(0, 3).join('/') || object?.type || '', material?.name || material?.type || '', builder.objectSpecific ? 'own' : 'shared', object?.isInstancedMesh ? 'instanced' : '', camera?.type ?? '']); return out; };
    };
    const { gpu } = window.__render, begin = gpu.begin; gpu.begin = function (name) { window.pass = name; return begin.call(this, name); };
    const { predictor, view, ctx, input } = g, step = predictor.step.bind(predictor), send = ctx.transport.send.bind(ctx.transport);
    g.send = send; g.pause(true);
    predictor.step = (f) => step(frame(f));
    ctx.transport.send = (f) => { at = base + f.seq - 1; g.sent = f.seq; const r = frame(f); if (r.weaponSlot !== input.slot) input.select(r.weaponSlot); send(r); };
    let last = performance.now();
    view.turn = () => { const now = performance.now(), k = 1 - Math.exp(-(now - last) / 70); last = now; const [, , yaw, pitch] = row(at); view.yaw += wrap(yaw - view.yaw) * k; view.pitch += (pitch - view.pitch) * k; };
    g.tick = () => at; g.rebase = (from) => { base = from - g.sent; };
  } });
}
/** Notes every shader and pipeline that is built, and big uploads, with the time they took on this thread. */
function builds() {
  const list = window.builds = [];
  const note = (owner, name, detail = () => '', least = 0) => { const original = owner?.[name]; if (!original) return; owner[name] = function (...a) { const t = performance.now(), out = original.apply(this, a), ms = performance.now() - t; if (ms >= least) list.push([+t.toFixed(1), +ms.toFixed(2), name, detail(a)]); return out; }; };
  const gpu = window.GPUDevice?.prototype, gl = window.WebGL2RenderingContext?.prototype, label = ([d]) => d?.label ?? '';
  for (const n of ['createShaderModule', 'createRenderPipeline', 'createComputePipeline', 'createRenderPipelineAsync']) note(gpu, n, label);
  note(gpu, 'createTexture', ([d]) => `${d.label ?? ''} ${[d.size?.width ?? d.size?.[0], d.size?.height ?? d.size?.[1]]}`, 1);
  note(window.GPUQueue?.prototype, 'writeBuffer', ([, , d]) => d?.byteLength ?? 0, 1); note(window.GPUQueue?.prototype, 'writeTexture', () => '', 1);
  for (const n of ['compileShader', 'linkProgram']) note(gl, n);
  for (const n of ['getProgramParameter', 'getShaderParameter', 'getProgramInfoLog', 'getUniformBlockIndex', 'getActiveUniform', 'getUniformLocation', 'bufferData', 'bufferSubData', 'texSubImage2D', 'texSubImage3D', 'compressedTexSubImage3D', 'texImage2D', 'readPixels', 'getBufferSubData', 'getQueryParameter', 'clientWaitSync', 'drawElements', 'drawElementsInstanced', 'drawArrays', 'generateMipmap', 'checkFramebufferStatus', 'getError', 'getParameter', 'fenceSync', 'getSyncParameter', 'clear', 'invalidateFramebuffer', 'blitFramebuffer', 'finish', 'flush']) note(gl, n, () => '', 1);
}
/** Runs the simulation alone up to the wanted moment, drawing now and then so that the picture keeps up. */
async function forward({ from, inputs, freeze }) {
  const g = window.__game, { ctx, predictor } = g, { renderer } = ctx, loop = renderer.getAnimationLoop(), answer = predictor.answer.bind(predictor);
  while (!ctx.snapshot) await new Promise(requestAnimationFrame);
  // The first view, complete, as the title card would show it. Every shader written after this is a stutter in someone's game.
  const settled = () => g.modules.every((m) => typeof m.settled === 'function' ? m.settled(ctx) : m.settled ?? true);
  for (let n = 0; n < 40 || (n < 900 && !settled()); n++) await new Promise(requestAnimationFrame);
  window.titleOver = performance.now();
  await renderer.setAnimationLoop(null);
  // Everything already sent has to be answered before the count starts.
  const wait = () => new Promise((r) => setTimeout(r, 20));
  while (ctx.snapshot.players[0].ackSeq < g.sent) await wait();
  let replies = 0, wake = () => {};
  predictor.answer = (p) => { replies++; answer(p); wake(); };
  for (let i = g.sent; i < from;) {
    const until = Math.min(from, i + 400), want = replies + until - i;
    for (; i < until; i++) { const [moveX, moveY, yaw, pitch, buttons, weaponSlot] = inputs[i]; g.send({ seq: g.sent, moveX, moveY, yaw, pitch, buttons, weaponSlot }); }
    while (replies < want) await new Promise((r) => { wake = r; });
    loop(performance.now());
    await new Promise(requestAnimationFrame);
  }
  predictor.answer = answer;
  if (from > g.sent) g.rebase(from);
  await renderer.setAnimationLoop(loop);
  if (!freeze) g.pause(false);
  return { tick: ctx.snapshot.tick, soldiers: ctx.snapshot.soldiers.count, objective: ctx.snapshot.objective?.id, health: ctx.snapshot.players[0].health };
}
/** Notes every frame for some seconds. */
async function sample({ seconds, passes, name }) {
  const g = window.__game, { ctx, modules } = g, r = window.__render, { renderer } = ctx, loop = renderer.getAnimationLoop(), undo = [];
  const rows = [], costs = {}, order = {};
  let current = {};
  const wrap = (owner, key, label) => { const original = owner[key]; if (!original) return; owner[key] = function (...a) { const t = performance.now(), out = original.apply(this, a); current[label] = (current[label] ?? 0) + performance.now() - t; return out; }; undo.push(() => { owner[key] = original; }); };
  for (const m of modules) { wrap(m, 'update', m.name); wrap(m, 'events', `${m.name}.events`); }
  wrap(ctx, 'draw', 'drawing');
  r.gpu.timings.clear(); r.gpu.profiling = passes;
  // A fixed job, before and after: how busy the machine is with other people's work. About 4 ms on an idle M1 Max.
  const yard = () => { const l = []; for (let k = 0; k < 9; k++) { const t = performance.now(); let x = 1.1; const m = new Map(); for (let i = 0; i < 60000; i++) { x = Math.sin(x) + i * 1e-3; m.set(i & 1023, x); } l.push(performance.now() - t); } return l.sort((a, b) => a - b)[4]; };
  const busyBefore = yard();
  let previous = 0; const firstTick = ctx.snapshot.tick;
  performance.mark(`${name}-start`);
  const start = performance.now();
  await new Promise((resolve) => {
    renderer.setAnimationLoop((t, ...rest) => {
      const now = performance.now(); current = {};
      loop(t, ...rest);
      const main = performance.now() - now, i = renderer.info.render;
      rows.push([+(now - start).toFixed(1), previous ? +(now - previous).toFixed(1) : 0, +main.toFixed(2), +(r.gpu.total ?? 0).toFixed(2), i.drawCalls, i.triangles, +r.scale.toFixed(2), ctx.snapshot.tick, ctx.snapshot.soldiers.count]);
      for (const [k, v] of Object.entries(current)) (costs[k] ??= []).push(+v.toFixed(3));
      previous = now;
      if (now - start > seconds * 1000) resolve();
    });
  });
  performance.mark(`${name}-end`);
  await renderer.setAnimationLoop(loop);
  undo.forEach((f) => f());
  for (let i = 0; i < 90 && r.gpu.backlog; i++) await new Promise(requestAnimationFrame);
  r.gpu.profiling = false;
  const yardstick = [+busyBefore.toFixed(2), +yard().toFixed(2)];
  const s = ctx.snapshot, visible = {};
  for (let i = 0; i < s.soldiers.count; i++) { const d = Math.hypot(s.soldiers.x?.[i] - s.players[0].position[0], s.soldiers.z?.[i] - s.players[0].position[2]); if (d < 30) order.near = (order.near ?? 0) + 1; if (d < 120) order.mid = (order.mid ?? 0) + 1; }
  const built = window.builds.filter((b) => b[0] >= start && b[0] <= start + seconds * 1000 + 500).map((b) => [+(b[0] - start).toFixed(1), ...b.slice(1)]);
  const made = window.made.map((m) => [+(m[0] - start).toFixed(1), ...m.slice(1)]);
  return { yardstick, late: made.filter((m) => m[0] + start > window.titleOver).length, title: window.titleOver - start, made, built, before: window.builds.length, rows, costs, passes: Object.fromEntries(r.gpu.timings), ticks: s.tick - firstTick, objective: s.objective?.id, weather: s.weather, hour: s.hour, near: order, internal: r.frame.size.value.toArray(), output: r.frame.outputSize.value.toArray(), webgpu: r.gpu.webgpu, memory: { ...renderer.info.memory }, heap: performance.memory?.usedJSHeapSize, load: g.loadMs, position: s.players[0].position };
}
/** One frame, draw by draw: who sends how many triangles in which pass. */
async function census() {
  const { ctx } = window.__game, { renderer } = ctx, { gpu } = window.__render, { backend, info } = renderer, loop = renderer.getAnimationLoop(), list = {}, draw = backend.draw, begin = gpu.begin;
  let pass = '?';
  gpu.begin = function (name) { pass = name; return begin.call(this, name); };
  backend.draw = function (o, i) {
    const calls = info.render.drawCalls, tris = info.render.triangles, out = draw.call(this, o, i);
    let top = o.object; const path = []; while (top && top !== ctx.scene) { if (top.name) path.unshift(top.name); top = top.parent; }
    const key = `${pass} | ${path.slice(0, 2).join('/') || o.object.type} | ${o.material.name || o.material.type}`, row = list[key] ??= [0, 0, 0];
    row[0]++; row[1] += info.render.drawCalls - calls; row[2] += info.render.triangles - tris; return out;
  };
  await new Promise((r) => renderer.setAnimationLoop((...a) => { loop(...a); r(); }));
  await renderer.setAnimationLoop(loop); backend.draw = draw; gpu.begin = begin;
  return Object.entries(list).map(([k, v]) => [k, ...v]).sort((a, b) => b[3] - a[3]);
}
/** With time standing still: leaves out one kind of thing after the other. What a pass gets cheaper by is what that kind costs. */
async function knock() {
  const { ctx } = window.__game, { renderer, scene } = ctx, { gpu } = window.__render, loop = renderer.getAnimationLoop(), before = scene.onBeforeRender, kinds = new Map();
  const middle = (l) => [...l].sort((a, b) => a - b)[l.length >> 1] ?? 0;
  for (const o of scene.children) { const k = (o.name || o.type).replace(/[:\d].*$/, '').split('/')[0].trim() || o.type; if (!kinds.has(k)) kinds.set(k, []); kinds.get(k).push(o); }
  // Large groups say more in parts.
  for (const name of ['Buildings', 'Survey and pavement']) for (const o of kinds.get(name)?.[0]?.children ?? []) { const k = `${name}/${o.name || o.type}`; if (!kinds.has(k)) kinds.set(k, []); kinds.get(k).push(o); }
  // Only what is worth asking about: the kinds that draw the most triangles.
  const weight = new Map(), { backend, info } = renderer, draw = backend.draw, kindOf = (o) => { for (const [k, list] of kinds) if (k.includes('/') && list.some((q) => q === o || q === o.parent || q === o.parent?.parent)) return k; for (; o.parent && o.parent !== scene; o = o.parent); return [...kinds].find(([, l]) => l.includes(o))?.[0]; };
  backend.draw = function (o, i) { const t = info.render.triangles, out = draw.call(this, o, i), k = kindOf(o.object); if (k) weight.set(k, (weight.get(k) ?? 0) + info.render.triangles - t); return out; };
  await new Promise((r) => renderer.setAnimationLoop((...a) => { loop(...a); r(); })); backend.draw = draw;
  const heavy = new Set([...weight].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k]) => k));
  let hidden = [];
  scene.onBeforeRender = (...a) => { before.apply(scene, a); for (const o of hidden) o.visible = false; };
  const frames = async (n) => { const main = []; await new Promise((done) => renderer.setAnimationLoop((...a) => { const t = performance.now(); loop(...a); main.push(performance.now() - t); if (main.length >= n) done(); })); return middle(main); };
  const cost = async (list) => {
    const was = list.map((o) => o.visible); hidden = list; await frames(4);
    for (let i = 0; i < 60 && gpu.backlog; i++) await new Promise(requestAnimationFrame);
    gpu.timings.clear(); gpu.profiling = true; const main = await frames(14); gpu.profiling = false;
    for (let i = 0; i < 60 && gpu.backlog; i++) await new Promise(requestAnimationFrame);
    hidden = []; list.forEach((o, i) => { o.visible = was[i]; });
    const get = (k) => middle(gpu.timings.get(k) ?? []), moving = (gpu.timings.get('Shadows, moving') ?? []).reduce((a, b) => a + b, 0) / 14;
    return [get('frame'), get('Scene'), moving, get('Transparent'), main];
  };
  const all = [await cost([])], out = [];
  for (const [k, list] of kinds) { if (!heavy.has(k)) continue; out.push([k, list.length, await cost(list)]); if (out.length % 8 === 0) all.push(await cost([])); }
  all.push(await cost([])); scene.onBeforeRender = before; await renderer.setAnimationLoop(loop);
  const base = all[0].map((_, i) => middle(all.map((a) => a[i])));
  return { base, spread: all.map((a) => +a[0].toFixed(1)), out: out.map(([k, n, c]) => [k, n, c.map((v, i) => +(base[i] - v).toFixed(2))]).sort((a, b) => b[2][0] - a[2][0]) };
}
const stats = (list) => { const s = [...list].sort((a, b) => a - b), at = (q) => s[Math.min(s.length - 1, Math.floor(q * s.length))] ?? 0; return { p50: at(0.5), p95: at(0.95), p99: at(0.99), max: at(1), mean: s.reduce((a, b) => a + b, 0) / Math.max(s.length, 1) }; };
const run = (cmd, a) => new Promise((r) => execFile(cmd, a, { encoding: 'utf8' }, (e, out, err) => r(`${out}${err}`)));

let result;
try {
  const cdpBrowser = await context.browser()?.newBrowserCDPSession?.().catch(() => null);
  const setup = await context.newPage(); watch(setup);
  await setup.goto(`${url}?only=&tier=${tier}`);
  await setup.waitForFunction(() => window.__game?.ready, null, { timeout: 150_000 });
  const missing = await setup.evaluate(() => window.__game.ctx.assets.missing?.() ?? 0);
  if (missing) { const t = Date.now(); await setup.evaluate(() => window.__game.ctx.assets.ensureAll()); log(`installed ${(missing / 1e6).toFixed(0)} MB in ${((Date.now() - t) / 1000).toFixed(1)} s`); }
  await setup.close();
  const page = await context.newPage(); watch(page);
  await page.addInitScript(builds); await page.addInitScript(replay, { inputs: record.inputs });
  const opened = Date.now();
  await page.goto(`${url}?play&mission=${record.id}&tier=${tier}&seed=${record.seed}${backend === 'gl' ? '&webgl' : ''}${args.query ? `&${args.query}` : ''}`);
  await page.waitForFunction(() => window.__game?.ready && window.__render, null, { timeout: 150_000 });
  const load = Date.now() - opened;
  // An installed game keeps running the code it was installed with. That must never be what gets measured.
  const [running, served] = await page.evaluate(async () => [window.__game.ctx.assets.build, (await (await fetch('/packs/manifest.json', { cache: 'no-store' })).json()).build]);
  if (running !== served) throw Error(`The page runs build ${running}, the server has ${served}`);
  log('ready', load, 'ms', 'build', served);
  const at = await page.evaluate(forward, { from, inputs: record.inputs, freeze: !!args.freeze });
  const near = (d) => record.steps.filter((x) => x[0] <= from + d).at(-1)?.[1], expected = near(0);
  log('at', JSON.stringify(at));
  if (from > 30 && ![near(-3), expected, near(3)].includes(at.objective)) throw Error(`The replay left the recording: ${at.objective} instead of ${expected}`);
  await page.waitForTimeout(Number(args.settle ?? 5) * 1000);
  const cdp = await context.newCDPSession(page), trace = [], tracing = !args.minutes;
  if (args.cpu) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start'); }
  if (tracing) { cdp.on('Tracing.dataCollected', ({ value }) => trace.push(...value)); await cdp.send('Tracing.start', { categories: '-*,disabled-by-default-devtools.timeline,devtools.timeline,toplevel,v8,blink.user_timing,__metadata', transferMode: 'ReportEvents' }); }
  // The machine itself, once a second.
  const machine = [];
  const read = (p) => { try { return Number(readFileSync(p, 'utf8')); } catch { return null; } };
  const meter = linux ? spawn('sudo', ['-n', 'perf', 'stat', '-a', '-x', ',', '-I', '1000', '-e', 'i915/rcs0-busy/,i915/actual-frequency/,power/energy-pkg/,power/energy-cores/,power/energy-gpu/']) : null;
  meter?.stderr.on('data', (d) => { for (const line of String(d).split('\n')) { const [t, v, , name] = line.split(','); if (name) { let row = machine.find((m) => m.t === +(+t).toFixed(0)); if (!row) machine.push(row = { t: +(+t).toFixed(0), temp: read('/sys/class/hwmon/hwmon6/temp1_input') / 1000, mhz: Math.round([0, 1, 2, 3].reduce((n, c) => n + read(`/sys/devices/system/cpu/cpu${c}/cpufreq/scaling_cur_freq`), 0) / 4000) }); row[name.replace(/.*\/(.+)\/$/, '$1')] = +v; } } });
  const got = await page.evaluate(sample, { seconds, passes: !!args.passes, name: 'live' });
  meter?.kill('SIGINT'); await run('sudo', ['-n', 'pkill', '-INT', '-x', 'perf']).catch(() => {});
  if (args.cpu) { const { profile } = await cdp.send('Profiler.stop'); writeFileSync(String(args.cpu), JSON.stringify(profile)); }
  // Kept even if the browser dies while the trace is read back.
  if (args.out) writeFileSync(`${args.out}.rows`, JSON.stringify(got));
  const threads = {}, gc = [];
  if (tracing) {
    const complete = new Promise((r) => cdp.once('Tracing.tracingComplete', r)); cdp.send('Tracing.end').catch(() => {}); await Promise.race([complete, new Promise((r) => setTimeout(r, 30_000))]);
    const names = new Map(), processes = new Map(), a = trace.find((e) => e.name === 'live-start')?.ts, b = trace.find((e) => e.name === 'live-end')?.ts;
    for (const e of trace) if (e.ph === 'M') { if (e.name === 'thread_name') names.set(`${e.pid}/${e.tid}`, e.args.name); if (e.name === 'process_name') processes.set(e.pid, e.args.name); }
    // Top level tasks only: nested ones would be counted twice.
    const by = new Map();
    for (const e of trace) if (e.ph === 'X' && e.ts >= a && e.ts < b) { const k = `${e.pid}/${e.tid}`; if (!by.has(k)) by.set(k, []); by.get(k).push(e); if (/^(Minor|Major)GC$/.test(e.name) || /^V8\.GC_(SCAVENGER|MARK_COMPACTOR)$/.test(e.name)) gc.push([names.get(k), e.name, +(e.dur / 1000).toFixed(1)]); }
    for (const [k, list] of by) { list.sort((x, y) => x.ts - y.ts || y.dur - x.dur); let end = 0, wall = 0, cpu = 0; for (const e of list) if (e.ts >= end) { wall += e.dur; cpu += e.tdur ?? 0; end = e.ts + e.dur; } const label = `${processes.get(Number(k.split('/')[0])) ?? '?'}: ${names.get(k) ?? k}`, share = (b - a) / 100, was = threads[label] ?? [0, 0]; threads[label] = [was[0] + wall / share, was[1] + cpu / share]; }
  }
  const drawn = args.census ? await page.evaluate(census) : null;
  const parts = args.knock ? await page.evaluate(knock) : null;
  if (args.shot) await page.screenshot({ path: String(args.shot), timeout: 60_000 }).catch((e) => log('no picture', String(e).slice(0, 100)));
  const gaps = got.rows.slice(1).map((r) => r[1]), col = (i) => got.rows.map((r) => r[i]);
  result = { mission: record.id, from, backend, tier, size: [width, height], query: args.query ?? '', loadMs: load, at, fps: gaps.length / (got.rows.at(-1)[0] / 1000), gap: stats(gaps), over33: gaps.filter((g) => g > 33.4).length, over50: gaps.filter((g) => g > 50).length, main: stats(col(2)), gpu: stats(col(3).filter(Boolean)), draws: stats(col(4)), triangles: stats(col(5)), scale: col(6).at(-1), simSpeed: (got.rows.at(-1)[7] - got.rows[0][7]) / 30 / (got.rows.at(-1)[0] / 1000),
    modules: Object.fromEntries(Object.entries(got.costs).map(([k, v]) => [k, { ...stats(v), perFrame: v.reduce((x, y) => x + y, 0) / got.rows.length }])), passes: Object.fromEntries(Object.entries(got.passes).map(([k, v]) => [k, stats(v)])),
    threads: Object.fromEntries(Object.entries(threads).filter(([, v]) => v[0] > 1).sort((a, b) => b[1][0] - a[1][0]).map(([k, v]) => [k, v.map((x) => +x.toFixed(1))])), gc, machine, errors: [...errors], drawn, parts, got };
  if (linux) { const ps = await run('sh', ['-c', "ps -eo pss,rss,args --sort=-rss 2>/dev/null | grep -E 'chrome.*(type=renderer|type=gpu-process)' | grep -v grep | awk '{print $1,$2,($0 ~ /gpu-process/)?\"gpu\":\"renderer\"}' | head -4"]); result.rss = ps.trim().split('\n'); }
  if (args.out) writeFileSync(String(args.out), JSON.stringify(result));
  const f = (v, n = 1) => (v ?? 0).toFixed(n), three = (s) => `${f(s.p50)}/${f(s.p95)}/${f(s.max)}`;
  console.log(`${record.id} @${from} ${backend} ${tier} internal ${got.internal} output ${got.output} webgpu=${got.webgpu} | ${got.objective} ${got.weather} soldiers ${got.rows.at(-1)[8]} near30m ${got.near.near ?? 0} near120m ${got.near.mid ?? 0}`);
  console.log(`fps ${f(result.fps, 2)} gap p50/p95/max ${three(result.gap)} | main ${three(result.main)} | gpu ${three(result.gpu)} | draws ${f(result.draws.p50, 0)} tris ${f(result.triangles.p50 / 1000, 0)}k | game speed ${f(result.simSpeed, 2)} | load ${load} ms | yardstick ${got.yardstick}`);
  console.log('modules ms/frame', Object.entries(result.modules).sort((a, b) => b[1].perFrame - a[1].perFrame).filter(([, v]) => v.perFrame > 0.05).map(([k, v]) => `${k} ${f(v.perFrame, 2)}`).join(', '));
  if (args.passes) console.log('passes p50 ms', Object.entries(result.passes).sort((a, b) => b[1].p50 - a[1].p50).map(([k, v]) => `${k} ${f(v.p50, 2)}`).join(', '));
  if (tracing) console.log('threads % wall/cpu', Object.entries(result.threads).slice(0, 9).map(([k, v]) => `${k} ${v[0]}/${v[1]}`).join(' | '), '\ngc', gc.length, 'worst', Math.max(0, ...gc.map((g) => g[2])));
  if (machine.length) console.log('machine', JSON.stringify(machine.filter((_, i) => i % Math.ceil(machine.length / 8) === 1)));
  console.log('memory', JSON.stringify(got.memory).slice(0, 300), 'heap', f(got.heap / 1e6, 0), 'rss', result.rss?.join('; '));
  { const sum = {}; for (const [, ms, name] of got.built) { const s = sum[name] ??= [0, 0, 0]; s[0]++; s[1] += ms; s[2] = Math.max(s[2], ms); } console.log('calls over 1 ms and builds [count, ms, worst]', JSON.stringify(Object.fromEntries(Object.entries(sum).sort((a, b) => b[1][1] - a[1][1]).slice(0, 10).map(([k, v]) => [k, v.map((x) => +x.toFixed(1))])))); }
  const late = got.rows.filter((r) => r[2] > Math.max(33, result.main.p50 * 2.5)).sort((a, b) => b[2] - a[2]).slice(0, 5);
  for (const r of late) console.log(`  late frame at ${r[0]} ms, main ${r[2]} ms, in it: ${got.built.filter((b) => b[0] >= r[0] - 1 && b[0] <= r[0] + r[2]).sort((a, b) => b[1] - a[1]).slice(0, 5).map((b) => `${b[2]} ${b[3]} ${b[1]}`).join('; ') || 'no builds'}`);
  { const inside = got.made.filter((m) => m[0] >= 0), sum = (l) => l.reduce((n, m) => n + m[1], 0).toFixed(0), after = got.made.filter((m) => m[0] > got.title), group = {}; for (const m of args.all ? got.made : after) { const g = group[`${m[2]} | ${m[3]} | ${m[4]} | ${m[5]} ${m[6]}`] ??= [0, 0]; g[0]++; g[1] += m[1]; }
    console.log(`shaders written: ${got.made.length} in ${sum(got.made)} ms, after the first view ${after.length} in ${sum(after)} ms, during the sample ${inside.length} in ${sum(inside)} ms`); for (const [k, [n, ms]] of Object.entries(group).sort((a, b) => b[1][1] - a[1][1]).slice(0, Number(args.made ?? 14))) console.log(`  ${n}x ${ms.toFixed(1)} ms  ${k}`); }
  if (drawn) console.log('census: objects, draws, triangles\n' + drawn.slice(0, 26).map(([k, a, b, c]) => `  ${String(a).padStart(5)} ${String(b).padStart(5)} ${String(c).padStart(8)}  ${k}`).join('\n'));
  if (parts) console.log(`what each kind costs [whole frame, Scene, moving shadows, Transparent on the chip, main thread], ms. Everything: ${parts.base.map((v) => v.toFixed(1)).join(', ')}, repeats ${parts.spread.join(' ')}\n` + parts.out.slice(0, 18).map(([k, n, c]) => `  ${c.map((v) => v.toFixed(2).padStart(6)).join(' ')}  ${k} (${n})`).join('\n'));
  if (errors.size) console.log('errors', [...errors].slice(0, 5));
  void cdpBrowser;
} catch (e) { log('FAILED', String(e).slice(0, 600)); console.log(gone, [...errors].slice(0, 6)); process.exitCode = 1; } finally { await context.close(); }
