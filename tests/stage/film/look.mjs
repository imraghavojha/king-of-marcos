// node tests/stage/film/look.mjs cameras.json out-prefix [--tier high] [--size 1280x720] [--mission id] [--query a=b]
// Pictures from any camera, at any hour, in the real mission or in a stand-in, for finding shots before writing a scene.
// cameras.json: { "mission": "01-quiet-hours", "standin": "{ ...mission source... }", "hour": 7.48, "wait": 2500, "cameras": [{ "name": "a", "eye": [x,y,z], "look": [x,y,z], "lens": 40, "eval": "js with game and ctx" }] }
import { readFileSync } from 'node:fs';
import { arguments_ } from '../../../tools/bench/page.mjs';
const [file, out] = process.argv.slice(2), args = arguments_(), plan = JSON.parse(readFileSync(file, 'utf8')), mission = args.mission ?? plan.mission;
process.env.GAME_ROOT = process.cwd(); process.env.GAME_CACHE = `${process.cwd()}/refs/shots/stage/film/.vite-look`;
const { open } = await import('../../../tools/bench/page.mjs');
const session = await open({ query: `play&mission=${mission}&tier=${args.tier ?? 'high'}&drs=0${args.query ? `&${args.query}` : ''}`, size: args.size ?? '1280x720', ready: 150_000, before: async (page) => {
  if (plan.standin) await page.route(new RegExp(`content/missions/${mission}/index\\.ts`), (r) => r.fulfill({ contentType: 'text/javascript', body: `export default ${plan.standin};` }));
} });
try {
  const { page } = session;
  await page.waitForFunction(() => window.__game?.ctx.snapshot && window.__game.modules.find((m) => m.name === 'buildings')?.settled !== false, null, { timeout: 90_000 }).catch(() => console.log('buildings still loading'));
  await page.evaluate(() => {
    const g = window.__game, c = g.ctx.camera, film = g.ctx.film; g.pause(false);
    window.__look = (eye, look, lens) => { g.ctx.film = { holds: true, active: true, facing: null, pace: 1, body: () => false, camera() { c.position.fromArray(eye); c.lookAt(...look); c.fov = lens; c.updateProjectionMatrix(); c.updateMatrixWorld(); } }; void film; };
    const style = document.createElement('style'); style.textContent = '#ui{display:none}'; document.head.append(style);
  });
  for (const cam of plan.cameras) {
    await page.evaluate(({ cam }) => { window.__look(cam.eye, cam.look, cam.lens ?? 40); if (cam.eval) new Function('game', 'ctx', cam.eval)(window.__game, window.__game.ctx); }, { cam });
    await page.waitForTimeout(cam.wait ?? plan.wait ?? 2000); await page.screenshot({ path: `${out}-${cam.name}.png` });
  }
  console.log(JSON.stringify({ errors: session.errors().slice(0, 5) }));
} finally { await session.close(); }
