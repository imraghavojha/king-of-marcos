// npm run lab -- film 01            Records 90 s of real play on High, in real time, by a player who plays like a person.
//   --moment   the big moment, from 10 s before its warning to 5 s after its look back, by somebody who plays along
//   --waits    whoever is thrown down keeps his hands off until he stands: for looking at falls, never for balance
//   --act truck   --seconds 90   --at 210 (second of the game)   --seed 2   --tier high   --game 8080 (a released build)
//   --recording <report>   films that recording instead. If it comes from another build it is refused: it would play out differently. With --game the released build decides, and --anyway films it all the same
//   --again <time>   finishes a recording whose film failed afterwards, without the GPU. The failed film says its <time>
//   --alone    asks for the GPU alone, for frame times. Everybody else has to stop for it, so only when the numbers are the point
// Writes reports/films/<mission>/<time>/: film.mp4, stills, sheet.jpg and FILM.md with the worst moments it can find by itself.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync, createWriteStream } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { WebSocketServer, type WebSocket as Line } from 'ws';
import { CAMPAIGN } from '../../content/missions/index.ts';
import type { Recording } from '../../src/lab/session.ts';
import { REPORTS, saveReport } from '../../server/lab.ts';
import { levelFor, simBuild } from './level.ts';
import { sheet } from './beside.ts';
import { otherGame } from '../../src/lab/build.ts';
import { claim, loaded, stage, surplus, type Stage } from './stage.ts';
import { QUALITY } from '../../src/client/render/quality.ts';
import { drawnRows, faults, flash, sharp, sharpness, type Fault } from './picture.ts';
import { plan, planMoment, type Moment, type Plan } from './plan.ts';

// The game runs for a while before the camera does, so that everything near the player has arrived and faded in.
const LEAD = 13 * 30, CAMERA = 4 * 30;

