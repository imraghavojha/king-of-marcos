// Pictures of Old Main and the Quad from the art review's own cameras, and from ours in views.json, in one page load.
//   node tools/city/heroes/quad-kit/critic.mjs <pass> [ids ...]        writes refs/shots/quad/<pass>/<id>.png
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const [pass = 'now', ...ids] = process.argv.slice(2), here = 'tools/city/heroes/quad-kit', folder = `refs/shots/quad/${pass}`;
const read = (file) => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}), review = read('refs/review/art/CAMERAS.json'), own = read(`${here}/views.json`);
const wanted = ids.length ? ids : ['R38', 'R39', 'R40', 'R41', 'R42', 'R43', 'S12', 'I21', 'I22', ...Object.keys(own)];
mkdirSync(folder, { recursive: true });
writeFileSync(`${folder}/list.json`, JSON.stringify(wanted.map((id) => {
  const view = own[id] ?? review[id];
  if (!view) throw new Error(`No camera ${id}`);
  return { out: `${folder}/${id}.png`, wait: 600, eval: `await window.aim(${JSON.stringify({ id, hour: 14, day: 5, weather: 'clear', ...view.env, ...view })})` };
})));
execFileSync('node', ['tools/bench/shot.mjs', '--size', '1600x900', '--query', 'only=render,terrain,buildings,vegetation&play&mission=walk:-60,-0.85,-4.4&hour=14&day=5&weather=clear&tier=high&seed=1', '--eval', `${here}/critic.js`, '--shots', `${folder}/list.json`],
  { stdio: 'inherit', env: { GAME_ROOT: process.cwd(), GAME_CACHE: '/tmp/king-of-marcos-quad-vite', ...process.env } });  // a cache of our own: the shared one goes stale while others work
