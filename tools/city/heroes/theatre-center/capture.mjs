// Batch angles in one browser so other jobs get a turn on the GPU.
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const [group, round, ...slugs] = process.argv.slice(2);
const base = 'refs/shots/' + group,
  parent = base + '/' + round;
mkdirSync(parent, { recursive: true });
const shots = [];
let start, route, view;
for (const slug of slugs) {
  const site = JSON.parse(readFileSync('tools/city/heroes/' + slug + '/site.json'));
  if (!start) {
    const path = site.routes.find((r) => /^(West bridge|Entry|Entrance|Corridor|Lobby)$/.test(r.name));
    view = Object.keys(site.shots)[0];
    start = path?.path[0] ?? site.shots[view][0];
    route = path?.name ?? '';
  } else shots.push({ eval: 'await game?.loadSite(' + JSON.stringify(slug) + ')', wait: 30 });
  const take = (name, evalCode = '', suffix = '') =>
    shots.push({
      out: parent + '/' + slug + '-' + name + suffix + '.png',
      eval: evalCode + ';game?.takeView(' + JSON.stringify(name) + ')',
      wait: shots.length === 0 ? 3400 : 1000,
    });
  for (const name of Object.keys(site.shots))
    if (process.env.VIEWS ? process.env.VIEWS.split(',').includes(name) : true)
      if (!process.env.CUES || ['house', 'pond', 'entry'].includes(name)) take(name);
  if (site.probes && !process.env.VIEWS) {
    const name = site.fly ? 'house' : site.stages ? 'banquet' : site.shots.desk ? 'desk' : site.shots.games ? 'games' : 'suite';
    if (site.fly) take(name, 'await game?.damage(' + JSON.stringify(site.fly.map((p) => p.bar)) + ')', '-dropped');
    if (site.stages) {
      take('warning', 'game?.control?.warn(0)', '-dust');
      if (!process.env.CUES) take('pond', 'game?.control?.lean(.043)', '-lean');
      for (const { name, ids } of site.stages.slice(0, -1))
        take('pond', 'await game?.damage(' + JSON.stringify(ids) + ')', '-' + name.replaceAll(' ', '-'));
    }
    if (!site.stages) take(name, 'game?.control?.power(false);game?.control?.occupied(false)', '-off');
  }
}
const file = parent + '/shots.json';
writeFileSync(file, JSON.stringify(shots, null, 1));
const query =
  'only=render,terrain,buildings&play&mission=walk:' +
  start.join(',') +
  '&tier=low&show&hour=15.2&indoor=17.76&site=' +
  slugs[0] +
  '&views=' +
  view +
  '&route=' +
  encodeURIComponent(route);
const r = spawnSync(
  process.execPath,
  [
    'tools/bench/shot.mjs',
    '--query',
    query,
    '--eval',
    'tools/city/heroes/theatre-center/walk.js',
    '--shots',
    file,
    '--size',
    '1000x610',
  ],
  { stdio: 'inherit', env: { ...process.env, GAME_ROOT: resolve(base + '/game'), GAME_CACHE: resolve(base + '/cache') } },
);
process.exitCode = r.status ?? 1;
