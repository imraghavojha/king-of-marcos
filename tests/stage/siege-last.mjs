// node tests/stage/siege-last.mjs <folder>     In the copy made by siege-copy.sh. The burning tower of mission 16 from the walk and from the heap, its fall, and the wreck near the lens.
import { mkdirSync, writeFileSync } from 'node:fs';
const [out, size = '1280x720'] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const WALK = [[-318.3, -2.6, 46.5], [-309, 1, 27.5]], HEAP = [[-317.5, 0.4, 47], [-309, -1, 33]], LOW = [[-315.5, -1.2, 45.5], [-309, -7, 38]];
const PLAN = [[14, WALK, 'walk'], [44, WALK, 'walk'], [51.5, WALK, 'falls'], [53, WALK, 'falls'], [54.2, HEAP, 'falls'], [55.4, HEAP, 'falls'], [58, HEAP, 'lies'], [66, LOW, 'lies'], [72, null, 'close'], [100, null, 'close']];
const { open } = await import('../../tools/bench/page.mjs');
const session = await open({ query: 'play&mission=16-first-day&tier=' + (process.env.TIER ?? 'high') + '&seed=1616', size }), { page } = session;
try {
  await page.waitForFunction(() => window.__game?.ctx.snapshot?.tick > 5, null, { timeout: 60000 });
  const first = await page.evaluate(() => { window.__game.ctx.ui.style.visibility = 'hidden'; return window.__game.ctx.snapshot.tick; });
  for (const [at, cam, name] of PLAN) {
    const where = await page.evaluate((cam) => {
      const { ctx, view } = window.__game, c = ctx.camera;
      if (!cam) { // Two metres from the largest piece of it that lies there.
        const group = ctx.scene.children.filter((o) => o.name === 'Siege tower' && o.visible).pop(), m = group?.getObjectByName('siege/headFront') ?? group?.children[0]; if (!m) return 'no tower';
        const p = m.geometry.boundingSphere.center.clone().applyMatrix4(m.matrixWorld); cam = [[p.x - 1.6, p.y + 1.7, p.z + 2.6], [p.x, p.y, p.z]];
      }
      view.update = () => { c.position.set(...cam[0]); c.lookAt(...cam[1]); c.updateMatrixWorld(); }; return cam[0].map((n) => n.toFixed(1)).join(' ');
    }, cam);
    for (let k = 0; k < 900 && (await page.evaluate((t) => window.__game.ctx.snapshot.tick < t, first + at * 30)); k++) await page.waitForTimeout(80);
    writeFileSync(`${out}/${at.toFixed(1).padStart(5, '0')}-${name}.png`, await page.screenshot());
    console.log(at, name, where, await page.evaluate(() => { const c = window.__game.ctx.level?.world.course, i = c?.def.pieces?.findIndex((p) => p.id === 'burning'); return c ? `starts ${c.state.starts[i]} then ${c.state.thens[i]} act ${window.__game.ctx.snapshot.objective ?? ''} fps ${window.__game.fps ?? ''}` : 'no course'; }));
  }
} finally { console.log('errors', JSON.stringify(session.errors().slice(0, 6)).slice(0, 1800)); await session.close(); }
