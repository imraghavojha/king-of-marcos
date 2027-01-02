// npm run lab -- 01                 Disobedient players on mission 1, in about a minute.
// npm run lab -- moments 09         Can anybody miss the big moment? See moments.ts. `optics 01` checks the camera this is judged with.
// npm run lab -- film 01            A film of real play on High. See film.ts. `beside 01` puts it next to references. See beside.ts.
// npm run lab -- numbers 01         Groups, tactics, lost control, wounds without a tell, ways through, alone and together. See numbers.ts.
// npm run lab -- curve 01           Danger, noise, talk and quiet over the minutes, and the stretches that are too long. `curve all`: one sheet. See curve.ts.
// npm run lab -- armies pilgrims redBoar   Two contingents side by side, in numbers: how each of them fights. See armies.ts.
// npm run lab -- judge 01           Everything a critic needs, in one folder with one page. See judge.ts.
// npm run lab -- all                Every mission, in about six minutes, through tools/heavy.sh. One table. Run it before a release.
// npm run lab -- all --share 2/6 --into <folder>   One of six machines plays its share of all games, to the last one. See share.ts.
// npm run lab -- merge <folder>     The lists of all missions and one table out of all shares.
//   --detach          With any of these: runs by itself, so it does not die with the shell or agent that started it. Prints where its log is.
//   --game 8080       Tests the released game that is served on that port instead of the files as they are now. Its reports keep matching.
//   --who jumper,runner   --seeds 3   --minutes 3 (of misbehaviour)   --finish 25 (most minutes to finish in, 15 with all)   --budget 330 (seconds)
// Every failure becomes a report for http://localhost:8080/?lab, and content/missions/<mission>/LAB.md lists them for its author.
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, openSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { availableParallelism, homedir, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Recording } from '../../src/lab/session.ts';
import './gait.ts';
import { gather, type Problem } from './gather.ts';
import type { Job, Result, Who } from './play.ts';
import { dealt, pack, shareOf, Shelf, unpack } from './share.ts';

const HERE = fileURLToPath(new URL('../../', import.meta.url)), PROJECT = process.env.LAB_PROJECT || HERE;
const args = process.argv.slice(2), option = (name: string, or: string) => { const i = args.indexOf(`--${name}`); return i < 0 ? or : args[i + 1]; };
/** Which commit of build the games of a merge were played on. */
let played = '';
const PICTURES = ['film', 'optics', 'moments', 'bodies', 'judge'], TOOLS = [...PICTURES, 'numbers', 'curve', 'armies', 'blocked', 'acts', 'contact', 'standing'];
const NODE = ['--experimental-strip-types', '--no-warnings'], NOT_NOW = 75, SCREEN = PICTURES.includes(args[0]) && !args.includes('--no-film'), LONGEST = 600_000, GRACE = 25_000;

if (args.includes('--detach')) detach();
else if (args[0] === 'beside') process.exit(await (await import('./beside.ts')).beside(args.slice(1), PROJECT));
else if (TOOLS.includes(args[0]) && process.env.LAB_PROJECT) {
  const tool = await import(`./${args[0]}.ts`).catch((error) => { console.error(String(error).split('\n')[0]); process.exit(NOT_NOW); }) as Record<string, (list: string[], project: string) => Promise<number>>;
  process.exit(await tool[args[0]](args.slice(1), PROJECT));
}
else if (args[0] === '--part') await part(args[1], args[2]);
else if (args[0] === 'merge' && process.env.LAB_PROJECT) process.exit(await merge(args[1] ?? '', option('commit', '')));
else if (process.env.LAB_PROJECT) await main();
else { const code = await frozen(); if (process.env.LAB_DETACHED) console.log(`Over at ${new Date().toLocaleTimeString('sv')}, code ${code}${code ? '' : ', all is well'}`); process.exit(code); }

/** The same command as a process of its own. It outlives the shell, the agent and the time limit that started it. */
function detach() {
  const rest = args.filter((a) => a !== '--detach'), home = join(process.env.LAB_REPORTS || join(HERE, 'reports'), 'logs'), { npm_lifecycle_event: _, ...env } = process.env;
  mkdirSync(home, { recursive: true });
  const log = join(home, `${new Date().toISOString().slice(0, 19).replace(/[-:]/g, '').replace('T', '-')}-${process.pid}-${rest.join('-').replace(/[^\w.]+/g, '-').slice(0, 60)}.txt`), out = openSync(log, 'a');
  const child = spawn(process.execPath, [...NODE, fileURLToPath(import.meta.url), ...rest], { detached: true, stdio: ['ignore', out, out], env: { ...env, LAB_DETACHED: '1' } });
  child.unref();
  console.log(`Runs by itself as process ${child.pid}. It says here how it goes, and at the end where the result is:\n${log}\nStop it: kill ${child.pid}`);
}

