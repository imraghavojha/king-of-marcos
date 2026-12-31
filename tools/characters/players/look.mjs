// node tools/characters/players/look.mjs "wait 0.5; w 1; wait 0.6" [--set stairs] [--who raghav_home] [--weapon pistol | --bare | --lowered] [--stroll] [--tiles 8] [--from 0] [--size 240] [--out /tmp/look.jpg]
// Moments to the right, and from top to bottom: from behind, from his right side, from the front. Sets: SETS in look.ts. --tiles 0 draws nothing and only prints the jolts.
import { spawnSync } from 'node:child_process';
import { createServer } from 'vite';
const [say, ...rest] = process.argv.slice(2), option = (k, or) => { const i = rest.indexOf(`--${k}`); return i < 0 ? or : rest[i + 1] === undefined || rest[i + 1].startsWith('--') ? true : rest[i + 1]; };
const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true }, appType: 'custom', logLevel: 'error' });
try {
  const { look } = await server.ssrLoadModule('/tools/characters/players/look.ts'), out = option('out', '/tmp/look.jpg');
  const r = look({ folder: 'assets/built/characters/players', who: option('who', 'raghav'), say, set: option('set', 'flat'), views: String(option('views', '0,0.15,2.7 1.5708,0.05,2.7 3.1416,0.05,2.7')).split(' '), size: Number(option('size', 240)), tiles: Number(option('tiles', 8)), weapon: option('weapon', 'carbine'), bare: !!option('bare', false), lowered: !!option('lowered', false) || !!option('bare', false), stroll: !!option('stroll', false), from: Number(option('from', 0)) });
  if (r.pixels) spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${r.width}x${r.height}`, '-i', '-', '-frames:v', '1', '-update', '1', '-q:v', '3', out], { input: r.pixels });
  console.log([...r.seen, r.worst, ...(r.pixels ? [out] : [])].join('\n'));
} finally { await server.close(); }
process.exit();
