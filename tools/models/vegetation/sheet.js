// Runs inside the page through `shot.mjs --eval`: renders several views and lays them out as one picture, with frame cost under each.
// Prefix this file with `const VIEWS = [...]` and optionally `const COLS = 2, SIZE = [1200, 700], COST = true;`
const { ctx, modules, THREE } = game, veg = modules.find((m) => m.name === 'vegetation'), { renderer } = ctx, gpu = renderer.backend.device;
renderer.setAnimationLoop(null);
const [w, h] = SIZE, rows = Math.ceil(VIEWS.length / COLS), page = document.createElement('canvas'), g = page.getContext('2d'), wait = (ms) => new Promise((r) => setTimeout(r, ms));
page.width = COLS * w; page.height = rows * h; Object.assign(page.style, { position: 'fixed', inset: 0, width: '100vw', height: '100vh', zIndex: 9, objectFit: 'contain', background: '#000' }); document.body.append(page);
renderer.setSize(w, h, false); ctx.camera.aspect = w / h;
const frame = (dt = 1 / 60) => { for (const m of modules) m.update?.(dt, ctx); if (ctx.draw) ctx.draw(); else renderer.render(ctx.scene, ctx.camera); };
const done = () => gpu ? gpu.queue.onSubmittedWorkDone() : wait(30);
const timer = new THREE.GPUTimer(renderer);
const BATCH = 5, once = async () => { frame(0.001); timer.begin(); for (let k = 0; k < BATCH; k++) frame(0.001); const t = timer.end(); await done(); return ((await t)?.delta ?? 0) / BATCH; };
// Lower-quartile GPU time of a frame with each part of the vegetation left out in turn, shadow passes included. Taking turns, and batches of frames, keep the GPU at one clock speed; the quartile ignores moments when other programs use it.
const costs = async (parts, n = 24) => {
  const times = Object.fromEntries(['all', ...Object.keys(parts)].map((k) => [k, []]));
  for (let k = 0; k < n; k++) { times.all.push(await once()); for (const [name, hide] of Object.entries(parts)) { const back = hide(); times[name].push(await once()); back(); } }
  return Object.fromEntries(Object.entries(times).map(([k, l]) => [k, l.sort((a, b) => a - b)[n >> 2]]));
};
const without = (list, key = 'visible') => () => { const was = list.map((m) => m[key]); for (const m of list) m[key] = false; return () => list.forEach((m, q) => { m[key] = was[q]; }); };
for (let i = 0; i < VIEWS.length; i++) {
  const view = VIEWS[i]; veg.standin?.set(view); for (let k = 0; k < 40; k++) { frame(); await wait(4); } if (view.run) await view.run(veg, frame, wait, ctx);
  let text = ''; const r = veg.report();
  if (COST) {
    const cpu0 = performance.now(); for (let k = 0; k < 60; k++) veg.update(0.001, ctx); const cpu = (performance.now() - cpu0) / 60, c = veg.group.children;
    const t = await costs({ veg: without([veg.group]), bark: without([c[0]]), leaf: without([c[1]]), far: without([c[2]]), grass: without(c.slice(3)), shadows: without(c, 'castShadow') });
    text = Object.entries(t).map(([k, x]) => `${k} ${(k === 'all' ? x : t.all - x).toFixed(2)}`).join(' ') + ` cpu ${cpu.toFixed(2)} | `; for (let k = 0; k < 16; k++) { frame(); await wait(8); }
  }
  await done(); frame(); g.drawImage(renderer.domElement, (i % COLS) * w, Math.floor(i / COLS) * h, w, h);
  g.fillStyle = '#000a'; g.fillRect((i % COLS) * w, Math.floor(i / COLS) * h, w, 20); g.fillStyle = '#fff'; g.font = '14px monospace'; g.fillText(`${text}near ${r.near} ${(r.nearTriangles / 1e3) | 0}k far ${r.far} grass ${(r.grassTriangles / 1e3) | 0}k ${r.megabytes}MB`, (i % COLS) * w + 6, Math.floor(i / COLS) * h + 15);
  console.info('view', i, text);
}
renderer.setSize(8, 8, false);
