// Turns every real footprint into a breakable building.
//   tools/heavy.sh node --experimental-strip-types tools/city/buildings/compile.ts [--only c21159,c33203]
import { mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { gzipSync } from 'node:zlib';
import { CITY_TILE, CITY_VERSION, type CityEntry, type CityIndex, type CompiledBuilding, type GroundCut } from '../../../src/shared/city.ts';
import { writeMeshes } from '../../../src/client/world/buildings/mesh-file.ts';
import { writeLooks, type BuildingLook } from '../../../src/client/world/buildings/look.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { area, type Point } from './footprint.ts';
import { generate, type Site } from './grammar.ts';
import overrides from './overrides.json' with { type: 'json' };
import { buildHero, heroSlugs } from './hero.ts';
import { packTile } from './pack.ts';
import type { Source } from './style.ts';

const root = new URL('../../../', import.meta.url), path = (p: string) => fileURLToPath(new URL(p, root));
const json = async <T>(p: string) => JSON.parse(await readFile(path(p), 'utf8')) as T;

export async function loadCity() {
  const [survey, { roads }] = await Promise.all([json<Source[]>('data/geo/buildings.json'), json<{ roads: { name: string | null; class: string; points: Vec3[] }[] }>('data/geo/roads.json')]);
  const gone = new Set(overrides.remove), change = overrides.change as Record<string, Partial<Source>>;
  const buildings: Source[] = [
    ...survey.map((b) => ({ ...b, ...change[b.id], underground: b.underground || gone.has(b.id) })),
    ...overrides.add.map(({ ground, ...b }) => ({ ...b, groundY: ground, groundMin: ground - 1.5, groundMax: ground + 0.3, underground: false }) as Source),
  ];
  const CELL = 40, key = (x: number, z: number) => Math.floor(x / CELL) + Math.floor(z / CELL) * 4096;
  const near = new Map<number, number[]>(), streets = new Map<number, { x: number; z: number; name: string; big: boolean }[]>();
  const middles = buildings.map((b): Point => { const xs = b.footprint[0].map((p) => p[0]), zs = b.footprint[0].map((p) => p[1]); return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2]; });
  buildings.forEach((b, i) => {
    const xs = b.footprint[0].map((p) => p[0]), zs = b.footprint[0].map((p) => p[1]);
    for (let x = Math.floor(Math.min(...xs) / CELL); x <= Math.floor(Math.max(...xs) / CELL); x++) for (let z = Math.floor(Math.min(...zs) / CELL); z <= Math.floor(Math.max(...zs) / CELL); z++) {
      const at = x + z * 4096, list = near.get(at);
      if (list) list.push(i); else near.set(at, [i]);
    }
  });
  for (const road of roads) {
    if (['footway', 'steps', 'cycleway', 'path', 'rail', 'track', 'service'].includes(road.class)) continue;
    road.points.forEach((p, i) => {
      const q = road.points[Math.min(i + 1, road.points.length - 1)], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[2] - p[2]) / 6));
      for (let t = 0; t < n; t++) {
        const x = p[0] + ((q[0] - p[0]) * t) / n, z = p[2] + ((q[2] - p[2]) * t) / n, at = key(x, z), list = streets.get(at);
        const s = { x, z, name: road.name ?? '', big: /motorway|trunk|primary|secondary/.test(road.class) };
        if (list) list.push(s); else streets.set(at, [s]);
      }
    });
  }
  const contains = (ring: [number, number][], x: number, z: number) => {
    let odd = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if (ring[i][1] > z !== ring[j][1] > z && x < ((ring[j][0] - ring[i][0]) * (z - ring[i][1])) / (ring[j][1] - ring[i][1]) + ring[i][0]) odd = !odd;
    return odd;
  };
  const court = middles[buildings.findIndex((b) => b.id === 'c33203')];
  const site = (i: number): Site => {
    const [x, z] = middles[i];
    let best = Infinity, road: Point = [x, z - 1], name = '', highway = false;
    for (let reach = 1; reach < 6 && best > reach * CELL; reach++) for (let a = -reach; a <= reach; a++) for (let b = -reach; b <= reach; b++) for (const s of streets.get(key(x + a * CELL, z + b * CELL)) ?? []) {
      const d = Math.hypot(s.x - x, s.z - z);
      if (d < best) { best = d; road = [s.x, s.z]; name = s.name; highway = s.big; }
    }
    const square = Math.hypot(x - court[0], z - court[1]);
    return {
      road,
      place: {
        square, highway, campus: false, area: Math.abs(area(buildings[i].footprint[0] as Point[])),
        historic: square < 1300 && /Belvin|Hopkins|Burleson|Lindsey|Rogers|San Antonio|MLK|Martin Luther|Scott|Blanco|Moore|North Street|Comanche|Fredericksburg|Guadalupe|LBJ|Pat Garrison|Hutchison|Endicott|Travis|Mitchell/i.test(name),
        dunbar: /Martin Luther|MLK|Centre|Comal|Valley|Jackman|Herndon/i.test(name),
      },
      occupied: (px, pz) => (near.get(key(px, pz)) ?? []).some((j) => j !== i && !buildings[j].underground && contains(buildings[j].footprint[0], px, pz)),
    };
  };
  return { buildings, middles, site };
}

