// Pictures of plants at the places that matter, at eye level, in the full renderer. One page, many cameras.
//   node tools/models/vegetation/look.mjs OUT_DIR [name,name...]        the private stage (stage.sh). SHARED=1: the shared build. TIER=high
//   node tools/models/vegetation/look.mjs --paths                       writes the two flights for `npm run bench -- --path`
// A view: place, eye, target, height of the eye, hour, weather, field of view. A place is a hero building (its own axes) or `world`.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
export const VIEWS = {
  yard: ['arba', [-7.2, -5.6], [3, 3.5], 2.2, 7.06, 'mist', 66], yard2: ['arba', [6.5, 1.2], [-4, -5], 1.65, 7.06, 'mist', 60], yardday: ['arba', [-7.2, -5.6], [3, 3.5], 2.2, 10, 'clear', 66],
  pool: ['world', [3531.5, -352.5], [3545, -338], 1.65, 9.5, 'clear', 64],
  hedge: ['world', [-287, -24], [-296, -32], 1.65, 15, 'clear', 60], hedgenear: ['world', [-291.5, -27], [-294.6, -30], 1.5, 15, 'clear', 50], hedge2: ['world', [-310, 14], [-318, 6], 1.65, 9.5, 'clear', 60],
  nandina: ['world', [-34, 36], [-42, 43], 1.65, 15, 'clear', 60], shrub: ['world', [46, -36], [40, -44], 1.65, 15, 'clear', 60],
  // One lawn before and after men walked over it: from, to, how many, how wide. Thirty in a column, five in a line, one alone. `lawn` has to come first.
  lawn: ['world', [-290.5, 171], [-287, 175], 1.65, 15, 'clear', 62], track: ['world', [-290.5, 171], [-287, 175], 1.65, 15, 'clear', 62, [[[-292, 176], [-283, 173], 30, 0.8], [[-291.5, 173], [-284, 170.5], 5, 0.2], [[-290, 180], [-281, 177], 1, 0]]],
  trackwet: ['world', [-290.5, 171], [-287, 175], 1.65, 15, 'rain', 62], lounge: ['arba-club', [7.9, -2.4], [-2.5, 6.4], 1.65, 9.5, 'clear', 74], games: ['arba-club', [-2.6, -17.2], [-12, -9.5], 1.65, 9.5, 'clear', 74],
  // Rooms: nothing may grow in here.
  bar: ['arba-club', [3.5, 8.5], [-6, 2], 1.65, 9.5, 'clear', 74], office: ['arba-club', [9.5, 4.5], [12.9, 11.5], 1.65, 9.5, 'clear', 74], gym: ['arba-club', [-9, -8], [-14, 0], 1.65, 9.5, 'clear', 74], terrace: ['world', [3546, -334], [3549, -327], 1.65, 9.5, 'clear', 70],
  quad: ['world', [-261, 23], [-158, 8], 1.65, 15, 'clear', 60], hedgewet: ['world', [-287, -24], [-296, -32], 1.65, 17, 'rain', 60],
};
const heroes = {}, world = (place, [x, y]) => { if (place === 'world') return [x, y]; const h = heroes[place] ??= JSON.parse(readFileSync(new URL(`../../city/heroes/${place}/hero.json`, import.meta.url), 'utf8')), c = Math.cos(h.yaw), s = Math.sin(h.yaw); return [h.origin[0] + x * c - y * s, h.origin[2] - x * s - y * c]; };
const [out, only] = process.argv.slice(2);
if (out === '--paths') {
  const fly = (place, base, points) => points.map(([a, b, ground = base, h = 1.8]) => { const p = world(place, a), q = world(place, b); return { at: [p[0], ground + h, p[1]], to: [q[0], ground + 1.1, q[1]], fov: 62 }; });
  writeFileSync('/tmp/plants/path-arba.json', JSON.stringify(fly('arba', -31.86, [[[-7.4, -6], [3, 3.5]], [[-2, -2], [6, 5]], [[3, 0], [-6, 5]], [[6.8, 5.5], [-4, -4]], [[2, -1], [-8, -6]]])));
  writeFileSync('/tmp/plants/path-quad.json', JSON.stringify(fly('world', 0, [[[-287, -24], [-296, -32], -4.84], [[-287, -24], [-300, -20], -4.84], [[-310, 14], [-318, 6], -8.05], [[-310, 14], [-300, 0], -8.05], [[-261, 23], [-158, 8], -10.04], [[-251, 21.5], [-158, 8], -10.04]])));
  process.exit(0);
}
mkdirSync(out, { recursive: true });
const shots = (only ? only.split(',') : Object.keys(VIEWS)).map((name, i) => {
  const [place, eye, to, high, hour, weather, fov, walks = []] = VIEWS[name], a = world(place, eye), b = world(place, to);
  return { out: `${out}/${name}.png`, wait: 300, eval: `
    const { ctx } = game, c = ctx.camera, w = ctx.world, y = w.groundHeight(${a}), t = w.groundHeight(${b}); if (game.view) game.view.update = () => {};
    const aim = () => { c.position.set(${a[0]}, y + ${high}, ${a[1]}); c.fov = ${fov}; c.updateProjectionMatrix(); c.lookAt(${b[0]}, t + 0.9, ${b[1]}); c.updateMatrixWorld(); }; aim();
    ctx.environment.wind = [3, 0, 1]; await __render.jump({ hour: ${hour}, weather: '${weather}', wetness: ${weather === 'rain' ? 1 : weather === 'mist' ? 0.35 : 0}, snow: 0 }); aim();
    const map = await import('/src/client/world/vegetation/trodden.ts').catch(() => null);
    if (map) for (const [[x0, z0], [x1, z1], men, wide] of ${JSON.stringify(walks)}) for (let m = 0; m < men; m++) { const l = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / l, uz = (z1 - z0) / l, off = (((m * 0.618) % 1) - 0.5) * 2 * wide; for (let q = (m * 0.13) % 0.35; q < l; q += 0.35) { const w = off + Math.sin(q * 0.8 + m) * 0.12; map.tread(x0 + ux * q - uz * w, z0 + uz * q + ux * w, ux, uz, 0.34, 0.07); } }
    const from = performance.now(); do await new Promise(requestAnimationFrame); while (performance.now() - from < ${i ? 3000 : 7000});
    console.log('PLAY ${name} ground ' + y.toFixed(2) + ' ' + JSON.stringify(game.modules.find((m) => m.name === 'vegetation').report()));` };
});
const list = `/tmp/plants/look-${process.pid}.json`; mkdirSync('/tmp/plants', { recursive: true }); writeFileSync(list, JSON.stringify(shots));
const stage = process.env.STAGE ?? '/tmp/king-of-marcos-plants', env = process.env.SHARED || !existsSync(stage) ? process.env : { GAME_ROOT: stage, GAME_CACHE: `${stage}-cache`, ...process.env };
const { status } = spawnSync('node', ['tools/bench/shot.mjs', '--query', `only=render,terrain,buildings,vegetation&tier=${process.env.TIER ?? 'high'}&drs=0`, '--size', '1600x900', '--shots', list], { stdio: 'inherit', env }); process.exit(status ?? 1);
