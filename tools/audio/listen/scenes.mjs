// Renders scripted sound scenes to WAV with the game's own engine, faster than real time and without a sound device.
// tools/heavy.sh node tools/audio/listen/scenes.mjs --out ~/Movies/x [--scenes fight,library:fx,library:music] [--tier low] [--old DIR] [--pack DIR]
import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { open as start, options, pack } from './pages.mjs';

const args = options(), out = resolve(args.out ?? 'tools/audio/out');
mkdirSync(out, { recursive: true });
const base = pack(args), room = await start('scenes.html', args);
try {
  // A job is a scene, or scene:fx / scene:music for one side of the mix. Three pages work at once.
  const open = async () => {
    const page = await room.page(`tier=${args.tier ?? 'high'}&pack=${encodeURIComponent(base)}${args.talk ? '&talk' : ''}${args.log ? '&log' : ''}${['skip', 'keep', 'seed'].map((k) => (args[k] ? `&${k}=${encodeURIComponent(args[k])}` : '')).join('')}`);
    await page.exposeFunction('__write', (name, data) => (data ? appendFileSync(raw(name), Buffer.from(data, 'base64')) : writeFileSync(raw(name), '')));
    return page;
  };
  const raw = (name) => join(out, `${name}.f32`);
  const pages = await Promise.all(Array.from({ length: Number(args.jobs ?? 3) }, open));
  await pages[0].load();
  const jobs = args.scenes?.split(',') ?? (await pages[0].evaluate(() => window.__scenes.names));
  await Promise.all(pages.map(async (page) => {
    for (let job; (job = jobs.shift());) {
      await page.load();
      const [name, only = args.only ?? 'all'] = job.split(':'), file = only === 'all' ? name : `${name}.${only}`;
      const info = await page.evaluate(([n, o, v, f]) => window.__scenes.save(n, o, v, f), [name, only, Number(args.volume ?? 1), file]);
      const wav = join(out, `${file}.wav`);
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', '48000', '-ac', '2', '-i', raw(file), '-c:a', 'pcm_s16le', wav]);
      rmSync(raw(file));
      if (info.talk) { writeFileSync(join(out, `${file}.json`), JSON.stringify(info.talk)); delete info.talk; }
      const text = execFileSync('sh', ['-c', `ffmpeg -hide_banner -nostats -i "${wav}" -af ebur128=peak=true -f null - 2>&1 | tail -16`]).toString();
      const get = (k) => text.match(new RegExp(`${k}:\\s+(-?[\\d.]+|-inf)`))?.[1];
      console.log(file, JSON.stringify({ lufs: get('I'), range: get('LRA'), truePeak: get('Peak'), ...info }));
    }
  }));
} finally { await room.close(); }
