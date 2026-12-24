// npm run lab -- film 01            Records 90 s of real play on High, in real time, by a player who plays like a person.
//   --act truck   --seconds 90   --at 210 (second of the game)   --seed 2   --tier high   --game 8080 (a released build)
//   --recording <report>   films that recording instead, for comparing two builds
//   --shared   does not ask for the GPU alone. Quicker to get, but the frame times then say nothing
// Writes reports/films/<mission>/<time>/: film.mp4, stills, sheet.jpg and FILM.md with the worst moments it can find by itself.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync, createWriteStream } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { WebSocketServer, type WebSocket as Line } from 'ws';
import { CAMPAIGN } from '../../content/missions/index.ts';
import type { Recording } from '../../src/lab/session.ts';
import { REPORTS, saveReport } from '../../server/lab.ts';
import { levelFor, ROOT, simBuild } from './level.ts';
import { sheet } from './beside.ts';
import { faults, flash, row, type Fault } from './picture.ts';
import { plan, type Moment, type Plan } from './plan.ts';

// The game runs for a while before the camera does, so that everything near the player has arrived and faded in.
const LEAD = 13 * 30, CAMERA = 4 * 30, SIZE = { width: 1920, height: 1080 };

export async function film(args: string[], project: string): Promise<number> {
  const option = (name: string, or = '') => { const i = args.indexOf(`--${name}`); return i < 0 ? or : args[i + 1]; }, name = args[0] ?? '';
  const mission = CAMPAIGN.find((id) => id === name || id.startsWith(`${name.padStart(2, '0')}-`));
  if (!mission) { console.error(`Which mission? npm run lab -- film 01\n${CAMPAIGN.join('\n')}`); return 2; }
  const seconds = Math.min(180, Math.max(5, Number(option('seconds', '90')))), tier = option('tier', 'high'), build = simBuild(), port = option('port');

  const stamp = new Date().toISOString().slice(0, 19).replace(/[-:]/g, '').replace('T', '-');

  // ---- Play it, without a picture ----
  let p: Plan, id = option('recording');
  if (id) {
    const recording = JSON.parse(readFileSync(join(REPORTS, id, 'recording.json'), 'utf8')) as Recording, to = recording.ticks, from = Math.max(0, to - seconds * 30);
    const old = JSON.parse(readFileSync(join(REPORTS, id, 'meta.json'), 'utf8')) as { film?: { from: number; to: number; moments: Moment[]; marks: number[] } };
    p = { recording, from, to, moments: Array.from({ length: 8 }, (_, i) => ({ tick: Math.round(from + ((to - from) * (i + 0.5)) / 8), what: 'moment', act: '' })), share: { wall: 0, people: 0, fight: 0 }, acts: [], ended: '', marks: [], ...old.film };
  } else {
    console.log(`Playing ${mission} like a person`);
    p = plan(mission, await levelFor(mission), build, { seconds, act: option('act'), at: option('at') ? Number(option('at')) : -1, seed: Number(option('seed', '1')) });
    // Two people may film the same mission at once.
    id = `film-${mission}-${stamp}`;
    const { recording, ...rest } = p;
    await saveReport({ meta: { id, by: 'somebody who plays like a person', mission, act: p.acts.at(-1) ?? '', note: `Film: ${clock(p.from)} to ${clock(p.to)}`, ticks: recording.ticks, build, at: [], film: rest }, recording });
  }
  console.log(`Filming ${clock(p.from)} to ${clock(p.to)}  ${p.acts.join(', ')}`);

  // ---- Play it again, with one ----
  const out = join(REPORTS, 'films', mission, stamp), master = join(out, 'master.mp4');
  mkdirSync(out, { recursive: true });
  const taken = await capture({ url: port ? `http://localhost:${port}` : '', query: `lab&play&film&mission=${mission}&report=${id}&tier=${tier}&from=${Math.max(0, p.from - LEAD) / 30}`, begin: p.from - CAMERA, to: p.to, master, project, alone: !args.includes('--shared') });
  // Broken files are usually half-saved ones. The caller tries again with a fresh copy.
  if (!taken) { rmSync(out, { recursive: true, force: true }); return port ? 1 : 75; }
  const all = taken.rows.map(row), start = all.findIndex((r) => r.tick >= p.from), rows = all.slice(start).filter((r) => r.tick <= p.to);
  if (start < 0 || rows.length < 30) { console.error('The film stopped before it began.'); rmSync(out, { recursive: true, force: true }); return 1; }
  const skip = (rows[0].at - taken.began) / 1000 + await flash(master), long = (rows.at(-1)!.at - rows[0].at) / 1000, clip = join(out, 'clip.mp4'), ff = (...list: string[]) => execFileSync('nice', ['-n', '10', 'ffmpeg', '-loglevel', 'error', '-y', ...list]);
  // Cut exactly, and keep the quality for the stills.
  ff('-ss', skip.toFixed(3), '-t', long.toFixed(3), '-i', master, '-c:v', 'libx264', '-threads', '3', '-preset', 'ultrafast', '-crf', '12', '-pix_fmt', 'yuv420p', clip);
  rmSync(master);

  // ---- Look at it ----
  const { list } = await faults(clip, rows, p.marks), when = (tick: number) => { const r = rows.find((x) => x.tick >= tick) ?? rows.at(-1)!; return (r.at - rows[0].at) / 1000; };
  const still = (at: number, file: string) => ff('-ss', Math.max(0, Math.min(long - 0.1, at)).toFixed(3), '-i', clip, '-frames:v', '1', '-q:v', '2', join(out, file));
  const stills = p.moments.map((m, i) => { const file = `${String(i + 1).padStart(2, '0')}-${m.what.replace(/\W+/g, '-')}.jpg`; still(when(m.tick), file); return { file, text: `${i + 1}  ${mark(when(m.tick))}  ${m.what}` }; });
  const worst = distinct(list).slice(0, 10).map((f, i) => { const file = `bad-${String(i + 1).padStart(2, '0')}-${f.what.replace(/\W+/g, '-')}.jpg`; still((f.from + Math.min(f.to, f.from + 1)) / 2, file); return { ...f, file }; });
  ff('-i', clip, '-vf', 'scale=1280:720:flags=lanczos', '-c:v', 'libx264', '-threads', '3', '-preset', 'veryfast', '-crf', '27', '-maxrate', '2400k', '-bufsize', '4800k', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', join(out, 'film.mp4'));
  rmSync(clip);
  await sheet(stills.map((s) => ({ image: join(out, s.file), text: s.text })), join(out, 'sheet.jpg'));
  if (worst.length) await sheet(worst.map((w, i) => ({ image: join(out, w.file), text: `${i + 1}  ${mark(w.from)}  ${w.what}: ${w.note}` })), join(out, 'worst.jpg'));

  const every = rows.slice(1).map((r) => r.every).sort((a, b) => a - b), at = (q: number) => every[Math.floor(every.length * q)] ?? 0, pace = (rows.at(-1)!.tick - rows[0].tick) / 30 / long, count = new Map<string, number>();
  for (const f of list) count.set(f.what, (count.get(f.what) ?? 0) + 1);
  const text = [
    `# ${mission}, ${clock(p.from)} to ${clock(p.to)}`, '', `${tier}, ${SIZE.width}x${SIZE.height}, ${args.includes('--shared') ? 'GPU shared with others' : 'GPU alone'}, build ${taken.build}. Watch the game itself: report \`${id}\` in the lab.`,
    taken.apart === null ? 'The film shows exactly the game that was played.' : `**This build plays the recording differently since ${clock(taken.apart)}.** It was made on build ${p.recording.build}. What the player does may make no sense after that.`, '',
    `Frames: ${(every.length / long).toFixed(0)} per second, half within ${at(0.5).toFixed(1)} ms, 95% within ${at(0.95).toFixed(1)} ms, ${every.filter((e) => e > 50).length} over 50 ms. The game ran at ${Math.round(pace * 100)}% of its speed.`,
    `Picture: somebody in view ${Math.round(p.share.people * 100)}% of the time, a fight ${Math.round(p.share.fight * 100)}%, nothing but a close wall ${Math.round(p.share.wall * 100)}%. Acts: ${p.acts.join(', ') || 'not known'}.`, '',
    '## Worst moments a machine can find', '', ...(worst.length ? worst.map((w, i) => `${i + 1}. ${mark(w.from)} **${w.what}** for ${(w.to - w.from).toFixed(1)} s: ${w.note} (\`${w.file}\`)`) : ['None.']), '',
    `In all: ${[...count].map(([what, n]) => `${what} ${n}`).join(', ') || 'nothing'}.`, ...(taken.errors.length ? ['', '## Errors on the page', '', ...taken.errors.slice(0, 12).map((e) => `- ${e}`)] : []), '',
    '## Moments', '', ...stills.map((s) => `- ${s.text} (\`${s.file}\`)`), '',
  ].join('\n');
  writeFileSync(join(out, 'FILM.md'), text);
  writeFileSync(join(out, 'film.json'), JSON.stringify({ mission, report: id, build: taken.build, tier, apart: taken.apart, from: p.from, to: p.to, faults: list, errors: taken.errors, stills, moments: p.moments, rows: rows.map((r) => [+((r.at - rows[0].at) / 1000).toFixed(3), r.tick, ...r.eye.map((v) => +v.toFixed(3)), +r.yaw.toFixed(4), +r.pitch.toFixed(4), +r.scene]) }));
  // Films are large. The newest four of a mission are enough.
  const home = join(REPORTS, 'films', mission);
  for (const old of readdirSync(home).filter((n) => /^\d{8}-\d{6}$/.test(n)).sort().slice(0, -4)) { rmSync(join(home, old), { recursive: true, force: true }); rmSync(join(REPORTS, `film-${mission}-${old}`), { recursive: true, force: true }); }
  console.log(`\n${text}\n${out}`);
  return 0;
}

const clock = (tick: number) => `${Math.floor(tick / 1800)}:${String(Math.floor(tick / 30) % 60).padStart(2, '0')}`, mark = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
/** The worst of each kind first, then the rest. Ten pictures of the same thing help nobody. */
function distinct(list: Fault[]): Fault[] {
  const n = new Map<string, number>(), rank = list.map((f) => { const k = n.get(f.what) ?? 0; n.set(f.what, k + 1); return { f, k }; });
  return rank.filter((r) => r.k < 3).sort((a, b) => a.k - b.k).map((r) => r.f);
}

interface Taken { apart: number | null; build: string; rows: number[][]; began: number; errors: string[] }
/** Real Chrome, real time, silent. The tab films itself, so everything on the screen is in the picture, and the game doesn't notice. */
async function capture(o: { url: string; query: string; begin: number; to: number; master: string; project: string; alone: boolean }): Promise<Taken | null> {
  const { takeTurn } = await import(join(o.project, 'tools/bench/page.mjs')) as { takeTurn(kind: string): Promise<() => Promise<void>> };
  let close = async () => {}, { url } = o;
  if (!url) {
    const { createServer } = await import('vite');
    const server = await createServer({ root: ROOT, configFile: join(ROOT, 'vite.config.ts'), cacheDir: join(ROOT, '.vite'), logLevel: 'silent', server: { forwardConsole: false, port: 5900 + Math.floor(Math.random() * 90), strictPort: false, hmr: false, watch: null, fs: { strict: false } } });
    await server.listen(); await server.warmupRequest('/src/client/core/main.ts').catch(() => {});
    url = `http://localhost:${server.config.server.port}`; close = () => server.close();
  }
  console.log(o.alone ? 'Waiting for the GPU, alone' : 'Waiting for the GPU');
  const end = await takeTurn(o.alone ? 'timing' : 'picture'), sink = new WebSocketServer({ port: 0, host: '127.0.0.1' }), file = createWriteStream(o.master), errors = new Map<string, number>();
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist', '--mute-audio', '--auto-accept-this-tab-capture', '--auto-select-tab-capture-source-by-title=King'] });
  try {
    sink.on('connection', (s: Line) => s.on('message', (d: Buffer) => file.write(d)));
    const page = await browser.newPage({ viewport: SIZE }), wrong = (text: string) => errors.set(text.slice(0, 240), (errors.get(text.slice(0, 240)) ?? 0) + 1);
    page.on('console', (m) => { const t = m.text(); if (m.type() === 'error' || (m.type() === 'warning' && /missing|not found|failed|could not|unable|without/i.test(t) && !/TSL: Vertex attribute/.test(t))) wrong(t); });
    let crashes = 0;
    page.on('pageerror', (e) => { crashes++; wrong(String(e)); });
    const whole = () => { if (crashes > 20) throw new Error('The game fails in every frame'); };
    page.on('response', (r) => { if (r.status() >= 400) wrong(`${r.status()} ${new URL(r.url()).pathname}`); });
    await page.goto(`${url}/?${o.query}`);
    await page.waitForFunction(() => { const w = window as never as { __lab?: unknown; __game?: { ctx: { snapshot: unknown } } }; return w.__lab && w.__game?.ctx.snapshot; }, null, { timeout: 150_000 });
    // The first pictures compile what they need. The surroundings load. Nobody films a loading screen.
    await page.waitForTimeout(2500);
    await page.evaluate((begin) => { const { __lab: lab } = window as never as { __lab: { speed: number; until: number } }; lab.until = begin; lab.speed = 1; }, o.begin);
    await page.waitForFunction(() => { const { __lab: lab } = window as never as { __lab: { tick: number; until: number } }; return lab.tick >= lab.until; }, null, { timeout: 60_000 });
    whole();
    await page.evaluate(({ port, to }) => {
      const w = window as never as { __lab: { speed: number; until: number; film: number[][] }; __film: { began: number; error?: string; stop?: () => Promise<void> } };
      w.__film = { began: 0 };
      // At once, or the next look at the clock takes the end of the warm-up for the end of the film.
      w.__lab.until = to;
      document.addEventListener('mousedown', (e) => { e.stopImmediatePropagation(); void (async () => {
        try {
          const stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 60, width: 1920, height: 1080 }, preferCurrentTab: true, audio: false } as never), socket = new WebSocket(`ws://127.0.0.1:${port}`);
          await new Promise((r, bad) => { socket.onopen = r; socket.onerror = bad; });
          const m = new MediaRecorder(stream, { mimeType: 'video/mp4;codecs=avc1.640034', videoBitsPerSecond: 34e6 });
          let sending = Promise.resolve();
          m.ondataavailable = (d) => { sending = sending.then(async () => socket.send(await d.data.arrayBuffer())); };
          // One white flash tells which picture of the film belongs to which moment of the game. It is cut away.
          m.onstart = () => setTimeout(() => {
            const flash = document.createElement('div');
            flash.style.cssText = 'position:fixed;inset:0;background:#fff;z-index:99';
            requestAnimationFrame(() => { document.body.append(flash); w.__film.began = performance.now(); setTimeout(() => { flash.remove(); w.__lab.film.length = 0; w.__lab.until = to; w.__lab.speed = 1; }, 250); });
          }, 400);
          m.start(1000);
          w.__film.stop = () => new Promise((r) => { m.onstop = () => { void sending.then(() => setTimeout(r, 400)); }; m.stop(); });
        } catch (error) { w.__film.error = String(error); }
      })(); }, { once: true, capture: true });
    }, { port: (sink.address() as { port: number }).port, to: o.to });
    await page.mouse.click(4, 4);
    const state = () => page.evaluate(() => { const w = window as never as { __lab: { tick: number; until: number }; __film: { error?: string } }; return { tick: w.__lab.tick, until: w.__lab.until, error: w.__film.error }; });
    let last = -1, same = 0;
    for (;;) {
      await page.waitForTimeout(1000);
      const s = await state();
      whole();
      if (s.error) throw new Error(`The tab could not be filmed: ${s.error}`);
      if (s.tick >= s.until) break;
      same = s.tick === last ? same + 1 : 0; last = s.tick;
      if (same > 25) throw new Error(`The game stopped at step ${s.tick}`);
    }
    const { began, rows, apart, build } = await page.evaluate(async () => { const w = window as never as { __lab: { film: number[][]; apart: number | null; build?: string }; __film: { began: number; stop(): Promise<void> } }; await w.__film.stop(); return { began: w.__film.began, rows: w.__lab.film, apart: w.__lab.apart, build: w.__lab.build ?? 'unknown' }; });
    await new Promise((r) => file.end(r));
    return { rows, began, apart, build, errors: [...errors].map(([t, n]) => (n > 1 ? `${t} (${n} times)` : t)) };
  } catch (error) { console.error(String(error).split('\n')[0]); for (const [t] of [...errors].slice(0, 5)) console.error(`  ${t}`); return null; } finally { await browser.close(); sink.close(); file.destroy(); await end(); await close(); }
}
