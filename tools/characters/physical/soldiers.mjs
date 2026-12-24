// node tools/characters/physical/soldiers.mjs [--scenes leg,dies] [--who levy,knight] [--by a,b] [--size 180] [--out folder] [--log]
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createServer } from 'vite';
const args = Object.fromEntries(process.argv.slice(2).join(' ').split('--').filter(Boolean).map((a) => { const [k, ...v] = a.trim().split(' '); return [k, v.join(' ') || true]; })), out = args.out ?? '/tmp/physical/course'; mkdirSync(out, { recursive: true });
const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' });
try {
  const { run, SCENES, KINDS } = await server.ssrLoadModule('/tools/characters/physical/soldiers.ts'), rows = [];
  for (const name of typeof args.scenes === 'string' ? args.scenes.split(',') : Object.keys(SCENES)) for (const who of typeof args.who === 'string' ? args.who.split(',') : KINDS) for (const by of (args.by ?? 'b').split(',')) {
    const r = await run(name, who, by, { folder: 'assets/built/characters/players', size: Number(args.size ?? 0), every: Number(args.every ?? 8) }); rows.push(r.row); if (args.log) console.log(name, who, by, r.log.join('; '));
    if (r.picture) spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${r.picture.width}x${r.picture.height}`, '-i', '-', '-frames:v', '1', '-update', '1', '-q:v', '3', `${out}/s-${name}-${who}-${by}.jpg`], { input: r.picture.pixels });
  }
  console.table(rows);
} catch (e) { console.error(e); process.exitCode = 1; } finally { void server.close(); }
// Closing vite sometimes never ends on a busy machine.
process.stdout.write('', () => process.exit(process.exitCode ?? 0));
