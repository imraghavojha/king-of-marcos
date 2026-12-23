// The art critic's own cameras (refs/review/art/CAMERAS.json), retaken. node critic.mjs OUT_DIR id[,id...] [extra query]
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const [out, ids, extra = ''] = process.argv.slice(2), cameras = JSON.parse(readFileSync('refs/review/art/CAMERAS.json', 'utf8')); mkdirSync(out, { recursive: true });
const list = ids.split(',').map((id) => [id, cameras[id]]), tier = list[0][1].tier;
const shots = list.map(([id, c], i) => ({ out: `${out}/${id}.png`, wait: i ? 2600 : 5000, eval: `if (!game?.ready) return; const { ctx } = game, c = ctx.camera; Object.assign(ctx.environment, { hour: ${c.env.hour}, weather: '${c.env.weather}', day: 5, wetness: 0, snow: 0 }); __render.render.snapWeather(); c.position.set(${c.from}); c.fov = 60; c.updateProjectionMatrix(); c.lookAt(${c.to});` }));
const file = `/tmp/veg-critic-${process.pid}.json`; writeFileSync(file, JSON.stringify(shots));
const { status } = spawnSync('node', ['tools/bench/shot.mjs', '--query', `only=render,terrain,buildings,vegetation&tier=${tier}&drs=0${extra}`, '--size', '1600x900', '--shots', file], { stdio: 'inherit' }); process.exit(status ?? 1);
