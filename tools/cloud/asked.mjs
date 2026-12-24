// Which files does the game ask for that are not there?   node tools/cloud/asked.mjs [root of a copy]
// Reads the client and every building's own client.mjs, follows their imports, and looks for each file that is named in full:
// new URL('x', import.meta.url), import x from './x', './x?url', and /assets/built/... or assets/built/... as text.
// Names that are put together while the game runs it cannot know; for the built folders it asks that they exist and are not empty.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
const root = resolve(process.argv[2] ?? '.'), seen = new Set(), missing = new Map(), told = (file, by) => missing.set(file, [...(missing.get(file) ?? []), relative(root, by)]);
const all = (dir) => (existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? all(join(dir, d.name)) : [join(dir, d.name)])) : []);
const start = [
  ...all(join(root, 'src/client')).filter((f) => /\.(ts|mjs)$/.test(f) && !/\.(test|d)\.ts$|\/bench\//.test(f)),
  ...readdirSync(join(root, 'tools/city/heroes')).map((d) => join(root, 'tools/city/heroes', d, 'client.mjs')).filter(existsSync),
];
let asked = 0;
function want(file, by) { asked++; if (!existsSync(file)) told(relative(root, file), by); else if (statSync(file).isFile() && !statSync(file).size) told(relative(root, file) + ' (empty)', by); else if (/\.(ts|mjs)$/.test(file)) read(file); }
function read(file) {
  if (seen.has(file)) return; seen.add(file);
  const text = readFileSync(file, 'utf8').replace(/^\s*(\/\/|\*).*$/gm, ''), here = dirname(file);
  for (const m of text.matchAll(/(?:^|[;\s])(?:import|export)\s+(type\s)?[^;'"]*?from\s*['"](\.[^'"]+)['"]|(?:^|[^.\w])import\(?\s*['"](\.[^'"]+)['"]/gm)) if (!m[1]) want(join(here, (m[2] ?? m[3]).replace(/[?#].*$/, '')), file);
  for (const m of text.matchAll(/new URL\(\s*(['"`])([^'"`$]*\.\w+)(?:[?#][^'"`]*)?\1\s*,\s*import\.meta\.url\s*\)/g)) want(join(here, m[2]), file);
  for (const m of text.matchAll(/['"`]\/?(assets\/built\/[\w./-]+\.\w+)['"`]/g)) want(join(root, m[1]), file);
}
// Asked for through a pattern (import.meta.glob), so nobody names them in full.
const named = ['library', 'colour', 'surface'].map((n) => `tools/city/heroes/arba-props/${n}.bin`);
for (const f of start) read(f);
for (const f of named) want(join(root, f), join(root, 'tools/city/heroes/arba-props/client.mjs'));
for (const d of ['city/ground', 'city/buildings/tiles', 'city/buildings/heroes', 'characters/players', 'characters/people', 'characters/army', 'vehicles', 'probes', 'audio', 'vegetation']) if (!all(join(root, 'assets/built', d)).length) told(`assets/built/${d}/ (nothing in it)`, join(root, 'tools/cloud/pack.sh'));
for (const [file, by] of [...missing].sort()) console.log(`MISSING ${file}   asked for by ${[...new Set(by)].slice(0, 3).join(', ')}`);
console.log(`${seen.size} files read, ${asked} files asked for by name, ${missing.size} not there.`); process.exit(missing.size ? 1 : 0);
