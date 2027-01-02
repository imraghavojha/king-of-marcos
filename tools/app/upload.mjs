// Puts finished archives on a release draft, one after the other, and calls a file done only when GitHub has the same bytes.
//   node tools/app/upload.mjs --tag v0.1.0-alpha.1.1 --title "King of Marcos: Alpha 1.1" --target <commit> --notes <file> <file> ...
// It never publishes. On Alpha 1 three archives were sent in one command, the line broke, and the Linux one was missing without anybody noticing.
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, statSync } from 'node:fs';
import { basename } from 'node:path';

const args = process.argv.slice(2), options = {}, files = [];
for (let i = 0; i < args.length; i++) if (args[i].startsWith('--')) options[args[i].slice(2)] = args[++i]; else files.push(args[i]);
const { tag, title, target, notes } = options;
if (!tag || !files.length) throw Error('Say --tag and the files');
const say = text => console.log(new Date().toTimeString().slice(0, 8), text);
const gh = (...a) => execFileSync('gh', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const sum = async path => { const h = createHash('sha256'); for await (const part of createReadStream(path)) h.update(part); return h.digest('hex'); };
const look = () => { try { return JSON.parse(gh('release', 'view', tag, '--json', 'isDraft,assets')); } catch (e) { if (/not found/i.test(String(e.stderr))) return null; throw e; } };

let there = look();
if (!there) {
  if (!title || !target || !notes) throw Error('There is no such release yet: say --title, --target and --notes');
  gh('release', 'create', tag, '--draft', '--prerelease', '--title', title, '--target', target, '--notes-file', notes);
  say('Draft ' + tag + ' made'); there = look();
}
if (!there?.isDraft) throw Error(tag + ' is not a draft. Nothing is changed on a published release.');

const bad = [];
for (const file of files) {
  const name = basename(file), size = statSync(file).size, sha = await sum(file);
  const same = () => { const a = look()?.assets.find(a => a.name === name); return !!a && a.state === 'uploaded' && a.size === size && a.digest === 'sha256:' + sha; };
  let done = same(); if (done) say(name + ' is already there, same sum');
  for (let attempt = 1; !done && attempt <= 3; attempt++) {
    const from = Date.now(); say(`${name}: ${(size / 1e6).toFixed(0)} MB, attempt ${attempt}`);
    const sent = spawnSync('gh', ['release', 'upload', tag, file, '--clobber'], { stdio: ['ignore', 'inherit', 'inherit'] });
    try { done = sent.status === 0 && same(); } catch (e) { say(String(e.stderr || e.message).slice(0, 200)); }
    const s = (Date.now() - from) / 1000; say(`${name}: ${done ? 'good, size and sum compared' : 'NOT there whole'} after ${s.toFixed(0)} s (${(size / 1e6 / s).toFixed(1)} MB/s)`);
  }
  if (!done) bad.push(name);
}
const end = look(); for (const a of end.assets) console.log(a.state, a.size, a.digest, a.name);
if (bad.length) { say('MISSING: ' + bad.join(', ')); process.exit(1); }
say(`All ${files.length} files are on the draft`);
