import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import type { Job, Result } from './play.ts';
import type { Broken } from './run.ts';

// One run of all games on several machines. Each plays its share (`all --share 2/6 --into <folder>`) and writes one file.
// `merge <folder>` puts the files together. A share that is missing is named, never passed over.

/** What one machine brings back. Recordings only of the games in which something went wrong, the others are only counted. */
interface Part { share: [number, number]; build: string; commit: string; games: number; mine: number; minutes: number; results: (Omit<Result, 'recording' | 'second'> & { recording?: string; second?: string })[]; broken: Broken[] }

/** "2/6" as numbers. */
export function shareOf(text: string): [number, number] | null {
  if (!text) return null;
  const [k, n] = text.split('/').map(Number);
  if (!Number.isInteger(k) || !Number.isInteger(n) || k < 1 || n < 1 || k > n) throw new Error(`--share ${text}: it has to look like 2/6`);
  return [k, n];
}
/** Every n-th game, so that no machine gets all the games of a long mission. In the share the games of a mission come one after the other, because loading a town takes longer than some games. */
export function dealt<T extends { mission: string }>(all: readonly T[], k: number, n: number): T[] {
  const mine = all.filter((_, i) => i % n === k - 1), order = [...new Set(all.map((j) => j.mission))];
  return mine.sort((a, b) => order.indexOf(a.mission) - order.indexOf(b.mission));
}
export function pack(into: string, part: Omit<Part, 'results'> & { results: Result[] }): string {
  const results = part.results.map(({ recording, second, ...r }) => ({ ...r, ...(r.failures.length && { recording: readFileSync(recording, 'utf8'), ...(second && { second: readFileSync(second, 'utf8') }) }) })), file = join(into, `lab-${part.share[0]}-of-${part.share[1]}.json.gz`);
  mkdirSync(into, { recursive: true });
  writeFileSync(file, gzipSync(JSON.stringify({ ...part, results } satisfies Part), { level: 9 }));
  return file;
}
/** Reads all shares in a folder. `commit`: only these. The recordings go into `folder`. */
export function unpack(from: string, folder: string, commit = ''): { results: Result[]; broken: Broken[]; build: string; commit: string; games: number; minutes: number; missing: string[] } {
  const parts = readdirSync(from).filter((f) => /^lab-\d+-of-\d+\.json\.gz$/.test(f)).sort().map((f) => JSON.parse(gunzipSync(readFileSync(join(from, f))).toString()) as Part).filter((p) => !commit || p.commit === commit);
  if (!parts.length) throw new Error(`There is no share${commit ? ` of commit ${commit}` : ''} in ${from}`);
  // Two builds in one table would say something about neither.
  const kinds = new Set(parts.map((p) => `${p.build} ${p.commit} ${p.share[1]} ${p.games}`));
  if (kinds.size > 1) throw new Error(`The shares do not belong together: ${parts.map((p) => `${p.share.join('/')} is build ${p.build}${p.commit ? `, commit ${p.commit}` : ''}, ${p.games} games`).join('; ')}`);
  const [{ build, games, share: [, n] }] = parts, have = new Set(parts.map((p) => p.share[0])), missing = Array.from({ length: n }, (_, i) => i + 1).filter((k) => !have.has(k)).map((k) => `share ${k} of ${n}`);
  for (const p of parts) { const lost = p.mine - p.results.length - p.broken.length; if (lost) missing.push(`${lost} games of share ${p.share.join('/')}`); }
  let i = 0;
  const keep = (text: string | undefined) => { if (!text) return ''; const file = join(folder, `${i++}.json`); writeFileSync(file, text); return file; };
  return {
    build, commit: parts[0].commit, games, minutes: Math.max(...parts.map((p) => p.minutes)), missing, broken: parts.flatMap((p) => p.broken),
    results: parts.flatMap((p) => p.results.map(({ recording, second, ...r }) => ({ ...r, recording: keep(recording), ...(second && { second: keep(second) }) }) as Result)),
  };
}
