// Which files does the game ask for that are not there?   node tools/cloud/asked.mjs [root of a copy]
// 1. Reads the client and every building's own client.mjs, follows their imports, and looks for each file that is named in full:
//    new URL('x', import.meta.url), import x from './x', './x?url', and /assets/built/... or assets/built/... as text; and that every import.meta.glob finds something.
// 2. Names that are put together while the game runs: worked out from the lists the game itself reads (index.json, models.json, people.json, sounds.json, ...)
//    and from the tables in its source. A name put together in a way this file does not know is reported as UNKNOWN, so that it cannot be forgotten here.
// 3. What the server's image (server/Dockerfile) leaves out although the server asks for it.
// A development server answers a missing file with the start page and 200, and `npm run build` says nothing at all. Only this tells.
import { existsSync, globSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
const root = resolve(process.argv[2] ?? '.'), seen = new Set(), missing = new Map(), unknown = [];
const text = (f) => readFileSync(join(root, f), 'utf8'), bare = (s) => s.replace(/^\s*(\/\/|\*).*$/gm, '');
const told = (file, by, sees = '') => { const m = missing.get(file) ?? { by: new Set(), sees }; m.by.add(relative(root, resolve(root, by))); m.sees ||= sees; missing.set(file, m); };
const all = (dir) => (existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? all(join(dir, d.name)) : [join(dir, d.name)])) : []);
const client = all(join(root, 'src/client')).filter((f) => /\.(ts|mjs|js)$/.test(f) && !/\.(test|d)\.ts$|\/bench\//.test(f));
const start = [...client, ...readdirSync(join(root, 'tools/city/heroes')).map((d) => join(root, 'tools/city/heroes', d, 'client.mjs')).filter(existsSync)];
let asked = 0;

// 1. Named in full.
function want(file, by) { asked++; if (!existsSync(file)) told(relative(root, file), by, /built\/menu\//.test(file) ? 'the menu without its picture' : ''); else if (statSync(file).isFile() && !statSync(file).size) told(relative(root, file) + ' (empty)', by); else if (/\.(ts|mjs|js)$/.test(file)) read(file); }
function read(file) {
  if (seen.has(file)) return; seen.add(file);
  const t = bare(readFileSync(file, 'utf8')), here = dirname(file);
  for (const m of t.matchAll(/(?:^|[;\s])(?:import|export)\s+(type\s)?[^;'"]*?from\s*['"](\.[^'"]+)['"]|(?:^|[^.\w])import\(?\s*['"](\.[^'"]+)['"]/gm)) if (!m[1]) want(join(here, (m[2] ?? m[3]).replace(/[?#].*$/, '')), file);
  for (const m of t.matchAll(/new URL\(\s*(['"`])([^'"`$]*\.\w+)(?:[?#][^'"`]*)?\1\s*,\s*import\.meta\.url\s*\)/g)) want(join(here, m[2]), file);
  for (const m of t.matchAll(/['"`]\/?(assets\/built\/[\w./-]+\.\w+)['"`]/g)) want(join(root, m[1]), file);
  for (const m of t.matchAll(/import\.meta\.glob(?:<(?:[^<>]|<[^<>]*>)*>)?\(\s*(\[[^\]]*\]|'[^']*'|"[^"]*")/g)) for (const [, p] of m[1].matchAll(/['"]([^'"!][^'"]*)['"]/g)) {
    asked++; if (/^\/?assets\/built\/menu\//.test(p)) continue; // Both are named in full beside it.
    if (!globSync(p.startsWith('/') ? p.slice(1) : relative(root, join(here, p)), { cwd: root }).length) told(`${relative(root, join(here, p))} (the pattern finds nothing)`, file);
  }
}
for (const f of start) read(f);

// 2. Put together while the game runs.
const names = new Set(), B = 'assets/built/';
/** `path` below assets/built. True if it is there. */
function built(path, by, sees) { names.add(path); asked++; const f = join(root, B, path), ok = existsSync(f) && statSync(f).size > 0; if (!ok) told(B + path, by, sees); return ok; }
const list = (path, by, sees) => (built(path, by, sees) ? JSON.parse(text(B + path)) : null);
/** A table in the source. If it has moved, that is an error of this file and must be seen. */
function table(file, pattern, item = /'([\w-]+)'/g) { const m = existsSync(join(root, file)) && text(file).match(pattern), out = m ? [...m[1].matchAll(item)].map((x) => x[1]) : []; if (!out.length) unknown.push(`${file}: the table ${pattern} is not there any more`); return out; }
const STOP = 'no mission starts: "Something went wrong."', LEAN = 'nothing, unless the address has ?lean: then no mission starts', tiers = table('src/shared/constants.ts', /TIERS = \[(.*?)\]/);

const houses = 'src/client/world/buildings/index.ts', index = list('city/buildings/index.json', 'src/client/core/level.ts', 'a town without houses');
for (const t of new Set((index?.buildings ?? []).filter((b) => b.panels).map((b) => b.tile))) built(`city/buildings/tiles/${t}.bin`, houses, 'no mission starts near it, elsewhere a gap in the town');
for (const s of new Set(Object.values(index?.heroes ?? {}))) built(`city/buildings/heroes/${s}.mesh`, houses, 'this building is missing');
for (const size of ['low', 'medium/high']) for (const k of ['a', 'b']) built(`city/buildings/textures/${size}/${k}.bc7`, 'src/client/world/buildings/material.ts', STOP);
for (const f of ['height.bin', 'paint.bin', 'props.bin', 'tone.bin', 'edges.bin', 'polish.bin', 'lows.bin', 'blades.json', 'macro.bin', 'colour.bc7', 'relief.bc7']) built(`city/ground/${f}`, 'src/client/world/terrain/index.ts', STOP);

const plants = 'src/client/world/vegetation/index.ts', sizes = (k) => table('src/client/world/vegetation/tiers.ts', /TIERS[^=]*= \{([\s\S]*)\n\};/, new RegExp(`${k}: (\\d+)`, 'g')), normals = table('src/client/world/vegetation/tiers.ts', /TIERS[^=]*= \{([\s\S]*)\n\};/, /normals: (\w+)/g);
for (const f of ['plants.json', 'plants.bin', 'instances.bin', 'cover.bin', 'trunks.bin']) built(`vegetation/${f}`, plants, STOP);
built('vegetation/roofs.bin', plants, 'no leaves on roofs');
for (const k of ['foliage', 'bark']) sizes(k).forEach((n, i) => { built(`vegetation/${k}_colour_${n}.bin`, plants, STOP); if (normals[i] === 'true') built(`vegetation/${k}_normal_${n}.bin`, plants, STOP); });

const P = 'src/client/characters/players/', body = 'the player has no body';
for (const f of ['motion.json', 'motion.bin', 'moves.json', 'moves.bin', 'skin.webp', 'pores.webp', 'detail.webp', 'folds.webp', 'print.webp', 'grips.json']) built(`characters/players/${f}`, P + 'data.ts', body);
for (const who of table('src/shared/constants.ts', /CHARACTERS = \[(.*?)\]/)) { built(`characters/players/hair_${who}.webp`, P + 'data.ts', body); for (const id of [who, who + '_home']) for (const e of ['json', 'bin.gz']) built(`characters/players/${id}.${e}`, P + 'data.ts', body); }
const worn = 'whoever puts this on in missions 5, 7 or 8 keeps their own clothes';
built('characters/players/wear.json', P + 'wear.ts', worn); for (const g of table(P + 'wear.ts', /GARMENTS = \[(.*?)\]/)) built(`characters/players/wear_${g}.bin.gz`, P + 'wear.ts', worn);
for (const f of ['army.json', 'army.bin.gz', 'motion.json', 'motion.bin', 'hair.webp', 'charges.webp', ...['detail', 'skin', 'hide'].flatMap((n) => [n + '.webp', n + '_a.webp'])]) built(`characters/army/${f}`, 'src/client/characters/army/data.ts', 'the soldiers are missing or stand-ins');
for (const f of ['motion.json', 'motion.bin', 'skins.webp', 'relief.webp', 'hair.webp']) built(`characters/people/${f}`, 'src/client/stage/folk/data.ts', 'nobody but soldiers and players in the town');
for (const { id } of list('characters/people/people.json', 'src/client/stage/folk/data.ts', 'nobody but soldiers and players in the town')?.people ?? []) built(`characters/people/${id}.bin.gz`, 'src/client/stage/folk/data.ts', 'this person is missing');

const cars = 'src/client/vehicles/library.ts'; for (const f of ['detail.jpg', 'crack.jpg', 'decals.png', 'wood.jpg']) built(`vehicles/${f}`, cars, 'no vehicles'); built('vehicles/parked.json', 'src/client/core/level.ts', 'no parked cars');
for (const n of Object.keys(list('vehicles/models.json', cars, 'no vehicles')?.models ?? {})) { built(`vehicles/${n}.bin`, cars, 'no vehicles'); built(`vehicles/high/${n}.bin`, cars, 'no vehicles on High'); }
for (const id of table('src/client/combat/models.ts', /DETAILED: WeaponId\[\] = \[(.*?)\]/)) for (const t of tiers) built(`weapons/${t}/${id}.glb`, 'src/client/combat/models.ts', STOP);

const ear = 'src/client/audio/bank.ts', silent = 'the whole game is silent', sounds = list('audio/sounds.json', ear, silent);
built('audio/sfx.bin', ear, silent); built('audio/voice.bin', ear, silent); names.add('audio/extra.bin').add('audio/low/cue.bin'); if (Object.values(sounds?.sfx ?? {}).some((s) => s.extra)) built('audio/extra.bin', ear, 'some sounds are missing');
for (const cue of Object.keys(sounds?.music ?? {})) for (const d of ['low', 'medium-high']) built(`audio/${d}/${cue}.bin`, ear, 'this piece of music is missing');

for (const f of globSync('tools/city/heroes/*/lights.json', { cwd: root })) { const slug = f.split('/').at(-2), h = join(dirname(f), 'hero.json'); if (existsSync(join(root, h)) && Object.values(index?.heroes ?? {}).includes(slug)) for (const g of JSON.parse(text(h)).probes ?? []) for (const s of ['on', 'off']) built(`probes/${slug}${g.name ? '-' + g.name : ''}-${s}.bin`, 'src/client/stage/campus.ts', 'these rooms without light that comes back from the walls'); }

// The lean renderer: a mission has it on Low once it stands in READY (src/client/lean/wanted.ts), anybody with ?lean.
const lean = 'src/client/lean/renderer.ts', ready = /READY[^=]*= new Set(?:<string>)?\(\[/.test(text('src/client/lean/wanted.ts')), sees = ready ? 'on Low, the missions in READY do not start' : LEAN;
for (const f of ['men.json', 'men.bin']) built(`lean/${f}`, lean, sees);
for (const f of ['bark_colour_512.bin', 'foliage_colour_512.bin']) built(`vegetation/${f}`, 'src/client/lean/plants.ts', sees);
for (const t of list('lean/sky/index.json', 'src/client/lean/light.ts', sees) ?? []) built(`lean/sky/${t.picture}`, lean, 'a sky without its picture');
const land = list('lean/ground/index.json', 'src/client/lean/module.ts', sees); if (land) for (const [keys, end] of [[land.fine.tiles, 'webp'], [land.far.tiles, 'far.webp'], [land.streets, 'streets'], [land.open ?? [], 'open']]) for (const k of keys) built(`lean/ground/${k}.${end}`, 'src/client/lean/ground.ts', 'a piece of ground without its picture');

// Asked for through a pattern (import.meta.glob), so nobody names them in full.
for (const n of ['library', 'colour', 'surface']) want(join(root, `tools/city/heroes/arba-props/${n}.bin`), join(root, 'tools/city/heroes/arba-props/client.mjs'));

// Every name the asset store is given in the client must be of a kind that stands above. These are not, on purpose:
const known = [/^city\/buildings\/skyline\//, /^city\/ground\/preview\//, /^lean\/(town|ground|sky)\//]; // Made while packing, or only asked for if there. The lean town makes a house that has no file itself.
const LETTERS = { PATH: { [P + 'data.ts']: 'characters/players', [P + 'wear.ts']: 'characters/players', 'src/client/stage/folk/data.ts': 'characters/people', 'src/client/world/vegetation/data.ts': 'vegetation/' }, path: { 'src/client/characters/army/data.ts': 'characters/army' } };
for (const f of client) { const file = relative(root, f); for (const m of bare(readFileSync(f, 'utf8')).matchAll(/\b(?:buffer|json(?:<.*?>)?)\(\s*((?:'[^']*'|`[^`]*`|\b(?:PATH|path|name)\b)(?:\s*\+\s*(?:'[^']*'|[\w.]+))*)\s*\)/g)) {
  const parts = m[1].split(/\s*\+\s*/).map((p) => (/^['`]/.test(p) ? p.slice(1, -1) : `\${${p}}`)).join('').replace(/\$\{(PATH|path)\}/g, (all, n) => LETTERS[n][file] ?? all);
  if (!/^[\w-]+\//.test(parts) || /^\w+$/.test(m[1])) continue; // Handed on from somewhere else.
  const like = new RegExp('^' + parts.split(/\$\{(?:[^{}]|\{[^}]*\})*\}/).map((s) => s.replace(/[.*+?^()|[\]\\]/g, '\\$&')).join('.+') + '$');
  if (!known.some((k) => k.test(parts)) && ![...names].some((n) => like.test(n))) unknown.push(`${file}: ${m[1]}`);
} }

// 3. The server's image. Everything the server imports, and what it reads from assets/built, must be in a folder that is copied.
const recipe = 'server/Dockerfile'; if (existsSync(join(root, recipe))) {
  const copied = [...text(recipe).matchAll(/^COPY (?!--)(.+) \S+$/gm)].flatMap((m) => m[1].split(' ')), inside = (f) => copied.some((c) => f === c || f.startsWith(c + '/')), went = new Set(), sent = new Set();
  const follow = (f) => { if (went.has(f) || !/\.(ts|mjs|js)$/.test(f) || !existsSync(join(root, f))) return; went.add(f); for (const m of bare(text(f)).matchAll(/(?:^|[;\s])(?:import|export)\s+(type\s)?[^;'"]*?from\s*['"](\.[^'"]+)['"]|(?:^|[^.\w])import\(\s*['"](\.[^'"]+)['"]/gm)) if (!m[1]) { const to = join(dirname(f), m[2] ?? m[3]); if (!inside(to) && !sent.has(to)) { sent.add(to); told(`${to} (not in the server's image)`, f, 'a server from server/Dockerfile stops at once, nobody can play together on it'); } follow(to); } };
  for (const f of ['server/main.ts', 'server/room-worker.ts', ...globSync('content/missions/*/index.ts', { cwd: root })]) follow(f);
  for (const [path, seen] of [['city/ground/height.bin', 'no room starts'], ['city/buildings/index.json', 'no room starts'], ['vehicles/parked.json', 'a server from server/Dockerfile knows none of the parked cars that everybody sees']]) { asked++; if (!inside(B + path)) told(`${B + path} (not in the server's image)`, 'server/host-sim.ts', seen); }
}

const by = Map.groupBy([...missing].sort(([a], [b]) => (a < b ? -1 : 1)), ([, m]) => m.sees);
for (const [sees, files] of [...by].sort(([a], [b]) => (b === STOP) - (a === STOP))) { if (sees) console.log(`What a player sees: ${sees}`); for (const [file, m] of files) console.log(`MISSING ${file}   asked for by ${[...m.by].slice(0, 3).join(', ')}`); }
for (const u of unknown) console.log(`UNKNOWN ${u}   tools/cloud/asked.mjs cannot tell which files this means: teach it`);
console.log(`${seen.size} files read, ${asked} files asked for by name, ${missing.size} not there.`); process.exit(missing.size || unknown.length ? 1 : 0);
