// node tools/city/heroes/arba/shots.mjs <round> [view,view]: pictures of the staged copy into refs/shots/arba/<round>-<view>.png
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { readFileSync } from 'node:fs';
const views = JSON.parse(readFileSync(new URL(process.env.VIEWS ?? './views.json', import.meta.url), 'utf8'));
const [round = 'test', only, ...more] = process.argv.slice(2), names = only && only !== 'all' ? only.split(',') : Object.keys(views), out = 'refs/shots/arba';
mkdirSync(out, { recursive: true });
const file = `/tmp/arba/shots-${process.pid}.json`;
writeFileSync(file, JSON.stringify(names.map((n) => ({ eval: `await game.look(...${JSON.stringify(views[n].slice(0, 7))});${views[n][7] ?? ''}${process.env.COUNT ? `;console.error('COUNT ${n} ' + JSON.stringify(game.arba.props.count()))` : ''}`, wait: views[n][7] ? 3200 : 350, out: `${out}/${round}-${n}.png` }))));
const r = spawnSync(process.execPath, ['tools/bench/shot.mjs', '--query', `only=${process.env.ONLY ?? 'render,terrain,buildings,vegetation,vehicles'}&tier=${process.env.TIER ?? 'low'}${process.env.SHARED ? '' : '&trial'}`, '--eval', 'tools/city/heroes/arba/preview.js', '--shots', file, '--size', process.env.SIZE ?? '1200x750', ...more],
  { stdio: 'inherit', env: process.env.SHARED ? process.env : { GAME_ROOT: '/tmp/king-of-marcos-arba', GAME_CACHE: `/tmp/king-of-marcos-arba-cache-${process.env.LANE ?? 0}`, ...process.env } });
process.exit(r.status ?? 1);
