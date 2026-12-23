// Deterministic controller exercise. Feed delayed frames and GPU readings,
// then restore headroom. This does not simulate the performance of a laptop.
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { arguments_, open } from '../bench/page.mjs';
const args = arguments_(), out = args.out ?? 'refs/perf/drs';
await mkdir(out, { recursive: true });
for (const tier of (args.tiers ?? 'low,medium,high').split(',')) {
  const session = await open({ query: 'only=render&stage=street&tier=' + tier, size: '1280x800', kind: 'timing', flags: ['--enable-webgpu-developer-features'] });
  try {
    const { page } = session;
    const floor = await page.evaluate(() => {
      const r = window.__render, mod = window.__game.modules.find(m => m.name === 'render');
      const update = mod.update;
      window.traceDRS = [];
      window.loadDRS = false;
      mod.update = function (_, ctx) {
        const busy = window.loadDRS;
        r.gpu.total = busy ? 25 : 5;
        update.call(this, busy ? 0.025 : 1/60, ctx);
        window.traceDRS.push(r.scale);
      };
      return r.quality.minScale;
    });
    const capture = async label => page.screenshot({ path: out + '/' + tier + '-' + label + '.png' });
    await page.waitForFunction(() => window.__render.scale === 1);
    await capture('full');
    await page.evaluate(() => { window.traceDRS.length = 0; window.loadDRS = true; });
    await page.waitForFunction(() => window.__render.scale === window.__render.quality.minScale);
    await capture('busy');
    const falling = await page.evaluate(() => { window.loadDRS = false; return window.traceDRS.splice(0); });
    await page.waitForFunction(() => window.__render.scale === 1);
    await capture('recovered');
    const rising = await page.evaluate(() => window.traceDRS);
    const errors = session.errors();
    await writeFile(out + '/' + tier + '.json', JSON.stringify({ floor, falling, rising, errors }));
    console.log(tier, 'floor', floor, 'frames down/up', falling.length, rising.length, errors.slice(0,2));
    assert.equal(Math.min(...falling),floor);
    assert.ok(falling.every((s,i) => !i || (s <= falling[i-1] && s >= falling[i-1]*.86-1e-6)));
    assert.ok(rising.every((s,i) => !i || (s >= rising[i-1] && s <= rising[i-1]+.040001)));
    assert.equal(errors.length,0);
  } finally { await session.close(); }
}
