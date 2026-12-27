// Every act of these missions at once, as many as the machine has cores, and one table for all. For the cloud:
// tools/cloud/send.sh node --experimental-strip-types --no-warnings tools/characters/contact/runs.ts 01 04 [--minutes 2] [--seeds 1,2] [--params clear=0]
import { spawn } from 'node:child_process';
import { readdirSync, readFileSync, rmSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { levelFor } from '../../lab/level.ts';
import { table, type Case } from './cases.ts';

const arg = process.argv.slice(2), value = (n: string, d: string) => { const i = arg.indexOf(n); return i >= 0 ? arg[i + 1] : d; }, out = process.env.OUT_DIR ?? 'reports/contact', script = fileURLToPath(new URL('./play.ts', import.meta.url)), jobs: string[][] = [], wanted = arg.filter((a) => /^\d\d$/.test(a)), all = readdirSync(fileURLToPath(new URL('../../../content/missions/', import.meta.url)));
for (const n of wanted) { const mission = all.find((m) => m.startsWith(`${n}-`))!, level = (await levelFor(mission))(); for (const seed of value('--seeds', '1').split(',')) for (const act of level.mission.acts ?? []) jobs.push([mission, '--act', act.id, '--seed', seed]); }
const minutes = value('--minutes', '2'), params = value('--params', ''); console.log(`${jobs.length} games on ${availableParallelism()} cores`);
await Promise.all(Array.from({ length: availableParallelism() }, async () => { for (let j = jobs.shift(); j; j = jobs.shift()) await new Promise<void>((done) => { const p = spawn(process.execPath, ['--experimental-strip-types', '--no-warnings', script, ...j!, '--minutes', minutes, '--params', params, '--out', out], { stdio: ['ignore', 'pipe', 'pipe'] }); let said = ''; p.stdout.on('data', (d) => (said += d)); p.stderr.on('data', (d) => (said += d)); p.on('close', (code) => { console.log(said.split('\n').filter((l) => / seed \d+: |Error/.test(l)).join('\n') || `${j!.join(' ')} ended with ${code}`); done(); }); }); }));
const read = readdirSync(out).filter((f) => /-\d+\.json$/.test(f)).map((f) => JSON.parse(readFileSync(`${out}/${f}`, 'utf8')) as { cases: Case[]; ticks: number }); console.log(table(read)); void rmSync;
