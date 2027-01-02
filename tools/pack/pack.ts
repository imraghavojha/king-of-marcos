// node tools/pack/pack.ts        Packs assets/built into dist/packs and writes dist/shell.json and dist/sw.js.
// Run after `vite build`, or use `node tools/pack/build.mjs`, which does both.
import { createHash } from 'node:crypto';
import { constants, copyFile, cp, mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import { columns } from '../../src/shared/columns.ts';
import { heightPacking } from '../../src/shared/height-pack.ts';
import { TIERS } from '../../src/shared/constants.ts';
import type { TierName } from '../../src/shared/types.ts';
import type { FileEntry, Manifest, ShardEntry } from '../../src/client/core/install-manifest.ts';
import type { PlaceFiles } from './places.ts';

/** Shards average about 6 MB. Small enough that a change costs little, large enough to keep requests few. */
const MIN = 2 << 20, SPREAD = 4 << 20, MAX = 16 << 20;
/**
 * Whether a shard ends after this file. It depends on the file's own path and size only, so when files come, go or change,
 * the cuts further along stay where they were and those shards keep their names.
 */
const cutsAfter = (path: string, size: number) => parseInt(hash(path).slice(0, 8), 16) / 2 ** 32 < size / SPREAD;

interface Rules { opening?: boolean; skyline?: boolean; places?: boolean; exclude: string[]; rules: { match: string; pack?: string; tiers?: TierName[] }[]; areas: Record<string, [number, number, number, number]> }
export interface PackOptions { built: string; dist: string; rules: Rules; places?: PlaceFiles[]; /** Packs made before. What is the same is cloned from there instead of written once more. */ reuse?: string; log?: (line: string) => void }

const hash = (data: Uint8Array | string) => createHash('sha256').update(data).digest('hex').slice(0, 32);

async function list(dir: string, root = dir): Promise<string[]> {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const item of await readdir(dir, { withFileTypes: true })) {
    if (item.name.startsWith('.')) continue;
    // An asset folder may borrow its parts from another one by links. Skipped, they made a game without a town, and nobody was told.
    const kind = item.isSymbolicLink() ? await stat(join(dir, item.name)) : item;
    if (kind.isDirectory()) out.push(...(await list(join(dir, item.name), root)));
    else if (kind.isFile()) out.push(relative(root, join(dir, item.name)).split(sep).join('/'));
  }
  return out.sort();
}

/** Which pack and tiers a file belongs to. */
export function assign(path: string, rules: Rules, areaOf: (path: string) => string | null): { pack: string; tier: TierName | 'all' }[] {
  const rule = rules.rules.find((r) => new RegExp(r.match).test(path));
  const named = TIERS.filter((t) => path.split(/[/._-]/).includes(t));
  const tiers = rule?.tiers ?? (named.length ? named : null), pack = rule?.pack ?? areaOf(path) ?? path.split('/')[0].replace(/\..*$/, '');
  return !tiers || tiers.length === TIERS.length ? [{ pack, tier: 'all' }] : tiers.map((tier) => ({ pack, tier }));
}

