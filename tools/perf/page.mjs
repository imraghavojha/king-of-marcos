// Functions below run in Chrome. No code or instrumentation goes into the game bundle.
export function install() {
  const compiles = window.compiles = [];
  for (const method of ['createShaderModule', 'createRenderPipeline', 'createComputePipeline']) {
    const proto = window.GPUDevice?.prototype, original = proto?.[method];
    if (original) proto[method] = function (...args) {
      const t = performance.now(), value = original.apply(this, args);
      compiles.push({ method, t, ms: performance.now() - t });
      return value;
    };
  }
  const loop = requestAnimationFrame;
  let first;
  function ready() {
    if (!window.__game?.ready || !window.__game.ctx.snapshot) return loop(ready);
    window.__game.pause(true);
    first = performance.now();
    window.loadMs = first;
  }
  loop(ready);
}

export async function measure({ frames, warm, source, name, profile }) {
  const clip = JSON.parse(source);
  const game = window.__game, { ctx, modules, predictor, view } = game;
  const r = window.__render, { renderer } = ctx, { gpu } = r;
  const template = ctx.snapshot.soldiers;
  for (const { snapshot: s } of clip) {
    for (const [k, v] of Object.entries(s.soldiers)) if (Array.isArray(v) && template[k]) s.soldiers[k] = new template[k].constructor(v);
  }
  const timings = {}, samples = [], draw = ctx.draw, loop = renderer.getAnimationLoop();
  const undo = [], walls = [], calls = [], tris = [], scales = [], materials = {};
  if (profile) {
    const backend = renderer.backend, send = backend.draw;
    undo.push(() => backend.draw = send);
    backend.draw = function (obj, info) {
      if (on) {
        const mat = obj.material, mesh = obj.object;
        const key = (mat.name || mat.type) + '/' + (mesh.parent?.name || mesh.name || mesh.type);
        materials[key] = (materials[key] ?? 0) + 1;
      }
      return send.call(this, obj, info);
    };
  }
  let on = false, frame = -warm, previous, start, stopped, warmStart = performance.now();
  const note = (key, ms) => { (timings[key] ??= []).push(ms); };
  for (const mod of modules) for (const key of ['update', 'events']) {
    const orig = mod[key];
    if (!orig) continue;
    undo.push(() => mod[key] = orig);
    mod[key] = function (...args) {
      const t = performance.now();
      const value = orig.apply(this, args);
      if (on) note(mod.name + (key === 'events' ? '.events' : ''), performance.now() - t);
      return value;
    };
  }
  ctx.draw = () => {
    const t = performance.now();
    draw();
    if (on) note('drawing', performance.now() - t);
  };
  function show(s) {
    ctx.previous = ctx.snapshot;
    ctx.snapshot = s;
    ctx.environment.hour = s.hour ?? ctx.environment.hour;
    ctx.environment.weather = s.weather ?? ctx.environment.weather;
    const me = s.players[0];
    predictor.answer({ ...me, ackSeq: 1e8 });
    view.yaw = me.yaw;
    view.pitch = me.pitch;
  }
  show(clip[0].snapshot);
  ctx.previous = ctx.snapshot;
  r.render.snapWeather();
  const city = modules.find(m => m.name === 'buildings');
  const settled = () => typeof city?.settled === 'function' ? city.settled(ctx) : city?.settled;
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error('Frame timeout')), 60000);
    renderer.setAnimationLoop((...args) => {
      if (gpu.backlog > 1) return;
      try {
        if (!frame) {
          gpu.timings.clear();
          gpu.profiling = on = true;
          performance.mark(name + '-start');
          start = performance.now();
        }
        const t = performance.now();
        if (on && frame % 2 === 0 && frame / 2 < clip.length) {
          const { snapshot, events } = clip[frame / 2];
          show(snapshot);
          if (events.length) for (const m of modules) m.events?.(events, ctx);
        }
        loop(...args);
        const now = performance.now();
        if (on) {
          samples.push(now - t);
          if (previous) walls.push(t - previous);
          previous = t;
          calls.push(renderer.info.render.drawCalls);
          tris.push(renderer.info.render.triangles);
          scales.push(r.scale);
        }
        if (frame === -1 && now - warmStart < 3500 && city && !settled()) return;
        if (++frame === frames) {
          stopped = now;
          performance.mark(name + '-end');
          on = gpu.profiling = false;
          renderer.setAnimationLoop(null);
          clearTimeout(timer);
          resolve();
        }
      } catch (e) { clearTimeout(timer); renderer.setAnimationLoop(null); reject(e); }
    });
  });
  ctx.draw = draw;
  undo.forEach(fn => fn());
  await renderer.backend.device?.queue.onSubmittedWorkDone();
  for (let i = 0; i < 50 && gpu.backlog; i++) await new Promise(requestAnimationFrame);
  await new Promise(resolve => setTimeout(resolve, 40));
  await renderer.setAnimationLoop(loop);
  const shaders = window.compiles.filter(s => s.t >= start && s.t <= stopped);
  const s = clip[0].snapshot;
  return {
    name, startTick: s.tick, objective: s.objective?.id, weather: s.weather, hour: s.hour,
    peak: Math.max(...clip.map(f => f.snapshot.soldiers.count)), events: clip.reduce((n,f) => n + f.events.length, 0),
    frames, ticks: clip.map(f => f.ms), warmMs: start - warmStart, elapsed: stopped - start,
    settled: settled(), size: r.frame.size.value.toArray(), scales, calls, tris, walls,
    gpu: Object.fromEntries(gpu.timings), main: { ...timings, all: samples },
    shaders, materials, startupShaders: window.compiles.filter(s => s.t < start).length,
    gpuMemory: { ...renderer.info.memory }, loadMs: window.loadMs, mode: ctx.assets.mode,
    backend: gpu.webgpu ? 'webgpu' : 'webgl2', tier: ctx.tier, build: ctx.assets.build,
  };
}
