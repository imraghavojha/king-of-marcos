// Turns every real footprint into a breakable building.
//   tools/heavy.sh node --experimental-strip-types tools/city/buildings/compile.ts
//   node --experimental-strip-types tools/city/buildings/compile.ts --check     Checks the published city and changes nothing.
// One hero after a change: hero.ts build <slug>, which rebuilds only its tiles.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { link, mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { CITY_TILE, CITY_VERSION, type CityEntry, type CityIndex, type CompiledBuilding, type GroundCut } from '../../../src/shared/city.ts';
import { writeMeshes } from '../../../src/client/world/buildings/mesh-file.ts';
import { readCityTile } from '../../../src/shared/city-load.ts';
import { readLooks, writeLooks, type BuildingLook } from '../../../src/client/world/buildings/look.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { findEstates } from './estates.ts';
import { area, type Point } from './footprint.ts';
import { generate, type ParkedCar, type Site } from './grammar.ts';
import overrides from './overrides.json' with { type: 'json' };
import { buildHero, heroSlugs } from './hero.ts';
import { checkBuilding, packTile } from './pack.ts';
import { profileOf } from './places.ts';
import { likeness, styleFor, type Place, type Source } from './style.ts';
import { loadHeight } from '../../../src/shared/height.ts';

const root = new URL('../../../', import.meta.url), path = (p: string) => fileURLToPath(new URL(p, root));
const json = async <T>(p: string) => JSON.parse(await readFile(path(p), 'utf8')) as T;

