// Films the player on the fixed course of docs/LOCOMOTION.md from behind, uninterrupted, 30 or 60 pictures a second, without sound.
// GPU_FIRST=1 node tools/characters/locomotion/film.mjs --name before [--gait 1: the old movement, for a comparison] [--view play|side|front|quarter|low] [--legs sprint,circle] [--every 1: 60 pictures a second instead of 30] [--size 1280x720]
// --real films ordinary play in a real place instead (real.ts): the flat of mission 1 as it is furnished there, on its morning, with nobody about.
// --fight films half a minute of a fight in the yard (fight.ts), --blows one in which he goes in among them and does not shoot. --small films the four small things from close by (small.ts).
// Writes refs/shots/locomotion/<name>.mp4 and <name>.json: time, leg of the course, place, speed and yaw of every picture.
import { execFile } from 'node:child_process';
import { appendFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { promisify } from 'node:util';
import { arguments_, open } from '../../bench/page.mjs';

const args = arguments_(), out = args.out ?? 'refs/shots/locomotion', name = args.name ?? 'try', size = args.size ?? '1280x720', [width, height] = size.split('x').map(Number), every = Number(args.every ?? 2), raw = `/tmp/locomotion-${process.pid}.h264`;
mkdirSync(out, { recursive: true });
const started = Date.now(), say = (t) => console.error(((Date.now() - started) / 1000).toFixed(0).padStart(4), t);
// Nobody else gets a picture while this runs, so it gives up by itself.
let alarm;
// --real: not the course but ordinary play in a real place, as the first mission's morning.
// Only a mission of day 1 has the furniture, the lamps and the doors of the flat (stage/venues.ts). `walk:` has none of it: walk-6 and walk-7 went through bare rooms.
const QUIET = `export default { id: '01-quiet-hours', day: 0, contingent: 'pilgrims', start: [3517.84, -25.36, -294.47], yaw: 0, weapons: ['carbine'], areas: { home: { center: [3517.84, -25.36, -294.47], radius: 3 } }, setup: [{ weather: 'mist', hour: 6.9 }], props: [], objectives: [{ id: 'home', kind: 'script', area: 'home' }] };`;
const before = args.real ? (page) => page.route(/content\/missions\/01-quiet-hours\/index\.ts/, (r) => r.fulfill({ contentType: 'text/javascript', body: QUIET })) : null;
const session = await open({ before, query: args.real ? `play&mission=01-quiet-hours&hour=${args.hour ?? 6.9}&weather=mist&lab&go&weapons=${args.weapon ?? 'carbine'}&character=${args.who ?? 'raghav'}&${args.query ?? 'tier=high'}` : args.fight || args.blows || args.small ? `play&mission=yard&lab&go&weapons=${args.weapon ?? (args.small ? 'pumpShotgun,fiftyCal,carbine' : 'carbine')}&character=${args.who ?? 'raghav'}&${args.query ?? 'tier=high'}` : `only=render,terrain,characters,combat&play&mission=yard&hour=${args.hour ?? 15}&gear=${args.gear ?? 2}&character=${args.who ?? 'raghav'}&gait=${args.gait ?? 1}&${args.query ?? 'tier=high'}`, size });
try {
  alarm = setTimeout(() => { console.error('Took longer than four minutes, stopped.'); process.kill(process.pid, 'SIGTERM'); }, Number(args.limit ?? 240) * 1000);
  const { page } = session, began = Date.now(); let pieces = Promise.resolve(); say('page is open'); page.on('pageerror', (e) => say('page: ' + e)); page.on('console', (m) => { if (m.type() === 'error') say('page: ' + m.text().slice(0, 300)); }); console.error(session.errors().slice(0, 5));
  await page.exposeFunction('__piece', (b) => { pieces = pieces.then(() => appendFileSync(raw, Buffer.from(b, 'base64'))); return pieces; });
  await page.waitForFunction(() => window.__game?.ctx.scene.getObjectByName('player:0'), null, { timeout: 60000 }).catch(() => { throw new Error(`No player appeared. The page said: ${JSON.stringify(session.errors().slice(0, 5))}`); });
  say('player is there'); page.on('console', (m) => { if (m.text().startsWith('FILM')) say(m.text()); });
  const frames = await page.evaluate(async (o) => {
    const { build } = await import(o.small ? '/tools/characters/locomotion/small.ts' : o.fight || o.blows ? '/tools/characters/locomotion/fight.ts' : o.real ? '/tools/characters/locomotion/real.ts' : '/tools/characters/locomotion/scene.ts'), g = window.__game; g.input.scripted = { moveX: 0, moveY: 0, yaw: 0, pitch: 0 }; g.input.slot = 3; const scene = window.__scene = await build(g, o);
    // Shaders compile during the first pictures. After that time is stepped by hand, so a busy machine gives the same film.
    const real = performance.now.bind(performance); for (let calm = 0, last = real(), until = last + 30000; calm < 15 && last < until;) { await new Promise(requestAnimationFrame); const t = real(); calm = t - last < 90 ? calm + 1 : 0; last = t; }
    let fake = real(); performance.now = () => fake; const loop = () => { fake += 1000 / 60; requestAnimationFrame(loop); }; requestAnimationFrame(loop); console.log('FILM rolls');
    return scene.play((b) => window.__piece(b), o.seconds);
  }, { real: !!args.real, fight: !!args.fight, blows: !!args.blows, small: !!args.small, view: args.view ?? 'play', who: args.who ?? 'raghav', weapon: args.weapon ?? 'carbine', gait: Number(args.gait ?? 2), legs: args.legs?.split(','), width, height, seconds: Number(args.seconds ?? 200), every });
  const rows = await page.evaluate(() => window.__scene.rows); await pieces;
  writeFileSync(`${out}/${name}.json`, JSON.stringify(rows.map((r) => ({ ...r, t: +r.t.toFixed(4), v: +r.v.toFixed(3), yaw: +r.yaw.toFixed(3), p: r.p.map((x) => +x.toFixed(3)) }))));
  await promisify(execFile)('ffmpeg', ['-y', '-loglevel', 'error', '-r', `${60 / every}`, '-i', raw, '-vf', `setpts=N/${60 / every}/TB`, '-r', `${60 / every}`, '-c:v', 'h264_videotoolbox', '-b:v', '12M', '-movflags', '+faststart', `${out}/${name}.mp4`]);
  console.log(name, frames, 'pictures', ((Date.now() - began) / 1000).toFixed(0), 's; errors:', JSON.stringify(session.errors().slice(0, 5)));
} finally { clearTimeout(alarm); await session.close(); rmSync(raw, { force: true }); }
