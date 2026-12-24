// node tests/missions/gladiator-look.mjs <folder> [name,name] [seconds of evening before the pictures]
// Pictures of the bowl from where a player stands. The game runs for a while first, then time stops.
import { mkdirSync, writeFileSync } from 'node:fs';
const [out = 'refs/shots/gladiator/a', only = '', wait = '3'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
// Local metres of the stadium: where the feet are, and what is being looked at.
const VIEWS = {
  entrance: [[37, 45.6], [-40, 29], 1.7], ring: [[20, 40], [-30, 20], 1.7], low: [[14, 38], [-20, 22], 0.55], north: [[8, 40], [12, -20], 1.7], south: [[10, 18], [2, 80], 1.7],
  east: [[-6, 30], [36, 34], 1.7], barrier: [[26, 36], [35, 28], 1.7], box: [[-10, 27], [-46, 27], 1.7], high: [[34, 60], [2, 22], 15], camp: [[29, -4], [36, 12], 1.7],
  cell: [[66.6, 15.6], [60, 13], 1.7], tunnel: [[57, 45.9], [36, 45.8], 1.7], seats: [[-52, 40], [12, 30], 7.2],
  concourse: [[58, 24], [46, 40], 1.7], riders: [[9, 44], [4, 62], 1.7], marshal: [[18, 24], [31, 20], 1.6],
};
const { open } = await import('../../tools/bench/page.mjs');
const session = await open({ query: 'play&mission=04-new-year&tier=high&seed=1', size: '1280x720' }), { page } = session;
try {
  for (let n = 0; n < 3 && !(await page.evaluate(() => !!window.__game?.ready)); n++) { await page.reload(); await page.waitForFunction(() => window.__game?.ready, null, { timeout: 60000 }).catch(() => {}); }
  await page.waitForFunction(() => window.__game?.ctx.snapshot && window.__game.ctx.snapshot.tick > 10, null, { timeout: 60000 });
  await page.evaluate(() => { window.__game.ctx.ui.style.visibility = 'hidden'; });
  let first = true;
  for (const [name, [at, to, eye]] of Object.entries(VIEWS)) {
    if (only && !only.split(',').includes(name)) continue;
    await page.evaluate(async ({ at, to, eye }) => {
      const { ctx, view } = window.__game, { bowl } = await import('/content/missions/04-new-year/places.ts');
      const from = bowl(at[0], at[1], 0.2 + eye), look = bowl(to[0], to[1], eye > 5 ? 1 : 0.2 + eye + (eye < 1 ? 1.2 : 0.7)), cam = ctx.camera;
      view.update = () => { cam.position.set(...from); cam.lookAt(...look); cam.updateMatrixWorld(); };
    }, { at, to, eye });
    await page.waitForTimeout(first ? Number(wait) * 1000 + 3000 : 1400);
    first = false;
    writeFileSync(`${out}/${name}.png`, await page.screenshot());
    // Everybody the page really draws within thirty metres: the soldiers of the simulation and the people of stand.ts.
    console.log(name, JSON.stringify(await page.evaluate(({ at }) => {
      const { ctx } = window.__game, X = 1285.55 + at[0] * Math.cos(0.1443943496) + at[1] * Math.sin(0.1443943496), Z = -221.19 - at[0] * Math.sin(0.1443943496) + at[1] * Math.cos(0.1443943496);
      const count = (v, r) => { let n = 0; for (let i = 0; i < (v?.count ?? 0); i++) if (Math.hypot(v.x[i] - X, v.z[i] - Z) < r) n++; return n; };
      const crowd = window.__standView, army = ctx.snapshot?.soldiers;
      return { crowd30: count(crowd, 30), crowd10: count(crowd, 10), soldiers30: count(army, 30) };
    }, { at })));
  }
  console.log(JSON.stringify(await page.evaluate(() => { const r = window.__game.ctx.renderer.info.render; return { calls: r.drawCalls, triangles: r.triangles }; })));
} finally { console.log('errors', JSON.stringify(session.errors().slice(0, 4)).slice(0, 1500)); await session.close(); }
