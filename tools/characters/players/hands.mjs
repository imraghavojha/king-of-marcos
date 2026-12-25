// No claws: the hands that hold nothing, measured in the poses of play. node tools/characters/players/hands.mjs [folder] [--print] [--draw file.jpg]
// GAME_ROOT checks a private copy of the code.
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { createServer } from 'vite';
const args = process.argv.slice(2), root = process.env.GAME_ROOT, d = args.indexOf('--draw'), file = d >= 0 ? args.splice(d, 2)[1] : null, folder = resolve(args.find((a) => !a.startsWith('--')) ?? `${root ?? '.'}/assets/built/characters/players`);
const server = await createServer({ configFile: false, ...(root ? { root, resolve: { preserveSymlinks: true } } : {}), server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true }, appType: 'custom', logLevel: 'error' });
let problems = []; try {
  problems = (await server.ssrLoadModule('/tools/characters/players/hands.ts')).hands(folder, args.includes('--print'));
  if (file) {
    const { still } = await server.ssrLoadModule('/tools/characters/players/stunts.ts'), rows = [];
    // Each row one hand: from outside, from the front, from behind, from inside.
    for (const [pose, joint] of [['shape-relaxed', 56], ['shape-fist', 56], ['shape-ground', 56], ['shape-wall', 56], ['shape-magazine', 56], ['shape-shell', 56], ['stroll', 56], ['crawl0', 56], ['crawl24', 56]]) rows.push([-1.57, -0.5, 0.5, 1.75].map((yaw) => still({ folder, who: 'raghav', pose, view: `${yaw},${pose.startsWith('crawl') ? 0.55 : 0.1},0.42`, size: 300, joint })));
    const { width: w, height: h } = rows[0][0], cut = Math.round(h * 0.1), H = h - 2 * cut, half = Math.ceil(rows.length / 2), W = w * 8, all = Buffer.alloc(W * H * half * 3, 58); rows.forEach((r, j) => r.forEach((s, i) => { const x0 = (Math.floor(j / half) * 4 + i) * w, y0 = (j % half) * H; for (let y = 0; y < H; y++) s.pixels.copy(all, ((y0 + y) * W + x0) * 3, (cut + y) * w * 3, (cut + y + 1) * w * 3); }));
    spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H * half}`, '-i', '-', '-frames:v', '1', '-update', '1', '-q:v', '2', '-vf', 'scale=2000:-1', file], { input: all });
  }
} finally { await server.close(); }
console.log(problems.length ? problems.join('\n') : 'Hands that hold nothing are at rest.'); process.exit(problems.length ? 1 : 0);