const tileOf = ([x, z]: Point) => `${Math.floor(x / CITY_TILE)}_${Math.floor(z / CITY_TILE)}`;

type Made = { building: CompiledBuilding; look: BuildingLook; meta: Uint8Array };
interface Share { heroes: Record<string, string>; sets: NonNullable<CityIndex['sets']>; cuts: GroundCut[]; entries: [number, CityEntry][]; families: Record<string, number>; panels: number; floating: number; tiles: string[]; bytes: number; zipped: number; sampled: number }

/** Builds and writes every tile that falls to this worker. Tiles are dealt out so each gets a like amount of work. */
async function build(part: number, parts: number, only: Set<string> | null): Promise<Share> {
  const { buildings, middles, site } = await loadCity(), out = path('assets/built/city/buildings/');
  const heroes = new Map<string, { slug: string; first: boolean }>();
  for (const slug of await heroSlugs()) {
    const info = await json<{ replaces: string[]; example?: boolean }>(`tools/city/heroes/${slug}/hero.json`);
    if (!info.example) info.replaces.forEach((id, i) => heroes.set(id, { slug, first: i === 0 }));
  }
  const members = new Map<string, number[]>(), work = new Map<string, number>();
  buildings.forEach((b, i) => {
    const tile = tileOf(middles[i]), list = members.get(tile);
    if (list) list.push(i); else members.set(tile, [i]);
    work.set(tile, (work.get(tile) ?? 0) + Math.abs(area(b.footprint[0] as Point[])) * (b.storeys ?? 1) + 60);
  });
  const loads = Array<number>(parts).fill(0), mine: string[] = [];
  for (const [tile, amount] of [...work].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))) {
    const to = loads.indexOf(Math.min(...loads));
    loads[to] += amount;
    if (to === part) mine.push(tile);
  }
  const share: Share = { heroes: {}, sets: {}, cuts: [], entries: [], families: {}, panels: 0, floating: 0, tiles: [], bytes: 0, zipped: 0, sampled: 0 };
  for (const [n, tile] of mine.entries()) {
    const list: Made[] = [];
    for (const i of members.get(tile)!) {
      const b = buildings[i], hero = heroes.get(b.id), at: Vec3 = [middles[i][0], b.groundY, middles[i][1]];
      if ((only && !only.has(b.id)) || b.underground || (hero && !hero.first)) { share.entries.push([i, { source: b.id, tile, min: at, max: at, panels: 0, hero: false }]); continue; }
      let made: Made | null = null;
      if (hero) try {
        const { building, meshes, info, sets, cuts } = await buildHero(hero.slug, i);
        share.heroes[b.id] = hero.slug;
        if (Object.keys(sets).length) share.sets[hero.slug] = sets;
        share.cuts.push(...cuts);
        await replace(`${out}heroes/${hero.slug}.mesh`, writeMeshes(meshes));
        made = { building, look: { family: 'hero', seed: i, skins: [], parts: [], texts: [], hero: hero.slug, origin: info.origin }, meta: new Uint8Array(building.panels.length * 4) };
      } catch (error) { console.log(`Hero ${hero.slug} left out: ${(error as Error).message}`); }
      if (!made) { const g = generate(b, i, site(i)); made = g; share.floating += g.floating; }
      share.families[made.look.family] = (share.families[made.look.family] ?? 0) + 1;
      share.panels += made.building.panels.length;
      share.entries.push([i, { source: b.id, tile, min: made.building.min, max: made.building.max, panels: made.building.panels.length, hero: made.building.hero }]);
      list.push(made);
    }
    if (!list.length) continue;
    const meta = new Uint8Array(list.reduce((s, m) => s + m.meta.length, 0));
    let at = 0;
    for (const m of list) { meta.set(m.meta, at); at += m.meta.length; }
    const data = new Uint8Array(packTile(list.map((m) => m.building), writeLooks({ looks: list.map((m) => m.look), panels: meta })));
    share.bytes += data.length; share.tiles.push(tile);
    if (n % 12 === 0) { share.zipped += gzipSync(data).length; share.sampled += data.length; }
    await replace(`${out}tiles/${tile}.bin`, data);
  }
  return share;
}

