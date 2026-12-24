// Plays big moments the way the test lab does and keeps the inputs, so that play.mjs can listen to them.
// node --experimental-strip-types --no-warnings tools/audio/listen/record.ts [yard-tower 04-new-year ...] [--out reports/moments]     without names: every mission that has one
import { fork } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { availableParallelism } from 'node:os';
import { bigActs, hasMoment } from '../../../src/lab/adapter.ts';
import { levelFor, simBuild } from '../../lab/level.ts';
import { watch } from '../../lab/moments.ts';
import { CAMPAIGN, loadMission } from '../../../content/missions/index.ts';

const argv = process.argv.slice(2), at = argv.indexOf('--out'), out = at < 0 ? 'reports/moments' : argv.splice(at, 2)[1], one = argv.indexOf('--one');
mkdirSync(out, { recursive: true });
if (one >= 0) {
  const [id, act] = argv.splice(one, 3).slice(1), began = performance.now(), { recording, seen, acts } = watch(id, await levelFor(id), simBuild(), 'plays along', 1, act || undefined);
  writeFileSync(`${out}/${id}${act ? `.${act}` : ''}.json`, JSON.stringify(recording));
  console.log(id, act, `${Math.round(recording.ticks / 30)} s of play in ${Math.round((performance.now() - began) / 1000)} s, acts ${acts.join(' > ')}, moment ${seen.length ? `${Math.round(Math.min(...seen.map((x) => x.from)) / 30)} to ${Math.round(Math.max(...seen.map((x) => x.to)) / 30)} s` : 'not seen'}`);
  process.exit(0);
}
const jobs: [string, string][] = [];
for (const id of argv.length ? argv : [...CAMPAIGN, 'yard-tower', 'yard-deck', 'yard-corner']) { const m = await loadMission(id).catch(() => null); if (!m || (!argv.length && !hasMoment(m))) continue; const acts = bigActs(m); for (const act of acts.length ? acts : ['']) jobs.push([id, act]); }
await Promise.all(Array.from({ length: Math.min(jobs.length, availableParallelism()) }, async () => { for (let j; (j = jobs.shift());) await new Promise((done) => fork(fileURLToPath(import.meta.url), ['--one', ...j!, '--out', out], { stdio: 'inherit' }).on('exit', done)); }));