/** Runs in a copy, because other people change the files while the games are being played. Tries again when it catches a half-saved one. */
async function frozen(): Promise<number> {
  const game = option('game', ''), at = args.indexOf('--game'), rest = args.filter((_, i) => at < 0 || (i !== at && i !== at + 1));
  let child: ChildProcess | undefined, stopped = false;
  // Stopping this stops the games as well, and nothing is left behind.
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.on(signal, () => { stopped = true; child?.kill('SIGTERM'); });
  // Whoever stops npm stops only npm. This process then belongs to nobody, and must not go on playing for an hour.
  if (process.env.npm_lifecycle_event) { const parent = process.ppid; setInterval(() => { if (process.ppid !== parent && !stopped) { stopped = true; child?.kill('SIGTERM'); } }, 2000).unref(); }
  // Both reports are files requested by the caller. A relative name would
  // otherwise write into the disposable copy (or a missing reports directory).
  const out = rest.indexOf('--out');
  if ((rest[0] === 'acts' || rest[0] === 'standing') && out >= 0 && rest[out + 1]) rest[out + 1] = resolve(rest[out + 1]);
  const go = (copy: string) => new Promise<number>((resolve) => {
    child = spawn(process.execPath, [...NODE, join(copy, 'tools/lab/run.ts'), ...rest], { cwd: copy, stdio: 'inherit', env: { ...process.env, LAB_PROJECT: HERE, LAB_REPORTS: process.env.LAB_REPORTS || join(HERE, 'reports') } });
    child.on('close', (code) => resolve(code ?? 1));
  });
  // A released build is played by its own code and filmed where it is served.
  if (game && SCREEN) rest.push('--port', game);
  leftovers();
  if (game) return go(readFileSync(join(homedir(), '.cache/kingofmarcos/releases', `${game}.copy`), 'utf8').trim());
  for (let n = 0; ; n++) {
    const copy = mkdtempSync(join(tmpdir(), 'king-of-marcos-lab-'));
    try {
      mkdirSync(join(copy, 'tools/city'), { recursive: true }); mkdirSync(join(copy, 'tests'));
      const sync = (...list: string[]) => { const { status, stderr } = spawnSync('rsync', ['-a', ...list], { cwd: HERE, encoding: 'utf8' }); if (status && status !== 24) throw new Error(stderr); };
      sync('src', 'server', 'content', 'package.json', 'index.html', 'vite.config.ts', 'tsconfig.json', `${copy}/`);
      // Vite resolves the menu's lazy imports even when a film skips the menu.
      if (SCREEN && existsSync(join(HERE, 'src/client/ui/credits.ts'))) {
        mkdirSync(join(copy, 'tools/audio'), { recursive: true });
        sync('CREDITS.md', `${copy}/`);
        sync('tools/audio/CREDITS.md', `${copy}/tools/audio/`);
      }
      sync('tools/lab', 'tools/whole.ts', `${copy}/tools/`);
      sync('--include=*.ts', '--exclude=*', 'tests/missions/', `${copy}/tests/missions/`);
      sync('--include=*.ts', '--exclude=*', 'tests/sim/', `${copy}/tests/sim/`);
      // The renderer also reads light and pictures from there.
      // For a picture everything comes along but what the page never reads, as in tools/release.sh. A list of what may come would silently lose every new kind of file.
      if (SCREEN) sync(...['*.py', '*.pyc', '__pycache__', '*.png', '*.blend*', '*.glb', '*.md'].map((k) => `--exclude=${k}`), 'tools/city/heroes', `${copy}/tools/city/`);
      else sync('--prune-empty-dirs', '--include=*/', ...['*.json', '*.mjs', '*.js', '*.ts'].map((k) => `--include=${k}`), '--exclude=*', 'tools/city/heroes', `${copy}/tools/city/`);
      symlinkSync(join(HERE, 'node_modules'), join(copy, 'node_modules'));
      // The city can be rebuilt during a run as well. A clone costs a second and no space. Where that is not possible, a link has to do.
      mkdirSync(join(copy, 'assets'));
      if (spawnSync('cp', ['-cR', join(HERE, 'assets/built'), join(copy, 'assets/built')], { stdio: 'ignore' }).status) { rmSync(join(copy, 'assets/built'), { recursive: true, force: true }); symlinkSync(join(HERE, 'assets/built'), join(copy, 'assets/built')); }
      const status = await go(copy);
      if (status !== NOT_NOW || n === 5 || stopped) return status;
    } finally { rmSync(copy, { recursive: true, force: true }); }
    console.log('Somebody is in the middle of a change. Trying again in ten seconds.');
    await new Promise((r) => setTimeout(r, 10_000));
  }
}

