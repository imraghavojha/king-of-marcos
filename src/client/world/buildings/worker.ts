import { moveInterior } from './room-moves.ts';
import { fitBackline } from './backline.ts';
import { seatBallroom } from './ballroom.ts';
import { hangCostumes } from './costumes.ts';
import { deepenCases } from './aquarium.ts';
import { trimPart } from './part-index.ts';
import { fitFlights } from './flight.ts';
import { lowerBack } from './supper-chair.ts';
import { chairPanel } from '../../../shared/supper-chair.ts';
import { loadCityTile } from '../../../shared/city-load.ts';
import { releaseBytes } from '../../core/bytes.ts';
import type { TierName, Vec3 } from '../../../shared/types.ts';
import { buildDress, buildFar, buildMeshes, contextOf, type Context, type Near } from './facade.ts';
import { cutPanel, type Chunk, type PanelSpec } from './chunks.ts';
import type { Dress } from './occupation.ts';
import { readLooks } from './look.ts';
import { LETTER_LAYER, signRows } from './parts.ts';
import { layerOf, merge, PAINTED, UV_SCALE, WALL_HEIGHT, type MeshData } from './mesh.ts';
import { fracture, masonry, type Fracture } from './fracture.ts';
import { expected } from './strike.ts';
import { layGallery } from './alkek.ts';
import { clearLanding, finishDividers, landingSlabs, lineUpFinishes } from './kellam.ts';
import { readMeshes } from './mesh-file.ts';

// Meshes tiles away from the main thread. Tiles stay parsed for a while, because neighbours ask for them again.

export type Ask =
  | { kind: 'far'; tiles: [name: string, data: ArrayBuffer][]; heroes: [string, ArrayBuffer][]; origin: Vec3 }
  | { kind: 'mid'; tile: string; data: ArrayBuffer | null; heroes: [string, ArrayBuffer][]; origin: Vec3; gone: [number, number[]][]; army: [number, Dress][] }
  | { kind: 'near'; tile: string; data: ArrayBuffer | null; heroes: [string, ArrayBuffer][]; id: number; around: Near | null; low?: boolean; broken: number[]; army?: Dress; precut?: TierName; cutsOnly?: boolean }
  | { kind: 'panels'; tile: string; data: ArrayBuffer | null; id: number; panels: number[]; breachSeed?: number }
  /** Only what the army leaves on the houses of a tile. */
  | { kind: 'dress'; tile: string; data: ArrayBuffer | null; army: [number, Dress][] };
/** `slots` gives building and level for every vertex. `signs` lists the first vertex of each sign and its words. */
export interface Sent extends MeshData { slots: Uint16Array; signs: [number, string][]; /** Per building of a tile: where each of its panels lies in the index. */ parts?: Map<number, Uint32Array> }
export type Reply = { ask: number; cuts: Fracture[] } | { ask: number; dress: Sent; /** Panels that make room for it, by building. */ away: [number, number[]][] } | { ask: number; origin: Vec3; solid: Sent; glass: Sent; inside: Sent | null; cuts?: Fracture[] } | { ask: number; specs: PanelSpec[]; chunks?: Chunk[] } | { ask: number; missing: true } | { ask: number; error: string };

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

