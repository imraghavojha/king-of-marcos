// Faces in ordinary play: eyes, effort, breath, cost. node tools/characters/players/mien.mjs [folder] [--print] [--draw file.jpg] [--who raghav]
// GAME_ROOT checks a private copy of the code.
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { createServer } from 'vite';
const args = process.argv.slice(2), take = (k) => { const i = args.indexOf(k); return i >= 0 ? args.splice(i, 2)[1] : null; }, root = process.env.GAME_ROOT, file = take('--draw'), who = take('--who') ?? 'raghav', folder = resolve(args.find((a) => !a.startsWith('--')) ?? `${root ?? '.'}/assets/built/characters/players`);
const server = await createServer({ configFile: false, ...(root ? { root, resolve: { preserveSymlinks: true } } : {}), server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true }, appType: 'custom', logLevel: 'error' });
// The eyes choose at random. Here with fixed dice: the same code always gives the same answer. SEED=7 rolls others.
let dice = Number(process.env.SEED ?? 1); Math.random = () => { dice = (dice + 0x6d2b79f5) | 0; let t = Math.imul(dice ^ (dice >>> 15), 1 | dice); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
let problems = []; try {
  // The loader throws the dice as well, for every file it brings. They begin when everything is there, or one more file anywhere would change the answer.
  const { mien } = await server.ssrLoadModule('/tools/characters/players/mien.ts'); dice = Number(process.env.SEED ?? 1); const r = mien(folder, args.includes('--print')); problems = r.problems;
  if (file) {
    const { still } = await server.ssrLoadModule('/tools/characters/players/stunts.ts'), all = r.shots.map((s) => still({ folder, who, pose: s.pose, view: '3.35,0.02,0.62', size: 400, joint: 5, mask: s })), { width: w, height: h } = all[0], cols = 5, rows = Math.ceil(all.length / cols), out = Buffer.alloc(w * cols * h * rows * 3, 58);
    all.forEach((s, i) => { for (let y = 0; y < h; y++) s.pixels.copy(out, ((Math.floor(i / cols) * h + y) * w * cols + (i % cols) * w) * 3, y * w * 3, (y + 1) * w * 3); }); spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${w * cols}x${h * rows}`, '-i', '-', '-frames:v', '1', '-update', '1', '-q:v', '2', file], { input: out }); console.log(r.shots.map((s) => s.name).join(' | '));
  }
} finally { await server.close(); }
console.log(problems.length ? problems.join('\n') : 'Faces look, strain, breathe and come to rest.'); process.exit(problems.length ? 1 : 0);