/** Copies of runs that were killed so hard that they could not clean up. The guard removes them once nothing uses them (tools/guard/README.md). */
function leftovers() {
  const guard = join(HERE, 'tools/guard/guard.mjs');
  if (!existsSync(guard)) return;
  try {
    for (const name of readdirSync(tmpdir())) if (/^king-of-marcos-(lab|games|frames|page)-/.test(name) && Date.now() - statSync(join(tmpdir(), name)).mtimeMs > 6 * 3_600_000) spawnSync(process.execPath, [guard, 'done', join(tmpdir(), name)], { stdio: 'ignore' });
  } catch { /* Somebody else was faster. */ }
}

/** One of three processes. Takes the next game when it is done with the last. */
async function part(build: string, folder: string) {
  const [{ levelFor }, { run }] = await Promise.all([import('./level.ts'), import('./play.ts')]), levels = new Map<string, Awaited<ReturnType<typeof levelFor>>>();
  process.on('message', (job: Job) => void (async () => {
    let level = levels.get(job.mission);
    if (!level) {
      // A whole town each. The games of a mission follow each other, so two are enough.
      for (const old of [...levels.keys()].slice(0, -1)) levels.delete(old);
      levels.set(job.mission, (level = await levelFor(job.mission)));
    }
    process.send!({ job, result: await run(job, level, build, join(folder, `${job.mission}-${job.who}-${job.act ?? ''}-${job.seed}`)) });
  })().catch((error) => process.send!({ job, error: String((error?.name === 'Error' && error.message) || error?.stack || error) })));
  process.on('disconnect', () => process.exit());
  // The run was stopped while this game was being played.
  process.on('error', () => process.exit());
  process.send!('ready');
}

export interface Broken { job: Job; error: string }

/**
 * All of this machine's games, and one file with what came of them. Every finished game is kept in `--keep` at once, and a second call goes on
 * where the first one ended. `--slice 8`: stops after so many minutes with code 4, because a cloud machine may fall asleep during anything longer.
 */
async function playShare(all: Job[], [k, n]: [number, number], build: string, into: string): Promise<number> {
  const mine = dealt(all, k, n).map((job) => ({ ...job, enough: 300 })), folder = mkdtempSync(join(tmpdir(), 'king-of-marcos-games-')), lanes = Number(option('lanes', String(availableParallelism()))), slice = Number(option('slice', '0')) * 60_000;
  const shelf = new Shelf(option('keep', join(into, `games-${k}-of-${n}`)), `${build} ${k}/${n} ${all.length}`), left = mine.filter((job) => !shelf.has(job)), began = Date.now();
  console.log(`Share ${k} of ${n}: ${mine.length} of ${all.length} games on build ${build}, ${lanes} at a time${left.length < mine.length ? `. ${mine.length - left.length} are done already` : ''}`);
  try {
    let fresh = 0;
    if (left.length) await play([...left], build, folder, false, slice || Infinity, () => {}, (r) => { fresh++; shelf.keep(r); }, (b) => { fresh++; shelf.fail(b); }, lanes, slice ? 60_000 : undefined);
    // Nothing got finished in a whole slice: those at the front would hold up the others for ever.
    if (slice && left.length && !fresh) for (const job of left.slice(0, lanes)) shelf.fail({ job, error: `not over after ${option('slice', '')} minutes` });
    shelf.add((Date.now() - began) / 60_000);
    const { results, broken, minutes } = shelf.all(), done = results.length + broken.length;
    if (done < mine.length) { console.log(`\n${done} of ${mine.length} games are done. Call the same command again.`); return 4; }
    const file = pack(into, { share: [k, n], build, commit: option('commit', ''), games: all.length, mine: mine.length, minutes, results, broken });
    console.log(`\n${results.length} games played, ${broken.length} did not run, ${minutes.toFixed(1)} min. ${file}`);
    // Faults of missions are no fault of this run. Without a single game it is one.
    return results.length ? 0 : 1;
  } finally { rmSync(folder, { recursive: true, force: true }); }
}

