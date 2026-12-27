// npm test. Runs every *.test.ts, and with arguments only those files.
//
// Some tests measure real time: four players on a real connection, thirty
// snapshots a second. Next to a dozen other test files they measure the
// machine instead of the server, so they go first and by themselves.
import { spawnSync } from 'node:child_process';
import { globSync } from 'node:fs';
import { availableParallelism, loadavg } from 'node:os';

// On the shared Mac two files at a time: one process per core chokes every film that is being made.
const ALONE = ['tests/net/server.test.ts'];
const named = process.argv.slice(2);
const all = named.length ? named : globSync(['tests/**/*.test.ts', 'src/**/*.test.ts']).sort();
const run = (files) =>
  !files.length || spawnSync(process.execPath, ['--test', '--import', './tests/fixtures/legacy-speed.mjs', ...(process.platform === 'darwin' ? ['--test-concurrency=2'] : []), '--experimental-strip-types', '--no-warnings', ...files], { stdio: 'inherit' }).status === 0;
const alone = run(all.filter((f) => ALONE.includes(f)));
const load = loadavg()[0];
const rest = run(all.filter((f) => !ALONE.includes(f)));
// Still a failure. But whoever reads it should know whether to believe it.
if (!alone && load > availableParallelism())
  console.log(`\nThe real-time tests failed with a load of ${load.toFixed(0)} on ${availableParallelism()} cores. Run them again when the machine is quiet:\n  npm test -- ${ALONE.join(' ')}`);
process.exit(alone && rest ? 0 : 1);
