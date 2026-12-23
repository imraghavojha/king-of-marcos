// Eye-level pictures of the plants in the real renderer, several from one page load.
// node tools/models/vegetation/views.mjs OUT_DIR TIER name[,name...] [extra query]
// A name is a view below, optionally with a time and weather: quad, quad@17:rain, hill@12:lightSnow
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

/** Eye x, z, then the point looked at x, z, then how far up to look (slope), then field of view. */
const VIEWS = {
  quad: [-261, 23, -158, 8, -0.1], quadtree: [-205, 20, -190, 5, 0.12], lawn: [-240, 32, -215, 60, -0.28],
  hill: [520, -380, 512, -371, 0.1], hillin: [340, -505, 330, -509, 0.08], river: [311, 215, 306, 180, 0.02], bank: [463, 99, 472, 86, -0.1],
  under: [303, 209, 316, 200, 0.45], oak: [307, 218, 307, 203, 0.12], street: [-190, 420, -190, 380, 0.03], square: [-187, 684, -173, 718, -0.05], field: [460, 68, 440, 114, -0.12],
};
const [out, tier, names, extra = ''] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const shots = names.split(',').map((full) => {
  const [name, when = '15'] = full.split('@'), [hour, weather = 'clear'] = when.split(':'), [x, z, a, b, slope, fov = 60] = VIEWS[name] ?? name.split('/').map(Number);
  return { out: `${out}/${full.replace(/[:@/]/g, '-')}-${tier}.png`, wait: extra.includes("webgl") ? 6000 : 1100, eval: `
    if (!game?.ready) return; const { ctx } = game, c = ctx.camera, y = ctx.world.groundHeight(${x}, ${z}) + 1.68, wet = ${JSON.stringify(weather)};
    c.position.set(${x}, y, ${z}); c.fov = ${fov}; c.updateProjectionMatrix(); c.lookAt(${a}, y + ${slope} * ${Math.hypot(a - x, b - z)}, ${b});
    ctx.environment.wind = wet === 'storm' ? [13, 0, 4] : [3, 0, 1];
    Object.assign(ctx.environment, { hour: ${hour}, weather: wet, wetness: /rain|storm/i.test(wet) ? 1 : 0, snow: wet === 'lightSnow' ? 0.8 : 0 }); __render.render.snapWeather();` };
});
const list = `/tmp/veg-views-${process.pid}.json`; writeFileSync(list, JSON.stringify(shots));
const size = { low: '1280x800', medium: '1600x1000', high: '1920x1200' }[tier];
const { status } = spawnSync('node', ['tools/bench/shot.mjs', '--query', `only=render,terrain,vegetation&tier=${tier}&drs=0${extra}`, '--size', size, '--shots', list], { stdio: 'inherit' }); process.exit(status ?? 1);