/** Everything the shares have found, told as if one machine had played it all. */
async function merge(from: string, commit: string): Promise<number> {
  const folder = mkdtempSync(join(tmpdir(), 'king-of-marcos-games-'));
  try {
    const { results, broken, build, missing, games, minutes, commit: of } = unpack(from, folder, commit), { CAMPAIGN } = await import('../../content/missions/index.ts'), lines: string[] = [];
    played = of;
    // The list of a mission nobody has played here stays as it is.
    for (const mission of CAMPAIGN) if (![...results, ...broken].some((x) => x.job.mission === mission)) lines.push(`${mission.padEnd(26)}${'0'.padStart(6)}   not played`);
    else lines.push(await tell(mission, results.filter((r) => r.job.mission === mission), broken.filter((b) => b.job.mission === mission), build, false));
    const text = [`${results.length} of ${games} games on commit ${of || 'unknown'}, build ${build}. The slowest machine took ${minutes.toFixed(0)} minutes.`, ...(missing.length ? [`MISSING: ${missing.join('; ')}. What they would have found is not in here.`] : []), '', `${'mission'.padEnd(26)}${'games'.padStart(6)}${'finished'.padStart(10)}${'by accident'.padStart(13)}   problems`, ...lines, '', 'Finished: to the end, or two acts further after the misbehaviour. +n: still getting on when the time was up. The lists: content/missions/<mission>/LAB.md'].join('\n');
    const out = join(process.env.LAB_REPORTS || join(PROJECT, 'reports'), 'ALL.md');
    writeFileSync(out, `# The lab, all missions\n\n\`\`\`\n${text}\n\`\`\`\n`);
    console.log(`${text}\n${out}`);
    return missing.length || results.some((r) => r.failures.length) || broken.length ? 1 : 0;
  } catch (error) { console.error(error instanceof Error ? error.message : error); return 2; } finally { rmSync(folder, { recursive: true, force: true }); }
}
export interface Summary { build: string; games: number; won: number; doubt: string; /** Games that watched the big moment. */ moments: number; /** How many should have, if there had been time. */ watchers?: number; broken: string[]; problems: { rule: string; act: string; what: string; games: number; report?: string }[]; /** Ways of the disobedient players, x and z twice a second. */ tracks: { act: string; way: [number, number][] }[] }

