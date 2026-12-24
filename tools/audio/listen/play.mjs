// Renders whole bot playthroughs to WAV with a log of everything heard, without a sound device.
// tools/heavy.sh node tools/audio/listen/play.mjs --out DIR [--missions 1,5,8,11,15] [--cap 720] [--seed 1] [--skill 1] [--tier high] [--old DIR] [--pack DIR]
// --old DIR plays the sound code in DIR/client, so two versions can be compared on the same simulation. --pack DIR takes the sounds from there.
import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { open, options, pack } from './pages.mjs';

const args = options(), out = resolve(args.out ?? 'tools/audio/out'), ids = readdirSync('content/missions').filter((d) => /^\d\d-/.test(d)).sort();
mkdirSync(out, { recursive: true });
const audio = pack(args), room = await open('play.html', args);
const jobs = (args.missions ?? '1,5,8,11,15').split(',').map((n) => ids[Number(n) - 1]);
const wish = { seed: Number(args.seed ?? 1), skill: Number(args.skill ?? 1), cap: Number(args.cap ?? 720), tier: args.tier ?? 'high', audio, from: Number(args.from ?? 0) };
try {
  await Promise.all(Array.from({ length: Math.min(jobs.length, Number(args.jobs ?? 3)) }, async () => {
    for (let id; (id = jobs.shift());) {
      const page = await room.page('', '__play');
      await page.exposeFunction('__write', (name, data) => (data ? appendFileSync(join(out, name), Buffer.from(data, 'base64')) : writeFileSync(join(out, name), '')));
      await page.load();
      const info = await page.evaluate(([i, o]) => window.__play(i, i, o), [id, wish]).catch((e) => ({ failed: String(e).slice(0, 500) }));
      console.log(id, JSON.stringify(info));
      if (!info.failed) { execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 's16le', '-ar', '48000', '-ac', '2', '-i', join(out, `${id}.s16`), join(out, `${id}.wav`)]); rmSync(join(out, `${id}.s16`)); }
      await page.close();
    }
  }));
} finally { await room.close(); }
