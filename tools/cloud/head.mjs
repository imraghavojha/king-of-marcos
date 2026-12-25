// The first thing every job does on a lending machine (send.sh puts it before the command): says with what this machine works, and refuses when
// that is not what the job was sent for. On 24 December one forgotten machine answered for hours with the walk of the morning, and two people hunted
// faults that were none. Ends with 75, "send it once more", when something is older or other than tools/cloud/inputs.json asks for.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { join } from 'node:path';

const asked = JSON.parse(readFileSync('tools/cloud/inputs.json', 'utf8')), core = asked.files.core, wrong = [];
// The tree of a job has a link to the built files of the machine.
const root = existsSync('assets/built') ? join(realpathSync('assets/built'), '../..') : process.cwd(), here = (f) => join(root, f);
const has = existsSync(here('.cloud-core')) ? readFileSync(here('.cloud-core'), 'utf8').trim() : 'none';
if (has !== core.sha256) wrong.push(`packs ${has.slice(0, 8)}, wanted ${core.sha256.slice(0, 8)} (${core.release})`);
const said = [];
for (const [file, sum] of Object.entries(asked.sums ?? {})) {
  if (!existsSync(here(file))) { wrong.push(`${file} is missing`); continue; }
  const is = createHash('md5').update(readFileSync(here(file))).digest('hex').slice(0, 8), when = statSync(here(file)).mtime.toISOString().slice(0, 16).replace('T', ' ');
  if (is !== sum) wrong.push(`${file} is ${is} of ${when}, wanted ${sum}`);
  if (/motion\.bin$/.test(file)) said.push(`${file.split('/').at(-2)} walk ${is} of ${when}`);
}
let commit = 'unknown'; try { commit = execFileSync('git', ['-C', root, 'log', '-1', '--date=format:%Y-%m-%d %H:%M', '--format=%h of %cd'], { encoding: 'utf8' }).trim(); } catch {}
console.log(`Machine at ${commit}, packs ${has === core.sha256 ? core.release : has.slice(0, 8)}; ${said.join('; ')} (UTC)`);
if (wrong.length) { console.log(`REFUSED, this machine is out of date: ${wrong.join('; ')}. Send the job once more, and tell the coordinator.`); process.exit(75); }
