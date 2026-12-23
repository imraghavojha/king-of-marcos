// What the vehicles add to a frame. Shows and hides them in turns on one page, so other work on the GPU hits both sides alike.
// node tools/models/vehicles/cost.mjs --tier low [--at x,y,z --to x,y,z] [--turns 10]
import { arguments_, open } from '../../bench/page.mjs';
const args = arguments_(), tier = args.tier ?? 'low', size = { low: '1280x800', medium: '1600x1000', high: '1920x1200' }[tier];
const numbers = (text) => text.split(',').map(Number);
const session = await open({ query: `only=render,terrain,buildings,vehicles&play&mission=02-toll-road&weather=clear&hour=15&tier=${tier}&res=${size}&drs=0`, size, kind: 'timing',
  flags: ['--disable-gpu-vsync', '--disable-frame-rate-limit', '--enable-webgpu-developer-features'] });
try {
  const result = await session.page.evaluate(async ({ at, to, turns }) => {
    const game = window.__game, r = window.__render, { ctx } = game, vehicles = game.modules.find((m) => m.name === 'vehicles'), groups = ['Vehicles', 'Parked cars'].map((n) => ctx.scene.getObjectByName(n)), draw = ctx.draw;
    const first = game.modules[0], update = first.update; first.update = (...a) => { ctx.camera.position.fromArray(at); ctx.camera.lookAt(...to); ctx.camera.fov = 60; ctx.camera.updateProjectionMatrix(); update.apply(first, a); };
    const frames = (n) => new Promise((done) => { let k = 0; ctx.draw = () => { if (r.gpu.backlog > 1) return; draw(); if (++k >= n) { ctx.draw = draw; done(); } }; });
    const middle = (list) => { const s = [...list].sort((a, b) => a - b); return s[s.length >> 1] ?? 0; }, sides = { with: {}, without: {} }, pairs = [];
    await frames(120);
    for (let turn = 0; turn < turns; turn++) {
      const seen = {};
      for (const side of turn % 2 ? ['with', 'without'] : ['without', 'with']) {
        for (const g of groups) g.visible = side === 'with';
        await frames(12); await new Promise((d) => setTimeout(d, 60)); r.gpu.timings.clear(); r.gpu.profiling = true; await frames(36); await new Promise((d) => setTimeout(d, 60)); r.gpu.profiling = false;
        seen[side] = middle(r.gpu.timings.get('frame') ?? []); for (const [name, list] of r.gpu.timings) (sides[side][name] ??= []).push(middle(list));
      }
      pairs.push(seen.with - seen.without);
    }
    for (const g of groups) g.visible = true; await frames(4);
    const passes = Object.keys(sides.with).map((name) => [name, +(middle(sides.with[name]) - middle(sides.without[name] ?? [0])).toFixed(3)]).filter(([, ms]) => Math.abs(ms) > 0.01).sort((a, b) => b[1] - a[1]);
    pairs.sort((a, b) => a - b);
    return { addedMs: +middle(pairs).toFixed(2), spread: [pairs[Math.floor(turns * 0.2)], pairs[Math.floor(turns * 0.8)]].map((x) => +x.toFixed(2)), frameWith: +middle(sides.with.frame).toFixed(2), passes, seen: vehicles.report() };
  }, { at: numbers(args.at ?? '1150,-35.04,250'), to: numbers(args.to ?? '1230,-37.24,330'), turns: Number(args.turns ?? 10) });
  console.log(tier, JSON.stringify(result), session.errors().join('\n'));
} finally { await session.close(); }