/** `heroes` are the ids that authored models replace: they bring their own surroundings. */
export async function loadCity(heroes: ReadonlySet<string> = new Set()) {
  const [survey, { roads, parking }] = await Promise.all([json<Source[]>('data/geo/buildings.json'), json<{ roads: { name: string | null; class: string; width: number; tunnel: boolean; points: Vec3[] }[]; parking: { polygon: [number, number][][] }[] }>('data/geo/roads.json')]);
  const gone = new Set(overrides.remove), change = overrides.change as Record<string, Partial<Source>>;
  const buildings: Source[] = [
    ...survey.map((b) => ({ ...b, ...change[b.id], underground: b.underground || gone.has(b.id) })),
    ...overrides.add.map(({ ground, ...b }) => ({ ...b, groundY: ground, groundMin: ground - 1.5, groundMax: ground + 0.3, underground: false }) as Source),
  ];
  // A few trailers stand in the survey as nameless commercial buildings. Three neighbours on wheels give them away.
  const mobile = buildings.filter((b) => b.use === 'mobile_home').map((b) => b.footprint[0][0]);
  for (const b of buildings) if (b.use === 'commercial' && !b.name && Math.abs(area(b.footprint[0] as Point[])) < 130 && mobile.filter(([x, z]) => Math.hypot(x - b.footprint[0][0][0], z - b.footprint[0][0][1]) < 60).length > 2) b.use = 'mobile_home';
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
  const owner = (px: number, pz: number) => (near.get(key(px, pz)) ?? []).find((j) => !buildings[j].underground && contains(buildings[j].footprint[0], px, pz)) ?? -1;

  // The street edge: distance to the nearest carriageway, less half its width.
  const gapTo = (wanted: (road: (typeof roads)[number]) => boolean) => {
    const lanes = new Map<number, [number, number, number, number, number][]>();
    for (const road of roads) {
      if (!wanted(road)) continue;
      for (let i = 1; i < road.points.length; i++) {
        const [p, q] = [road.points[i - 1], road.points[i]], lane: [number, number, number, number, number] = [p[0], p[2], q[0], q[2], road.width / 2];
        for (let x = Math.floor((Math.min(p[0], q[0]) - 18) / CELL); x <= Math.floor((Math.max(p[0], q[0]) + 18) / CELL); x++) for (let z = Math.floor((Math.min(p[2], q[2]) - 18) / CELL); z <= Math.floor((Math.max(p[2], q[2]) + 18) / CELL); z++) { const at = x + z * 4096, list = lanes.get(at); if (list) list.push(lane); else lanes.set(at, [lane]); }
      }
    }
    return (x: number, z: number) => {
      let least = 99;
      for (const [ax, az, bx, bz, half] of lanes.get(key(x, z)) ?? []) { const dx = bx - ax, dz = bz - az, t = Math.min(Math.max(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0), 1); least = Math.min(least, Math.hypot(ax + dx * t - x, az + dz * t - z) - half); }
      return least;
    };
  };
  const roadGap = gapTo((road) => !['footway', 'steps', 'cycleway', 'path', 'service', 'rail'].includes(road.class) && !road.tunnel), laneGap = gapTo((road) => road.class === 'service' && !road.tunnel);
  const field = existsSync(path('assets/built/city/ground/height.bin')) ? loadHeight(await bufferOf(path('assets/built/city/ground/height.bin'))) : null, clear = await missionPoints();

  const facts = (i: number) => {
    const [x, z] = middles[i];
    let best = Infinity, road: Point = [x, z - 1], name = '', highway = false;
    for (let reach = 1; reach < 6 && best > reach * CELL; reach++) for (let a = -reach; a <= reach; a++) for (let b = -reach; b <= reach; b++) for (const s of streets.get(key(x + a * CELL, z + b * CELL)) ?? []) {
      const d = Math.hypot(s.x - x, s.z - z);
      if (d < best) { best = d; road = [s.x, s.z]; name = s.name; highway = s.big; }
    }
    const square = Math.hypot(x - court[0], z - court[1]), place: Place = {
      street: name, square, highway, campus: false, area: Math.abs(area(buildings[i].footprint[0] as Point[])),
      historic: square < 1300 && /Belvin|Hopkins|Burleson|Lindsey|Rogers|San Antonio|MLK|Martin Luther|Scott|Blanco|Moore|North Street|Comanche|Fredericksburg|Guadalupe|LBJ|Pat Garrison|Hutchison|Endicott|Travis|Mitchell/i.test(name),
      dunbar: /Martin Luther|MLK|Centre|Comal|Valley|Jackman|Herndon/i.test(name),
    };
    return { road, place, profile: profileOf(name, x, z) };
  };
  const known = buildings.map((_, i) => facts(i)), estates = findEstates(buildings, middles, roadGap, heroes);

  // Neighbours never share window grid, colour and roof all at once. Each house rolls again until it differs.
  const salts = new Uint8Array(buildings.length), done: ([string, string, string] | null)[] = buildings.map(() => null), beside = new Map<number, number[]>();
  middles.forEach(([x, z], i) => { const at = key(x, z), list = beside.get(at); if (list) list.push(i); else beside.set(at, [i]); });
  // Estates come first: their look is settled, and whoever lives beside them has to differ.
  const turn = buildings.map((_, i) => i).sort((p, q) => Number(!estates[p]) - Number(!estates[q]) || p - q);
  for (const i of turn) {
    const b = buildings[i], estate = estates[i];
    if (b.underground || heroes.has(b.id)) continue;
    if (estate && estate.kind !== 'park') { done[i] = likeness(styleFor(b, known[i].place, known[i].profile, 0, estate).style); continue; }
    const [x, z] = middles[i], others: [string, string, string][] = [];
    for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (const j of beside.get(key(x + a * CELL, z + c * CELL)) ?? []) if (done[j] && Math.hypot(middles[j][0] - x, middles[j][1] - z) < 48) others.push(done[j]!);
    let least = Infinity;
    for (let salt = 0; salt < 10 && least > 0; salt++) {
      const look = likeness(styleFor(b, known[i].place, known[i].profile, salt, estate).style), alike = others.map((o) => o.filter((v, k) => v === look[k]).length), cost = alike.reduce((n, a) => n + (a === 3 ? 100 : a === 2 ? 1 : 0), 0);
      if (cost < least) { least = cost; salts[i] = salt; done[i] = look; }
    }
  }

  // The surveyed car parks: the ground paints their stalls itself.
  const lots = parking.map(({ polygon: [ring] }) => ({ ring, x0: Math.min(...ring.map((p) => p[0])), x1: Math.max(...ring.map((p) => p[0])), z0: Math.min(...ring.map((p) => p[1])), z1: Math.max(...ring.map((p) => p[1])) }));
  const painted = (x: number, z: number) => lots.some((l) => x > l.x0 && x < l.x1 && z > l.z0 && z < l.z1 && l.ring.reduce((odd, [ax, az], i) => { const [bx, bz] = l.ring[(i + 1) % l.ring.length]; return az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax ? !odd : odd; }, false));
  /** The building whose wall is nearest to a point, or -1. Small sheds have no say. */
  const nearest = (x: number, z: number, most = 30) => {
    let best = most, whose = -1;
    for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (const j of near.get(key(x + a * CELL, z + c * CELL)) ?? []) {
      if (buildings[j].underground || known[j].place.area < 60) continue;
      const ring = buildings[j].footprint[0];
      for (let q = 0; q < ring.length; q++) { const [ax, az] = ring[q], [bx, bz] = ring[(q + 1) % ring.length], dx = bx - ax, dz = bz - az, t = Math.min(Math.max(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0), 1), d = Math.hypot(ax + dx * t - x, az + dz * t - z); if (d < best) { best = d; whose = j; } }
    }
    return whose;
  };
  // Every parked car belongs to the nearest building. Without the cars' own file the lots are laid out by themselves.
  const cars = new Map<number, ParkedCar[]>(), parked = path('assets/built/vehicles/parked.json');
  if (existsSync(parked)) for (const [, x, z, yaw, , flags] of (JSON.parse(await readFile(parked, 'utf8')) as { cars: [number, number, number, number, number, number][] }).cars) {
    // Upside down, on its side or across the road is not a stall.
    if (flags & 22 || roadGap(x, z) < 2.6) continue;
    const whose = nearest(x, z, 46);
    if (whose >= 0) { const list = cars.get(whose); if (list) list.push({ x, z, yaw, half: 2.4 }); else cars.set(whose, [{ x, z, yaw, half: 2.4 }]); }
  }

  const site = (i: number): Site => ({
    ...known[i], laneGap, painted, nearest, cars: cars.get(i) ?? [], salt: salts[i], estate: estates[i], owner, roadGap,
    ground: (x, z) => field?.heightAt(x, z, 'ground') ?? buildings[i].groundY, surface: (x, z) => field?.surfaceAt(x, z, 'ground') ?? 'grass',
    hasLot: (j) => !heroes.has(buildings[j].id) && known[j].place.area > 38,
    keepClear: (x, z) => (clear.get(key(x, z)) ?? []).some(([a, b, r]) => Math.hypot(a - x, b - z) < r),
    occupied: (px, pz) => (near.get(key(px, pz)) ?? []).some((j) => j !== i && !buildings[j].underground && contains(buildings[j].footprint[0], px, pz)),
  });
  return { buildings, middles, site };
}