/** A hero's middle level: the large pieces of each standing panel. Vertices nobody uses are dropped. */
function coarse(from: { mesh: MeshData; origin: Vec3 }, gone: number[] = []): { mesh: MeshData; origin: Vec3 } {
  const { mesh } = from, lost = new Set(gone), index: number[] = [], map = new Map<number, number>(), ranges = new Uint32Array(mesh.ranges.length);
  for (let p = 0; p < mesh.ranges.length / 2; p++) if (!lost.has(p)) { const first = index.length; const at = mesh.ranges[p * 2], n = mesh.coarse?.[p] ?? mesh.ranges[p * 2 + 1]; for (let i = at; i < at + n; i++) { const v = mesh.index[i]; let to = map.get(v); if (to === undefined) map.set(v, (to = map.size)); index.push(to); } ranges[p * 2] = first; ranges[p * 2 + 1] = index.length - first; }
  const pick = <T extends Float32Array | Int8Array | Uint16Array | Uint8Array>(a: T, n: number): T => { const b = new (a.constructor as new (n: number) => T)(map.size * n); for (const [v, to] of map) for (let k = 0; k < n; k++) b[to * n + k] = a[v * n + k]; return b; };
  return { origin: from.origin, mesh: { position: pick(mesh.position, 3), normal: pick(mesh.normal, 4), uv: pick(mesh.uv, 2), tint: pick(mesh.tint, 4), info: pick(mesh.info, 4), index: Uint32Array.from(index), ranges } };
}

const paint = layerOf('paint'), board = layerOf('drywall'), seam = layerOf('seamMetal');

/** Run on the outgoing copy, before holes are cut. Both packed and generated rooms have panel ranges.
 * The seed is unused on solid walls. Keep the original UVs for the paint, normal map and broken pieces. */
function wallHeights(m: MeshData, c: Context, origin: Vec3, interior: boolean): void {
  const campus = interior && (c.look.hero === 'old-main' || c.look.hero === 'quad-derrick' || c.look.hero === 'quad-evans');
  const { info, index, ranges, position, tint } = m;
  // Slab edges and trim may share the wall material. Keep them above the reach of scuffs.
  for (let a = 3; a < tint.length; a += 4) if (tint[a] === PAINTED[0] || tint[a] === PAINTED[1]) info[a] = 255;
  for (let i = 0; i < c.building.panels.length; i++) {
    const p = c.building.panels[i];
    if ((p.kind !== 'wall' && p.kind !== 'partition') || p.half[1] < 1 || p.half[1] * 2 > WALL_HEIGHT || p.pitch) continue;
    const bottom = p.center[1] - p.half[1] - origin[1];
    // The plain paint also covers door frames, banners and lettering. Only change the large faces on the plane of the wall.
    const sheet = p.build === 'drywall' && p.kind === 'partition';
    const riser = c.look.hero === 'strahan' && p.build === 'metalSheet' && p.half[0] > 3 && Math.abs(p.half[1] - 1.955) < 0.01;
    const nx = sheet || riser ? Math.sin(p.yaw) : 0, nz = sheet || riser ? Math.cos(p.yaw) : 0;
    const start = ranges[i * 2], end = start + ranges[i * 2 + 1];
    if (sheet || riser) for (let j = start; j < end; j += 3) {
      let onFace = true;
      for (let k = j; k < j + 3; k++) {
        const v = index[k], a = v * 4 + 3;
        if (m.normal[a - 2] || Math.abs(m.normal[a - 3] * nz - m.normal[a - 1] * nx) > 1) { onFace = false; break; }
        const side = (position[v * 3] + origin[0] - p.center[0]) * nx + (position[v * 3 + 2] + origin[2] - p.center[2]) * nz;
        if (Math.abs(Math.abs(side) - p.half[2]) > 0.005) { onFace = false; break; }
      }
      if (!onFace) continue;
      for (let k = j; k < j + 3; k++) {
        const v = index[k], a = v * 4 + 3;
        if (tint[a] !== paint || info[a - 1]) continue;
        tint[a] = sheet ? board : seam;
        if (riser) {
          // The back of the closed bleachers folds where the ten treads meet. Four ribs per 1.6 m repeat.
          m.uv[2 * v + 1] = m.uv[2 * v];
          m.uv[2 * v] = Math.round(UV_SCALE * (0.2 + 4 * (position[3 * v + 1] - bottom) / (2 * p.half[1])));
        }
      }
    }
    for (let j = start; j < end; j++) {
      const v = index[j], a = v * 4 + 3;
      // Room sides of the brick shells use the same cream paint as the boards. Keep the glossy
      // dark casings and luminous fixtures, and never alter the exterior batch.
      if (campus && p.kind === 'wall' && p.build === 'brick' && tint[a] === paint && !info[a - 1] &&
        tint[a - 3] >= 205 && tint[a - 2] >= 195 && tint[a - 1] >= 175 && !m.normal[a - 2]) tint[a] = board;
      if (PAINTED.includes(tint[a])) info[a] = Math.max(0, Math.min(255, Math.round((position[v * 3 + 1] - bottom) * 255 / WALL_HEIGHT)));
    }
  }
}