/** Swaps a file in one step, because other people may be playing from it. */
async function replace(file: string, data: Uint8Array | string) {
  await writeFile(`${file}.new`, data);
  await rename(`${file}.new`, file);
}

async function main() {
  const flag = (name: string) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined);
  const only = flag('--only') ?? null, parts = only ? 1 : 3, out = path('assets/built/city/buildings/');
  await mkdir(`${out}tiles`, { recursive: true });
  await mkdir(`${out}heroes`, { recursive: true });
  const shares = await Promise.all(Array.from({ length: parts }, (_, part) => new Promise<Share>((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { part, parts, only } });
    worker.once('message', resolve);
    worker.once('error', reject);
  })));
  const index = shares.flatMap((s) => s.entries).sort((a, b) => a[0] - b[0]).map(([, e]) => e), tiles = new Set(shares.flatMap((s) => s.tiles));
  const trim = (v: Vec3) => v.map((n) => Math.round(n * 100) / 100) as Vec3;
  await replace(`${out}index.json`, JSON.stringify({ version: CITY_VERSION, tileSize: CITY_TILE, heroes: Object.assign({}, ...shares.map((s) => s.heroes)), sets: Object.assign({}, ...shares.map((s) => s.sets)), cuts: shares.flatMap((s) => s.cuts), buildings: index.map((e) => ({ ...e, min: trim(e.min), max: trim(e.max) })) }));
  // Only after the new index is in place, clear tiles it no longer names.
  for (const file of await readdir(`${out}tiles`)) if (/^-?\d+_-?\d+\.bin$/.test(file) && !tiles.has(file.slice(0, -4))) await rm(`${out}tiles/${file}`);
  const sum = (f: (s: Share) => number) => shares.reduce((n, s) => n + f(s), 0), families: Record<string, number> = {};
  for (const s of shares) for (const [k, v] of Object.entries(s.families)) families[k] = (families[k] ?? 0) + v;
  console.log(`${index.filter((e) => e.panels).length} buildings, ${sum((s) => s.panels)} panels, ${tiles.size} tiles, ${(sum((s) => s.bytes) / 1e6).toFixed(1)} MB (${Math.round((sum((s) => s.zipped) / sum((s) => s.sampled)) * 100)}% after gzip), ${sum((s) => s.floating)} loose pieces dropped`);
  console.log(Object.entries(families).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '));
}

if (!isMainThread && workerData?.parts) {
  const { part, parts, only } = workerData as { part: number; parts: number; only: string | null };
  parentPort!.postMessage(await build(part, parts, only ? new Set(only.split(',')) : null));
} else if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