/** Every place a mission puts something, by cell. Fences and yard things stay away from them. */
async function missionPoints() {
  const points = new Map<number, [number, number, number][]>(), folder = path('content/missions/');
  const add = (x: number, z: number, r: number) => { for (let a = Math.floor((x - r) / 40); a <= Math.floor((x + r) / 40); a++) for (let b = Math.floor((z - r) / 40); b <= Math.floor((z + r) / 40); b++) { const at = a + b * 4096, list = points.get(at); if (list) list.push([x, z, r]); else points.set(at, [[x, z, r]]); } };
  const seen = new Set<unknown>(), walk = (v: unknown, depth: number): void => {
    if (!v || typeof v !== 'object' || seen.has(v) || depth > 14) return;
    seen.add(v);
    if (Array.isArray(v)) { if (v.length === 3 && v.every((n) => typeof n === 'number') && Math.abs(v[0]) > 5) { add(v[0], v[2], 3.2); return; } for (const x of v) walk(x, depth + 1); return; }
    const o = v as { center?: number[]; radius?: number };
    if (Array.isArray(o.center) && typeof o.radius === 'number' && o.center.length === 3) add(o.center[0], o.center[2], Math.min(o.radius, 14) + 1.5);
    for (const x of Object.values(v)) walk(x, depth + 1);
  };
  for (const name of (await readdir(folder)).filter((n) => /^\d\d-/.test(n))) try { walk(await import(`${folder}${name}/index.ts`), 0); } catch (error) { console.log(`Mission ${name} could not be read, so nothing is kept clear for it: ${(error as Error).message.split('\n')[0]}`); }
  return points;
}

