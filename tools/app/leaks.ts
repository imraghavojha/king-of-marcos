// What must never go out with the game. Looks at every file of a folder, and inside the packs at every file in them.
//   node --experimental-strip-types tools/app/leaks.ts <folder>
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, readdirSync, readFileSync } from 'node:fs';
import { homedir, userInfo } from 'node:os';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import type { Manifest } from '../../src/client/core/install-manifest.ts';

/** Files whose name says that they are ours. */
const NAMES: [RegExp, string][] = [
  [/\.map$/, 'source map'], [/\.(ts|tsx|py|sh|patch|blend|psd|mkv|log|jsonl)$/i, 'source or working file'], [/(^|\/)(lab|range|page|tests?|reports?|refs|handoff|notes)(-[\w-]{8})?(\.|\/)/i, 'lab, test or note'],
  [/(^|\/)(LAB|NOTES|HANDOFF|PLAYBOOK|STATUS|TODO|CLAUDE|AGENTS)\.md$/i, 'note'], [/(^|\/)\.(?!itch\.toml$)/, 'hidden file'], [/(^|\/)(\.env|id_rsa|.*\.(pem|key|p12))$/i, 'secret'],
];
/** Words inside. Long enough that they do not turn up by chance in a picture or a sound. */
const WORDS: [RegExp, string][] = [
  [/\/Users\/[A-Za-z0-9._-]+\/|\/home\/[a-z][\w-]+\/|C:\\Users\\/, 'path of a computer'], [/[\w.+-]{3}@(gmail|icloud|outlook|hotmail|yahoo|proton)\.\w{2,}/i, 'e-mail address'],
  [/\.t3\/(projects|worktrees)|\.cache\/kingofmarcos/, 'our working folder'], [/reports\/(handoff|cloud|films)|\brefs\/(faces|real-char)/, 'our reports or refs'], [/\/lab\/(reports|build)\b/, 'address of the lab'], [/sourceMappingURL=(?!data:)/, 'pointer to a source map'],
  [/id:[`'"]yard[\w-]*[`'"],start:/, 'test yard'], [/-----BEGIN [A-Z ]*PRIVATE KEY-{4,5}|\b(sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{30,}|AKIA[0-9A-Z]{16})\b/, 'secret'],
];
// Filter binary data with native substring searches before running the more expensive expressions.
// Each expression has at least one literal from its corresponding row. Only the last three letters
// before @ need matching, even in a long string of embedded binary data.
const hints = [['Users', 'home/'], ['@'], ['.t3/', '.cache/'], ['reports/', 'refs/'],
  ['/lab/'], ['sourceMappingURL='], ['yard'], ['-----BEGIN ', 'sk-', 'ghp_', 'AKIA']];
const me = [...new Set([userInfo().username, homedir().split('/').pop() ?? ''].filter(w => w.length > 4))];

function inside(data: Uint8Array, name: string, out: string[], authors: boolean): void {
  const text = Buffer.from(data.buffer, data.byteOffset, data.length).toString('latin1');
  for (const [i, [word, what]] of WORDS.entries()) { if (i === 1 && !/@(?:gmail|icloud|outlook|hotmail|yahoo|proton)\./i.test(text)) continue; if (hints[i] && !hints[i].some(h => text.includes(h))) continue; if (authors && what === 'e-mail address') continue; const hit = word.exec(text); if (hit) out.push(`${name}: ${what} (${hit[0].slice(0, 60)})`); }
  for (const word of me) if (text.toLowerCase().includes(word.toLowerCase())) out.push(`${name}: name of this computer's user`);
}
const unzip = (data: Buffer): Buffer => { if (data[0] !== 31 || data[1] !== 139) return data; try { return gunzipSync(data); } catch { return data; } };

/** `authors`: a folder of licences. Their authors wrote their own addresses into them, and those have to stay. */
export function leaks(folder: string, authors = false, cache?: string): string[] {
  // Only previously clean bytes may be reused, with identical pack boundaries and scan rules.
  const seed = createHash('sha256').update(readFileSync(new URL(import.meta.url))).update(JSON.stringify([me, authors]));
  const clean = new Set(cache && existsSync(cache) ? readFileSync(cache, 'utf8').split('\n') : []);
  const scan = (data: Buffer, entries: [string, { o: number; n: number }][]) => {
    const key = cache && seed.copy().update(data).update(JSON.stringify(entries)).digest('hex');
    if (key && clean.has(key)) return;
    const before = out.length;
    for (const [path, f] of entries) inside(unzip(unzip(data.subarray(f.o, f.o + f.n))), path, out, authors);
    if (cache && key && before === out.length) appendFileSync(cache, key + '\n');
  };
  const out: string[] = [], all = readdirSync(folder, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name).slice(folder.length).replace(/^[\\/]/, '').replaceAll('\\', '/'));
  const by = (name: string) => { const hit = NAMES.find(([word]) => word.test(name)); if (hit) out.push(`${name}: ${hit[1]}`); };
  const list = all.find((f) => f.endsWith('packs/manifest.json')), manifest = list ? JSON.parse(readFileSync(join(folder, list), 'utf8')) as Manifest : null, base = list?.slice(0, -'manifest.json'.length) ?? '';
  for (const name of all) { by(name); if (!name.endsWith('.pack')) { const data = readFileSync(join(folder, name)); scan(data, [[name, { o: 0, n: data.length }]]); } }
  if (manifest) {
    const held = manifest.shards.map((): [string, Manifest['files'][string]][] => []); for (const [path, f] of Object.entries(manifest.files)) { by(path); held[f.s].push([path, f]); }
    const known = new Set(manifest.shards.map((s) => `${base}${s.id}.pack`)); for (const name of all) if (name.endsWith('.pack') && !known.has(name)) out.push(`${name}: a pack that is in no list`);
    manifest.shards.forEach((s, i) => { const data = readFileSync(join(folder, base, `${s.id}.pack`)); scan(data, held[i]); });
  }
  return out;
}
if (import.meta.main) { const found = leaks(process.argv[2]); console.log(found.length ? found.join('\n') : 'Nothing of ours.'); process.exitCode = found.length ? 1 : 0; }
