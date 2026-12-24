// Close-ups of heads as a film sees them: 0.5 m away, in the dark, by the light of one lamp.
// node tools/characters/players/faces.mjs [--who raghav,aadin] [--look home|street] [--views lamp,window,profile,back,hands] [--mood blink:0.4,brows:1] [--out name] [--query tier=high]
// From behind, as the game sees them: --behind --views plain,torch,game [--hour 18.6] [--roof]; the wall then stands before them.
// With --say "a line" [--seconds 6] it films them saying it instead, without sound.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { arguments_, open } from '../../bench/page.mjs';

const args = arguments_(), who = (args.who ?? 'raghav,aadin,dhruv,mohit').split(','), views = (args.views ?? 'lamp,window,profile').split(','), name = args.out ?? 'faces', folder = args.folder ?? '/tmp/players/faces', size = args.size ?? '900x1000';
execFileSync('mkdir', ['-p', folder]);
const session = await open({ query: `only=render,terrain,characters&play&mission=yard&hour=${args.hour ?? 5.2}&gear=0&drs=0&character=${who[0]}&${args.query ?? 'tier=high'}`, size });
try {
  const { page } = session;
  await page.waitForFunction(() => window.__game?.ctx.scene.getObjectByName('player:0'), null, { timeout: 60000 }).catch(() => { throw new Error(`No player appeared. The page said: ${JSON.stringify(session.errors().slice(0, 5))}`); });
  await page.evaluate(async (o) => { const { stand } = await import('/tools/characters/players/faces.ts'); window.__faces = await stand(window.__game, o); }, { who, look: args.look ?? 'street', mood: args.mood ?? '', dark: args.dark ?? '', behind: args.behind === 'true', roof: args.roof === 'true' });
  if (args.say) {
    // A silent film of each of them saying a line.
    const parts = [];
    for (const w of who) for (const v of views) {
      const frames = await page.evaluate(([w, v, line, t]) => window.__faces.act(w, v, line, t), [w, v, args.say, Number(args.seconds ?? 6)]), dir = `${folder}/${name}-${v}-${w}`; execFileSync('mkdir', ['-p', dir]); execFileSync('find', [dir, '-name', '*.jpg', '-delete']);
      frames.forEach((f, n) => writeFileSync(`${dir}/${String(n).padStart(4, '0')}.jpg`, Buffer.from(f, 'base64'))); parts.push(dir);
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', `${dir}/%04d.jpg`, '-an', '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', `${dir}.mp4`]);
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', `${dir}/%04d.jpg`, '-vf', `select='not(mod(n\\,${args.every ?? 9}))',scale=300:-1,tile=8x3`, '-frames:v', '1', '-update', '1', `${dir}.jpg`]); console.log(`${dir}.mp4`);
    }
  } else {
  const files = [];
  for (const v of views) { const row = []; for (const w of who) { await page.evaluate(([w, v]) => window.__faces(w, v), [w, v]); const f = `${folder}/${name}-${v}-${w}.png`; await page.screenshot({ path: f }); row.push(f); } files.push(row); }
  const flat = files.flat(), rows = files.map((r, i) => `${r.map((_, j) => `[${i * who.length + j}]`).join('')}${r.length > 1 ? `hstack=${r.length}` : 'null'}[r${i}]`).join(';'), all = files.map((_, i) => `[r${i}]`).join('');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...flat.flatMap((f) => ['-i', f]), '-filter_complex', `${rows};${all}${files.length > 1 ? `vstack=${files.length},` : ''}scale='min(2000,iw)':-1`, '-frames:v', '1', '-update', '1', '-q:v', '2', `${folder}/${name}.jpg`]);
  console.log(`${folder}/${name}.jpg`, JSON.stringify(session.errors().slice(0, 4)).slice(0, 900));
  }
} finally { await session.close(); }