const tileOf = ([x, z]: Point) => `${Math.floor(x / CITY_TILE)}_${Math.floor(z / CITY_TILE)}`;

type Made = { building: CompiledBuilding; look: BuildingLook; meta: Uint8Array };
interface Share {
  heroes: Record<string, string>; sets: NonNullable<CityIndex['sets']>; cuts: GroundCut[]; builds: Record<string, string>;
  entries: [number, CityEntry][]; families: Record<string, number>; panels: number; floating: number; tiles: string[]; bytes: number; notes: string[];
}
interface Job { part: number; parts: number; out: string; tiles: string[] | null }

const CITY = path('assets/built/city/'), LIVE = `${CITY}buildings/`, NEXT = `${CITY}buildings.next/`, OLD = `${CITY}buildings.old/`, LOCK = `${CITY}.buildings-lock`;
const fingerprint = (data: Uint8Array) => createHash('sha1').update(data).digest('hex').slice(0, 16);
const bufferOf = async (file: string) => { const b = await readFile(file); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };

async function heroMap() {
  const heroes = new Map<string, { slug: string; first: boolean }>();
  for (const slug of await heroSlugs()) {
    const info = await json<{ replaces: string[]; example?: boolean }>(`tools/city/heroes/${slug}/hero.json`);
    if (!info.example) info.replaces.forEach((id, i) => heroes.set(id, { slug, first: i === 0 }));
  }
  return heroes;
}

/** Builds and writes the tiles that fall to this worker, dealt out so each gets a like amount of work. */
async function build({ part, parts, out, tiles }: Job): Promise<Share> {
  const { buildings, middles, site } = await loadCity(new Set((await heroMap()).keys())), heroes = await heroMap();
  const members = new Map<string, number[]>(), work = new Map<string, number>();
  buildings.forEach((b, i) => {
    const tile = tileOf(middles[i]);
    if (tiles && !tiles.includes(tile)) return;
    const list = members.get(tile);
    if (list) list.push(i); else members.set(tile, [i]);
    work.set(tile, (work.get(tile) ?? 0) + Math.abs(area(b.footprint[0] as Point[])) * (b.storeys ?? 1) + 60);
  });
  const loads = Array<number>(parts).fill(0), mine: string[] = [];
  for (const [tile, amount] of [...work].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))) {
    const to = loads.indexOf(Math.min(...loads));
    loads[to] += amount;
    if (to === part) mine.push(tile);
  }
  const share: Share = { heroes: {}, sets: {}, cuts: [], builds: {}, entries: [], families: {}, panels: 0, floating: 0, tiles: [], bytes: 0, notes: [] };
  for (const tile of mine) {
    const list: Made[] = [];
    for (const i of members.get(tile)!) {
      const b = buildings[i], hero = heroes.get(b.id), at: Vec3 = [middles[i][0], b.groundY, middles[i][1]];
      if (b.underground || (hero && !hero.first)) { share.entries.push([i, { source: b.id, tile, min: at, max: at, panels: 0, hero: false }]); continue; }
      let made: Made | null = null;
      if (hero) try {
        // Everything about a hero is written together, or not at all. One unfinished model must not stop the city.
        const { building, meshes, info, sets, cuts } = await buildHero(hero.slug, i);
        checkBuilding(building);
        const file = writeMeshes(meshes), print = fingerprint(file);
        await writeFile(`${out}heroes/${hero.slug}.mesh`, file);
        await writeFile(`${out}heroes/${hero.slug}.panels`, new Uint8Array(packTile([building])));
        share.heroes[b.id] = hero.slug; share.builds[hero.slug] = print;
        if (Object.keys(sets).length) share.sets[hero.slug] = sets;
        share.cuts.push(...cuts.map((c) => ({ ...c, hero: hero.slug })));
        made = { building, look: { family: 'hero', seed: i, skins: [], parts: [], texts: [], hero: hero.slug, origin: info.origin, build: print }, meta: new Uint8Array(building.panels.length * 4) };
      } catch (error) { share.notes.push(`Hero ${hero.slug} left out, the ordinary building stands there instead: ${(error as Error).message}`); }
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
    await writeFile(`${out}tiles/${tile}.bin`, data);
  }
  return share;
}

