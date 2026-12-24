// Opens the game in real Chrome on its own port, saves a screenshot, and prints errors and frame cost.
// node tools/bench/shot.mjs --query "only=render&tier=low" --out /tmp/a.png [--size 1600x900] [--wait 2000] [--eval file.js]
// The --eval file is run in the page before the screenshot; `game` is window.__game and it may be async.
// Frame times here are limited by the display and may be shared with another run. For real cost use `npm run bench`.
// Several pictures from one page load, which is much faster while others wait for the GPU:
//   --shots list.json   [{ "out": "a.png", "eval": "game.ctx.environment.hour = 17", "wait": 500 }, ...]
import { readFile } from 'node:fs/promises';
import { arguments_, open } from './page.mjs';

const args = arguments_();
let failed = false;
const session = await open({ query: args.query ?? '', size: args.size ?? '1600x900' });
try {
  const { page, errors } = session;
  const run = (source) => page.evaluate(`(async () => { const game = window.__game; ${source} })()`);
  const measure = () => page.evaluate(() => new Promise((resolve) => {
    if (!window.__game) return resolve(null);
    const { renderer, tier } = window.__game.ctx;
    const times = []; let last = performance.now();
    const frame = (now) => {
      times.push(now - last); last = now;
      if (times.length < 90) return requestAnimationFrame(frame);
      times.sort((a, b) => a - b);
      resolve({ backend: renderer.backend.isWebGPUBackend ? 'webgpu' : 'webgl2', tier, medianMs: +times[45].toFixed(2), p95Ms: +times[85].toFixed(2), calls: renderer.info.render.drawCalls, triangles: renderer.info.render.triangles });
    };
    requestAnimationFrame(frame);
  }));
  if (args.eval) await run(await readFile(args.eval, 'utf8'));
  let stats;
  if (args.shots) {
    for (const shot of JSON.parse(await readFile(args.shots, 'utf8'))) {
      if (shot.eval) await run(shot.eval);
      await page.waitForTimeout(shot.wait ?? 500);
      if (shot.out) await page.screenshot({ path: shot.out });
    }
    stats = await measure();
  } else {
    await page.waitForTimeout(Number(args.wait ?? 1500));
    stats = await measure();
    if (args.out) await page.screenshot({ path: args.out });
  }
  const list = errors();
  console.log(JSON.stringify({ stats, errors: list }, null, 2));
  failed = list.length > 0;
} finally {
  await session.close();
}
// On this system a pipe loses what has not been read yet when the program ends.
process.stdout.write('', () => process.exit(failed ? 1 : 0));