function join(list: { id: number; mesh: MeshData; origin: Vec3 }[], origin: Vec3, level: number): Sent {
  const { data, starts } = merge(list.map((l) => l.mesh), list.map((l) => [l.origin[0] - origin[0], l.origin[1] - origin[1], l.origin[2] - origin[2]] as Vec3));
  const slots = new Uint16Array((data.position.length / 3) * 2);
  list.forEach((l, i) => { const end = i + 1 < starts.length ? starts[i + 1].vertex : slots.length / 2; for (let v = starts[i].vertex; v < end; v++) { slots[v * 2] = l.id; slots[v * 2 + 1] = level; } });
  const signs: [number, string][] = [];
  for (let v = 0; v < slots.length / 2; v += 4) if (data.tint[v * 4 + 3] === LETTER_LAYER) signs.push([v, signRows[data.info[v * 4 + 3]]]);
  // The middle level is one mesh per tile. A break has to find its panel in there without waiting for a new mesh.
  const parts = level === 1 ? new Map(list.map((l, i) => [l.id, l.mesh.ranges.map((v, k) => (k % 2 ? v : v + starts[i].index))])) : undefined;
  return { ...data, ranges: list.length === 1 ? list[0].mesh.ranges : data.ranges, slots, signs, parts };
}

function specs(ask: Extract<Ask, { kind: 'panels' }>): PanelSpec[] | null {
  const c = open(ask.tile, ask.data)?.get(ask.id);
  if (!c) return null;
  const side = (i: number) => { const l = c.skins[i]; return { layer: l?.layer ?? 10, tint: l?.tint ?? [0.4, 0.36, 0.3] as const }; };
  const slabs = c.building.panels.filter((p) => p.kind === 'floor' && p.storey === 0).map((p) => ({ x: p.center[0], z: p.center[2], cos: Math.cos(p.yaw), sin: Math.sin(p.yaw), w: p.half[0], d: p.half[2], top: p.center[1] + p.half[1] }));
  return ask.panels.map((i) => { const p = c.building.panels[i]; return { hero: c.look.hero, build: p.build, kind: p.kind, center: p.center, half: p.half, yaw: p.yaw, pitch: p.pitch, mass: p.mass, outline: p.outline, opening: p.opening, outer: side(c.meta[i * 4]), inner: side(c.meta[i * 4 + 1]), slabs }; });
}

export function clearCache() { tiles.clear(); heroes.clear(); }

/** For the lean renderer, whose houses are ready-made. Nothing if the tile is not known here yet. */
export function dressed(ask: Extract<Ask, { kind: 'dress' }>): Omit<Extract<Reply, { dress: Sent }>, 'ask'> | null {
  const t = open(ask.tile, ask.data); if (!t) return null; const list: { id: number; mesh: MeshData; origin: Vec3 }[] = [], away: [number, number[]][] = [];
  for (const [id, army] of ask.army) { const c = t.get(id); if (!c || c.look.hero) continue; const made = buildDress(c, army); if (made.away.length) away.push([id, made.away]); if (made.solid.index.length) list.push({ id, mesh: made.solid, origin: c.origin }); }
  return { dress: join(list, [0, 0, 0], 1), away };
}

