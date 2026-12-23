// Capture the normal game from repeatable streetside positions.
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
const [run, ...keys] = process.argv.slice(2),
  folder = 'refs/shots/landmarks/' + run;
fs.mkdirSync(folder, { recursive: true });
const views = JSON.parse(fs.readFileSync('refs/shots/landmarks/views.json'));
const shots = keys.map((key, i) => {
  const [, eye, look, fov] = views[key];
  const js = 'game.take(' + JSON.stringify([eye, look, fov]) + ')';
  return { eval: js, out: folder + '/' + key + '.png', wait: i ? 1150 : 3100 };
});
fs.writeFileSync(folder + '/batch.json', JSON.stringify(shots));
const q =
  'only=render,terrain,buildings&play&mission=walk:' +
  views[keys[0]][1].join(',') +
  '&tier=low&hour=' +
  (process.env.HOUR || 13.2) +
  (run === 'before' ? '' : '&lamps');
const root = resolve('refs/shots/landmarks/' + (run === 'before' ? 'before' : 'test'));
const r = spawnSync(
  process.execPath,
  [
    'tools/bench/shot.mjs',
    '--query',
    q,
    '--eval',
    'tools/city/heroes/landmark-kit/look.js',
    '--shots',
    folder + '/batch.json',
    '--size',
    '1040x640',
  ],
  {
    stdio: 'inherit',
    env: {
      ...process.env,
      ...(fs.existsSync(root + '/game') ? { GAME_ROOT: root + '/game', GAME_CACHE: root + '/cache' } : {}),
    },
  },
);
process.exitCode = r.status ?? 1;
