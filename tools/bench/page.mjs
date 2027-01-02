// Shared by the bench tools: one Chrome page showing the game, and a turn on the GPU.
import { playing } from '../owner.mjs';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, rmdirSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { cp, mkdir, mkdtemp, readdir, rename, rm, rmdir, stat, utimes, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { createServer } from 'vite';

export const arguments_ = () => Object.fromEntries(('\u0000' + process.argv.slice(2).join('\u0000')).split('\u0000--').map((part) => part.replace(/^\u0000/, '')).filter(Boolean).map((part) => {
  const [key, ...rest] = part.split('\u0000');
  return [key, rest.filter(Boolean).join(' ') || 'true'];
}));

/** The test has its own line, so it never stands in the real one. */
const AT = process.env.GPU_LINE_TEST ?? '/tmp/king-of-marcos-gpu', LOCK = `${AT}.lock`, LINE = `${AT}.line`, INSIDE = `${AT}.inside`;
/** One page on the graphics chip at a time: memory is shared with it, and three pages brought this Mac to swapping. The lead may write another number there. */
const PICTURES_AT_ONCE = (() => { try { return Math.min(3, Math.max(1, Number(readFileSync('/tmp/king-of-marcos-gpu.jobs', 'utf8')) || 1)); } catch { return 1; } })(), OVERTAKE = 30 * 60_000;
/** Each timing empties the chip first, which costs everybody minutes. So timings go one after the other: when one ends, the next one in line follows at once, for at most a quarter of an hour. */
const BATCH = `${AT}.batch`, TOGETHER = 15 * 60_000;
const batch = () => { try { const [from, last] = readFileSync(BATCH, 'utf8').split(' ').map(Number); return Date.now() - last < 6000 && Date.now() - from < TOGETHER ? from : 0; } catch { return 0; } };
/** Longest turn, not counting time in which the guard has frozen the job. Films of real play need about six minutes. A page that hangs would keep everyone waiting. */
const LONGEST = Number(process.env.GPU_TURN_MINUTES ?? 12) * 3;

let asked = 0, stopped = new Set();
/** Frozen or suspended processes among these. They keep their place in line, but nobody waits behind them. Looked at every five seconds. */
function asleep(names) {
  if (Date.now() - asked < 5000 || !names.length) return stopped;
  asked = Date.now();
  try {
    const out = execFileSync('/bin/ps', ['-o', 'pid=,stat=', '-p', names.map((n) => n.split('_')[1]).join(',')], { encoding: 'utf8' });
    stopped = new Set(out.split('\n').filter((l) => /^\s*\d+\s+T/.test(l)).map((l) => l.trim().split(/\s+/)[0]));
  } catch { stopped = new Set(); }
  return stopped;
}

let looked = 0, tight = 1, cores = 10;
/** How tight the memory and the processor are: 1 enough, 2 getting tight, 4 pages of the game crash, first the ones that are being filmed. Looked at every ten seconds. Free swap says nothing: the system adds more of it by itself. */
function pressure() {
  if (Date.now() - looked < 10_000) return tight;
  looked = Date.now();
  try {
    const [memory, awake] = execFileSync('/usr/sbin/sysctl', ['-n', 'kern.memorystatus_vm_pressure_level', 'kern.sched_recommended_cores'], { encoding: 'utf8' }).split('\n').map(Number);
    tight = memory || 1; cores = awake ? awake.toString(2).replaceAll('0', '').length : 10;
  } catch { tight = 1; }
  // A weak charger and an empty battery: the system puts four of the ten cores to sleep. A page that loads needs three. With three pages at once none of them is ready in time.
  return cores < 8 ? Math.max(2, tight) : tight;
}

/** How much may run at once. tools/guard lowers it when the battery or the free space runs low; timings then wait, because their numbers would be wrong. */
function allowance() {
  const read = (name) => { try { return readFileSync(join(homedir(), '.cache/kingofmarcos/guard', name), 'utf8').trim(); } catch { return ''; } };
  // Below 15 GB nothing new starts, as in tools/heavy.sh.
  return Number(read('free') || 99) < 15 ? 0 : Math.min(PICTURES_AT_ONCE, [3, 2, 1, 1, 0][Number(read('level')) || 0] ?? 0);
}

/** Names in a folder whose owner is still alive, oldest first. Clears out the dead. */
async function living(folder) {
  const names = (await readdir(folder).catch(() => [])).sort(), alive = [];
  for (const name of names) {
    const pid = Number(name.split('_')[1]);
    try { process.kill(pid, 0); alive.push(name); } catch { await rm(join(folder, name), { force: true }); }
  }
  return alive;
}

/** When the last job with GPU_FIRST ended, if no other has had a turn since. */
const URGENT = `${AT}.last`, PATIENT = process.env.GPU_LINE_TEST ? 1500 : 40 * 60_000, OFFER = 90_000;
const urgentLast = () => { try { return Date.now() - Number(readFileSync(URGENT, 'utf8')) < OFFER; } catch { return false; } };
const urgent = (n) => n.startsWith('0'), patient = (n, now) => !urgent(n) && n.endsWith('_picture') && now - Number(n.split('_')[0]) > PATIENT;

/**
 * Who is next, first to last. `names` are the names in the line, oldest first.
 * A timing that may not start keeps its place, but nobody waits behind it: on an empty battery one of them once held up every ordinary picture for two hours.
 */
export function order(names, { own = '', frozen = new Set(), room = PICTURES_AT_ONCE, together = false } = {}) {
  const timing = (n) => n.endsWith('_timing');
  let line = names.filter((n) => n === own || !(frozen.has(n.split('_')[1]) || (timing(n) && room < PICTURES_AT_ONCE)));
  // Right after a timing the other timings come first, but nobody goes ahead of a release check.
  if (together && line.some(timing) && !urgent(line[0])) line = [...line.filter(timing), ...line.filter((n) => !timing(n))];
  return line;
}

/**
 * One GPU, many agents. First come, first served. Timings get the GPU to themselves; pictures may share it.
 * While pictures are being taken, a picture may pass the timings ahead of it, until one of those has waited half an hour.
 * `near` is called once, when at most two others are ahead: time to load what the job needs. Whoever loads earlier keeps half a
 * gigabyte for nothing, and with thirty in line that was all the memory there is.
 * Returns a function that ends the turn.
 */
export async function takeTurn(kind = 'timing', patience = 4 * 3_600_000, near = null) {
  await mkdir(LINE, { recursive: true }); await mkdir(INSIDE, { recursive: true });
  // The line is in the order of these names: 0a and the time comes before the time alone, and after the 0_ of older copies. GPU_FIRST=1 is for checking a release that people wait for and for the films of docs/LOCOMOTION.md (one at a time, four minutes at most), and for nothing else.
  const name = `${process.env.GPU_FIRST ? '0a' : ''}${Date.now()}_${process.pid}_${kind}`, started = Date.now();
  await writeFile(join(LINE, name), '');
  // A killed run must not make everyone else wait.
  const leave = () => {
    for (const folder of [LINE, INSIDE]) rmSync(join(folder, name), { force: true });
    if (!readdirSync(INSIDE).length) try { rmdirSync(LOCK); } catch { /* already gone */ }
  };
  const quit = () => { leave(); process.exit(1); };
  process.once('SIGTERM', quit); process.once('SIGINT', quit);
  let waited = 0, away = false;
  for (;;) {
    const room = await playing() ? 0 : allowance();
    if (room === 0 || (kind === 'timing' && room < PICTURES_AT_ONCE)) {
      // Waiting for the charger does not use up anyone's patience.
      if (!waited) console.error('Waiting: somebody is playing or this Mac is low on power or space (tools/guard/README.md). This starts by itself.');
      // It leaves the line meanwhile, or jobs from older copies of this file wait behind it. Its name brings it back to its old place.
      await rm(join(LINE, name), { force: true });
      waited += 5000; await new Promise((r) => setTimeout(r, 5000)); continue;
    }
    const all = await living(LINE);
    const still = asleep(all);
    // Jobs with GPU_FIRST go first. But when one of them has just ended, the others step out of the line until a picture that has waited 40 minutes has taken its turn,
    // for a minute and a half at most. So it works with jobs from older copies of this file too: they only ever look at who stands before them.
    if (urgent(name)) {
      const lets = urgentLast() && all.some((n) => patient(n, Date.now()) && !still.has(n.split('_')[1])) && !(await living(INSIDE)).length;
      if (lets !== away) { away = lets; if (away) await rm(join(LINE, name), { force: true }); else await writeFile(join(LINE, name), ''); }
      if (away) { await new Promise((r) => setTimeout(r, 250)); continue; }
    }
    const line = order(all, { own: name, frozen: still, room, together: batch() > 0 });
    if (!line.includes(name)) { await writeFile(join(LINE, name), ''); continue; }
    const ahead = line.slice(0, line.indexOf(name));
    if (near && ahead.length <= 2) { near(); near = null; }
    const pass = kind === 'picture' && ahead.length > 0 && !batch() && ahead.every((n) => n.endsWith('_timing')) && Date.now() - Number(ahead[0].split('_')[0]) < OVERTAKE;
    const seats = pressure() >= 4 ? 1 : pressure() >= 2 ? Math.min(2, room) : room;
    if (pass) {
      const inside = await living(INSIDE);
      if (inside.length && inside.length < seats && inside.every((n) => n.endsWith('_picture'))) { await writeFile(join(INSIDE, name), ''); break; }
    }
    if (line[0] === name) {
      const inside = await living(INSIDE);
      if (kind === 'picture' && inside.length && inside.length < seats && inside.every((n) => n.endsWith('_picture'))) { await writeFile(join(INSIDE, name), ''); break; }
      if (!inside.length) {
        // The folder is what older copies of these tools look at.
        const age = await stat(LOCK).then((s) => Date.now() - s.mtimeMs, () => 0);
        if (age > 180_000) await rmdir(LOCK).catch(() => {});
        if (await mkdir(LOCK).then(() => true, () => false)) { await writeFile(join(INSIDE, name), ''); break; }
      }
    }
    if (Date.now() - started - waited > patience) { leave(); throw new Error('Gave up waiting for the GPU'); }
    await new Promise((r) => setTimeout(r, 250));
  }
  await rm(join(LINE, name), { force: true });
  if (await playing()) { leave(); throw new Error('Yielded GPU to player on port 8080'); }
  let released = false;
  const watch = setInterval(async () => {
    if (!await playing() || released) return;
    console.error('Yielding GPU to player on port 8080');
    quit(); // Closes Playwright pipes and discards the unfinished sample.
  }, 1500);
  near?.();
  const first = batch() || Date.now();
  let beats = 0;
  const beat = setInterval(() => {
    const now = new Date(); utimes(LOCK, now, now).catch(() => {});
    if (++beats < LONGEST) return;
    console.error(`Stopped: this job had the GPU for ${LONGEST / 3} minutes and others are waiting. Does the page hang? Split long recordings, or set GPU_TURN_MINUTES.`);
    quit();
  }, 20_000);
  return async () => {
    released = true; clearInterval(watch); clearInterval(beat); process.off('SIGTERM', quit); process.off('SIGINT', quit);
    if (kind === 'timing') writeFileSync(BATCH, `${first} ${Date.now()}`);
    if (urgent(name)) writeFileSync(URGENT, String(Date.now())); else rmSync(URGENT, { force: true });
    leave();
  };
}

/**
 * GAME_ROOT and GAME_CACHE let an owner test a private copy before replacing the shared one. Folders that are links to the shared
 * ones keep the address of the copy. Otherwise code in tools/ would import a second renderer and its lamps would go missing.
 */
const copy = process.env.GAME_ROOT ? { root: process.env.GAME_ROOT, cacheDir: process.env.GAME_CACHE, configFile: `${process.env.GAME_ROOT}/vite.config.ts`, resolve: { preserveSymlinks: true } } : {};

const SHADERS = join(homedir(), '.cache/kingofmarcos/shaders'), KEPT = 'Default/DawnWebGPUCache';
/**
 * Chrome with an empty profile, except for the shaders that earlier runs have compiled. Without them every page compiles all of them
 * again: a minute more until the game is ready, and the first picture stands still for twelve seconds instead of five.
 * Each run takes a copy and leaves its own as the newest, so runs next to each other never share a file. Has newPage() and close().
 * Its disk cache is small: the files come from this Mac anyway, and each page used to write 1.1 GB of them a second time.
 * `cold` starts without them, like somebody who opens the game for the first time. Timings do, or they would hide the hitches.
 */
export async function chrome(flags = [], cold = false) {
  const kept = async () => (await readdir(SHADERS).catch(() => [])).filter((n) => /^\d+$/.test(n)).sort((a, b) => b - a);
  const profile = await mkdtemp(join(tmpdir(), 'playwright-kept-shaders-')), [newest] = cold ? [] : await kept();
  await mkdir(join(profile, 'Default'), { recursive: true });
  if (newest) await cp(join(SHADERS, newest), join(profile, KEPT), { recursive: true }).catch(() => rm(join(profile, KEPT), { recursive: true, force: true }));
  // A browser that is still closing may write into it meanwhile. That must not end a film that only gave way to a player.
  process.once('exit', () => { try { rmSync(profile, { recursive: true, force: true, maxRetries: 8, retryDelay: 120 }); } catch { /* the system clears its own temporary folder */ } });
  const context = await chromium.launchPersistentContext(profile, { channel: 'chrome', headless: true, viewport: { width: 1280, height: 720 }, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist', '--mute-audio', '--disk-cache-size=50000000', ...flags] });
  let first = context.pages()[0], open = true;
  return {
    context,
    async newPage({ viewport } = {}) {
      const page = first ?? await context.newPage(); first = undefined;
      if (viewport) await page.setViewportSize(viewport);
      return page;
    },
    async close() {
      if (!open) return;
      open = false; await context.close();
      if (cold) return rm(profile, { recursive: true, force: true }).catch(() => {});
      try {
        // Never half a copy under a name that others look for.
        const name = String(Date.now()), half = join(SHADERS, `half-${process.pid}-${name}`);
        await mkdir(SHADERS, { recursive: true }); await cp(join(profile, KEPT), half, { recursive: true }); await rename(half, join(SHADERS, name));
        for (const old of (await kept()).slice(3)) await rm(join(SHADERS, old), { recursive: true, force: true });
      } catch { /* the page never got as far as a shader */ }
      await rm(profile, { recursive: true, force: true }).catch(() => {});
    },
  };
}

/** Loads the game. Everything that does not need the GPU happens just before the turn. `held`: the caller has a turn already. */
export async function open({ query, size, flags = [], ready = 100_000, kind = 'picture', held = false, before = null }) {
  const [width, height] = size.split('x').map(Number);
  let server, browser, end;
  const close = async () => { await browser?.close(); await server?.close(); await end?.(); };
  try {
    const load = async () => {
      server = await createServer({ ...copy, logLevel: 'error', server: { ...(copy.root ? { fs: { strict: false } } : {}), port: 5200 + Math.floor(Math.random() * 700), strictPort: false, hmr: false, forwardConsole: false } });
      await server.listen();
      await server.warmupRequest('/src/client/core/main.ts').catch(() => {});
    };
    if (held) await load();
    else {
      let loading;
      // A mistake while loading is thrown below, when the turn has come.
      end = await takeTurn(kind, undefined, () => { loading = load(); loading.catch(() => {}); });
      await loading;
    }
    browser = await chrome(flags, kind === 'timing');
    const page = await browser.newPage({ viewport: { width, height } });
    await before?.(page);
    const seen = new Map();
    const note = (text) => seen.set(text, (seen.get(text) ?? 0) + 1);
    page.on('console', (m) => { if (m.type() === 'error') note(m.text()); else if (m.text().startsWith('PLAY')) console.log(m.text()); });
    page.on('pageerror', (e) => note(String(e)));
    await page.goto(`http://localhost:${server.config.server.port}/?${query}`);
    await page.waitForFunction(() => window.__game?.ready, null, { timeout: ready }).catch(() => note('Game never became ready'));
    return { page, close, errors: () => [...seen].map(([text, count]) => (count > 1 ? `${text} (${count} times)` : text)) };
  } catch (error) { await close(); throw error; }
}