export function answer(ask: Exclude<Ask, { kind: 'panels' | 'dress' }>): Omit<Extract<Reply, { solid: Sent }>, 'ask'> | null {
  // The skyline visits every landmark. Decode interiors only when the player approaches.
  for (const [slug, data] of ask.heroes) {
    const cached = heroes.get(slug), previousInside = cached?.inside;
    const inside = ask.kind === 'near' && ask.around, low = ask.kind === 'near' && ask.low;
    if (!cached || (ask.kind !== 'far' && !cached.near)) heroes.set(slug, readMeshes(data, ask.kind === 'far' ? true : inside ? false : 'exterior', low));
    else if (inside && !cached.inside) Object.assign(cached, readMeshes(data, 'interior', low));
    const interior = inside && heroes.get(slug)?.inside;
    if (interior && interior !== previousInside) {
      if (slug === 'theatre-center') hangCostumes(interior);
      if (slug === 'lbj-center') seatBallroom(interior);
      if (slug === 'alkek') layGallery(interior);
      if (slug === 'square-ne') fitBackline(interior);
    }
    if (slug === 'strip-tapo' && inside) {
      const m = heroes.get(slug)?.inside;
      if (m) lowerBack(m.position, m.index, m.ranges[chairPanel * 2], m.ranges[chairPanel * 2 + 1]);
    }
    if (slug === 'jc-kellam' && inside) {
      const m = heroes.get(slug)?.inside;
      if (m && m !== previousInside) { lineUpFinishes(m); finishDividers(m); }
      if (m) for (const panel of landingSlabs) clearLanding(m.position, m.index, m.ranges[panel * 2], m.ranges[panel * 2 + 1], panel);
    }
  }
  const hero = (c: Context, name: string) => { const m = heroes.get(c.look.hero!)?.[name]; return { mesh: m ?? empty(), origin: c.heroOrigin }; };
  if (ask.kind === 'near') {
    const c = open(ask.tile, ask.data)?.get(ask.id);
    if (!c) return null;
    const standing = new Uint8Array(c.building.panels.length).fill(1);
    for (const p of ask.broken) standing[p] = 0;
    const made = c.look.hero ? null : buildMeshes(c, 0, ask.around, ask.broken.length ? standing : undefined, ask.army);
    const pick = (name: 'solid' | 'glass' | 'inside') => {
      const part = made ? { mesh: made[name], origin: c.origin } : hero(c, name === 'solid' ? 'near' : name);
      const sent = join([{ id: ask.id, ...part }], part.origin, 0);
      if (name === 'solid' && c.look.hero === 'arba') fitFlights(sent, c.building.panels, part.origin);
      if (name === 'inside' && !made) moveInterior(ask.id, c.look.build, sent, part.origin);
      if (name === 'inside' && c.look.hero === 'lake-hall') deepenCases(sent, c.building.panels, part.origin);
      if (name !== 'glass') wallHeights(sent, c, part.origin, name === 'inside');
      if (!made && ask.broken.length) {
        // Both the standing landmark and each section it lends to a falling
        // floor arrive with holes. Keep the cached panel offsets for rewind.
        sent.ranges = sent.ranges.slice();
        for (const p of ask.broken) sent.index.fill(0, sent.ranges[p * 2], sent.ranges[p * 2] + sent.ranges[p * 2 + 1]);
        trimPart(sent);
      }
      return sent;
    };
    const solid = pick('solid'), origin = made ? c.origin : c.heroOrigin, cuts: Fracture[] = [];
    const nearStrike = c.look.hero && expected(c.look.hero);
    if (ask.precut && nearStrike) {
      for (const [i,p] of c.building.panels.entries()) if (masonry(p) && nearStrike(p) && standing[i]) {
        const cut = fracture(solid,origin,p,i,ask.precut);
        if (cut) cuts.push(cut);
      }
    }
    return { origin, solid, glass: pick('glass'), inside: ask.around ? pick('inside') : null, cuts };
  }
  const contexts: Context[] = [];
  if (ask.kind === 'mid') { const t = open(ask.tile, ask.data); if (!t) return null; contexts.push(...t.values()); } else for (const [name, data] of ask.tiles) contexts.push(...open(name, data)!.values());
  const level = ask.kind === 'mid' ? 1 : 2, gone = new Map(ask.kind === 'mid' ? ask.gone : []), army = new Map(ask.kind === 'mid' ? ask.army : []);
  const parts = contexts.map((c) => {
    if (c.look.hero) return { id: c.building.id, solid: level === 1 ? coarse(hero(c, 'near'), gone.get(c.building.id)) : hero(c, 'far'), glass: coarse(hero(c, 'glass'), gone.get(c.building.id)) };
    const lost = gone.get(c.building.id), standing = lost && new Uint8Array(c.building.panels.length).fill(1);
    for (const p of lost ?? []) standing![p] = 0;
    const m = level === 1 ? buildMeshes(c, 1, null, standing, army.get(c.building.id)) : buildFar(c);
    return { id: c.building.id, solid: { mesh: m.solid, origin: c.origin }, glass: { mesh: m.glass, origin: c.origin } };
  });
  return { origin: ask.origin, solid: join(parts.map((p) => ({ id: p.id, ...p.solid })), ask.origin, level), glass: join(parts.map((p) => ({ id: p.id, ...p.glass })), ask.origin, level), inside: null };
}

