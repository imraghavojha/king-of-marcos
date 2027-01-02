// Build one immutable client and server, then package them one platform at a time.
// node tools/app/release.mjs --to <folder> [--modules <folder>] [--electron-zips <folder>] [--checked <file>]
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, existsSync, linkSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statfsSync, symlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url)), args = process.argv.slice(2);
const option = (name, or) => { const i = args.indexOf('--' + name); return i < 0 ? or : args[i + 1]; };
if (!option('to')) throw Error('Say where the archives go: --to <folder>');
const all = ['mac-arm64', 'windows-x64', 'linux-x64'];
const to = resolve(option('to')), targets = option('for', all.join(',')).split(',');
if (new Set(targets).size !== targets.length || targets.some(t => !all.includes(t))) throw Error('Bad or duplicate platform');
const modules = join(root, 'tools/app/node_modules'), packs = join(root, 'dist/packs');
// The rule of tools/heavy.sh since 31 December: never below 15 GB, as measured here and by the guard.
const FLOOR = 15, guard = join(homedir(), '.cache/kingofmarcos/guard/free');
const free = path => { const s = statfsSync(path); return s.bavail * s.bsize / 1e9; };
function room(extra) {
  const available = Math.min(free(root), free(to));
  if (available < FLOOR + .35 + extra || (existsSync(guard) && Number(readFileSync(guard, 'utf8')) < FLOOR))
    throw Error('Disk guard stopped the release with ' + available.toFixed(2) + ' GB free');
}
const sum = async path => { const h = createHash('sha256'); for await (const part of createReadStream(path)) h.update(part); return h.digest('hex'); };
const say = text => console.log(new Date().toTimeString().slice(0, 8), text);
const pass = name => option(name) ? ['--' + name, resolve(option(name))] : [];
function run(command, argv, quiet = false) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, argv, { cwd: root, detached: true, stdio: ['ignore', quiet ? 'ignore' : 'inherit', 'inherit'] });
    let failure;
    const stop = error => {
      if (failure) return;
      failure = error;
      try { process.kill(-child.pid, 'SIGTERM'); } catch { /* Already finished. */ }
    };
    const cancel = () => stop(Error('Release interrupted'));
    process.once('SIGINT', cancel);
    process.once('SIGTERM', cancel);
    const timer = setInterval(() => { try { room(0); } catch (e) { stop(e); } }, 750);
    child.once('error', e => { failure = e; });
    child.once('close', code => {
      clearInterval(timer);
      for (const signal of ['SIGINT', 'SIGTERM']) process.off(signal, cancel);
      if (failure || code) reject(failure ?? Error(command + ' failed: ' + code));
      else resolve();
    });
  });
}
mkdirSync(to, { recursive: true });
room(2.1);
const work = mkdtempSync(join(root, 'dist-release-'));
const lent = option('modules') && !existsSync(modules);
const manifest = join(work, 'game/packs/manifest.json'), checks = join(to, 'SHA256SUMS.txt');
const build = (...argv) => run(process.execPath, ['--no-warnings', 'tools/app/build.mjs', '--out', basename(work), ...argv], true);
let ready = false;
try {
  if (lent) symlinkSync(resolve(option('modules')), modules);
  if (!existsSync(join(modules, 'electron/package.json'))) throw Error('Missing desktop dependencies. Use --modules <folder>.');
  say('Preparing one client and one server');
  const packed = args.includes('--from-dist');
  if (packed && !existsSync(join(packs, 'manifest.json'))) throw Error('Missing dist/packs/manifest.json');
  await build('--prepare-only', ...(packed ? ['--packs', packs] : existsSync(join(packs, 'manifest.json')) ? ['--reuse', packs] : []), ...pass('checked'));
  const id = JSON.parse(readFileSync(manifest)).build;
  // --keep-packs: the next build takes the packs that are the same from here. The same bytes on the disk, not a second copy.
  if (args.includes('--keep-packs') && !packed) {
    const made = join(work, 'game/packs');
    rmSync(packs, { recursive: true, force: true });
    mkdirSync(packs, { recursive: true });
    for (const name of readdirSync(made)) linkSync(join(made, name), join(packs, name));
  }
  const lines = [];
  for (const target of targets) {
    room(2.1);
    say(target + ' building, ' + free(to).toFixed(1) + ' GB free');
    await build('--package-only', '--for', target, '--zip', ...pass('electron-zips'));
    rmSync(join(work, target), { recursive: true, force: true });
    const name = 'king-of-marcos-' + target + '.zip', made = join(work, name);
    await run('python3', ['-I', 'tools/app/check.py', manifest, made, ...pass('electron-zips')]);
    const next = join(to, name + '.new');
    try { renameSync(made, next); } catch (e) {
      if (e.code !== 'EXDEV') throw e;
      await run('cp', [made, next]);
      if (await sum(made) !== await sum(next)) throw Error('Copy failed for ' + target);
      rmSync(made);
    }
    // An interrupted run must never leave a checksum sheet certifying an earlier, incompatible set.
    if (!lines.length) rmSync(checks, { force: true });
    renameSync(next, join(to, name));
    lines.push(await sum(join(to, name)) + '  ' + name);
  }
  writeFileSync(join(to, 'START.txt'), readFileSync(join(work, 'START.txt')));
  if (targets.length === all.length) {
    writeFileSync(checks + '.new', lines.join('\n') + '\n');
    renameSync(checks + '.new', checks);
    say('Ready in ' + to + ' (build ' + id + ')');
  } else say('Partial build ' + id + ' only. Run all three before distribution.');
  ready = true;
} finally {
  if (lent && existsSync(modules)) rmSync(modules);
  rmSync(work, { recursive: true, force: true });
  if (!ready) say('NOT finished');
}
