// What a frame costs while several buildings come down together.
//   node --experimental-strip-types tools/city/buildings/collapse.mjs [--tiers low,high] [--count 6] [--at -190,530]
import { readFile } from 'node:fs/promises';
import { arguments_, open } from '../../bench/page.mjs';
import { Structure, loadCityTile } from '../../../src/shared/city-load.ts';

const args = arguments_(), built = new URL('../../../assets/built/city/buildings/', import.meta.url), [X, Z] = (args.at ?? '-190,530').split(',').map(Number);
const index = JSON.parse(await readFile(new URL('index.json', built), 'utf8'));
const chosen = index.buildings.map((e, id) => ({ e, id, d: Math.hypot((e.min[0] + e.max[0]) / 2 - X, (e.min[2] + e.max[2]) / 2 - Z) })).filter(({ e }) => !e.hero && e.panels > 150 && e.panels < 1200).sort((a, b) => a.d - b.d).slice(0, Number(args.count ?? 6));
const events = [];
let panels = 0;
for (const { e, id } of chosen) {
  const file = await readFile(new URL(`tiles/${e.tile}.bin`, built)), b = loadCityTile(file.buffer.slice(file.byteOffset, file.byteOffset + file.length)).buildings.find((q) => q.id === id), s = new Structure(b);
  const ground = b.panels.flatMap((p, i) => (p.storey === 0 && ['wall', 'partition', 'column'].includes(p.kind) ? [i] : [])), fell = s.remove(ground);
  events.push({ type: 'collapse', building: id, panels: [...ground, ...fell], seed: id });
  panels += ground.length + fell.length;
}
const eye = [X, Math.max(...chosen.map(({ e }) => e.min[1])) + 14, Z + 62], look = [X, eye[1] - 12, Z];

for (const tier of (args.tiers ?? 'low,high').split(',')) {
  const size = { low: '1280x800', medium: '1600x1000', high: '1920x1200' }[tier];
  const session = await open({ query: `only=render,terrain,buildings&hour=10&weather=clear&tier=${tier}&res=${size}&drs=0`, size, flags: ['--disable-gpu-vsync', '--disable-frame-rate-limit', '--enable-webgpu-developer-features'], kind: 'timing' });
  try {
    const result = await session.page.evaluate(async ({ events, eye, look }) => {
      const { ctx, modules } = window.__game, r = window.__render, city = modules.find((m) => m.name === 'buildings'), wait = (ms) => new Promise((d) => setTimeout(d, ms));
      ctx.camera.position.fromArray(eye); ctx.camera.lookAt(...look); ctx.camera.updateMatrixWorld();
      await wait(400);
      for (let i = 0; i < 80 && !city.settled; i++) await wait(150);
      let own = 0;
      const update = city.update.bind(city), draw = ctx.draw, rows = [];
      city.update = (dt, c) => { const t = performance.now(); update(dt, c); own = performance.now() - t; };
      let last = performance.now();
      ctx.draw = () => { if (r.gpu.backlog > 1) return; const t = performance.now(); draw(); rows.push({ at: t, draw: performance.now() - t, own, frame: t - last }); last = t; };
      const sample = async (ms) => { rows.length = 0; r.gpu.timings.clear(); r.gpu.profiling = true; await wait(ms); r.gpu.profiling = false; await wait(60); const q = (l, p) => { const s = [...l].sort((a, b) => a - b); return s.length ? +s[Math.min(s.length - 1, Math.floor(s.length * p))].toFixed(2) : null; }; const main = rows.map((x) => x.draw + x.own), gpu = r.gpu.timings.get('frame') ?? []; return { frames: rows.length, gpu: [q(gpu, 0.5), q(gpu, 0.95)], main: [q(main, 0.5), q(main, 0.95), q(main, 1)], buildings: [q(rows.map((x) => x.own), 0.5), q(rows.map((x) => x.own), 0.95), q(rows.map((x) => x.own), 1)] }; };
      const before = await sample(1500);
      city.events(events, ctx);
      const during = await sample(3500);
      for (let i = 0; i < 60 && city.debris.moving; i++) await wait(200);
      const after = await sample(1500);
      return { before, during, after, moving: city.debris.moving, resting: city.debris.settledCount };
    }, { events, eye, look });
    if (args.out) await session.page.screenshot({ path: `${args.out}-${tier}.png` });
    console.log(`${tier}: ${chosen.length} buildings, ${panels} panels at once. ${result.resting} pieces at rest, ${result.moving} still moving`);
    for (const k of ['before', 'during', 'after']) { const v = result[k]; console.log(`  ${k.padEnd(7)} gpu ${v.gpu.join(' / ')} ms   main ${v.main.join(' / ')} ms   buildings ${v.buildings.join(' / ')} ms   (median / p95 / worst, ${v.frames} frames)`); }
    for (const e of session.errors()) console.log('  error:', e.slice(0, 300));
  } finally { await session.close(); }
}