if (typeof self !== 'undefined') self.onmessage = ({ data: { ask, body } }: MessageEvent<{ ask: number; body: Ask }>) => {
  try {
    if (body.kind === 'panels') {
      const found = specs(body);
      // The crane tears through the roll door, furniture and partitions in one
      // step. Cut these here, keeping the large sheets and leaving grit to dust.
      const chunks = body.breachSeed !== undefined && found?.length === 1
        ? cutPanel(found[0], body.breachSeed, 0.5).filter(c => c.shape !== 'crumb' && Math.max(c.w, c.h, c.d) >= 0.14)
        : undefined;
      postMessage((found ? { ask, specs: found, chunks: chunks?.length ? chunks : undefined } : { ask, missing: true }) satisfies Reply);
      return;
    }
    if (body.kind === 'dress') { const made = dressed(body); if (!made) { postMessage({ ask, missing: true } satisfies Reply); return; } const { dress: d } = made; postMessage({ ask, ...made } satisfies Reply, { transfer: [d.position, d.normal, d.uv, d.tint, d.info, d.index, d.slots].map((a) => a.buffer) as ArrayBuffer[] }); return; }
    const made = answer(body);
    // Message buffers are transferred, and the decoded arrays own their bytes.
    for (const [, bytes] of body.heroes) releaseBytes(bytes);
    if (!made) { postMessage({ ask, missing: true } satisfies Reply); return; }
    if (body.kind === 'near' && body.cutsOnly) {
      const cuts = made.cuts ?? [];
      const buffers = cuts.flatMap(m => [m.position, m.normal, m.uv, m.tint, m.info, m.index].map(a => a.buffer));
      postMessage({ ask, cuts } satisfies Reply, { transfer: buffers as ArrayBuffer[] });
      return;
    }
    const move = [made.solid, made.glass, made.inside].flatMap((m) => (m ? [m.position, m.normal, m.uv, m.tint, m.info, m.index, m.slots].map((a) => a.buffer) : []));
    for (const m of made.cuts ?? []) for (const a of [m.position,m.normal,m.uv,m.tint,m.info,m.index]) move.push(a.buffer);
    // Hero meshes are kept for next time, so only freshly merged arrays may move.
    postMessage({ ask, ...made } satisfies Reply, { transfer: [...new Set(move)] as ArrayBuffer[] });
  } catch (error) { postMessage({ ask, error: String((error as Error).stack ?? error) } satisfies Reply); }
};