/** Which pack a file's place on the map gives it, and for the lean renderer the corner of town it lies in: a start then brings its own streets and not half the town. */
async function cityAreas(built: string, areas: Rules['areas']): Promise<{ areaOf: (path: string) => string | null; zoneOf: (path: string) => string }> {
  const file = join(built, 'city/buildings/index.json'), byTile = new Map<string, string>(), byModel = new Map<string, string>(), spans = new Map<string, number[]>();
  if (existsSync(file)) {
    const index = JSON.parse(await readFile(file, 'utf8')) as { heroes?: Record<string, string>; buildings: { tile: string; source: string; hero: boolean; min: number[]; max: number[] }[] };
    for (const b of index.buildings) { const s = spans.get(b.tile); spans.set(b.tile, s ? [Math.min(s[0], b.min[0]), Math.min(s[1], b.min[2]), Math.max(s[2], b.max[0]), Math.max(s[3], b.max[2])] : [b.min[0], b.min[2], b.max[0], b.max[2]]); }
    for (const [name, [x0, z0, x1, z1]] of Object.entries(areas)) {
      for (const b of index.buildings) if (!byTile.has(b.tile) && b.max[0] >= x0 && b.min[0] <= x1 && b.max[2] >= z0 && b.min[2] <= z1) byTile.set(b.tile, `area-${name}`);
    }
    // A landmark lies with its own tile. In one large pack, a model of 100 KB would cost whoever needs it a whole shard.
    for (const b of index.buildings) { const slug = b.hero && index.heroes?.[b.source], area = byTile.get(b.tile); if (slug && area && !byModel.has(slug)) byModel.set(slug, area); }
  }
  // Tiles of the lean renderer: houses carry the name of their city tile, ground the place of its corner in steps of 64 m.
  const leanArea = (path: string): string | null => {
    const house = /^lean\/town\/(.+?)(-far)?\.bin$/.exec(path)?.[1], ground = /^lean\/ground\/(-?\d+)_(-?\d+)\./.exec(path); if (house) return byTile.get(house) ?? null; if (!ground) return null;
    const x = Number(ground[1]) * 64 + 32, z = Number(ground[2]) * 64 + 32, name = Object.entries(areas).find(([, [x0, z0, x1, z1]]) => x >= x0 && x <= x1 && z >= z0 && z <= z1)?.[0]; return name ? `area-${name}` : null;
  };
  // What shows from far away lies in larger zones than what is only loaded close by.
  const zoneOf = (path: string): string => {
    const house = /^lean\/town\/(.+?)(-far)?\.bin$/.exec(path), ground = /^lean\/ground\/(-?\d+)_(-?\d+)\.(\w+)/.exec(path), span = house && spans.get(house[1]); if (!span && !ground) return '';
    const wide = house ? !!house[2] : ground![3] === 'far' || ground![3] === 'open', size = wide ? 256 : 128, [x, z] = span ? [(span[0] + span[2]) / 2, (span[1] + span[3]) / 2] : [Number(ground![1]) * 64 + 32, Number(ground![2]) * 64 + 32];
    return `${wide ? 'far' : 'near'} ${Math.floor(x / size)}_${Math.floor(z / size)}`;
  };
  const areaOf = (path: string): string | null => {
    if (path.startsWith('lean/')) return leanArea(path);
    const model = /^city\/buildings\/heroes\/(.+)\.mesh$/.exec(path)?.[1];
    if (model) return byModel.get(model) ?? 'landmarks';
    return byTile.get(/^city\/buildings\/tiles\/(.+)\.bin$/.exec(path)?.[1] ?? '') ?? null;
  };
  return { areaOf, zoneOf };
}