/** `ready`: the camera waits for this, because other work on the machine would show in the frame times. `made` gets the folder. */
export async function film(args: string[], project: string, { ready, made }: { ready?: Promise<unknown>; made?: (folder: string) => void } = {}): Promise<number> {
  const option = (name: string, or = '') => { const i = args.indexOf(`--${name}`); return i < 0 ? or : args[i + 1]; }, name = args[0] ?? '';
  const mission = CAMPAIGN.find((id) => id === name || id.startsWith(`${name.padStart(2, '0')}-`));
  if (!mission) { console.error(`Which mission? npm run lab -- film 01\n${CAMPAIGN.join('\n')}`); return 2; }
  if (option('again')) return again(join(REPORTS, 'films', mission, option('again')), made);
  const seconds = Math.min(180, Math.max(5, Number(option('seconds', '90')))), tier = option('tier', 'high'), build = simBuild(), port = option('port');

  // Two people may film the same mission at once.
  const stamp = claim(join(REPORTS, 'films', mission)), out = join(REPORTS, 'films', mission, stamp), master = join(out, 'master.mkv');
  // Whoever is stopped while waiting or filming leaves no empty folder that looks like a film. A recording that is complete stays.
  process.once('exit', () => { if (!existsSync(join(out, 'FILM.md')) && !existsSync(join(out, KEPT))) rmSync(out, { recursive: true, force: true }); });

  // ---- Play it, without a picture ----
  let p: Plan, id = option('recording');
  if (id) {
    const recording = JSON.parse(readFileSync(join(REPORTS, id, 'recording.json'), 'utf8')) as Recording, to = recording.ticks, from = Math.max(0, to - seconds * 30), other = port || args.includes('--anyway') ? null : otherGame(recording.build, build);
    if (other) { rmSync(out, { recursive: true, force: true }); console.error(`Not filmed. ${other} --anyway films it all the same.`); return 2; }
    const old = JSON.parse(readFileSync(join(REPORTS, id, 'meta.json'), 'utf8')) as { film?: { from: number; to: number; moments: Moment[]; marks: number[] } };
    p = { recording, from, to, moments: Array.from({ length: 8 }, (_, i) => ({ tick: Math.round(from + ((to - from) * (i + 0.5)) / 8), what: 'moment', act: '' })), share: { wall: 0, people: 0, fight: 0 }, acts: [], ended: '', marks: [], ...old.film };
  } else {
    console.log(`Playing ${mission} like a person`);
    const whole = args.includes('--moment') ? planMoment(mission, await levelFor(mission), build, { act: option('act'), seed: Number(option('seed', '0')), waits: args.includes('--waits') }) : null;
    if (args.includes('--moment') && !whole) { rmSync(out, { recursive: true, force: true }); console.error(`${mission} has no big moment yet, or nobody who plays along gets into it. npm run lab -- moments ${name} --draw says which.`); return 2; }
    p = whole ?? plan(mission, await levelFor(mission), build, { seconds, act: option('act'), at: option('at') ? Number(option('at')) : -1, seed: Number(option('seed', '1')), waits: args.includes('--waits') });
    id = `film-${mission}-${stamp}`;
    const { recording, ...rest } = p;
    await saveReport({ meta: { id, by: 'somebody who plays like a person', mission, act: p.acts.at(-1) ?? '', note: `Film: ${clock(p.from)} to ${clock(p.to)}`, ticks: recording.ticks, build, at: [], film: rest }, recording });
  }
  console.log(`Filming ${clock(p.from)} to ${clock(p.to)}  ${p.acts.filter(Boolean).join(', ')}`);

  await ready;

  // ---- Play it again, with one ----
  const taken = await capture({ url: port ? `http://localhost:${port}` : '', query: `lab&play&film&preroll&mission=${mission}&report=${id}&tier=${tier}&from=${Math.max(0, p.from - LEAD) / 30}`, begin: p.from - CAMERA, to: p.to, master, project, alone: args.includes('--alone') });
  // Broken files are usually half-saved ones. The caller tries again with a fresh copy.
  // A page that died does not come back to life with a fresh copy of the files.
  if (!taken || taken === 'died') { rmSync(out, { recursive: true, force: true }); return port || taken ? 1 : 75; }
  const { recording, ...rest } = p;
  writeFileSync(join(out, KEPT), JSON.stringify({ mission, id, tier, alone: args.includes('--alone'), taken, p: { ...rest, recording: { build: recording.build } } } satisfies Kept));
  return again(out, made);
}

