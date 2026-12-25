// What the dust of a house costs on the graphics chip: node src/client/combat/bake/cost.mjs [--tiers high,medium] [--age 1.6]
// The camera stands 14 m from the middle, the dust is held at its thickest second, and four rounds with and without it take turns, so that
// whatever else uses the chip counts for both. Passes from timestamp queries, as in tools/bench/run.mjs.
import { arguments_, open } from '../../../../tools/bench/page.mjs';
const args = arguments_(), SIZE = { high: '1920x1200', medium: '1600x1000' };
const FLAGS = ['--disable-gpu-vsync', '--disable-frame-rate-limit', '--enable-webgpu-developer-features'];
async function measure({ age }) {
  const { ctx, modules } = window.__game, r = window.__render, haze = modules.find((m) => m.name === 'combat').fx.haze, [one] = haze.palls;
  if (!one) return { error: 'no volume on this tier' };
  const eye = ctx.camera.position, way = eye.clone().set(0, 0, -1).applyQuaternion(ctx.camera.quaternion).setY(0).normalize();
  const from = [eye.x + way.x * 14, ctx.world.groundHeight(eye.x + way.x * 14, eye.z + way.z * 14) + .3, eye.z + way.z * 14];
  const step = one.update.bind(one); let on = false;
  one.begin(from, { far: 22, speed: 12, high: 12, wide: 6 }); one.update = () => { one.age = age; if (on) return step(0); one.mesh.visible = false; return false; };
  const round = (dust) => new Promise((done) => {
    on = dust; let n = 0; const draw = ctx.draw, until = performance.now() + 9000; r.gpu.timings.clear();
    ctx.draw = () => { if (r.gpu.backlog > 1) return; if (n === 25) { r.gpu.timings.clear(); r.gpu.profiling = true; } draw(); if (++n > 115 || performance.now() > until) { ctx.draw = draw; r.gpu.profiling = false; setTimeout(() => done(new Map([...r.gpu.timings].map(([k, v]) => [k, [...v]]))), 250); } };
  });
  const all = { with: {}, without: {} };
  for (let k = 0; k < 8; k++) for (const [name, list] of await round(k % 2 === 1)) (all[k % 2 ? 'with' : 'without'][name] ??= []).push(...list);
  const mid = (l) => l?.length ? [...l].sort((a, b) => a - b)[l.length >> 1] : 0;
  return { size: r.frame.size.value.toArray().join('x'), passes: Object.fromEntries([...new Set([...Object.keys(all.with), ...Object.keys(all.without)])].map((k) => [k, [mid(all.without[k]), mid(all.with[k])]])) };
}
for (const tier of (args.tiers ?? 'high,medium').split(',')) {
  const session = await open({ query: `play&mission=yard-corner&tier=${tier}&res=${SIZE[tier]}&drs=0`, size: SIZE[tier], flags: FLAGS, kind: 'timing' });
  try {
    await session.page.waitForFunction(() => window.__game?.ctx.snapshot, null, { timeout: 60_000 });
    const { error, size, passes } = await session.page.evaluate(measure, { age: Number(args.age ?? 1.6) });
    if (error) { console.log(tier, error); continue; }
    console.log(`${tier} ${size}   without    with    more, ms`);
    for (const [name, [a, b]] of Object.entries(passes).sort((x, y) => (y[1][1] - y[1][0]) - (x[1][1] - x[1][0]))) if (name === 'frame' || Math.abs(b - a) > .02) console.log(`  ${name.padEnd(24)}${a.toFixed(2).padStart(8)}${b.toFixed(2).padStart(8)}${(b - a).toFixed(2).padStart(8)}`);
    console.log('errors', JSON.stringify(session.errors().slice(0, 4)));
  } finally { await session.close(); }
}
process.stdout.write('', () => process.exit(0));