export async function pack({ built, dist, rules, places, reuse, log = console.log }: PackOptions): Promise<Manifest> {
  const out = join(dist, 'packs'), next = `${out}.new`;
  await rm(next, { recursive: true, force: true });
  await mkdir(next, { recursive: true });
  const skip = rules.exclude.map((r) => new RegExp(r)), { areaOf, zoneOf } = await cityAreas(built, rules.areas);
  const paths = (await list(built)).filter((p) => !skip.some((r) => r.test(`/${p}`)));

  const generated = new Map<string, Buffer>();
  if (rules.skyline && paths.includes('city/buildings/index.json')) {
    const { bakeSkyline } = await import('./skyline.ts');
    await bakeSkyline(built, generated);
  }
  let first = new Map<string,string>();
  if (rules.opening) {
    const { openingAssets } = await import('./opening.ts');
    first = await openingAssets(built, paths, generated);
  }
  const existing = new Set(paths);
  for (const path of generated.keys()) if (!existing.has(path)) paths.push(path);
  paths.sort();

  // A file wanted by two of the three tiers is stored once and listed under both.
  const groups = new Map<string, { pack: string; tiers: (TierName | 'all')[]; paths: string[] }>();
  for (const path of paths) {
    const places = assign(path, rules, areaOf), tiers = places.map((p) => p.tier);
    const pack = first.get(path) ?? places[0].pack, key = `${pack}|${tiers}`;
    if (!groups.has(key)) groups.set(key, { pack, tiers, paths: [] });
    groups.get(key)!.paths.push(path);
  }

  const files: Record<string, FileEntry> = {}, shards: ShardEntry[] = [], packs: Manifest['packs'] = [];
  for (const group of groups.values()) {
    const indexes: number[] = [];
    let parts: Uint8Array[] = [], names: [string, FileEntry][] = [], size = 0;
    const flush = async () => {
      if (!parts.length) return;
      const data = Buffer.concat(parts), id = hash(data);
      let at = shards.findIndex((s) => s.id === id);
      if (at < 0) { at = shards.push({ id, size }) - 1; const old = reuse && join(reuse, `${id}.pack`); if (old && existsSync(old) && hash(await readFile(old)) === id) await copyFile(old, join(next, `${id}.pack`), constants.COPYFILE_FICLONE); else await writeFile(join(next, `${id}.pack`), data); }
      for (const [name, entry] of names) files[name] = { ...entry, s: at };
      indexes.push(at);
      parts = []; names = []; size = 0;
    };
    const zoned = group.paths.map((path) => [zoneOf(path), path]).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)); let zone = '';
    for (const [where, path] of zoned) {
      if (where !== zone) { await flush(); zone = where; }
      let raw = generated.get(path) ?? await readFile(join(built, path));
      // Vegetation already accepts ungzipped data. Transform the payload,
      // never the gzip wrapper. Keep the original geometry byte for byte.
      const stride = rules.opening && raw[0] === 31 && raw[1] === 139
        ? path === 'vegetation/plants.bin' ? 4 : path === 'vegetation/instances.bin' ? 32 : 0 : 0;
      if (stride) {
        const data = gunzipSync(raw);
        const packed = columns(new Uint8Array(data).buffer, stride, false);
        if (!data.equals(new Uint8Array(columns(packed, stride, true)))) throw Error('Changed vegetation after packing');
        raw = Buffer.from(packed);
      }
      const packedHeight = rules.opening && path === 'city/ground/height.bin' && raw.length >= 64 && raw.readInt32LE(56) > 0;
      if (packedHeight) {
        const packed = heightPacking(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length) as ArrayBuffer, false);
        if (!raw.equals(new Uint8Array(heightPacking(packed,true)))) throw Error('Changed terrain after packing');
        raw = Buffer.from(packed);
      }
      // Textures and meshes are already compressed. Keep gzip only where it helps enough to pay for unpacking.
      const small = raw.length > 512 ? gzipSync(raw, { level: 7 }) : raw, use = small.length < raw.length * 0.85 ? small : raw;
      if (size && size + use.length > MAX) await flush();
      names.push([path, { s: 0, o: size, n: use.length, ...(stride ? { stride } : {}), ...(packedHeight ? { heightDelta: true } : {}), ...(use === small && small !== raw ? { z: raw.length } : {}) }]);
      parts.push(use);
      size += use.length;
      if (size >= MIN && cutsAfter(path, use.length)) await flush();
    }
    await flush();
    for (const tier of group.tiers) packs.push({ name: group.pack, tier, shards: indexes });
  }

  // A place lists the shards that hold what it needs. They keep their pack, so nothing is stored or downloaded twice.
  if (!places && rules.places && paths.includes('city/buildings/index.json')) {
    const { placeFiles } = await import('./places.ts');
    places = await placeFiles(JSON.parse(await readFile(join(built, 'city/buildings/index.json'), 'utf8')));
  }
  for (const { place, paths: needs, lean } of places ?? []) {
    const lost = needs.filter((p) => !files[p]);
    if (lost.length) throw new Error(`${place} needs files that are not in any pack: ${lost.slice(0, 5).join(', ')}`);
    packs.push({ name: `place-${place}`, tier: 'all', shards: [...new Set(needs.map((p) => files[p].s))].sort((a, b) => a - b) });
    // What the lean renderer has ready-made around the start. Some of a town's edge has no files, and that is no mistake.
    const ready = (lean ?? []).filter((p) => files[p]); if (ready.length) packs.push({ name: `lean-${place}`, tier: 'low', shards: [...new Set(ready.map((p) => files[p].s))].sort((a, b) => a - b) });
  }

  // Everything the page itself needs, so it opens with no connection.
  const shell = (await list(dist)).filter((p) => !p.startsWith('packs') && !/\.(map|zip)$/.test(p) && !['sw.js', 'shell.json', 'launcher.json'].includes(p));
  const shellFiles = await Promise.all(shell.map(async (path) => ({ path: `/${path}`, hash: hash(await readFile(join(dist, path))) })));
  const body = { files, shards, packs, shell: shellFiles };
  const manifest: Manifest = { format: 1, build: hash(JSON.stringify(body)).slice(0, 16), ...body };
  await writeFile(join(next, 'manifest.json'), JSON.stringify(manifest));
  await rm(out, { recursive: true, force: true });
  await rename(next, out);
  await cp(new URL('./sw.js', import.meta.url), join(dist, 'sw.js'));

  for (const tier of TIERS) {
    const used = new Set(packs.filter((p) => p.tier === 'all' || p.tier === tier).flatMap((p) => p.shards));
    log(`${tier}: ${([...used].reduce((n, i) => n + shards[i].size, 0) / 1e6).toFixed(1)} MB in ${used.size} files`);
  }
  log(`build ${manifest.build}: ${paths.length} assets, ${shell.length} page files`);
  return manifest;
}

export const loadRules = async () => JSON.parse(await readFile(new URL('./packs.json', import.meta.url), 'utf8')) as Rules;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL('../../', import.meta.url));
  if (!existsSync(join(root, 'dist/index.html'))) { console.error('Run `vite build` first, or use `node tools/pack/build.mjs`.'); process.exit(1); }
  await pack({ built: join(root, 'assets/built'), dist: join(root, 'dist'), rules: await loadRules() });
}
