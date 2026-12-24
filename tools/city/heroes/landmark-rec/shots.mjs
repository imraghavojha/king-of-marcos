// node --experimental-strip-types tools/city/heroes/landmark-rec/shots.mjs <run> [camera ...]
// A camera is a name from cameras.mjs, with camp: in front of it for the army's set.
// Pictures go to refs/shots/rec-center/<run>. HOUR, TIER, SETS=cavalry and SIZE change the scene.
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { Site } from '../theatre-center/kit.mjs';
import { cameras } from './cameras.mjs';
const [run, ...names] = process.argv.slice(2), folder = 'refs/shots/rec-center/' + run, s = new Site('landmark-rec');
fs.mkdirSync(folder, { recursive: true });
const list = names.length ? names : Object.keys(cameras), { HOUR = 14.5, TIER = 'high', SETS = '', SIZE = '1440x900', ONLY = 'render,terrain,buildings,vegetation' } = process.env;
// `camp:courts` shows the army's set. The hour belongs to the page: use HOUR=21 for a run at night.
let was = '';
const shots = list.map((entry, i) => {
  const name = entry.split(':').at(-1), mode = entry.includes(':') ? entry.split(':')[0] : '', [eye, to, fov] = cameras[name], change = mode !== was; was = mode;
  const set = change ? `await game.camp(${mode === 'camp'}); ` : '';
  return { eval: `${set}await game.take(${JSON.stringify([s.world(eye), s.world(to), fov])})`, wait: i ? (change ? 5000 : 2600) : 9000, out: `${folder}/${entry.replace(':', '-')}.png` };
});
fs.writeFileSync(folder + '/batch.json', JSON.stringify(shots));
const query = `only=${ONLY}&play&mission=walk:${s.world([-1, 48, 1]).join(',')}&hour=${HOUR}&weather=clear&day=5&tier=${TIER}${SETS && '&sets=' + SETS}`;
const r = spawnSync(process.execPath, ['tools/bench/shot.mjs', '--query', query, '--eval', 'tools/city/heroes/landmark-rec/look.js', '--shots', folder + '/batch.json', '--size', SIZE], { stdio: 'inherit' });
process.exitCode = r.status ?? 1;