/** What a compile writes itself. Anything else in the folder belongs to someone else and is carried over untouched. */
const OURS = /^(index\.json|tiles\/.*|heroes\/[^/]+\.(mesh|panels)|.*\.new)$/;

/** Every file under a folder, as paths relative to it. */
async function filesIn(folder: string): Promise<string[]> {
  const found = await readdir(folder, { recursive: true, withFileTypes: true }).catch(() => []);
  return found.filter((f) => f.isFile()).map((f) => `${f.parentPath}/${f.name}`.replaceAll('//', '/').slice(folder.length)).sort();
}

/** Stops with a list of what is wrong. Nothing reaches the game unless this passes. */
export async function checkCity(folder: string): Promise<string> {
  const index = JSON.parse(await readFile(`${folder}index.json`, 'utf8')) as CityIndex, wrong: string[] = [], files = new Set(await filesIn(folder)), expected = new Set(['index.json']);
  const members = new Map<string, number[]>(), slugOf = index.heroes ?? {};
  const furnishings = new Map<string,string>();
  const shape = (b:CompiledBuilding) => JSON.stringify(b.panels.flatMap((p,i) => p.furniture || p.furnishing ? [[i,p.furnishing,p.furniture]] : []));
  index.buildings.forEach((b, i) => { if (!b.panels) return; const list = members.get(b.tile); if (list) list.push(i); else members.set(b.tile, [i]); });
  for (const [tile, ids] of members) {
    const name = `tiles/${tile}.bin`;
    expected.add(name);
    if (!files.has(name)) { wrong.push(`${name} is in the index but not in the folder`); continue; }
    try {
      const data = readCityTile(await bufferOf(folder + name)), looks = readLooks(data.extra).looks, at = new Map(data.buildings.map((b, i) => [b.id, i]));
      if (at.size !== ids.length) wrong.push(`${name} holds ${at.size} buildings, the index says ${ids.length}`);
      for (const id of ids) {
        const i = at.get(id), entry = index.buildings[id], slug = slugOf[entry.source];
        if (i === undefined || data.buildings[i].panels.length !== entry.panels) { wrong.push(`${name}: building ${entry.source} does not match the index`); continue; }
        if (slug) furnishings.set(slug,shape(data.buildings[i]));
        if (entry.hero !== Boolean(slug) || looks[i].hero !== slug || (slug && looks[i].build !== index.builds?.[slug])) wrong.push(`${name}: walls of ${slug ?? entry.source} are from another build`);
      }
    } catch (error) { wrong.push(`${name}: ${(error as Error).message}`); }
  }
  for (const [source, slug] of Object.entries(slugOf)) {
    const entry = index.buildings.find((b) => b.source === source);
    expected.add(`heroes/${slug}.mesh`); expected.add(`heroes/${slug}.panels`);
    if (!files.has(`heroes/${slug}.mesh`) || !files.has(`heroes/${slug}.panels`)) { wrong.push(`${slug} has no mesh or panels`); continue; }
    if (fingerprint(await readFile(`${folder}heroes/${slug}.mesh`)) !== index.builds?.[slug]) wrong.push(`the mesh of ${slug} is from another build than its walls`);
    const hero = readCityTile(await bufferOf(`${folder}heroes/${slug}.panels`)).buildings[0];
    if (furnishings.has(slug) && furnishings.get(slug)!==shape(hero)) wrong.push(`the furniture of ${slug} differs between the tile and the panels file`);
    if (hero.panels.length !== entry?.panels) wrong.push(`the panels file of ${slug} is from another build`);
  }
  const strays = [...files].filter((f) => OURS.test(f) && !expected.has(f)), others = [...files].filter((f) => !OURS.test(f));
  for (const f of strays) wrong.push(`${f} is left over`);
  if (wrong.length) throw new Error(`The city is not fit to publish:\n  ${wrong.slice(0, 20).join('\n  ')}${wrong.length > 20 ? `\n  and ${wrong.length - 20} more` : ''}`);
  return `checked ${members.size} tiles and ${Object.keys(slugOf).length} heroes, ${others.length} files from others kept`;
}

