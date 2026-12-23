import { loadCityTile } from '../../../shared/city-load.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { buildFar, buildMeshes, contextOf, type Context, type Near } from './facade.ts';
import { readLooks } from './look.ts';
import { LETTER_LAYER, signRows } from './parts.ts';
import { merge, type MeshData } from './mesh.ts';
import { readMeshes } from './mesh-file.ts';

// Meshes tiles away from the main thread. Tiles stay parsed for a while, because neighbours ask for them again.

export type Ask =
  | { kind: 'far'; tiles: [name: string, data: ArrayBuffer][]; heroes: [string, ArrayBuffer][]; origin: Vec3 }
  | { kind: 'mid'; tile: string; data: ArrayBuffer | null; heroes: [string, ArrayBuffer][]; origin: Vec3 }
  | { kind: 'near'; tile: string; data: ArrayBuffer | null; heroes: [string, ArrayBuffer][]; id: number; around: Near | null; broken: number[] };
/** `slots` gives building and level for every vertex. `signs` lists the first vertex of each sign and its words. */
export interface Sent extends MeshData { slots: Uint16Array; signs: [number, string][] }
export type Reply = { ask: number; origin: Vec3; solid: Sent; glass: Sent; inside: Sent | null } | { ask: number; missing: true } | { ask: number; error: string };

const tiles = new Map<string, Map<number, Context>>();
const heroes = new Map<string, Record<string, MeshData>>();
const KEEP = 48;

function open(name: string, data: ArrayBuffer | null): Map<number, Context> | null {
  let found = tiles.get(name);
  if (found) tiles.delete(name);
  else if (data) {
    const tile = loadCityTile(data), { looks, panels } = readLooks(tile.extra);
    found = new Map();
    let at = 0;
    for (const [i, b] of tile.buildings.entries()) { const next = at + b.panels.length * 4; found.set(b.id, contextOf(b, looks[i], panels.slice(at, next))); at = next; }
  } else return null;
  tiles.set(name, found);
  if (tiles.size > KEEP) tiles.delete(tiles.keys().next().value!);
  return found;
}

const empty = (): MeshData => ({ position: new Float32Array(), normal: new Int8Array(), uv: new Uint16Array(), tint: new Uint8Array(), info: new Uint8Array(), index: new Uint32Array(), ranges: new Uint32Array() });

function join(list: { id: number; mesh: MeshData; origin: Vec3 }[], origin: Vec3, level: number): Sent {
  const { data, starts } = merge(list.map((l) => l.mesh), list.map((l) => [l.origin[0] - origin[0], l.origin[1] - origin[1], l.origin[2] - origin[2]] as Vec3));
  const slots = new Uint16Array((data.position.length / 3) * 2);
  list.forEach((l, i) => { const end = i + 1 < starts.length ? starts[i + 1].vertex : slots.length / 2; for (let v = starts[i].vertex; v < end; v++) { slots[v * 2] = l.id; slots[v * 2 + 1] = level; } });
  const signs: [number, string][] = [];
  for (let v = 0; v < slots.length / 2; v += 4) if (data.tint[v * 4 + 3] === LETTER_LAYER) signs.push([v, signRows[data.info[v * 4 + 3]]]);
  return { ...data, ranges: list.length === 1 ? list[0].mesh.ranges : data.ranges, slots, signs };
}

function answer(ask: Ask): Omit<Extract<Reply, { solid: Sent }>, 'ask'> | null {
  for (const [slug, data] of ask.heroes) if (!heroes.has(slug)) heroes.set(slug, readMeshes(data));
  const hero = (c: Context, name: string) => { const m = heroes.get(c.look.hero!)?.[name]; return { mesh: m ?? empty(), origin: c.heroOrigin }; };
  if (ask.kind === 'near') {
    const c = open(ask.tile, ask.data)?.get(ask.id);
    if (!c) return null;
    const standing = new Uint8Array(c.building.panels.length).fill(1);
    for (const p of ask.broken) standing[p] = 0;
    const made = c.look.hero ? null : buildMeshes(c, 0, ask.around, ask.broken.length ? standing : undefined);
    const pick = (name: 'solid' | 'glass' | 'inside') => {
      const part = made ? { mesh: made[name], origin: c.origin } : hero(c, name === 'solid' ? 'near' : name);
      const sent = join([{ id: ask.id, ...part }], part.origin, 0);
      if (!made) for (const p of ask.broken) sent.index.fill(0, sent.ranges[p * 2], sent.ranges[p * 2] + sent.ranges[p * 2 + 1]);
      return sent;
    };
    return { origin: made ? c.origin : c.heroOrigin, solid: pick('solid'), glass: pick('glass'), inside: ask.around ? pick('inside') : null };
  }
  const contexts: Context[] = [];
  if (ask.kind === 'mid') { const t = open(ask.tile, ask.data); if (!t) return null; contexts.push(...t.values()); } else for (const [name, data] of ask.tiles) contexts.push(...open(name, data)!.values());
  const level = ask.kind === 'mid' ? 1 : 2;
  const parts = contexts.map((c) => {
    if (c.look.hero) return { id: c.building.id, solid: hero(c, level === 1 ? 'mid' : 'far'), glass: hero(c, 'glass') };
    const m = level === 1 ? buildMeshes(c, 1, null) : buildFar(c);
    return { id: c.building.id, solid: { mesh: m.solid, origin: c.origin }, glass: { mesh: m.glass, origin: c.origin } };
  });
  return { origin: ask.origin, solid: join(parts.map((p) => ({ id: p.id, ...p.solid })), ask.origin, level), glass: join(parts.map((p) => ({ id: p.id, ...p.glass })), ask.origin, level), inside: null };
}

self.onmessage = ({ data: { ask, body } }: MessageEvent<{ ask: number; body: Ask }>) => {
  try {
    const made = answer(body);
    if (!made) { postMessage({ ask, missing: true } satisfies Reply); return; }
    const move = [made.solid, made.glass, made.inside].flatMap((m) => (m ? [m.position, m.normal, m.uv, m.tint, m.info, m.index, m.slots].map((a) => a.buffer) : []));
    // Hero meshes are kept for next time, so only freshly merged arrays may move.
    postMessage({ ask, ...made } satisfies Reply, { transfer: [...new Set(move)] as ArrayBuffer[] });
  } catch (error) { postMessage({ ask, error: String((error as Error).stack ?? error) } satisfies Reply); }
};