async function main() {
  const values = new Set(args.flatMap((a, i) => (a.startsWith('--') ? [i, i + 1] : []))), wanted = args.filter((_, i) => !values.has(i));
  let build: string, missions: string[], names: string[], players: readonly Who[];
  try {
    const [{ CAMPAIGN }, { simBuild }, { PLAYERS }] = await Promise.all([import('../../content/missions/index.ts'), import('./level.ts'), import('./players.ts'), import('./play.ts'), import('./map.ts')]);
    names = CAMPAIGN; players = PLAYERS; build = simBuild();
    missions = wanted.includes('all') ? names : wanted.flatMap((w) => { const found = names.filter((id) => id === w || id.startsWith(`${w.padStart(2, '0')}-`)); return found.length ? found : ['']; });
  } catch (error) { console.error(String(error).split('\n').slice(0, 3).join('\n')); process.exit(NOT_NOW); }
  if (!missions.length || missions.includes('')) { console.error(`Which mission? npm run lab -- 01, or all\n${names.join('\n')}`); process.exit(2); }

  const all = missions.length > 2, who = option('who', players.join()).split(',') as Who[], seeds = Number(option('seeds', all ? '1' : '3')), minutes = Number(option('minutes', all ? '2' : '3')), finish = Number(option('finish', all ? '15' : '25')), budget = Number(option('budget', all ? '330' : '55')) * 1000;
  if (who.some((w) => w !== 'control' && w !== 'quiet' && w !== 'stranger' && !players.includes(w))) { console.error(`Players: ${players.join(', ')}, quiet, stranger`); process.exit(2); }
  // The control plays without misbehaving first. If it cannot finish either, the fault is not the misbehaviour.
  // Every mission gets its first games before any gets its last ones, so that a short run still says something about all.
  // With many missions the time runs out before the games do. The players take turns, and the next run goes on where this one stopped.
  const memory = join(process.env.LAB_REPORTS || join(PROJECT, 'reports'), 'turn.json'), others = who.filter((w) => w !== 'control');
  let turn = 0;
  if (all && !option('share', '')) try { turn = Number(JSON.parse(readFileSync(memory, 'utf8')).turn) || 0; } catch { /* The first run. */ }
  const share = shareOf(option('share', '')), jobs: Job[] = missions.map((mission) => ({ mission, who: 'control', seed: 1, minutes, finish, brief: all }));
  // A big moment must be impossible to miss. Everybody who tries to comes right after the controls.
  if (!args.includes('--who')) {
    const [{ hasMoment, bigActs, hasAlarm }, { loadMission }, { HABITS }] = await Promise.all([import('../../src/lab/adapter.ts'), import('../../content/missions/index.ts'), import('./moments.ts')]);
    for (const mission of missions) {
      // One mission that somebody is in the middle of must not cost the others their games. Its own games say what is wrong with it.
      const m = await loadMission(mission).catch((error) => { console.error(`${mission} does not load: ${String(error).split('\n')[0]}`); return null; });
      if (!m) continue;
      const own = bigActs(m);
      // Where an alarm can be avoided somebody has to try.
      if (hasAlarm(m)) for (let seed = 1; seed <= (all ? 2 : 4); seed++) jobs.push({ mission, who: 'quiet', seed, minutes, finish, brief: all });
      // Somebody who knows nothing and does not look at the marker.
      if (m.acts?.length) for (let seed = 1; seed <= 2; seed++) jobs.push({ mission, who: 'stranger', seed, minutes, finish, brief: all });
      if (hasMoment(m)) for (const act of own.length ? own : [undefined]) for (const habit of HABITS) jobs.push({ mission, who: `moment, ${habit}`, seed: 1, minutes, finish, brief: all, ...(act && { act }) }); }
  }
  for (let seed = 1; seed <= seeds; seed++) for (let n = 0; n < others.length; n++) for (const [i, mission] of missions.entries()) jobs.push({ mission, who: others[(n + i + turn) % others.length], seed, minutes, finish, brief: all });
  // For a page about the big moment nobody needs the other games.
  if (option('only', '') === 'moments') jobs.splice(0, jobs.length, ...jobs.filter((j) => j.who === 'control' || j.who.startsWith('moment')));
  if (share) process.exit(await playShare(jobs, share, build, option('into', 'lab-share')));
  const folder = mkdtempSync(join(tmpdir(), 'king-of-marcos-games-')), results: Result[] = [], broken: Broken[] = [], asked = Date.now();
  let began = 0, left = 0;
  console.log(`Up to ${jobs.length} games on build ${build}`);
  try {
    left = await play([...jobs], build, folder, all, budget, () => { began ||= Date.now(); }, (r) => results.push(r), (b) => broken.push(b));
    if (all) { mkdirSync(join(memory, '..'), { recursive: true }); writeFileSync(memory, JSON.stringify({ turn: (turn + Math.max(1, Math.floor((results.length - missions.length) / missions.length))) % others.length })); }
    const lines: string[] = [];
    for (const mission of missions) lines.push(await tell(mission, results.filter((r) => r.job.mission === mission), broken.filter((b) => b.job.mission === mission), build, !all, jobs.filter((j) => j.mission === mission && j.who.startsWith('moment')).length));
    if (all) console.log(`\n\n${'mission'.padEnd(26)}${'games'.padStart(6)}${'finished'.padStart(10)}${'by accident'.padStart(13)}   problems\n${lines.join('\n')}\nFinished: to the end, or two acts further after the misbehaviour. +n: still getting on when the time was up.`);
    console.log(`\n${results.length} games, ${Math.round(results.reduce((n, r) => n + r.seconds, 0) / 60)} minutes of play in ${Math.round((Date.now() - began) / 1000)} s (${Math.round(results.reduce((n, r) => n + r.cost, 0))} s of computing)${began - asked > 5000 ? ` after waiting ${Math.round((began - asked) / 1000)} s for a free place` : ''}.${left ? ` No time for ${left} more${all ? '; the next run starts with those' : ''}.` : ''}${broken.length ? ` ${broken.length} did not run.` : ''} Lists: content/missions/<mission>/LAB.md`);
  } finally { rmSync(folder, { recursive: true, force: true }); }
  process.exit(results.some((r) => r.failures.length) || broken.length ? 1 : 0);
}

