// node --experimental-strip-types tools/audio/listen/recording.mjs --mission 01 --seed 1 --seconds 90 --moment --out DIR
// Or --report reports/film-... or --film reports/films/01-quiet-hours/STAMP/film.json. All rendering is offline.
import { existsSync, mkdirSync, readFileSync, writeFileSync, appendFileSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { open, options, pack } from './pages.mjs';
import { tape } from './tape.ts';
import { simBuild } from '../../lab/level.ts';

const args = options(), out = resolve(args.out || 'reports/listen'), read = f => JSON.parse(readFileSync(f, 'utf8'));
mkdirSync(out, { recursive: true });
const audio = pack(args);
const film = args.film && read(args.film);
const dir = args.report || (film ? resolve(dirname(args.film), '../../..', film.report) : await tape(args.mission, args, join(out, 'tapes')));
const rec = read(join(dir, 'recording.json')), id = rec.recipe.mission;
const meta = existsSync(join(dir, 'meta.json')) && read(join(dir, 'meta.json'));
const build = simBuild();
if (film && (film.mission !== id || (meta.id && film.report !== meta.id) || film.apart != null)) throw Error('Different or diverged film');
if (rec.build !== build && !args.anyway) throw Error('Different build ' + rec.build + ' vs ' + build + '. Use --anyway to attempt a fingerprint-checked replay.');
const part = film || meta.film || { from: 0, to: rec.ticks };
const from = args.at && args.report && !film ? Math.round(Number(args.at) * 30) : part.from;
const to = args.seconds && args.report && !film ? Math.min(rec.ticks, from + Math.round(Number(args.seconds) * 30)) : part.to;
if (to > rec.ticks) throw Error('Film continues after tape');
const timing = { from, to, seconds: film ? film.seconds : (to - from) / 30, rows: film?.rows };
const room = await open('play.html', args);
try {
  const page = await room.page('', '__play');
  await page.exposeFunction('__write', (name, data) => {
    if (name !== id + '.s16' && name !== id + '.json') throw Error('Unexpected output');
    if (data) appendFileSync(join(out, name), Buffer.from(data, 'base64')); else writeFileSync(join(out, name), '');
  });
  await page.load();
  const info = await page.evaluate(([name, opts]) => window.__play(name, name, opts), [id, { rec, timing, audio, tier: args.tier || film?.tier || 'high' }]);
  console.log(id, rec.recipe.seed, build, JSON.stringify(info));
  if (info.errors.length || info.apart != null || !(info.peak > 0)) throw Error('Replay failed. See the event log.');
  const raw = join(out, id + '.s16');
  execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-f', 's16le', '-ar', '48000', '-ac', '2', '-i', raw, join(out, id + '.wav')]);
  rmSync(raw);
} finally { await room.close(); }
