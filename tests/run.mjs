// Runs test files, each in its own process, and says for every one how long it took and what failed.
//   node tests/run.mjs                      everything, several minutes on four cores
//   node tests/run.mjs --quick              types and everything but the slow files in quick.txt
//   node tests/run.mjs --table              everything, and writes TABLE.md
//   node tests/run.mjs tests/sim net/codec  only files whose path contains one of these
//   node tests/run.mjs --reverse            the tests of every file from the last to the first, see order.mjs
// --jobs 2 for fewer at once. Exits with 1 when something failed.
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const args = process.argv.slice(2), flag = (name) => args.includes(name) && !!args.splice(args.indexOf(name), 1);
const quick = flag('--quick'), table = flag('--table'), reverse = flag('--reverse'), at = args.indexOf('--jobs');
// Somebody else is usually working on the Mac at the same time.
const jobs = at >= 0 ? Number(args.splice(at, 2)[1]) : Math.min(process.platform === 'darwin' ? 3 : 4, availableParallelism());
// Three times what a file took last time, and never less than ten minutes. One that has never been timed gets twenty.
const LIMIT = 600_000, FIRST = 1_200_000;
/** A test file runs in a process of its own below the one started here. Both have to go, or the inner one goes on for ever and holds the place of the next. */
const running = new Set(), end = (pid) => { try { process.kill(-pid, 'SIGKILL'); } catch { /* gone already */ } };
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => { running.forEach(end); process.exit(1); });
// The simulation throws a lot away. With more room for what is new, four at once clear up less often: a tenth less time.
const ROOMY = '--max-semi-space-size=64';
/** Seconds of work a part of a long file should hold. */
const PART = 120;
// Measures real time: thirty snapshots a second for four players. Next to other tests it may be measuring those.
const ALONE = ['tests/net/server.test.ts'];
// Share one process, because they look at the same expensive thing: walk.ts builds the whole town once for all of them.
const TOGETHER = [['doors', 'fronts', 'roofs'].map((f) => `tools/city/buildings/${f}.test.ts`)];

const all = ['tests', 'src', 'tools', 'server'].flatMap((dir) => readdirSync(dir, { recursive: true }).map((f) => `${dir}/${f}`.replaceAll('\\', '/'))).filter((f) => /\.test\.(ts|mjs)$/.test(f) && !f.includes('node_modules')
  // Patches somebody else has made, with copies of their tests. Where they were taken in the tests run from their own place.
  && !f.includes('/hooks/'));
