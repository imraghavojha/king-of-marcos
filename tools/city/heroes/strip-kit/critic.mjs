// Reproduce review photographs. The baseline underwater companion is kept locally under refs.
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const root = 'tools/city/heroes/strip-kit';
const lens = JSON.parse(readFileSync('refs/review/art/CAMERAS.json'));
const water = JSON.parse(readFileSync(root + '/water-views.json'));
const campaign = ['S01', 'S02', 'I05', 'R09', 'S03', 'S04', 'S05', 'R15', 'S06', 'S07', 'S08'];
const pass = process.argv[2] || 'daylight';
const folder = 'refs/shots/strip/critic/' + pass;
mkdirSync(folder, { recursive: true });
const views = [];
function add(id, c, mode) {
  views.push({
    out: folder + '/' + id + '.png',
    wait: 580,
    eval: 'await window.aim(' + JSON.stringify([id, c.from, c.to, c.fov ?? 60, mode]) + ')',
  });
}
for (const id of campaign) {
  add(id, lens[id], 'street');
  if (id === 'I05') add('C01', { from: [2656, -30.6, -335.5], to: [2662.7, -31.1, -332.1] }, 'street');
  if (id === 'S05') add('C02', { from: [2020, -24.55, -354.46], to: [2023.2, -24.61, -342.75] }, 'street');
}
for (const mode of existsSync('refs/shots/lake/old/seam.js') ? ['old', 'new'] : ['new']) {
  for (const [id, c] of Object.entries(water)) add(id + '-' + mode, c, mode);
}
writeFileSync(folder + '/views.json', JSON.stringify(views, null, 1));
execFileSync(
  'node',
  [
    'tools/bench/shot.mjs',
    '--size',
    '1600x900',
    '--query',
    'only=render,terrain,buildings,vegetation&play&mission=walk:3524,-25.36,-293.69&hour=14&day=5&weather=clear&tier=high&seed=1',
    '--eval',
    root + '/critic.js',
    '--shots',
    folder + '/views.json',
  ],
  {
    stdio: 'inherit',
    env: { ...process.env, GAME_ROOT: process.cwd(), GAME_CACHE: process.cwd() + '/' + folder + '/vite' },
  },
);
