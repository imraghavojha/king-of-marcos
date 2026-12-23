// node tests/missions/b-look.mjs <mission> <list.json> <folder>
// Photographs places of a mission without playing it. The list holds { name, at: [x, y, z], yaw, objective? }. The player is set
// down in the client's own copy of the state, time is stopped, and every module draws as usual.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { CAMPAIGN } from '../../content/missions/index.ts';
const [num, file, out] = process.argv.slice(2), list = JSON.parse(readFileSync(file, 'utf8'));
mkdirSync(out, { recursive: true });
process.env.GAME_ROOT = process.cwd();
process.env.GAME_CACHE = '/tmp/b-look-cache-' + num;
const { open } = await import('../../tools/bench/page.mjs');
const session = await open({ query: `play&mission=${CAMPAIGN[num - 1]}&tier=high&seed=1`, size: '960x540' }), { page } = session;
try {
  await page.waitForFunction(() => window.__game?.ctx.snapshot && window.__game.ctx.snapshot.tick > 10, null, { timeout: 60000 });
  await page.evaluate(() => { window.__game.pause(true); window.__game.ctx.ui.style.visibility = 'hidden'; });
  for (const shot of list) {
    const ok = await page.evaluate(async ({ at, yaw, objective }) => {
      const { ctx, view, modules } = window.__game, raf = () => new Promise(requestAnimationFrame), s = ctx.snapshot, p = s.players[0], cam = ctx.camera;
      p.position.splice(0, 3, ...at);
      if (ctx.local) ctx.local.position?.splice?.(0, 3, ...at);
      if (objective) s.objective = { id: objective, target: null, progress: 0 };
      const back = 2.4;
      view.update = () => { cam.position.set(at[0] + Math.sin(yaw) * back, at[1] + 1.95, at[2] + Math.cos(yaw) * back); cam.lookAt(at[0] - Math.sin(yaw) * 6, at[1] + 1.3, at[2] - Math.cos(yaw) * 6); cam.updateMatrixWorld(); };
      const began = performance.now();
      let calm = 0;
      while (performance.now() - began < 9000 && calm < 25) { await raf(); calm = modules.every((m) => typeof m.settled === 'boolean' ? m.settled : true) ? calm + 1 : 0; }
      return calm >= 25;
    }, shot);
    writeFileSync(`${out}/${shot.name}.png`, await page.screenshot());
    console.log(shot.name, ok ? '' : 'not settled');
  }
} finally { console.log('errors', JSON.stringify(session.errors().slice(0, 3)).slice(0, 400)); await session.close(); }
