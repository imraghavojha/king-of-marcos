// Paced run under the shared GPU lock. One sample per minute by default.
import { arguments_, open } from '../bench/page.mjs';
import { writeFile, mkdir } from 'node:fs/promises';
const args = arguments_(), duration = Number(args.seconds ?? 660);
const out = args.out ?? 'refs/perf/heat';
await mkdir(out, { recursive: true });
const mission = args.mission ?? '04-new-year';
const session = await open({ query: 'mission=' + mission + '&tier=low', size: '1280x800', kind: 'timing', flags: ['--enable-webgpu-developer-features'] });
try {
  const { page } = session;
  const start = page.getByRole('button', { name: 'Start', exact: true });
  await start.waitFor({state:'visible', timeout:120000});
  const idle = () => page.evaluate(async () => {
    const game = window.__game, { ctx } = game, draw = ctx.draw, tick = ctx.snapshot?.tick;
    let draws = 0;
    ctx.draw = () => { draws++; draw(); };
    await new Promise(r => setTimeout(r, 1500));
    ctx.draw = draw;
    return { draws, ticks: ctx.snapshot?.tick - tick };
  });
  const title = await idle();
  await start.click();
  await page.waitForTimeout(1200);
  const samples = [];
  for (let t = 0; t < duration; t += 60) {
    const sample = await page.evaluate(seconds => new Promise((resolve, reject) => {
      const { ctx } = window.__game, r = window.__render, draw = ctx.draw;
      const begin = performance.now(), tick = ctx.snapshot.tick, gaps = [], gpu = [], scale = [];
      const p = (list, q) => list.sort((x,y) => x-y)[Math.floor(q * (list.length-1))];
      let last = begin;
      const deadline = setTimeout(() => {
        ctx.draw = draw;
        reject(Error('No complete sample in ' + (seconds + 15) + ' seconds'));
      }, (seconds + 15) * 1000);
      ctx.draw = () => {
        draw();
        const now = performance.now();
        gaps.push(now-last); last = now; gpu.push(r.gpu.total); scale.push(r.scale);
        if (now-begin < seconds * 1000) return;
        clearTimeout(deadline);
        ctx.draw = draw;
        resolve({ fps: gaps.length * 1000 / (now-begin), ticks: ctx.snapshot.tick - tick,
          p95: p(gaps,.95), worst: Math.max(...gaps), gpuMedian: p(gpu,.5), scaleMedian: p(scale,.5), scaleMin: p(scale,0) });
      };
    }), Math.min(60,duration-t));
    console.log(t, sample);
    samples.push(sample);
  }
  await page.evaluate(() => window.__game.pause(true));
  const pause = await idle();
  const data = { mission, title, pause, samples, errors: session.errors() };
  console.log({ title, pause, errors: data.errors.slice(0,3) });
  await writeFile(out + '/heat.json', JSON.stringify(data,null,2));
  if (title.draws || pause.draws || pause.ticks || title.ticks || data.errors.length) process.exitCode = 1;
} finally { await session.close(); }
