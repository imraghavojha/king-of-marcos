// Films one player on the training course: silent clips and contact sheets, seen by the game's own chase camera or from beside.
// node tools/characters/players/course.mjs --scenes run,stairs [--view play|side|front|quarter] [--who raghav] [--weapon carbine] [--query tier=high] [--out folder]
import { execFile } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { promisify } from 'node:util';
import { arguments_, open } from '../../bench/page.mjs';

const ffmpeg = (...a) => promisify(execFile)('ffmpeg', ['-y', '-loglevel', 'error', ...a]);
const args = arguments_(), names = (args.scenes ?? 'run').split(','), view = args.view ?? 'play', out = args.out ?? '/tmp/players/course', size = args.size ?? '960x540', every = Number(args.every ?? 4), who = args.who ?? 'raghav', cols = Number(args.cols ?? 9);
mkdirSync(out, { recursive: true });
const session = await open({ query: `only=render,terrain,characters,combat&play&mission=yard&hour=${args.hour ?? 15}&gear=${args.gear ?? 2}&character=${who}&${args.query ?? 'tier=high'}`, size });
const jobs = [];
try {
  const { page } = session;
  await page.waitForFunction(() => window.__game?.ctx.scene.getObjectByName('player:0'), null, { timeout: 60000 }).catch(() => { throw new Error(`No player appeared. The page said: ${JSON.stringify(session.errors().slice(0, 5))}`); });
  await page.evaluate(async (options) => {
    const { build } = await import('/tools/characters/players/course.ts'), g = window.__game; g.input.scripted = { moveX: 0, moveY: 0, yaw: 0, pitch: 0 }; g.input.slot = 3; window.__course = await build(g, options);
    // Shaders compile during the first frames. After that time is stepped by hand, so a busy machine gives the same film.
    const real = performance.now.bind(performance); for (let calm = 0, last = real(), until = last + 40000; calm < 15 && last < until;) { await new Promise(requestAnimationFrame); const t = real(); calm = t - last < 90 ? calm + 1 : 0; last = t; }
    let fake = real(); performance.now = () => fake; const loop = () => { fake += 1000 / 60; requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  }, { view, who, weapon: args.weapon ?? 'carbine', every: 2 });
  for (const name of names) {
    const frames = await page.evaluate((n) => window.__course.play(n), name), dir = `/tmp/players/course/${name}_${view}_${who}`; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
    frames.forEach((f, n) => writeFileSync(`${dir}/${String(n).padStart(4, '0')}.jpg`, Buffer.from(f, 'base64')));
    const input = ['-framerate', '30', '-i', `${dir}/%04d.jpg`], base = `${out}/${name}_${view}`;
    jobs.push(ffmpeg(...input, '-an', '-c:v', 'libx264', '-crf', '19', '-pix_fmt', 'yuv420p', `${base}.mp4`), ffmpeg(...input, '-vf', `select='not(mod(n\\,${every}))',crop=${args.crop ?? 'ih:ih:(iw-ih)/2:0'},scale=${args.scale ?? 220}:-1,tile=${cols}x${Math.ceil(frames.length / every / cols)}`, '-frames:v', '1', '-update', '1', `${base}.jpg`));
    console.log(name, view, frames.length, 'frames');
  }
  console.log('errors:', JSON.stringify(session.errors().slice(0, 5)));
} finally { await session.close(); await Promise.all(jobs); }