let files = all;
if (quick) {
  // quick.txt names what is left out, so that a new test is in from its first day.
  const slow = readFileSync('tests/quick.txt', 'utf8').split('\n').map((l) => l.replace(/#.*/, '').trim()).filter(Boolean), gone = slow.filter((f) => !all.includes(f));
  if (gone.length) { console.error('tests/quick.txt names files that do not exist: ' + gone.join(', ')); process.exit(1); }
  files = all.filter((f) => !slow.includes(f));
}
if (args.length) files = files.filter((f) => args.some((a) => f.includes(a.replace(/^\.\//, ''))));
// Nothing played is nothing shown.
if (!files.length) { console.error('No test file matches.'); process.exit(1); }

// The long ones first, by the times of last time, so that none of them is left over at the end.
const before = new Map(), shares = new Map();
for (const [, set, total, first, pass, fail] of (existsSync('tests/TABLE.md') ? readFileSync('tests/TABLE.md', 'utf8') : '').matchAll(/^\| (\S.*?) \| ([\d.]+) \| ([\d.]+) \| (\d+) \| (\d+) \|/gm)) for (const f of set.split(' ')) {
  before.set(f, Number(total));
  // Never more parts than tests, and none that spends most of its time on what the others do as well.
  shares.set(f, Math.min(Number(pass) + Number(fail), Math.round((total - first) / Math.max(PART, 2 * first))));
}
files.sort();

const run = (command, list, more = {}, limit = LIMIT) => new Promise((done) => {
  const began = performance.now(), child = spawn(command, list, { stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ''} ${ROOMY}`.trim(), ...more }, detached: true });
  running.add(child.pid);
  let text = '', late = false;
  child.stdout.on('data', (d) => (text += d));
  child.stderr.on('data', (d) => (text += d));
  const timer = setTimeout(() => { late = true; end(child.pid); }, limit);
  child.on('close', (code) => { clearTimeout(timer); running.delete(child.pid); done({ code, text, late: late && limit, seconds: (performance.now() - began) / 1000 }); });
});
/** Names and reasons in a TAP report. When a group failed, those of the first test inside it that did: "1 subtest failed" helps nobody. */
function read(file, { code, text, late, seconds }) {
  const lines = text.split('\n'), count = (what) => Number(text.match(new RegExp(`^# ${what} (\\d+)`, 'm'))?.[1] ?? 0), failed = [], skipped = [];
  let inner = null;
  lines.forEach((line, i) => {
    const bad = line.match(/^( *)not ok \d+ - (.*)/), skip = line.match(/^ok \d+ - (.*) # SKIP ?(.*)/);
    if (skip) skipped.push([skip[1], skip[2] || 'no reason given']);
    if (!bad) return;
    const pad = bad[1], from = lines.findIndex((l, k) => k > i && l.startsWith(pad + '  error:')), one = lines[from]?.trim().replace(/^error: /, '') ?? '';
    const more = []; for (let k = from + 1; (lines[k] ?? '').startsWith(pad + '    ') && more.length < 9; k++) if (lines[k].trim()) more.push(lines[k].trim());
    const why = from < 0 ? '' : /^\|/.test(one) ? more.join(' ') : one;
    // The tests of a group come before the group itself.
    if (pad) { if (!/subtests? failed/.test(why)) inner ??= [bad[2], why]; return; }
    failed.push(inner ? [`${bad[2]}: ${inner[0]}`, inner[1]] : [bad[2], why]);
    inner = null;
  });
  // A file, or a part of one, without a test is reported by node as one test that has the name of the file, and passed.
  const empty = count('tests') === 1 && /^ok 1 - \S*\.test\.(ts|mjs)$/m.test(text);
  if (late) failed.push(['the file as a whole', `not finished after ${late / 1000} s`]);
  else if (code && !failed.length) failed.push(['the file as a whole', lines.filter((l) => /Error/.test(l))[0]?.trim() ?? 'exit code ' + code]);
  // What a file does before its first test, every part of it does again.
  const first = Math.max(0, seconds - [...text.matchAll(/^  duration_ms: ([\d.]+)/gm)].reduce((n, m) => n + m[1] / 1000, 0));
  return { file, seconds, first, pass: empty ? 0 : count('pass'), failed, skipped };
}

const began = performance.now(), results = new Map(), todo = [], again = [];
// A long file is shared: each part is a process of its own that runs every n-th of its tests, see order.mjs. Whoever shares a process already, or wants to be alone, stays whole.
const parts = (f) => (f.includes(' ') || ALONE.includes(f) ? 1 : Math.min(40, Math.max(1, shares.get(f) ?? 1)));
const share = (f) => { const n = parts(f); for (let k = 0; k < n; k++) todo.push({ f, part: `${k}/${n}`, seconds: (before.get(f) ?? 5) / n }); };
// The quick run lets the short files of the simulation share processes, nine at a time: each of them loads all of it otherwise, and that is two fifths of their time.
const NINE = quick ? files.filter((f) => f.startsWith('tests/sim/')) : [], nines = Array.from({ length: Math.ceil(NINE.length / 9) }, (_, k) => NINE.filter((_, i) => i % Math.ceil(NINE.length / 9) === k).join(' '));
for (const f of nines) todo.push({ f, part: '0/1', seconds: 5 * f.split(' ').length });
for (const f of files.filter((g) => !NINE.includes(g))) { const set = files.filter((g) => TOGETHER.some((t) => t.includes(f) && t.includes(g))); if (!set.length) share(f); else if (set[0] === f) share(set.join(' ')); }
todo.sort((a, b) => b.seconds - a.seconds);
let types = null;
// Without --test a file runs in the process started here instead of one more below it: the same tests, a seventh less time for a short file.
const one = async () => {
  for (let job; (job = todo.shift()); ) {
    const { f, part } = job, whole = part === '0/1', env = { ...(!whole && { TEST_PART: part }), ...(reverse && { TEST_REVERSE: '1' }) };
    const r = read(f, await run(process.execPath, [...(quick && !f.includes(' ') && whole ? [] : ['--test']), ...(reverse || !whole ? ['--import', './tests/order.mjs'] : []), '--test-reporter=tap', '--experimental-strip-types', '--no-warnings', ...(f.includes(' ') ? ['--experimental-test-isolation=none'] : []), ...f.split(' ')], env, before.has(f.split(' ')[0]) ? Math.max(LIMIT, 3000 * before.get(f.split(' ')[0])) : FIRST));
    if (r.failed.length && ALONE.includes(f) && !again.includes(job)) { again.push(job); continue; }
    // Sharing may be what broke it, and does not say which file it was. Each of them runs again by itself, and only that counts.
    if (r.failed.length && nines.includes(f) && f.includes(' ')) { for (const g of f.split(' ')) todo.push({ f: g, part: '0/1', seconds: 5 }); continue; }
    const all = results.get(f);
    if (all) { const own = all.seconds - all.first + r.seconds - r.first; all.first = Math.max(all.first, r.first); all.seconds = own + all.first; all.pass += r.pass; all.failed.push(...r.failed); all.skipped.push(...r.skipped); } else results.set(f, r);
    for (const [name, why] of r.failed) console.log(`FAILS  ${f}\n       ${name}\n       ${why}`);
  }
};
const check = async () => { types = await run(process.execPath, ['node_modules/typescript/bin/tsc', '--noEmit']); if (types.code) console.log('FAILS  types\n' + types.text.split('\n').slice(0, 20).join('\n')); };
// The type check takes a core for a few seconds, then that core goes on with tests.
await Promise.all([...(quick ? [check().then(one)] : []), ...Array.from({ length: quick ? Math.max(1, jobs - 1) : jobs }, one)]);
// What failed next to others gets one more run in peace, and only that one counts.
if (again.length) { console.log('again, alone: ' + again.map((j) => j.f).join(', ')); todo.push(...again); await one(); }

// One part of a file may be empty, all of them together may not.
for (const r of results.values()) if (!r.pass && !r.failed.length && !r.skipped.length) { r.failed.push(['the file as a whole', 'it holds no test']); console.log(`FAILS  ${r.file}\n       it holds no test`); }
const list = [...results.values()].sort((a, b) => b.seconds - a.seconds);
const seconds = (performance.now() - began) / 1000, sum = (key) => list.reduce((n, r) => n + (Array.isArray(r[key]) ? r[key].length : r[key]), 0);

const reasons = new Map();
for (const r of list) for (const [name, why] of r.skipped) { const k = `${r.file}: ${why}`; reasons.set(k, [...(reasons.get(k) ?? []), name]); }
for (const [k, names] of reasons) console.log(`skips  ${k} (${names.length})`);
console.log(`\nslowest: ${list.filter((r) => !nines.includes(r.file)).slice(0, 6).map((r) => `${r.file} ${r.seconds.toFixed(1)} s`).join(', ')}`);
if (types) console.log(`types: ${types.code ? 'FAIL' : 'clean'}, ${types.seconds.toFixed(1)} s`);
if (quick) console.log(`left out: ${all.length - files.length} slow files, see tests/quick.txt`);
console.log(`${files.length} files: ${sum('pass')} pass, ${sum('failed')} fail, ${sum('skipped')} skip, in ${seconds.toFixed(0)} s with ${jobs} at once`);
if (table && !quick && !reverse && !args.length) {
  const cell = (s) => s.replaceAll('|', '\\|').replace(/\s+/g, ' ').slice(0, 160);
  writeFileSync('tests/TABLE.md', `# Every test file\n\nWritten by \`node tests/run.mjs --table\`. ${files.length} files: ${sum('pass')} pass, ${sum('failed')} fail, ${sum('skipped')} skip, in ${seconds.toFixed(0)} s with ${jobs} at once.\n\n| File | Seconds | Before its first test | Pass | Fail | Skip | What fails, or why it is left out |\n|---|---|---|---|---|---|---|\n` +
    list.map((r) => `| ${r.file} | ${r.seconds.toFixed(1)} | ${Math.min(r.first, r.seconds).toFixed(1)} | ${r.pass} | ${r.failed.length} | ${r.skipped.length} | ${[...r.failed.map(([n, w]) => `**${cell(n)}**: ${cell(w)}`), ...new Set(r.skipped.map(([, w]) => 'skipped: ' + cell(w)))].join('<br>')} |\n`).join(''));
}
process.exit(sum('failed') || types?.code ? 1 : 0);