/** Plays until everything is played or the time is up. A game that crashes its process or hangs costs one game, not the run. */
async function play(queue: Job[], build: string, folder: string, heavy: boolean, budget: number, started: () => void, done: (r: Result) => void, failed: (b: Broken) => void, lanes_ = 3, grace = GRACE): Promise<number> {
  const self = join(HERE, 'tools/lab/run.ts'), running = new Set<ChildProcess>();
  let until = Infinity, over = false;
  const lane = () => new Promise<void>((resolve) => {
    const node = [process.execPath, ...NODE, self, '--part', build, folder], [command, list] = heavy ? [join(PROJECT, 'tools/heavy.sh'), node] : ['nice', ['-n', '5', ...node]];
    const child = spawn(command, list, { cwd: HERE, stdio: ['ignore', 'inherit', 'inherit', 'ipc'], detached: true });
    let now: Job | undefined, watch: ReturnType<typeof setTimeout> | undefined, why = '', late = false;
    running.add(child);
    // The whole group: the shell in between would leave the player behind.
    const stop = () => { try { process.kill(-child.pid!, 'SIGKILL'); } catch { /* It is gone already. */ } };
    const next = () => {
      clearTimeout(watch);
      now = over || Date.now() > until ? undefined : queue.shift();
      if (!now) { over = true; stop(); for (const c of waiting) c(); return; }
      child.send(now);
      // A game that is still going when the time is up gets a moment more. Cutting it off then says nothing about the game.
      const rest = until + grace - Date.now();
      // The guard stops everything here while the battery is low. A clock that has slept says nothing about the game, so it begins again.
      const most = Math.min(LONGEST, rest), arm = (since: number) => { watch = setTimeout(() => {
        if (Date.now() - since > most + 20_000) { arm(Date.now()); return; }
        late = rest < LONGEST; why = `still not over after ${LONGEST / 1000} s`; stop();
      }, most); };
      arm(Date.now());
    };
    let ready = false;
    const waiting = lanes;
    const giveUp = () => { if (!ready) stop(); };
    waiting.add(giveUp);
    child.on('message', (m: 'ready' | { job: Job; result?: Result; error?: string }) => {
      if (m === 'ready') { ready = true; started(); if (until === Infinity) until = Date.now() + budget; } else { process.stdout.write('.'); now = undefined; if (m.result) done(m.result); else failed({ job: m.job, error: m.error ?? '' }); }
      next();
    });
    child.on('error', (error) => { why = error.message; });
    child.on('close', (code) => { clearTimeout(watch); running.delete(child); waiting.delete(giveUp); if (now && late) queue.push(now); else if (now) { failed({ job: now, error: why || `its process ended with code ${code}` }); if (queue.length && !over) { lane().then(resolve); return; } } resolve(); });
  });
  const lanes = new Set<() => void>(), quit = () => { for (const c of running) try { process.kill(-c.pid!, 'SIGKILL'); } catch { /* gone */ } rmSync(folder, { recursive: true, force: true }); process.exit(130); };
  process.once('SIGINT', quit); process.once('SIGTERM', quit);
  await Promise.all(Array.from({ length: Math.min(lanes_, queue.length) }, lane));
  process.off('SIGINT', quit); process.off('SIGTERM', quit);
  return queue.length;
}

function clock(tick: number) { return `${Math.floor(tick / 1800)}:${String(Math.floor(tick / 30) % 60).padStart(2, '0')}`; }

