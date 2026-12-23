// node --experimental-strip-types tools/city/heroes/landmark-rec/shots.mjs <run> [camera ...]
// Pictures go to refs/shots/rec-center/<run>. HOUR, TIER, SETS=cavalry and SIZE change the scene.
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { Site } from '../theatre-center/kit.mjs';
import { cameras } from './cameras.mjs';
const [run, ...names] = process.argv.slice(2), folder = 'refs/shots/rec-center/' + run, s = new Site('landmark-rec');
fs.mkdirSync(folder, { recursive: true });
const list = names.length ? names : Object.keys(cameras), { HOUR = 14.5, TIER = 'high', SETS = '', SIZE = '1440x900', ONLY = 'render,terrain,buildings,vegetation' } = process.env;
const shots = list.map((name, i) => {
  const [eye, to, fov] = cameras[name];
  return { eval: `await game.take(${JSON.stringify([s.world(eye), s.world(to), fov])})`, wait: i ? 1500 : 4500, out: `${folder}/${name}.png` };
});
fs.writeFileSync(folder + '/batch.json', JSON.stringify(shots));
const query = `only=${ONLY}&play&mission=walk:${s.world([-1, 48, 1]).join(',')}&hour=${HOUR}&weather=clear&day=5&tier=${TIER}${SETS && '&sets=' + SETS}`;
const r = spawnSync(process.execPath, ['tools/bench/shot.mjs', '--query', query, '--eval', 'tools/city/heroes/landmark-rec/look.js', '--shots', folder + '/batch.json', '--size', SIZE], { stdio: 'inherit' });
process.exitCode = r.status ?? 1;
