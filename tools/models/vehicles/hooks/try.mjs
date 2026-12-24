// node tools/models/vehicles/hooks/try.mjs   Puts the patches on a copy of the last commit, checks the types and runs their tests there. Changes nothing here.
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readdirSync, symlinkSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
const here = import.meta.dirname, root = resolve(here, '../../../..'), dir = join(mkdtempSync(join(tmpdir(), 'hooks-')), 'copy'), run = (cmd, args, cwd = dir) => { const r = spawnSync(cmd, args, { cwd, encoding: 'utf8' }); console.log(`${r.status ? 'FAILED' : 'ok'}  ${cmd.split('/').pop()} ${args.slice(-2).join(' ')}`); if (r.status) console.log((r.stdout + r.stderr).slice(-3000)); return r; };
let bad = 0;
try {
  bad += run('git', ['worktree', 'add', '-q', '--detach', dir, 'HEAD'], root).status;
  symlinkSync(join(root, 'node_modules'), join(dir, 'node_modules')); if (existsSync(join(root, 'assets/built'))) symlinkSync(join(root, 'assets/built'), join(dir, 'assets/built'));
  for (const p of readdirSync(here).filter((f) => f.endsWith('.patch')).sort()) bad += run('git', ['apply', join(here, p)]).status;
  const tests = readdirSync(here).filter((f) => f.endsWith('.test.ts')); for (const t of tests) copyFileSync(join(here, t), join(dir, 'src/client/vehicles', t));
  bad += run(join(root, 'node_modules/.bin/tsc'), ['--noEmit', '-p', '.']).status;
  const r = run(process.execPath, ['--test', '--experimental-strip-types', '--no-warnings', '--test-reporter=tap', ...tests.map((t) => `src/client/vehicles/${t}`)]); bad += r.status; console.log(r.stdout.split('\n').filter((l) => /^(ok|not ok)|^# (tests|pass|fail|skipped)/.test(l)).join('\n'));
} finally { run('git', ['worktree', 'remove', '--force', dir], root); rmSync(resolve(dir, '..'), { recursive: true, force: true }); }
process.exit(bad ? 1 : 0);
