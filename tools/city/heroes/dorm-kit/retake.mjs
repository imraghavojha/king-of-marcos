// Use the art review camera in world coordinates, or a named local site shot.
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { Site } from '../theatre-center/kit.mjs';
const [run, ...ids] = process.argv.slice(2),
  base = 'refs/shots/pass3/' + run;
fs.mkdirSync(base, { recursive: true });
const views = JSON.parse(fs.readFileSync('refs/review/art/CAMERAS.json'));
for (let [slug, x, y, z, dir] of [
  ['tower', -6.5, 14.71, 4.62, -1],
  ['san-jacinto', 10.23, -22.13, 4.31, 0],
]) {
  const s = new Site('dorm-' + slug);
  views[slug] = { from: s.world([x, y, z + 1.59]), to: s.world([x - (dir ? 0 : 3), y + (dir ? -3 : 0.4), z + 1.49]), fov: 69 };
}
if (ids[0] === 'tower') ids.unshift('I37');
const shots = ids.map((id, i) => {
  let v = views[id];
  if (!v) {
    const [slug, shot] = id.split(':');
    const [from, to, fov] = JSON.parse(fs.readFileSync('tools/city/heroes/' + slug + '/site.json')).shots[shot];
    v = { from, to, fov };
  }
  return {
    eval: 'await game.take(' + JSON.stringify([v.from, v.to, v.fov ?? 60]) + ')',
    wait: i === 0 ? 3600 : 2000,
    out: base + '/' + id.replace(':', '-') + '.png',
  };
});
const front = ids.indexOf('san-jacinto');
if (front >= 0 && ids.includes('tower') && shots[front + 1]) {
  shots[front + 1].eval = 'await game.previewMirrors(' + JSON.stringify(run) + ');' + shots[front + 1].eval;
}
const event = ids.indexOf('AI19');
if (event >= 0)
  shots[event].eval =
    `game.eventHour=11.3
 await __render.jump({hour:11.3,weather:'overcast'})
 const {install}=await import('/tools/city/heroes/theatre-center/show.mjs')
 const set=await install(game.ctx,'jc-kellam')
 game.modules.push(set)
 ` + shots[event].eval;
const file = base + '/batch.json';
fs.writeFileSync(file, JSON.stringify(shots));
const query =
  'only=render,terrain,buildings,vegetation&play&mission=walk:3524,-25.36,-293.69&hour=14&weather=clear&day=5&tier=high';
const r = spawnSync(
  process.execPath,
  [
    'tools/bench/shot.mjs',
    '--query',
    query,
    '--eval',
    'tools/city/heroes/dorm-kit/inspect.js',
    '--shots',
    file,
    '--size',
    '1600x900',
  ],
  { stdio: 'inherit' },
);
process.exitCode = r.status ?? 1;