/** One list for the author, one report for each problem, one map. Returns the line for the big table. */
async function tell(mission: string, results: Result[], broken: Broken[], build: string, aloud: boolean, watchers = 0): Promise<string> {
  const [{ levelFor }, { map }, { cut }, { saveReport, REPORTS }, { World }, { appendStructures }, { loadCityTile }, { hasActs }] = await Promise.all([import('./level.ts'), import('./map.ts'), import('./play.ts'), import('../../server/lab.ts'), import('../../src/sim/world.ts'), import('../../src/sim/structures.ts'), import('../../src/shared/city-load.ts'), import('../../src/lab/adapter.ts')]);
  const say = (text: string) => { if (aloud) console.log(text); }, problems = gather(results), home = join(PROJECT, 'content/missions', mission);
  const good = (r: Result) => !!r.finished && r.finished !== 'late', won = results.filter(good).length, late = results.filter((r) => r.finished === 'late').length, chance = results.filter((r) => r.finished === 'accident').length, control = results.find((r) => r.job.who === 'control');
  mkdirSync(REPORTS, { recursive: true });
  let modern = true, world: InstanceType<typeof World> | null = null;
  try { const level = (await levelFor(mission))(); modern = hasActs(level.mission); world = new World(appendStructures(level.tiles!.flatMap((t) => loadCityTile(t).buildings), level.mission), undefined); } catch (error) { broken.push({ job: { mission } as Job, error: String(error) }); }

  // Only what an earlier run of this tool wrote for this mission.
  for (const old of readdirSync(REPORTS)) if (old.startsWith(`bot-${mission}-`) || new RegExp(`^bot-${mission.slice(0, 2)}-\\d\\d-`).test(old)) rmSync(join(REPORTS, old), { recursive: true });
  const cache = new Map<string, Recording>(), load = (file: string) => { let r = cache.get(file); if (!r) { cache.clear(); cache.set(file, (r = JSON.parse(readFileSync(file, 'utf8')) as Recording)); } return r; };
  for (const [i, p] of problems.entries()) {
    if (i >= 25) break;
    // From another machine only the games come back in which something went wrong.
    const file = p.f?.own ? p.r.second! : p.r.recording;
    if (!file) continue;
    const recording = cut(load(file), p.tick), at: [number, number] = [p.at[0], p.at[2]];
    const picture = world ? map(world, [{ who: p.r.job.who, track: p.r.track.slice(0, Math.ceil(p.tick / 15)) }], [{ n: i + 1, at }], [...at, 40]) : '';
    const shown = p.f?.picture || picture;
    const meta = { id: `bot-${mission}-${String(i + 1).padStart(2, '0')}-${p.rule.replace(/\W+/g, '-')}`, by: `${p.r.job.who} ${p.r.job.seed}`, mission, act: p.act, note: `${p.rule}: ${p.what}`, rule: p.rule, ticks: recording.ticks, build, at: p.at.map((v) => +v.toFixed(2)), games: p.games, as: p.f?.as ?? 0 };
    p.report = (await saveReport({ meta, recording, picture: shown && `data:image/svg+xml;base64,${Buffer.from(shown).toString('base64')}` })).id;
  }
  mkdirSync(join(REPORTS, 'maps'), { recursive: true });
  if (world) writeFileSync(join(REPORTS, 'maps', `${mission}.svg`), map(world, results.map((r) => ({ who: r.job.who, track: r.track })), problems.map((p, i) => ({ n: i + 1, at: [p.at[0], p.at[2]] }))));

  // Whoever only watched the big moment was never meant to get to the end.
  const whole = results.filter((r) => !r.job.who.startsWith('moment')), doubt = whole.length && !whole.some((r) => r.finished === 'seeker' || r.finished === 'pilot' || r.finished === 'self') ? (late === whole.length ? 'Everybody was still getting on when the time was up. Whether it can be finished is not known yet: use a larger --finish.' : modern ? 'Nobody at all could finish, the well-behaved control included. Start there.' : 'Not even the player that knows this script could finish. It may be out of date.') : '';
  const whoRows = [...new Set(results.map((r) => r.job.who))].map((who) => {
    const mine = results.filter((r) => r.job.who === who), most = (f: (r: Result) => number) => Math.max(...mine.map(f));
    return { who, finished: `${mine.filter(good).length} of ${mine.length}`, accident: mine.filter((r) => r.finished === 'accident').length, quiet: most((r) => r.quiet).toFixed(0), kbps: most((r) => r.kbps).toFixed(0), ms: most((r) => r.tick.p99).toFixed(1), rules: problems.flatMap((p, i) => (mine.some((r) => r.failures.some((f) => f.rule === p.rule && f.act === p.act && (f.part ?? '') === (p.f?.part ?? ''))) ? [i + 1] : [])).join(' ') };
  });
  say(`\n\n${mission}\n${'player'.padEnd(26)}${'finished'.padEnd(10)}${'by accident'.padEnd(12)}${'quiet s'.padStart(8)}${'KB/s'.padStart(7)}${'step ms'.padStart(9)}   broken rules`);
  for (const w of whoRows) say(`${w.who.padEnd(26)}${w.finished.padEnd(10)}${String(w.accident || '').padEnd(12)}${w.quiet.padStart(8)}${w.kbps.padStart(7)}${w.ms.padStart(9)}   ${w.rules}`);
  for (const b of broken) say(`did not run: ${b.job.who ?? ''} ${b.job.seed ?? ''} ${b.error.split('\n').slice(0, 2).join(' ')}`);
  if (doubt) say(doubt);
  const hush = results.flatMap((r) => (r.hush ? [`quiet ${r.job.seed}: ${r.hush.finished ? 'finished' : `got as far as "${r.reached}"`} after ${clock(r.hush.seconds * 30)}, ${r.hush.loud.length ? `loud ${r.hush.loud.length}x: ${r.hush.loud.slice(0, 6).map((l) => `${clock(l.at * 30)} in "${l.act}" ${l.why} (${l.doing}, at ${l.place.map(Math.round).join(', ')})`).join('; ')}` : 'never loud'}. Waited ${r.hush.did.waits}, froze ${r.hush.did.freezes}, threw ${r.hush.did.throws}, knife ${r.hush.did.knives}, took a risk ${r.hush.did.dares}`] : []));
  hush.forEach(say);
  const stray = results.flatMap((r) => (r.stray ? [`stranger ${r.job.seed}: found the way in ${r.stray.acts.filter((a) => a.alone).length} of ${r.stray.acts.length} acts${r.stray.sees ? '' : ', without knowing the lamps and people of the stage'}. ${r.stray.acts.map((a) => `${a.id} ${a.alone ? 'alone' : 'NOT alone'} (${clock(a.seconds * 30)})`).join(', ')}`] : []));
  stray.forEach(say);
  const saw = results.filter((r) => r.seen), crowd = saw.length ? (await import('./witness.ts')).witnessed(saw.map((r) => ({ seen: r.seen!, name: `${r.job.who} ${r.job.seed}` }))) : [];
  crowd.forEach(say);
  problems.forEach((p, i) => say(`${String(i + 1).padStart(3)}  ${p.rule.padEnd(20)}${p.act.slice(0, 26).padEnd(28)}${`${p.games} games`.padEnd(10)}${p.what}   (${p.at.map(Math.round).join(', ')}) ${clock(p.tick)} ${p.r.job.who} ${p.r.job.seed}`));

  const cell = (text: string) => text.replace(/\|/g, '/').replace(/\n/g, ' ');
  const list = [
    `# What the lab found`, ``, `Written by \`npm run lab\`, overwritten each time. ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC, build ${build}${played && `, commit ${played}, in the cloud`}. ${results.length} games, ${won} finished${chance ? `, ${chance} of them by accident` : ''}${late ? `, ${late} were still getting on when the time was up` : ''}.${control ? ` The well-behaved control ${good(control) ? 'finished' : `got as far as "${control.reached}"`}.` : ''}`, ...(doubt ? ['', doubt] : []), ``, ...(crowd.length ? ['People of the stage and what they do (only the body: everybody flinches and turns the eyes to a bang by himself):', '', ...crowd.map((h) => `- ${h.trim()}`), ''] : []), ...(stray.length ? ['Somebody who knows nothing and does not look at the marker:', '', ...stray.map((h) => `- ${h}`), ''] : []), ...(hush.length ? ['Somebody who tries to get through unheard:', '', ...hush.map((h) => `- ${h}`), ''] : []),
    ...(problems.length ? ['| | Rule | Act | What | Where | When | Games | Report |', '|---|---|---|---|---|---|---|---|', ...problems.map((p, i) => `| ${i + 1} | ${p.rule} | ${cell(p.act)} | ${cell(p.what)} | ${p.at.map(Math.round).join(', ')} | ${clock(p.tick)} ${p.r.job.who} ${p.r.job.seed} | ${p.games} | ${p.report ?? ''} |`)] : ['Nothing. Every game kept every rule.']),
    ...(broken.length ? ['', ...broken.map((b) => `- Did not run: ${b.job.who ?? 'the map'} ${b.job.seed ?? ''}: ${cell(b.error.split('\n').slice(0, 2).join(' '))}`)] : []),
    ``, `Watch one: open \`/?lab\` on this computer and click it, or \`node tools/lab/watch.mjs <report>\`. Map: \`reports/maps/${mission}.svg\`. Again: \`npm run lab -- ${mission}\`.`, ``,
  ];
  if (existsSync(home)) writeFileSync(join(home, 'LAB.md'), list.join('\n'));
  // For judge.ts.
  if (option('summary', '')) writeFileSync(option('summary', ''), JSON.stringify({ build, games: results.length, won: results.filter((r) => good(r) && !r.job.who.startsWith('moment')).length, doubt: doubt || '', watchers, moments: results.filter((r) => r.job.who.startsWith('moment')).length, broken: broken.map((b) => `${b.job.who ?? ''}: ${b.error.split('\n')[0]}`), problems: problems.map(({ rule, act, what, games, report }) => ({ rule, act, what, games, report })), tracks: results.filter((r) => !r.job.who.startsWith('moment')).flatMap((r) => r.acts.map((a) => ({ act: a.id, way: r.track.slice(Math.floor((a.end - a.ticks) / 15), Math.floor(a.end / 15)) }))) } satisfies Summary));

  const count = new Map<string, number>();
  for (const p of problems) count.set(p.rule, (count.get(p.rule) ?? 0) + 1);
  const short = [...count].map(([rule, n]) => (n > 1 ? `${rule} ${n}x` : rule)).join(', ');
  return `${mission.padEnd(26)}${String(results.length).padStart(6)}${`${won}${late ? `+${late}` : ''}`.padStart(10)}${String(chance || '').padStart(13)}   ${broken.length ? `${broken.length} did not run. ` : ''}${short || (results.length ? 'none' : 'not played')}`;
}
