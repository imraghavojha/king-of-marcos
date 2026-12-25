// The gate guards of mission 4 for a minute, two cameras in turn: node look.mjs <folder>
import { mkdirSync, writeFileSync } from 'node:fs';
const out = process.argv[2], R = process.cwd() + '/';
mkdirSync(out, { recursive: true });
const { open } = await import(R + 'tools/bench/page.mjs');
const session = await open({ query: 'play&mission=04-new-year&tier=high&seed=1', size: '960x540' }), { page } = session;
try {
  for (let n = 0; n < 3 && !(await page.evaluate(() => !!window.__game?.ready)); n++) { await page.reload(); await page.waitForFunction(() => window.__game?.ready, null, { timeout: 60000 }).catch(() => {}); }
  await page.waitForFunction(() => window.__game?.ctx.snapshot && window.__game.ctx.snapshot.tick > 10, null, { timeout: 60000 });
  await page.evaluate(async () => {
    window.__game.ctx.ui.style.visibility = 'hidden';
    const { ctx, view } = window.__game, { bowl } = await import('/content/missions/04-new-year/places.ts'), { GATES, RING } = await import('/content/missions/04-new-year/camp.ts');
    window.__cam = (n) => {
      const g = GATES[n], dx = RING.x - g.x, dz = RING.z - g.z, l = Math.hypot(dx, dz), a = dx / l, b = dz / l;
      // From inside the ring, six metres off and a little to the side, at a man's eyes.
      const from = bowl(g.x + a * 5.4 + b * 2.5, g.z + b * 5.4 - a * 2.5, 1.85), look = bowl(g.x - a * 1.2, g.z - b * 1.2, 1.15);
      view.update = () => { ctx.camera.position.set(...from); ctx.camera.lookAt(...look); ctx.camera.updateMatrixWorld(); };
    };
  });
  const log = [];
  for (let k = 0; k < 44; k++) {
    await page.evaluate((n) => window.__cam(n), k % 2);
    await page.waitForTimeout(k ? 1000 : 6000);
    log.push(await page.evaluate(() => { const v = window.__standView, seen = []; for (let i = 0; i < v.count; i++) if (v.gesture[i]) seen.push(v.id[i] + ':' + v.gesture[i]); return window.__game.ctx.snapshot.tick + ' ' + seen.join(' '); }));
    writeFileSync(`${out}/${String(k).padStart(2, '0')}.png`, await page.screenshot());
  }
  writeFileSync(out + '/log.txt', log.join('\n'));
} finally { await session.close?.(); }
