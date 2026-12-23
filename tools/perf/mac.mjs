// Runs several live.mjs measurements on this Mac in one turn of the GPU queue.
// node tools/perf/mac.mjs --list runs.json        [["name", "--inputs", "...", ...], ...]
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { arguments_, takeTurn } from '../bench/page.mjs';
const list = JSON.parse(readFileSync(arguments_().list)), leave = await takeTurn(arguments_().kind ?? 'timing');
try { for (const [name, ...rest] of list) { const r = spawnSync('node', ['tools/perf/live.mjs', ...rest], { encoding: 'utf8', timeout: 120_000 }); console.log(`== ${name}\n${r.stdout}${r.stderr}`); } } finally { await leave(); }
process.exit(0);