/** One compile at a time. A lock whose owner has died does not count. */
async function locked<T>(work: () => Promise<T>): Promise<T> {
  await mkdir(CITY, { recursive: true });
  for (let told = false; ; told = true) {
    try { await writeFile(LOCK, String(process.pid), { flag: 'wx' }); break; } catch {
      const owner = Number(await readFile(LOCK, 'utf8').catch(() => '0'));
      let alive = true;
      try { process.kill(owner, 0); } catch { alive = false; }
      if (!alive && owner) { await rm(LOCK, { force: true }); continue; }
      if (!told) console.log('Waiting for another city compile to finish');
      await new Promise((r) => setTimeout(r, 400));
    }
  }
  try { return await work(); } finally { await rm(LOCK, { force: true }); }
}

/** Keeps grass, bushes and branches out of the new rooms. A machine without the plant files goes on without. */
async function plants(tiles: string[] | null): Promise<void> {
  const folder = fileURLToPath(new URL('../../../assets/built/vegetation/', import.meta.url)), missing = ['instances.bin', 'cover.bin', 'trunks.bin', 'roofs.bin', 'plants.bin', 'plants.json'].filter((file) => !existsSync(folder + file));
  if (missing.length) { console.log(`Plants left as they are: ${missing.join(', ')} not on this machine.`); return; }
  const script = fileURLToPath(new URL('../../models/vegetation/planted.mjs', import.meta.url));
  const code = await new Promise<number | null>((resolve) => { spawn(process.execPath, ['--no-warnings', '--experimental-strip-types', script, ...(tiles ? [`--tiles=${tiles.join(',')}`] : [])], { stdio: ['ignore', 'ignore', 'inherit'] }).once('exit', resolve).once('error', () => resolve(1)); });
  if (code) console.log('The plants could not be checked against the new houses. Run node tools/models/vegetation/planted.mjs by hand.');
}

/**
 * Builds the city in a fresh folder, checks it, and only then puts it in place of the old one. With `slugs`, rebuilds
 * just the tiles those heroes stand in and takes the rest from the city that is there.
 */
