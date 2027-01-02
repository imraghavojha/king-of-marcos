// Puts a new set of files on a draft without the draft ever being incomplete: first they go up as next-<name>, then the old ones step aside, the new ones take their names, and only then the old ones are deleted.
// The target is sent together with the tag: sent alone it takes the tag's name off the draft (2 January).
// node tools/app/swap.mjs <folder with the new files> <full commit> [--tag t] [--swap]
// Without --swap: sends the new files beside the old ones as "next-<name>" and compares them. With --swap: compares once more, lets the old ones step aside, renames the new, moves the target, and deletes the old ones last.
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, linkSync, mkdirSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
const [dir, commit] = process.argv.slice(2), swap = process.argv.includes('--swap'), i = process.argv.indexOf('--tag'), tag = i > 0 ? process.argv[i + 1] : 'v0.1.0-alpha.1.1', repo = 'imraghavojha/king-of-marcos';
const NAMES = (process.env.NAMES ?? 'king-of-marcos-mac-arm64.zip king-of-marcos-windows-x64.zip king-of-marcos-linux-x64.zip START.txt SHA256SUMS.txt').split(' ');
if (commit?.length !== 40) throw Error('Say the full commit');
const say = t => console.log(new Date().toTimeString().slice(0, 8), t);
const gh = (...a) => execFileSync('gh', a, { encoding: 'utf8' });
const api = (...a) => JSON.parse(gh('api', ...a) || 'null');
const release = () => { const r = api(`repos/${repo}/releases?per_page=100`).find(r => r.tag_name === tag); if (!r?.draft) throw Error(tag + ' is not a draft. Nothing is changed.'); return r; };
const sum = async p => { const h = createHash('sha256'); for await (const c of createReadStream(p)) h.update(c); return 'sha256:' + h.digest('hex'); };
const want = {}; for (const n of NAMES) want[n] = { size: statSync(join(dir, n)).size, digest: await sum(join(dir, n)) };
const right = (a, n) => !!a && a.state === 'uploaded' && a.size === want[n].size && a.digest === want[n].digest;
const named = (r, n) => r.assets.find(a => a.name === n);
if (!swap) {
  // A second name for the same bytes, not a copy.
  const tmp = mkdtempSync(join(dir, '.next-'));
  try { for (const n of NAMES) {
    linkSync(join(dir, n), join(tmp, 'next-' + n)); let good = right(named(release(), 'next-' + n), n);
    for (let k = 1; !good && k <= 3; k++) { const t = Date.now(); say(`next-${n}: ${want[n].size} bytes, attempt ${k}`);
      const s = spawnSync('gh', ['release', 'upload', tag, join(tmp, 'next-' + n), '--clobber', '-R', repo], { stdio: 'inherit' });
      good = s.status === 0 && right(named(release(), 'next-' + n), n); say(`next-${n}: ${good ? 'good' : 'NOT there whole'} after ${((Date.now() - t) / 1000).toFixed(0)} s`); }
    if (!good) throw Error('next-' + n + ' is not there whole. The old files are untouched.');
  } } finally { rmSync(tmp, { recursive: true, force: true }); }
  say('All new files are up beside the old ones, sums agree'); process.exit();
}
let r = release();
for (const n of NAMES) if (!right(named(r, 'next-' + n), n) && !right(named(r, n), n)) throw Error('next-' + n + ' is not right. Nothing is changed.');
const rename = async (a, name) => { for (let k = 0; k < 5; k++) try { if (api('-X', 'PATCH', `repos/${repo}/releases/assets/${a.id}`, '-f', 'name=' + name).name === name) return; } catch (e) { say(String(e.stderr || e.message).slice(0, 200)); await new Promise(f => setTimeout(f, 2000)); } throw Error(`${a.name} could not be renamed to ${name}. Every byte, old and new, is still on the draft.`); };
// The old ones only step aside. They are deleted when everything new has been looked at once more.
for (const n of NAMES) { const next = named(r, 'next-' + n), old = named(r, n); if (!next) continue; if (old) await rename(old, 'old-' + n); await rename(next, n); say(n + ' is the new one'); }
// A target without the tag would take the tag's name off the draft.
api('-X', 'PATCH', `repos/${repo}/releases/${r.id}`, '-f', 'tag_name=' + tag, '-f', 'target_commitish=' + commit, '-F', 'draft=true', '-F', 'prerelease=true');
const before = r; r = release(); for (const n of NAMES) if (!right(named(r, n), n)) throw Error(n + ' is wrong after the swap. The old one is there as old-' + n);
if (r.id !== before.id || r.target_commitish !== commit || r.name !== before.name || r.body !== before.body || !r.prerelease) throw Error('Target, title or text is not as it should be');
for (const n of NAMES) { const old = named(r, 'old-' + n); if (old) gh('api', '-X', 'DELETE', `repos/${repo}/releases/assets/${old.id}`); }
r = release(); if (r.assets.length !== NAMES.length || NAMES.some(n => !right(named(r, n), n))) throw Error('The files are not exactly the new ones: ' + r.assets.map(a => a.name));
say(`Swapped. draft ${r.draft}, pre-release ${r.prerelease}, "${r.name}", tag ${r.tag_name}, target ${r.target_commitish}, text unchanged`); for (const a of r.assets) console.log(a.size, a.digest, a.name);
