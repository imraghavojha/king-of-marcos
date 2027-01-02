// The battery and storage guard. Started by guard.sh, or by hand:
//   node tools/guard/guard.mjs status            battery, level, free space, what is frozen
//   node tools/guard/guard.mjs storage --dry     what would be removed, without removing anything
//   node tools/guard/guard.mjs done <folder>     "I made this folder and nobody needs it any more"
//   node tools/guard/guard.mjs first <process>   this one before others while power is short: only for the check of a release that people wait for
import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, statfsSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';

// The test uses its own folders, so it never touches real work.
const TEST = process.env.GUARD_TEST;
const HOME = TEST ? join(TEST, 'home') : join(homedir(), '.cache/kingofmarcos/guard'), PROJECT = resolve(import.meta.dirname, '../..'), RELEASES = join(homedir(), '.cache/kingofmarcos/releases');
const BUILDINGS = TEST ? join(TEST, 'buildings-lock') : join(PROJECT, 'assets/built/city/.buildings-lock');
const HEAVY = TEST ? join(TEST, 'heavy') : '/tmp/king-of-marcos-heavy', INSIDE = TEST ? join(TEST, 'inside') : '/tmp/king-of-marcos-gpu.inside', LINE = TEST ? join(TEST, 'line') : '/tmp/king-of-marcos-gpu.line';
mkdirSync(HOME, { recursive: true });
const say = (text) => console.log(`${new Date().toLocaleString('sv')} ${text}`);
const run = (file, args) => { try { return execFileSync(file, args, { encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { return e.stdout ?? ''; } };
const read = (name, or = '') => { try { return readFileSync(join(HOME, name), 'utf8').trim(); } catch { return or; } };
const write = (name, text) => writeFileSync(join(HOME, name), String(text));

// ---------------------------------------------------------------- battery

/** Level 0 is normal, 4 is a full stop. tools/heavy.sh and tools/bench/page.mjs read the level before they start anything. */
const JOBS = [99, 4, 2, 1, 0];
const OPEN = [3, 2, 1, 0, 0]; // heavy slots that tools/heavy.sh gives out at each level
const targetLevel = (percent) => (percent <= 5 ? 4 : percent <= 6 ? 3 : percent <= 8 ? 2 : percent < 10 ? 1 : 0);

function processes() {
  const list = new Map();
  for (const line of run('/bin/ps', ['-Ao', 'pid=,ppid=,pcpu=,etime=,stat=,command=']).split('\n')) {
    const m = /^\s*(\d+)\s+(\d+)\s+([\d.]+)\s+(\S+)\s+(\S+)\s+(.*)$/.exec(line);
    if (m) list.set(+m[1], { pid: +m[1], parent: +m[2], cpu: +m[3], age: seconds(m[4]), stat: m[5], command: m[6] });
  }
  return list;
}
const seconds = (t) => { const [d, rest] = t.includes('-') ? t.split('-') : [0, t]; return rest.split(':').reduce((a, b) => a * 60 + +b, 0) + d * 86400; };
const tree = (list, root) => { const all = [root]; for (let i = 0; i < all.length; i++) for (const p of list.values()) if (p.parent === all[i]) all.push(p.pid); return all; };

/** Whoever only stands in line for the graphics chip. They use nothing, and if the first of them is frozen nobody behind it can ever move up. */
function waiting() {
  const names = (at) => (existsSync(at) ? readdirSync(at) : []).map((name) => +name.split('_')[1]), inside = new Set(names(INSIDE));
  return new Set(names(LINE).filter((pid) => !inside.has(pid)));
}

/** Our own heavy work: what holds a heavy slot, what holds a turn on the graphics chip, and long simulations, renders and encodes started in the project or in a copy of it. */
function heavyJobs(list) {
  const roots = new Set();
  for (const slot of existsSync(HEAVY) ? readdirSync(HEAVY) : []) try { roots.add(+readFileSync(join(HEAVY, slot, 'pid'), 'utf8')); } catch { /* just ended */ }
  for (const name of existsSync(INSIDE) ? readdirSync(INSIDE) : []) roots.add(+name.split('_')[1]);
  const maybe = TEST ? [] : [...list.values()].filter((p) => p.age > 20 && /(^|\/)(node|python3?|Python|ffmpeg|Blender|blender)( |$)/.test(p.command) && /tests\/|tools\/|probe\/|runs?\.(ts|mjs)|film|lab|bench|[Bb]lender|ffmpeg|\.py/.test(p.command) && !/heavy\.sh|server\/main\.ts|serve\.mjs|http\.server|mcp|claude|codex|T3 Code|language-server/i.test(p.command)); // A file server does nothing until it is asked. Whoever waits in tools/heavy.sh uses nothing either; whoever got a slot there is in the list already.
  if (maybe.length) {
    const where = run('/usr/sbin/lsof', ['-a', '-d', 'cwd', '-Fpn', '-p', maybe.map((p) => p.pid).join(',')]);
    let pid = 0;
    for (const line of where.split('\n')) if (line[0] === 'p') pid = +line.slice(1); else if (line[0] === 'n' && (line.includes('/kingofmarcos') || /^n(\/private)?\/tmp\//.test(line))) roots.add(pid);
  }
  // Only the top of each family counts as a job.
  const jobs = [], idle = waiting();
  for (const pid of roots) {
    if (!list.has(pid)) continue;
    let up = list.get(pid).parent, inner = false;
    while (list.has(up) && up > 1) { if (roots.has(up)) { inner = true; break; } up = list.get(up).parent; }
    const family = tree(list, pid);
    if (!inner && !family.some((p) => idle.has(p))) jobs.push({ pid, age: list.get(pid).age, command: list.get(pid).command, family });
  }
  // First whoever has a turn on the graphics chip, and of those whoever may go first: asleep they block all who stand in line behind them. Then the oldest.
  const turn = new Map((existsSync(INSIDE) ? readdirSync(INSIDE) : []).map((name) => [+name.split('_')[1], name.startsWith('0') ? 0 : 1]));
  // `guard.mjs first <process>`: the check of a release that people wait for changes places with somebody else. No more run than before.
  for (const pid of read('first').split(/\s+/).filter(Boolean)) turn.set(+pid, -1);
  // Whoever publishes buildings holds a lock that everybody else's city build waits for.
  try { turn.set(+readFileSync(BUILDINGS, 'utf8'), -1); } catch { /* nobody publishes */ }
  // Whoever holds a heavy slot that is still open at this level: asleep they keep it, and nobody else gets it.
  for (const slot of existsSync(HEAVY) ? readdirSync(HEAVY) : []) if (+slot <= OPEN[+read('level', '0')]) try { const pid = +readFileSync(join(HEAVY, slot, 'pid'), 'utf8'); if (!turn.has(pid)) turn.set(pid, 2); } catch { /* just ended */ }
  for (const job of jobs) job.rank = Math.min(3, ...job.family.map((pid) => turn.get(pid) ?? 3));
  return jobs.sort((a, b) => a.rank - b.rank || b.age - a.age);
}

const frozen = () => { try { return JSON.parse(read('frozen.json', '[]')); } catch { return []; } };
const signal = (pid, name) => { try { process.kill(pid, name); return true; } catch { return false; } };

/** Everything in the shared folder goes into git's own store under refs/guard, without touching files, index or branches. */
function snapshot() {
  const git = (args, env) => execFileSync('/usr/bin/git', ['-C', PROJECT, ...args], { encoding: 'utf8', env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  const index = join(HOME, 'snapshot.index');
  try {
    rmSync(index, { force: true });
    git(['read-tree', 'HEAD'], { GIT_INDEX_FILE: index });
    git(['add', '-A', '--', '.', ':!data', ':!*.glb'], { GIT_INDEX_FILE: index });
    const made = git(['commit-tree', git(['write-tree'], { GIT_INDEX_FILE: index }), '-p', 'HEAD', '-m', 'Guard: the shared folder before a pause']);
    const name = `refs/guard/${new Date().toISOString().replace(/[:.]/g, '-')}`;
    git(['update-ref', name, made]);
    for (const old of git(['for-each-ref', '--sort=-refname', '--format=%(refname)', 'refs/guard']).split('\n').slice(5)) git(['update-ref', '-d', old]);
    say(`saved the shared folder as ${name}`);
  } catch (error) { say(`could not save the shared folder: ${String(error.message).split('\n')[0]}`); }
  rmSync(index, { force: true });
}

function battery(percent) {
  const now = Date.now(), before = +read('level', '0'), target = targetLevel(percent);
  let level = Math.max(before, target);
  if (percent > 15 && before > 0 && now - +read('changed', '0') > 150_000) level = before - 1; // one step back every few minutes
  if (level !== before) { write('level', level); write('changed', now); say(`battery ${percent}%: level ${before} -> ${level} (${JOBS[level] === 99 ? 'everything may run' : `${JOBS[level]} heavy jobs may run`})`); }
  // A full stop saves first, holds back everything new, and gives running jobs until the next tick to finish by themselves.
  if (level === 4 && before !== 4) { if (!TEST) snapshot(); return; }
  const list = processes(), idle = waiting();
  let held = frozen().filter((f) => list.get(f.pid)?.command === f.command);
  for (const job of new Set(held.filter((f) => idle.has(f.pid)).map((f) => f.job))) {
    for (const f of held.filter((x) => x.job === job)) signal(f.pid, 'SIGCONT');
    say(`woke ${list.get(job)?.command.slice(0, 110) ?? job}, it only stands in line`);
    held = held.filter((x) => x.job !== job);
  }
  const jobs = heavyJobs(list), asleep = new Set(held.map((f) => f.job));
  let awake = jobs.filter((j) => !asleep.has(j.pid)), keep = held;
  function sleep(job) {
    const family = job.family.filter((pid) => signal(pid, 'SIGSTOP')).map((pid) => ({ pid, job: job.pid, command: list.get(pid)?.command ?? '' }));
    if (family.length) { keep = [...keep, ...family]; asleep.add(job.pid); say(`froze ${job.command.slice(0, 110)} (${family.length} processes)`); }
  }
  function wake(pid) {
    for (const f of keep.filter((x) => x.job === pid)) signal(f.pid, 'SIGCONT');
    say(`woke ${keep.find((x) => x.pid === pid)?.command.slice(0, 110) ?? pid}`);
    keep = keep.filter((x) => x.job !== pid); asleep.delete(pid);
  }
  // Asleep, but no heavy job any more by the rules of today.
  for (const job of [...asleep].filter((pid) => !jobs.some((j) => j.pid === pid))) wake(job);
  // Somebody asleep has a turn on the graphics chip or an open heavy slot and somebody awake has none: they change places.
  if (JOBS[level]) for (const job of jobs.filter((j) => asleep.has(j.pid) && j.rank < 3)) {
    const worst = awake.at(-1);
    if (awake.length < JOBS[level]) wake(job.pid); else if (worst && worst.rank > Math.max(1, job.rank)) { sleep(worst); wake(job.pid); } else break;
    awake = jobs.filter((j) => !asleep.has(j.pid));
  }
  if (awake.length > JOBS[level]) awake.slice(JOBS[level]).forEach(sleep); // the youngest have the least to lose
  else for (const job of jobs.filter((j) => asleep.has(j.pid)).slice(0, Math.max(0, JOBS[level] - awake.length))) wake(job.pid);
  write('frozen.json', JSON.stringify(keep));
}

// ---------------------------------------------------------------- storage

const TMP = '/private/tmp', KEEP_FREE = 15, TIGHT = 45, HOUR = 3_600_000;
const freeGb = () => { const s = statfsSync('/System/Volumes/Data'); return (s.bavail * s.bsize) / 1e9; };
const dirs = (at) => { try { return readdirSync(at, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => join(at, d.name)); } catch { return []; } };
const real = (path) => { try { return realpathSync(path); } catch { return null; } };
/** When anything near the top of a folder last changed. */
const touched = (at) => Math.max(...[at, ...readdirSync(at).slice(0, 400).map((n) => join(at, n))].map((p) => { try { return statSync(p).mtimeMs; } catch { return 0; } }));
const isProfile = (at) => existsSync(join(at, 'Local State')) && existsSync(join(at, 'Default'));
/** Named by a running command, or with a file open anywhere inside. One look at the machine serves all folders. */
let machine = null;
const inUse = (at) => { machine ??= run('/bin/ps', ['-Ao', 'command=']) + run('/usr/sbin/lsof', ['-u', String(process.getuid()), '-Fn', '-w']); return machine.includes(at) || machine.includes(at.replace(/^\/private/, '')); };

/**
 * Only things that can be made again and that nobody uses: browser profiles of finished tests, raw frames that were already made into a film,
 * releases nobody serves, and folders whose maker said "done". Never originals, references, source, comparison films or private working copies.
 */
function candidates(tight) {
  const rest = tight ? 1 : 3, found = [];
  const add = (path, why, hours) => { const at = real(path); if (at && !found.some((f) => f.at === at) && Date.now() - touched(at) > hours * HOUR) found.push({ at, why }); };
  const perf = dirs(join(PROJECT, 'refs/perf'));
  for (const at of [...dirs(TMP), ...dirs(tmpdir()), ...perf.flatMap(dirs), ...perf.flatMap(dirs).flatMap(dirs)]) {
    if (isProfile(at)) add(at, 'browser profile of a finished test', rest);
    else if (/^(critic|lead|lab|kom)[\w-]*-frames/.test(basename(at))) add(at, 'raw frames of a finished film', rest);
    else if (/^playwright/.test(basename(at))) add(at, 'left over from a test browser', rest);
  }
  const releases = dirs(RELEASES).filter((d) => /^2\d{7}-\d{6}$/.test(basename(d))).sort().reverse();
  const served = new Set();
  for (const file of existsSync(RELEASES) ? readdirSync(RELEASES) : []) {
    const port = /^(\d+)\.copy$/.exec(file)?.[1];
    if (port) try { process.kill(+readFileSync(join(RELEASES, `${port}.pid`), 'utf8'), 0); served.add(readFileSync(join(RELEASES, file), 'utf8').trim()); } catch { /* not running */ }
  }
  releases.slice(tight ? 1 : 2).filter((d) => !served.has(d)).forEach((d) => add(d, 'old build that nobody serves', 0.5));
  for (const line of read('done.txt').split('\n').filter(Boolean)) {
    const at = real(line);
    if (at && allowed(at)) add(at, 'its maker is done with it', 0);
  }
  return found.filter((f) => !inUse(f.at));
}
/** Places where something may be given up at all. */
const allowed = (at) => at !== TMP && [`${TMP}/`, `${real(tmpdir())}/`, `${PROJECT}/refs/perf/`, `${RELEASES}/`, `${homedir()}/.cache/kingofmarcos-audio/`].some((root) => at.startsWith(root)) && !at.includes('/..') && !/king-of-marcos-(gpu|heavy)|\/claude-|com\.apple/.test(at);

function storage(dry) {
  const start = freeGb(), list = candidates(start < TIGHT);
  for (const { at, why } of list) {
    const size = run('/usr/bin/du', ['-sk', at]).split('\t')[0] / 1e6;
    if (!allowed(at)) { say(`left alone, outside the allowed places: ${at}`); continue; }
    if (!dry) rmSync(at, { recursive: true, force: true });
    const line = `${dry ? 'would remove' : 'removed'} ${size.toFixed(2)} GB  ${at}  (${why})`;
    say(line); if (!dry) appendFileSync(join(HOME, 'removed.log'), `${new Date().toLocaleString('sv')} ${line}\n`);
  }
  const free = freeGb();
  if (!dry) { write('free', free.toFixed(0)); write('disk', free < KEEP_FREE ? 'full' : free < TIGHT ? 'tight' : 'fine'); }
  say(`storage: ${start.toFixed(0)} GB free${list.length ? `, ${free.toFixed(0)} GB after` : ', nothing to clean'}${free < KEEP_FREE ? ' — BELOW 15 GB: recordings and builds wait until someone makes room' : ''}`);
}

// ---------------------------------------------------------------- by hand

const [what, value] = process.argv.slice(2);
if (what === 'battery') battery(Number(value));
else if (what === 'storage') storage(process.argv.includes('--dry'));
else if (what === 'done') {
  const at = real(value ?? '');
  if (!at || !allowed(at)) { console.error('Only folders in /tmp, refs/perf, the release folder or the audio cache can be given up like this.'); process.exit(1); }
  appendFileSync(join(HOME, 'done.txt'), `${at}\n`); console.log(`${at} goes at the next cleaning.`);
} else if (what === 'first') {
  if (!processes().has(+value)) { console.error('No such process.'); process.exit(1); }
  write('first', value); console.log(`${value} changes places with somebody at the next look, within a minute or two.`);
} else {
  console.log(`battery ${run('/usr/bin/pmset', ['-g', 'batt']).match(/\d+%[^;]*;[^;]*/)?.[0]}\nlevel ${read('level', '0')}, frozen ${new Set(frozen().map((f) => f.job)).size} jobs\nfree ${freeGb().toFixed(0)} GB\nheavy jobs now:`);
  for (const j of heavyJobs(processes())) console.log(`  ${j.pid} ${Math.round(j.age)}s ${j.command.slice(0, 120)}`);
}
