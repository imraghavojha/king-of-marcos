// What the models cost in a real scene: the same standing picture with them and with the older drawings, in turns, on one page.
//   node tools/models/things/cost.mjs [--tiers low,high] [--scenes 16-first-day:wall,12-quiet-floor:candles] [--seconds 5]
// Waits for its turn on the graphics chip like every timing (tools/bench/page.mjs). Half a minute for each scene and tier, once the game is loaded.
import { arguments_, open } from '../../bench/page.mjs';

const args = arguments_(), size = { low: '1280x800', high: '1920x1200' }, BAR = 0.3;
const FLAGS = ['--disable-gpu-vsync', '--disable-frame-rate-limit', '--enable-webgpu-developer-features'];

async function measure(seconds) {
  const small = await import('/src/client/stage/small.ts'), { models } = await import('/src/client/stage/props.ts'), { supplies } = await import('/src/client/stage/supplies.ts'), { street } = await import('/src/client/stage/street.ts');
  const { ctx } = window.__game, lab = window.__lab, gpu = window.__render?.gpu, raf = () => new Promise((d) => requestAnimationFrame(d));
  const until = lab.tick + seconds * 30, limit = performance.now() + 40_000; lab.speed = 1; while (lab.tick < until && performance.now() < limit) await raf(); lab.speed = 0;
  const all = new Map(Object.keys({ ...models, ...supplies, ...street }).filter((n) => small.has(n)).map((n) => [n, small.parts(n).levels])), look = all.size && small.parts([...all.keys()][0]).look;
  if (!all.size) return { error: 'the models are not loaded' };
  const seen = () => { let n = 0; ctx.scene.traverseVisible((o) => { if (o.isMesh && o.material === look) n++; }); return n; };
  const frames = async (n) => { const out = []; let last = await raf(); for (let i = 0; i < n; i++) { const now = await raf(); out.push(now - last); last = now; } return out; };
  const middle = (l) => [...l].sort((a, b) => a - b)[l.length >> 1], shown = {}, times = { new: [], old: [] }, chip = { new: [], old: [] };
  // New, old, old, new: what warms up or drifts hits both alike.
  for (const kind of ['new', 'old', 'old', 'new', 'new', 'old', 'old', 'new']) {
    small.use(kind === 'new' ? all : new Map(), kind === 'new' ? look : undefined);
    await frames(80); shown[kind] = [seen(), ctx.renderer.info.render.drawCalls, ctx.renderer.info.render.triangles];
    if (gpu) { gpu.timings.clear?.(); gpu.profiling = true; }
    times[kind].push(middle(await frames(180)));
    if (gpu) { gpu.profiling = false; const l = gpu.timings.get('frame'); if (l?.length) chip[kind].push(middle(l)); }
  }
  small.use(all, look);
  return { times, chip, shown, tick: lab.tick, middle: Object.fromEntries(Object.entries({ frameNew: times.new, frameOld: times.old, chipNew: chip.new, chipOld: chip.old }).map(([k, l]) => [k, l.length ? +middle(l).toFixed(3) : null])) };
}

let failed = false;
for (const scene of (args.scenes ?? '16-first-day:wall,12-quiet-floor:candles').split(',')) for (const tier of (args.tiers ?? 'low,high').split(',')) {
  const [mission, act] = scene.split(':'), s = await open({ query: `lab&play&seed=1&mission=${mission}&act=${act}&tier=${tier}&res=${size[tier]}&drs=0`, size: size[tier], flags: FLAGS, kind: 'timing' });
  try {
    const r = await s.page.evaluate(measure, Number(args.seconds ?? 5)), errors = s.errors();
    if (r.error) { failed = true; console.log(scene, tier, r.error); continue; }
    const m = r.middle, more = +(m.frameNew - m.frameOld).toFixed(3), chip = m.chipNew === null ? null : +(m.chipNew - m.chipOld).toFixed(3); if (Math.max(more, chip ?? -9) > BAR || errors.length) failed = true;
    console.log(`${scene} ${tier}: whole frame ${m.frameOld} -> ${m.frameNew} ms (${more > 0 ? '+' : ''}${more})${chip === null ? '' : `, chip ${m.chipOld} -> ${m.chipNew} ms (${chip > 0 ? '+' : ''}${chip})`}; [models, draws, triangles] ${r.shown.old} -> ${r.shown.new}`);
    console.log('  every round', JSON.stringify(r.times), JSON.stringify(r.chip), errors.join(' | ').slice(0, 600));
  } finally { await s.close(); }
}
process.stdout.write('', () => process.exit(failed ? 1 : 0));
