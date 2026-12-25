// node tests/stage/siege-look.mjs <folder> [size]     Run it in the copy made by siege-copy.sh.
// The siege of mission 13 from everywhere, in one run: as it comes, as it stands, as it goes over, and what is left.
import { mkdirSync, writeFileSync } from 'node:fs';
const [out = 'refs/shots/siege/a', size = '1280x720'] = process.argv.slice(2); mkdirSync(out, { recursive: true });
// Metres along the parapet, out from it, and up. Eye, then what it looks at.
const V = {
  roof: [[13, -9.5, 26.7], [15, 10, 28.5]], wide: [[-14, -21, 28.4], [17, 14, 25]], down: [[21.5, -0.4, 27], [13, 26, 14]], left: [[23, -11.5, 26.6], [-11, -4.5, 25.4]], right: [[3, -11.5, 26.6], [36, -5, 25.4]],
  bridge: [[15, 2.4, 27], [15, 11, 27]], foot: [[25.5, 12, 15.1], [15, 9.5, 21.5]], field: [[9, -4.2, 28], [11, 38, 15]], gap: [[13, -8.5, 27.1], [21, 8, 26.6]], hides: [[13.4, 3.2, 27.2], [15.4, 8, 28.6]], floor: [[14.6, 8.6, 27], [15.4, 13, 27.4]], second: [[19, -6.5, 27], [37, 24, 25]], edge: [[13.5, -4.2, 26.75], [15.5, 11, 27.6]], back: [[7, 24, 17], [15, 11, 22]], haze: [[9, -1, 28.4], [26, 80, 20]], cover: [[14, -14.5, 26.5], [13, 8, 27.4]], under: [[19.5, 3.2, 15.2], [15, 10, 26]], lash: [[14.4, 9.5, 27.3], [12.95, 8.25, 27.85]], chain: [[16.5, 3.9, 26.9], [17.4, 6.6, 27.4]], chainFar: [[15.2, 1.6, 26.9], [17.4, 6.6, 27.4]],
};
// ONLY=hides,edge: just these views, while it stands there.
const RUN = process.env.SHORT ? [['stands', 'stands', ['hides', 'bridge', 'floor', 'edge']], ['goes', 'falls', ['edge', 'edge', 'edge', 'field', 'edge']], ['after', 'lies', ['down', 'foot']]] : process.env.ONLY ? [['stands', 'stands', process.env.ONLY.split(',')]] : [['comes', 'rolling', ['field', 'gap', 'edge']], ['stands', 'stands', ['hides', 'edge', 'gap', 'second', 'field', 'bridge', 'floor', 'back', 'edge', 'cover', 'gap']], ['goes', 'falls', ['edge', 'cover', 'edge', 'gap', 'edge', 'field', 'edge', 'field']], ['after', 'lies', ['roof', 'down', 'wide', 'foot']]];
const { open } = await import('../../tools/bench/page.mjs');
const session = await open({ query: 'play&mission=13-bus-loop&tier=' + (process.env.TIER ?? 'high') + '&seed=1301', size }), { page } = session;
try {
  await page.waitForFunction(() => window.__game?.ctx.snapshot?.tick > 5, null, { timeout: 60000 });
  await page.evaluate(() => { window.__game.ctx.ui.style.visibility = 'hidden'; });
  const state = () => page.evaluate(() => { const s = window.__game.ctx.snapshot, c = s.course, r = c.starts[0], k = c.starts[1], t = c.thens[1], n = s.tick; return { what: t ? (n > t + 13 * 30 ? 'lies' : n > t + 3.3 * 30 ? 'falls' : 'tips') : k && n > k + 80 ? 'stands' : r ? 'rolling' : 'waits', fall: t ? ((n - t) / 30).toFixed(1) : '' }; });
  for (const [name, when, views] of RUN) {
    for (let k = 0; (await state()).what !== when && k < 400; k++) await page.waitForTimeout(150);
    for (const [i, view] of views.entries()) {
      await page.evaluate(async ([eye, to]) => {
        const { ctx, view } = window.__game, { edge } = await import('/content/missions/13-bus-loop/bridge.ts'), a = edge(...eye), b = edge(...to), cam = ctx.camera;
        view.update = () => { cam.position.set(...a); cam.lookAt(...b); cam.updateMatrixWorld(); };
      }, V[view]);
      await page.waitForTimeout(when === 'falls' ? (i ? 900 : 60) : 750);
      writeFileSync(`${out}/${name}-${String(i + 1).padStart(2, '0')}-${view}.png`, await page.screenshot());
      console.log(name, view, (await state()).fall, await page.evaluate(() => { const o = window.__game.ctx.scene.getObjectByName('Arena dust'), g = o?.geometry; if (!g) return 'no dust mesh'; const p = g.getAttribute('puff'), l = g.getAttribute('look'); let live = 0, most = 0, at = 0; for (let i = 0; i < p.count; i++) if (p.getY(i) > -500 && p.getW(i) > 0.01) { live++; if (l.getX(i) > most) { most = l.getX(i); at = i; } } return `dust ${live} alpha ${most.toFixed(2)} at ${[p.getX(at), p.getY(at), p.getZ(at), p.getW(at)].map((n) => n.toFixed(1))} visible ${o.visible} hour ${window.__game.ctx.environment?.hour?.toFixed(2)}`; }));
    }
  }
  // RIG=1: the row of burnt timber and hides and the corner of walkway (siege-rig.ts) near the lens, by day and then at night.
  if (process.env.RIG) {
    console.log('rig', await page.evaluate(async () => {
      const { ctx, view } = window.__game, { edge } = await import('/content/missions/13-bus-loop/bridge.ts'), { rig } = await import('/tests/stage/siege-rig.ts');
      const a = edge(30, -7, 24.95), b = edge(16, -7, 24.95), yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]), made = window.__rig = rig(ctx, a, yaw), cam = ctx.camera; window.__cam = [[4, 1.5, 6], [4, 1.2, 0]];
      view.update = () => { cam.position.set(...made.world(window.__cam[0])); cam.lookAt(...made.world(window.__cam[1])); cam.updateMatrixWorld(); if (window.__cam[2]) made.flames(); };
      return made.rail;
    }));
    const R = { row: [[4.4, 1.6, 7], [4.4, 1.2, 0]], caught: [[2.6, 1.5, 2.6], [2.6, 1.2, 0], 1], half: [[3.5, 1.7, 1.6], [3.4, 1.5, 0]], black: [[6.9, 1.3, 2.1], [6.9, 1.2, 0]], beam: [[6.5, 0.75, 1.3], [7, 0.3, 0.45]], out: [[8.9, 1.5, 1.9], [8.8, 1.1, 0]], rail: [[10.2, 2.1, 3.1], [12.9, 0.5, 0]] };
    for (const [night, views] of [[0, ['row', 'caught', 'half', 'black', 'beam', 'out', 'rail']], [1, ['row', 'caught', 'black', 'beam', 'out']]]) {
      if (night) { await page.evaluate(() => Object.defineProperty(window.__game.ctx.environment, 'hour', { get: () => 21.5, set() {} })); await page.waitForTimeout(6000); }
      for (const [i, view] of views.entries()) { await page.evaluate((v) => { window.__cam = v; }, R[view]); await page.waitForTimeout(i ? 900 : 2500); writeFileSync(`${out}/rig-${night ? 'night' : 'day'}-${i + 1}-${view}.png`, await page.screenshot()); }
    }
  }
  console.log(JSON.stringify(await page.evaluate(() => { const r = window.__game.ctx.renderer.info.render; return { calls: r.drawCalls, triangles: r.triangles }; })));
} finally { console.log('errors', JSON.stringify(session.errors().slice(0, 6)).slice(0, 1800)); await session.close(); }
