// node tools/characters/physical/course.mjs [--scenes shove-back-2,stairs] [--by a,b,c] [--size 200] [--every 6] [--out folder] [--log] [--trace] [--turn 2.4]
// Plays the course for bodies without a browser or a graphics chip, measures it and draws sheets of frames on the processor. Same numbers, same film.
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createServer } from 'vite';
const args = Object.fromEntries(process.argv.slice(2).join(' ').split('--').filter(Boolean).map((a) => { const [k, ...v] = a.trim().split(' '); return [k, v.join(' ') || true]; })), out = args.out ?? '/tmp/physical/course'; mkdirSync(out, { recursive: true });
const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' });
try {
  const { run, SCENES } = await server.ssrLoadModule('/tools/characters/physical/course.ts'), rows = [], by = (args.by ?? 'b').split(','), all = Object.keys(SCENES), names = typeof args.scenes === 'string' ? args.scenes.split(',').flatMap((n) => all.filter((a) => a === n || (n.endsWith('*') && a.startsWith(n.slice(0, -1))))) : all;
  for (const name of names) for (const which of by) {
    const r = await run(name, which, { folder: 'assets/built/characters/players', size: Number(args.size ?? 0), every: Number(args.every ?? 6), from: args.from ? Number(args.from) : undefined, cols: args.cols ? Number(args.cols) : undefined, view: typeof args.view === 'string' ? args.view.split(',').map(Number) : undefined, trace: !!args.trace, turn: Number(args.turn ?? 0) }); rows.push(r.row); if (args.log) console.log(name, which, '\n  ' + r.log.join('\n  '));
    if (r.picture) spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${r.picture.width}x${r.picture.height}`, '-i', '-', '-frames:v', '1', '-update', '1', '-q:v', '3', `${out}/${name}-${which}.jpg`], { input: r.picture.pixels });
  }
  console.table(rows);
} catch (e) { console.error(e); process.exitCode = 1; } finally { void server.close(); }
// Closing vite sometimes never ends on a busy machine.
process.stdout.write('', () => process.exit(process.exitCode ?? 0));
