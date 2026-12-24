// Plays the big-moment movements (hang, pull up, leap, climb, squeeze, swept, held) through the real movement code and animator, measures them,
// and draws them with the real body on the CPU. Needs no browser and no graphics chip.
// node tools/characters/players/stunts.mjs [--scenes hang,pull] [--view side] [--out folder] [--every 6] [--who raghav] [--size 260]
// GAME_ROOT checks a private copy of the code.
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createServer } from 'vite';
const args = Object.fromEntries(process.argv.slice(2).join(' ').split('--').filter(Boolean).map((a) => { const [k, ...v] = a.trim().split(' '); return [k, v.join(' ') || true]; })), out = args.out ?? '/tmp/players/stunts', root = process.env.GAME_ROOT;
mkdirSync(out, { recursive: true });
const server = await createServer({ configFile: false, ...(root ? { root, resolve: { preserveSymlinks: true } } : {}), server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' });
try {
  // --still raghav,aadin --pose aim|run|stand --view 0.35,0.12,2.6 : large pictures of the clothes at full detail.
  if (args.still) {
    const { still } = await server.ssrLoadModule('/tools/characters/players/stunts.ts');
    for (const who of args.still.split(',')) for (const pose of (args.pose ?? 'stand').split(',')) { const r = still({ folder: `${root ?? '.'}/assets/built/characters/players`, who, pose, view: args.view ?? '0.35,0.12,2.6', size: Number(args.size ?? 700) }); spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${r.width}x${r.height}`, '-i', '-', '-frames:v', '1', '-update', '1', '-q:v', '2', `${out}/still-${who}-${pose}.jpg`], { input: r.pixels }); }
    process.exitCode = 0; await server.close(); process.exit();
  }
  const { run, SCENES } = await server.ssrLoadModule('/tools/characters/players/stunts.ts'), rows = [], names = typeof args.scenes === 'string' ? args.scenes.split(',') : Object.keys(SCENES);
  for (const name of names) {
    const r = run(name, { ...args, size: Number(args.size ?? 260), every: Number(args.every ?? 6), folder: `${root ?? '.'}/assets/built/characters/players` }); rows.push(r.row);
    if (r.width) spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${r.width}x${r.height}`, '-i', '-', '-frames:v', '1', '-update', '1', '-q:v', '3', `${out}/${name}.jpg`], { input: r.pixels });
  }
  console.table(rows);
} finally { await server.close(); }