/** Beside a complete recording: all that is needed to make the film from it. */
const KEPT = 'taken.json';
interface Kept { mission: string; id: string; tier: string; alone: boolean; taken: Taken; p: Omit<Plan, 'recording'> & { recording: Pick<Recording, 'build'> } }
/** From the recording to the film. A turn at the GPU costs an hour, so whatever goes wrong here leaves the recording where it is. */
export async function again(out: string, made?: (folder: string) => void): Promise<number> {
  if (!existsSync(join(out, KEPT)) || !existsSync(join(out, 'master.mkv'))) { console.error(`There is no complete recording in ${out}`); return 2; }
  const kept = JSON.parse(readFileSync(join(out, KEPT), 'utf8')) as Kept;
  try { await finish(out, kept); } catch (error) {
    rmSync(join(out, 'clip.mp4'), { force: true });
    console.error(`${String(error).split('\n').slice(0, 4).join('\n')}\nThe recording is complete and stays: ${join(out, 'master.mkv')}\nThe film from it, without a new turn: npm run lab -- film ${kept.mission.slice(0, 2)} --again ${basename(out)}`);
    // Several hundred MB each.
    const home = dirname(out), left = readdirSync(home).filter((n) => /^\d{8}-\d{6}$/.test(n) && existsSync(join(home, n, KEPT)) && !existsSync(join(home, n, 'FILM.md'))).sort();
    for (const old of left.slice(0, -3)) rmSync(join(home, old), { recursive: true, force: true });
    return 1;
  }
  made?.(out);
  return 0;
}
/** The Mac has a chip of its own for video: 3 s where the processor took 53, and the processor is what everybody waits for. */
const MAC = process.platform === 'darwin', FAST = MAC ? ['-hwaccel', 'videotoolbox'] : [];
async function finish(out: string, { mission, id, tier, alone, taken, p }: Kept) {
  const master = join(out, 'master.mkv'), all = drawnRows(taken.rows), start = all.findIndex((r) => r.tick >= p.from), last = all.findIndex((r) => r.tick >= p.to), rows = start < 0 ? [] : all.slice(start, last < 0 ? undefined : last + 1);
  // The page goes on drawing its last step until somebody looks at the clock: up to 48 s of a still picture, once. The film ends with the first picture of the last step.
  if (start < 0 || rows.length < 30) throw new Error(`The film stopped before it began: ${rows.length} pictures from ${clock(p.from)} on`);
  const skip = (rows[0].at - taken.began) / 1000 + await flash(master), long = (rows.at(-1)!.at - rows[0].at) / 1000, clip = join(out, 'clip.mp4'), ff = (...list: string[]) => execFileSync('nice', ['-n', '10', 'ffmpeg', '-loglevel', 'error', '-y', ...list]);
  // Cut exactly, and keep the quality for the stills. A fixed rate: if the machine stood still for some seconds one picture lasts that long, and ffmpeg then refuses the file.
  ff(...FAST, '-ss', skip.toFixed(3), '-t', long.toFixed(3), '-i', master, '-fps_mode', 'cfr', '-r', '60', ...(MAC ? ['-c:v', 'h264_videotoolbox', '-b:v', '45M'] : ['-c:v', 'libx264', '-threads', '3', '-preset', 'ultrafast', '-crf', '12']), '-pix_fmt', 'yuv420p', clip);

  // ---- Look at it ----
  const { list } = await faults(clip, rows, p.marks), { bodies } = taken;
  // Two of the same kind, a little apart, are one that lasts.
  for (const w of bodies.wounds) { const at = (w.at - rows[0].at) / 1000; if (at >= 0 && at <= long) list.unshift({ what: 'broken body', from: Math.max(0, at - 0.1), to: at + 0.1, how: 4, note: `${w.who}: ${w.what}` }); }
  if (bodies.problem) taken.errors.push(`Bodies were not checked: ${bodies.problem}`);
  const when = (tick: number) => { const r = rows.find((x) => x.tick >= tick) ?? rows.at(-1)!; return (r.at - rows[0].at) / 1000; };
  // On a busy machine the last pictures may not have made it into the video.
  const end = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', clip], { encoding: 'utf8' })) || long;
  const still = (at: number, file: string) => ff('-ss', Math.max(0, Math.min(end - 0.15, long - 0.1, at)).toFixed(3), '-i', clip, '-frames:v', '1', '-q:v', '2', join(out, file));
  const stills = p.moments.map((m, i) => { const file = `${String(i + 1).padStart(2, '0')}-${m.what.replace(/\W+/g, '-')}.jpg`; still(when(m.tick), file); return { file, text: `${i + 1}  ${mark(when(m.tick))}  ${m.what}` }; });
  const worst = distinct(list).slice(0, 10).map((f, i) => { const file = `bad-${String(i + 1).padStart(2, '0')}-${f.what.replace(/\W+/g, '-')}.jpg`; still((f.from + Math.min(f.to, f.from + 1)) / 2, file); return { ...f, file }; });
  // For a critic: as large as it was played. Half the size took away the grain and the thin edges that films are judged by.
  ff(...FAST, '-i', clip, ...(MAC ? ['-c:v', 'h264_videotoolbox', '-b:v', '12M', '-maxrate', '20M', '-bufsize', '24M'] : ['-c:v', 'libx264', '-threads', '3', '-preset', 'veryfast', '-crf', '23', '-maxrate', '14M', '-bufsize', '28M']), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', join(out, 'film.mp4'));
  // Said by the file, not by what was asked for.
  const size = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0:s=x', join(out, 'film.mp4')], { encoding: 'utf8' }).trim();
  rmSync(clip);
  await sheet(stills.map((s) => ({ image: join(out, s.file), text: s.text })), join(out, 'sheet.jpg'));
  if (worst.length) await sheet(worst.map((w, i) => ({ image: join(out, w.file), text: `${i + 1}  ${mark(w.from)}  ${w.what}: ${w.note}` })), join(out, 'worst.jpg'));

  const gaps = rows.slice(1).filter((r) => r.every > 3000).map((r) => `for ${(r.every / 1000).toFixed(0)} s until ${mark((r.at - rows[0].at) / 1000)}`);
  const every = rows.slice(1).map((r) => r.every).sort((a, b) => a - b), at = (q: number) => every[Math.floor(every.length * q)] ?? 0, pace = (rows.at(-1)!.tick - rows[0].tick) / 30 / long, count = new Map<string, number>();
  for (const f of list) count.set(f.what, (count.get(f.what) ?? 0) + 1);
  const q = QUALITY[tier as keyof typeof QUALITY] ?? QUALITY.high, sharpAt = sharpness(rows, q.minScale);
  let text = [
    `# ${mission}, ${clock(p.from)} to ${clock(p.to)}`, '', `${tier}, ${size}, ${alone ? 'GPU alone' : 'GPU shared with others'}, build ${taken.build}. Watch the game itself: report \`${id}\` in the lab.`,
    taken.apart === null ? 'The film shows exactly the game that was played.' : `**This build plays the recording differently since ${clock(taken.apart)}.** It was made on build ${p.recording.build}. What the player does may make no sense after that.`, '',
    `Frames: ${(every.length / long).toFixed(0)} per second, half within ${at(0.5).toFixed(1)} ms, 95% within ${at(0.95).toFixed(1)} ms, ${every.filter((e) => e > 50).length} over 50 ms. The game ran at ${Math.round(pace * 100)}% of its speed.`,
    sharp(sharpAt, q.minScale, q.gpuBudgetMs, alone),
    taken.memory,
    ...(taken.crashed ? [taken.crashed] : []),
    ...(gaps.length ? [`**No new draw** ${gaps.join(', ')}. The page clock alone cannot identify the cause.`] : []),
    `Bodies looked at: ${bodies.players} times a player, ${bodies.soldiers} times a soldier.`,
    `Picture: somebody in view ${Math.round(p.share.people * 100)}% of the time, a fight ${Math.round(p.share.fight * 100)}%, nothing but a close wall ${Math.round(p.share.wall * 100)}%. Acts: ${p.acts.filter(Boolean).join(', ') || 'not known'}.`, '',
    '## Worst moments a machine can find', '', ...(worst.length ? worst.map((w, i) => `${i + 1}. ${mark(w.from)} **${w.what}** for ${(w.to - w.from).toFixed(1)} s: ${w.note} (\`${w.file}\`)`) : ['None.']), '',
    `In all: ${[...count].map(([what, n]) => `${what} ${n}`).join(', ') || 'nothing'}.`, ...(taken.errors.length ? ['', '## Errors on the page', '', ...taken.errors.slice(0, 12).map((e) => `- ${e}`)] : []), '',
    ...(p.steps ? ['## The big moment, step by step', '', '| Step | From | Seconds | In sight |', '|---|---|---|---|', ...p.steps.map((x) => `| ${x.id} | ${mark(when(x.from))} | ${((x.to - x.from) / 30).toFixed(1)} | ${Math.round(x.seen * 100)}% |`), ''] : []),
    '## Moments', '', ...stills.map((s) => `- ${s.text} (\`${s.file}\`)`), '',
  ].join('\n');
  // The five seconds in which it was slowest, which an average hides.
  const slowest = Array.from({ length: Math.max(1, Math.ceil(long / 5)) }, (_, i) => { const mine = rows.slice(1).filter((r) => Math.floor((r.at - rows[0].at) / 5000) === i).map((r) => r.every).sort((a, b) => a - b); return { at: i * 5, most: mine.length > 20 ? mine[Math.floor(mine.length * 0.95)] : 0 }; }).reduce((a, b) => (b.most > a.most ? b : a));
  writeFileSync(join(out, 'FILM.md'), text);
  writeFileSync(join(out, 'film.json'), JSON.stringify({ mission, report: id, build: taken.build, tier, size, apart: taken.apart, from: p.from, to: p.to, seconds: long, alone, frames: { clock: 'draw-end', over33: every.filter((e) => e > 33).length, p99: at(0.99), perSecond: every.length / long, half: at(0.5), most: at(0.95), long: every.filter((e) => e > 50).length, pace, slowest }, resolution: sharpAt, timing: rows.slice(1).map((r) => [+r.every.toFixed(3), +r.cpu.toFixed(3), +r.loop!.toFixed(3)]), bodies, worst, ...(p.steps && { steps: p.steps.map((x) => ({ id: x.id, at: when(x.from), seconds: (x.to - x.from) / 30, seen: x.seen })) }), faults: list, errors: taken.errors, crashed: taken.crashed, stills, moments: p.moments, rows: rows.map((r) => [+((r.at - rows[0].at) / 1000).toFixed(3), r.tick, ...r.eye.map((v) => +v.toFixed(3)), +r.yaw.toFixed(4), +r.pitch.toFixed(4), +r.scene, ...(r.scale === undefined ? [] : [+r.scale.toFixed(3), +(r.chip ?? 0).toFixed(1)])]) }));
  // Who stood in the picture, and where he stood about. Played again without a screen, with the camera of the film. Nothing here may cost the film.
  const crowd = await import('./blocked.ts').then(async (b) => { const g = await b.replay(id); return [...b.spots(g), ...(g.lost !== null ? [`Not looked at after ${clock(g.lost)} of the game: it goes on differently there.`] : [])]; }).catch((error) => [`Could not be found out: ${String(error).split('\n')[0]}`]);
  text += `\n## In the way, and standing about\n\n${crowd.length ? crowd.map((c) => `- ${c}`).join('\n') : 'Nobody, and never.'}\n`;
  writeFileSync(join(out, 'FILM.md'), text);
  for (const file of ['master.mkv', KEPT]) rmSync(join(out, file), { force: true });
  // Several people film the same mission, and four were gone within an hour.
  const home = dirname(out);
  for (const old of surplus(home, 'FILM.md', 10)) { rmSync(join(home, old), { recursive: true, force: true }); rmSync(join(REPORTS, `film-${mission}-${old}`), { recursive: true, force: true }); }
  console.log(`\n${text}\n${out}`);
}

const clock = (tick: number) => `${Math.floor(tick / 1800)}:${String(Math.floor(tick / 30) % 60).padStart(2, '0')}`, mark = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
/** The worst of each kind first, then the rest. Ten pictures of the same thing help nobody. */
function distinct(list: Fault[]): Fault[] {
  const n = new Map<string, number>(), rank = list.map((f) => { const k = n.get(f.what) ?? 0; n.set(f.what, k + 1); return { f, k }; });
  return rank.filter((r) => r.k < 3).sort((a, b) => a.k - b.k).map((r) => r.f);
}

export interface Taken { memory: string; /** What happened to the first try, if this is the second. */ crashed?: string; bodies: { wounds: { who: string; what: string; tick: number; at: number }[]; players: number; soldiers: number; problem: string }; apart: number | null; build: string; rows: number[][]; began: number; errors: string[] }
/** Real Chrome, real time, silent. The tab films itself, so everything on the screen is in the picture, and the game doesn't notice. */
export async function capture(o: { url: string; query: string; begin: number; to: number; master: string; project: string; alone: boolean }): Promise<Taken | 'died' | null> {
  const scene = await stage(o.url, o.project, o.alone);
  try {
    const first = await take(scene, o);
    if (!first || !('died' in first)) return first;
    console.log('The page crashed. Filming once more.');
    await scene.reopen();
    const second = await take(scene, o);
    return !second ? null : 'died' in second ? 'died' : { ...second, crashed: `The page crashed on the first try, ${first.died} This is the second, started by itself. ${first.memory.replace('Memory', 'Memory of the first')}` };
  } finally { await scene.close(); }
}
async function take(scene: Stage, o: Parameters<typeof capture>[0]): Promise<Taken | { died: string; memory: string } | null> {
  const { page, pulse, errors, whole } = scene, sink = new WebSocketServer({ port: 0, host: '127.0.0.1' }), file = createWriteStream(o.master);
  let last = -1, same = 0;
  try {
    // The film leaves the page every second. As MP4, Chrome keeps everything since the last key picture in the page: the whole film, over 600 MB for
    // 95 s, handed over in one piece at the end. Matroska is written on as it comes. Large pieces are still cut up for the line, and only when the
    // page has closed it is everything here. A line that breaks costs this film, not the whole run.
    let bytes = 0;
    const arrived = new Promise<number>((resolve, reject) => sink.on('connection', (s: Line) => { s.on('message', (d: Buffer) => { bytes += d.length; file.write(d); }); s.on('error', reject); s.on('close', () => resolve(bytes)); }));
    arrived.catch(() => {});
    await page.goto(`${scene.url}/?${o.query}`);
    await loaded(page); await pulse.beat(page);
    // New High pages signal when shaders, streamed city and set pieces are ready. Older builds have no signal.
    if (await page.evaluate(() => (window as unknown as { __game: { ctx: { preroll?: boolean } } }).__game.ctx.preroll === true)) {
      await page.waitForFunction(() => !(window as unknown as { __game: { ctx: { preroll: boolean } } }).__game.ctx.preroll, null, { timeout: 240_000 });
    } else await page.waitForTimeout(2500);
    await page.evaluate((begin) => { const { __lab: lab } = window as never as { __lab: { speed: number; until: number } }; lab.until = begin; lab.speed = 1; }, o.begin);
    for (const late = Date.now() + 60_000; ;) {
      await page.waitForTimeout(500); await pulse.beat(page);
      if (await page.evaluate(() => { const { __lab: lab } = window as never as { __lab: { tick: number; until: number } }; return lab.tick >= lab.until; })) break;
      if (Date.now() > late) throw new Error('The game did not reach the beginning of the film within a minute');
    }
    whole();
    await page.evaluate(({ port, to }) => {
      const w = window as never as { __lab: { speed: number; until: number; film: number[][] }; __film: { began: number; sent?: number; most?: number; error?: string; again?: number; stop?: () => Promise<void> } };
      w.__film = { began: 0 };
      // At once, or the next look at the clock takes the end of the warm-up for the end of the film.
      w.__lab.until = to;
      const open = (e: Event) => { e.stopImmediatePropagation(); void (async () => {
        try {
          const stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 60, width: 1920, height: 1080 }, preferCurrentTab: true, audio: false } as never), socket = new WebSocket(`ws://127.0.0.1:${port}`);
          await new Promise((r, bad) => { socket.onopen = r; socket.onerror = bad; });
          const kind = 'video/x-matroska;codecs=avc1.640034';
          if (!MediaRecorder.isTypeSupported(kind)) throw new Error(`this Chrome does not record ${kind}`);
          const m = new MediaRecorder(stream, { mimeType: kind, videoBitsPerSecond: 34e6,
            // Left to itself Chrome writes a whole picture every 100 frames. That takes 50 to 65 ms at this rate, and showed up as the game's own stutter.
            videoKeyFrameIntervalDuration: 3_600_000 } as MediaRecorderOptions);
          let sending = Promise.resolve();
          w.__film.sent = 0;
          m.ondataavailable = (d) => { sending = sending.then(async () => {
            for (let at = 0; at < d.data.size; at += 8e6) {
              while (socket.bufferedAmount > 3e7) await new Promise((r) => setTimeout(r, 5));
              // Send the recorder's bytes directly. Materialising a second
              // multi-megabyte buffer here stalls the same thread as the game.
              const part = d.data.slice(at, at + 8e6);
              socket.send(part); w.__film.sent! += part.size;
            }
            w.__film.most = Math.max(w.__film.most ?? 0, d.data.size);
          }); };
          // One white flash tells which picture of the film belongs to which moment of the game. It is cut away.
          m.onstart = () => setTimeout(() => {
            const flash = document.createElement('div');
            flash.style.cssText = 'position:fixed;inset:0;background:#fff;z-index:99';
            requestAnimationFrame(() => { document.body.append(flash); w.__film.began = performance.now(); setTimeout(() => { flash.remove(); w.__lab.film.length = 0; w.__lab.until = to; w.__lab.speed = 1; }, 250); });
          }, 400);
          // Spread the transfer over smaller chunks without asking for
          // more keyframes. The receiver still verifies every byte.
          m.start(250);
          w.__film.stop = () => new Promise((r) => { m.onstop = () => { void sending.then(() => { socket.close(); r(); }); }; m.stop(); });
        } catch (error) {
          // On a busy Mac Chrome sometimes gives up opening the tab as a source. It needs a new click for a new try.
          if (/Timeout starting video source/.test(String(error)) && (w.__film.again ?? 0) < 2) { w.__film.again = (w.__film.again ?? 0) + 1; document.addEventListener('mousedown', open, { once: true, capture: true }); }
          else w.__film.error = String(error);
        }
      })(); };
      document.addEventListener('mousedown', open, { once: true, capture: true });
    }, { port: (sink.address() as { port: number }).port, to: o.to });
    await page.mouse.click(4, 4);
    const state = () => page.evaluate(() => { const w = window as never as { __lab: { tick: number; until: number }; __film: { error?: string; again?: number } }; return { tick: w.__lab.tick, until: w.__lab.until, error: w.__film.error, again: w.__film.again ?? 0 }; });
    let again = 0;
    for (;;) {
      await page.waitForTimeout(1000);
      const s = await state(); await pulse.beat(page);
      whole();
      if (s.error) throw new Error(`The tab could not be filmed: ${s.error}`);
      if (s.again > again) { again = s.again; same = 0; console.log('Chrome did not open the tab as a source in time. Trying again.'); await page.mouse.click(4, 4); }
      if (s.tick >= s.until) break;
      same = s.tick === last ? same + 1 : 0; last = s.tick;
      if (same > 25) throw new Error(`The game stopped at step ${s.tick}`);
    }
    const { sent, most, began, rows, apart, build, bodies } = await page.evaluate(async () => { const w = window as never as { __lab: { film: number[][]; apart: number | null; build?: string; anatomy: Taken['bodies'] }; __film: { began: number; sent: number; most: number; stop(): Promise<void> } }; await w.__film.stop(); return { sent: w.__film.sent, most: w.__film.most, began: w.__film.began, rows: w.__lab.film, apart: w.__lab.apart, build: w.__lab.build ?? 'unknown', bodies: (({ wounds, players, soldiers, problem }) => ({ wounds, players, soldiers, problem }))(w.__lab.anatomy) }; });
    const got = await Promise.race([arrived, new Promise<number>((r) => setTimeout(() => r(bytes), 60_000))]);
    if (got !== sent) throw new Error(`Of the film only ${(got / 1e6).toFixed(0)} of ${(sent / 1e6).toFixed(0)} MB arrived`);
    await new Promise((r) => file.end(r));
    await pulse.beat(page);
    return { memory: `${pulse.text} The recording: ${(sent / 1e6).toFixed(0)} MB, the largest piece ${(most / 1e6).toFixed(0)} MB.`, rows, began, apart, build, bodies, errors: [...errors].map(([t, n]) => (n > 1 ? `${t} (${n} times)` : t)) };
  } catch (error) { console.error(String(error).split('\n')[0]); for (const [t] of [...errors].slice(0, 5)) console.error(`  ${t}`); console.error(pulse.text); return /crashed|closed/.test(String(error)) ? { died: last < 0 ? 'before the camera ran.' : `${((last - o.begin) / 30).toFixed(0)} s after the camera began.`, memory: pulse.text } : null; } finally { sink.close(); file.destroy(); }
}