export async function publish(slugs?: string[]): Promise<void> {
  await locked(async () => {
    const live = slugs && (JSON.parse(await readFile(`${LIVE}index.json`, 'utf8')) as CityIndex);
    let tiles: string[] | null = null;
    if (live) {
      // Every tile the heroes touch now, and every tile they touched in the last build.
      const heroes = await heroMap(), { buildings, middles } = await loadCity(), wanted = new Set(slugs);
      const ids = new Set([...heroes].filter(([, h]) => wanted.has(h.slug)).map(([id]) => id));
      for (const [source, slug] of Object.entries(live.heroes ?? {})) if (wanted.has(slug)) ids.add(source);
      tiles = [...new Set(buildings.flatMap((b, i) => (ids.has(b.id) ? [tileOf(middles[i])] : [])))];
      if (!tiles.length) return;
    }
    await rm(NEXT, { recursive: true, force: true });
    await mkdir(`${NEXT}tiles`, { recursive: true });
    await mkdir(`${NEXT}heroes`, { recursive: true });
    const parts = tiles && tiles.length < 6 ? 1 : 3;
    const shares = await Promise.all(Array.from({ length: parts }, (_, part) => new Promise<Share>((resolve, reject) => {
      const worker = new Worker(new URL(import.meta.url), { workerData: { part, parts, out: NEXT, tiles } satisfies Job });
      worker.once('message', resolve);
      worker.once('error', reject);
    })));
    const trim = (v: Vec3) => v.map((n) => Math.round(n * 100) / 100) as Vec3, all = <K extends 'heroes' | 'sets' | 'builds'>(key: K) => Object.assign({}, ...shares.map((s) => s[key])) as Share[K];
    const entries = shares.flatMap((s) => s.entries).sort((a, b) => a[0] - b[0]).map(([i, e]) => [i, { ...e, min: trim(e.min), max: trim(e.max) }] as const);
    let index: CityIndex = { version: CITY_VERSION, tileSize: CITY_TILE, heroes: all('heroes'), sets: all('sets'), builds: all('builds'), cuts: shares.flatMap((s) => s.cuts), buildings: entries.map(([, e]) => e) };
    if (live && tiles) {
      const rebuilt = new Set(tiles), buildings = live.buildings.slice();
      for (const [i, e] of entries) buildings[i] = e;
      const gone = new Set(Object.entries(live.heroes ?? {}).filter(([source]) => rebuilt.has(live.buildings.find((b) => b.source === source)?.tile ?? '')).map(([, slug]) => slug)), keep = <T>(from: Record<string, T> | undefined) => Object.fromEntries(Object.entries(from ?? {}).filter(([slug]) => !gone.has(slug)));
      index = { ...index, heroes: { ...Object.fromEntries(Object.entries(live.heroes ?? {}).filter(([, slug]) => !gone.has(slug))), ...index.heroes }, sets: { ...keep(live.sets), ...index.sets }, builds: { ...keep(live.builds), ...index.builds }, cuts: [...(live.cuts ?? []).filter((c) => c.hero && !gone.has(c.hero)), ...(index.cuts ?? [])], buildings };
      // The rest of the city, by hard link: no copying, and the same bytes the running game already has.
      for (const tile of new Set(buildings.filter((b) => b.panels && !rebuilt.has(b.tile)).map((b) => b.tile))) await link(`${LIVE}tiles/${tile}.bin`, `${NEXT}tiles/${tile}.bin`);
      const fresh = new Set(shares.flatMap((s) => Object.keys(s.builds)));
      for (const slug of Object.values(index.heroes!)) if (!fresh.has(slug)) for (const ext of ['mesh', 'panels']) await link(`${LIVE}heroes/${slug}.${ext}`, `${NEXT}heroes/${slug}.${ext}`);
    }
    if (live && slugs) {
      const absent = slugs.filter(slug => !index.builds?.[slug]);
      if (absent.length) throw Error(`Requested heroes failed to compile: ${absent.join(', ')}\n${shares.flatMap(s => s.notes).join('\n')}`);
    }
    await writeFile(`${NEXT}index.json`, JSON.stringify(index));
    // Textures and whatever other people keep here move along, as late as possible so nothing they just wrote is missed.
    for (const file of await filesIn(LIVE)) if (!OURS.test(file)) { await mkdir(dirname(NEXT + file), { recursive: true }); await link(LIVE + file, NEXT + file); }
    const verdict = await checkCity(NEXT);
    await rm(OLD, { recursive: true, force: true });
    const had = await rename(LIVE, OLD).then(() => true, () => false);
    try { await rename(NEXT, LIVE); } catch (error) { if (had) await rename(OLD, LIVE); throw error; }
    // Something may have been written to the old folder while it was being checked. It must not go down with it.
    for (const file of had ? await filesIn(OLD) : []) if (!OURS.test(file) && !existsSync(LIVE + file)) { await mkdir(dirname(LIVE + file), { recursive: true }); await link(OLD + file, LIVE + file); }
    await rm(OLD, { recursive: true, force: true });

    // Nothing may grow in a room, and the houses have just moved. Inside the lock, so that two builds never write plants at once.
    await plants(tiles);
    for (const note of shares.flatMap((s) => s.notes)) console.log(note);
    const sum = (f: (s: Share) => number) => shares.reduce((n, s) => n + f(s), 0), families: Record<string, number> = {};
    for (const s of shares) for (const [k, v] of Object.entries(s.families)) families[k] = (families[k] ?? 0) + v;
    console.log(`${tiles ? `${tiles.length} tiles rebuilt for ${slugs!.join(', ')}` : `${index.buildings.filter((e) => e.panels).length} buildings, ${sum((s) => s.panels)} panels, ${sum((s) => s.tiles.length)} tiles, ${(sum((s) => s.bytes) / 1e6).toFixed(1)} MB, ${sum((s) => s.floating)} loose pieces dropped`}; ${verdict}`);
    if (!tiles) console.log(Object.entries(families).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '));
  });
}

if (!isMainThread && workerData?.parts) parentPort!.postMessage(await build(workerData as Job));
else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--check')) console.log(await checkCity(LIVE));
  else await publish(process.argv.includes('--heroes') ? process.argv[process.argv.indexOf('--heroes') + 1].split(',') : undefined);
}
