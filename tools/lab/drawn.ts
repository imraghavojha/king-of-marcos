// What is drawn but not solid, and what is solid but not drawn, along the ways that somebody really went. Part of `npm run lab -- contact`, no picture and no GPU.
//
// The simulation knows boxes. A trunk, a pole or a porch that only the picture has is no wall for it, and horses run through it. Posts (trees, poles, lamps,
// hydrants) are asked at every step of a game, see posts() and contact.ts. Houses are compared at the end: every triangle that the game would draw of a house beside
// a way, between knee and head over that way, has to lie where World.blocked() says no; and every upright panel there has to have a triangle.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { INDEX_PATH, tilePath } from '../../src/shared/city-load.ts';
import { CITY_ROOT, type CityIndex } from '../../src/shared/city.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import type { World } from '../../src/sim/world.ts';
import { answer, clearCache, type Sent } from '../../src/client/world/buildings/worker.ts';
import { readTrunks } from '../../src/client/world/vegetation/trunks.ts';
import { leansAt } from '../../src/shared/trunks.ts';
import { ROOT } from './level.ts';

const read = (path: string): ArrayBuffer | null => { const file = join(ROOT, 'assets/built', path); if (!existsSync(file)) return null; let b: Buffer = readFileSync(file); if (b[0] === 0x1f && b[1] === 0x8b) b = gunzipSync(b); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };

export interface Post { id: number; what: string; x: number; y: number; z: number; r: number; high: number; /** How far its middle is from there at this height of the world. */ lean?: (y: number) => [number, number] }
/** Radius at the height of a hip, by kind of street furniture, as geometry.ts of the terrain draws it. */
const STREET: Record<number, [string, number, number]> = { 0: ['mast of a traffic light', 0.12, 7.8], 1: ['power pole', 0.142, 8.6], 2: ['street lamp', 0.09, 8], 3: ['hydrant', 0.13, 0.8], 5: ['lamp post', 0.07, 4.8], 6: ['parking meter', 0.05, 1.4] };
/** Everything thin and upright that stands in the open and that the simulation does not know. */
export class Posts {
  private readonly cells = new Map<number, Post[]>();
  count = 0; known = 0;
  /** The rules may know the trees and posts themselves (shared/trunks.ts). What lies is gone, and so is what the mission took away. */
  private readonly trees: World['trees'];
  constructor(w: World) {
    this.trees = w.trees; w.trees = undefined;
    const add = (p: Post) => {
      // Somebody may have given it a box since.
      if (w.blocked(p.x, p.y + 0.45, p.z, 0.02, 0.6, true)) { this.known++; return; }
      const k = this.key(p.x, p.z), l = this.cells.get(k); if (l) l.push(p); else this.cells.set(k, [p]); this.count++;
    };
    let trees = 0;
    const trunks = read('vegetation/trunks.bin'), props = read('city/ground/props.bin');
    if (trunks) { const t = readTrunks(trunks); trees = t.count; for (let i = 0; i < t.count; i++) { const [x, y, z, r, high] = t.data.subarray(i * 6, i * 6 + 5); if (r > 0.05) add({ id: i, what: 'tree trunk', x, y, z, r, high, lean: (h) => leansAt(t, i, h) }); } }
    if (props) { const d = new Float32Array(props); for (let i = 0; i < d.length; i += 8) { const s = STREET[d[i + 5]]; if (s) add({ id: trees + i / 8, what: s[0], x: d[i], y: d[i + 1], z: d[i + 2], r: s[1], high: s[2] }); if (d[i + 5] === 4) add({ id: trees + i / 8, what: 'sign post', x: d[i], y: d[i + 1], z: d[i + 2], r: 0.06, high: 3.9 }); } }
    w.trees = this.trees;
  }
  private key(x: number, z: number) { return Math.floor(x / 4) + 65536 * Math.floor(z / 4); }
  /** The post whose surface is nearest to this point, and how deep the point is in it: negative outside. */
  at(x: number, y: number, z: number): { post: Post; deep: number } | null {
    let best: { post: Post; deep: number } | null = null;
    for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) for (const p of this.cells.get(this.key(x + i * 4, z + k * 4)) ?? []) { if (y > p.y + p.high || y < p.y - 1.5 || (this.trees && !this.trees.there(p.id))) continue; const [u, v] = p.lean?.(y) ?? [0, 0], deep = p.r - Math.hypot(p.x + u - x, p.z + v - z); if (!best || deep > best.deep) best = { post: p, deep }; }
    return best;
  }
}

export interface Apart { kind: 'drawn, not solid' | 'solid, not drawn'; building: number; hero: string; what: string; /** Places of a quarter of a metre. */ size: number; at: Vec3; /** Who went there. */ who: string }
/** `ways`: cells of a metre, "x,y,z", as contact.ts keeps them. */
export function houses(w: World, ways: { men: ReadonlySet<string>; horses: ReadonlySet<string>; cars: ReadonlySet<string> }, enough = 240_000): { list: Apart[]; houses: number; skipped: number } {
  const index = JSON.parse(new TextDecoder().decode(read(INDEX_PATH)!)) as CityIndex & { buildings: { tile: string; hero?: boolean; source: string; panels: number }[] }, out = new Map<string, Apart & { spots: Set<string> }>(), began = Date.now();
  const cells = new Map<string, { y: number[]; who: Set<string> }>();
  for (const [who, list] of Object.entries(ways)) for (const c of list) { const [x, y, z] = c.split(',').map(Number), k = `${x},${z}`, o = cells.get(k) ?? { y: [], who: new Set() }; if (!o.y.some((v) => Math.abs(v - y) < 1.5)) o.y.push(y); o.who.add(who); cells.set(k, o); }
  // Which houses stand there, and round which places their rooms are wanted.
  const near = new Map<number, Vec3[]>();
  for (const [k, { y }] of cells) { const [x, z] = k.split(',').map(Number); for (const i of w.around(x, z, 1)) { const b = w.boxes[i]; if (b.owner !== i || Math.hypot(b.panel.center[0] - x, b.panel.center[2] - z) > Math.hypot(b.panel.half[0], b.panel.half[2]) + 1.2) continue; const l = near.get(b.b) ?? []; if (!l.some((p) => Math.hypot(p[0] - x, p[2] - z) < 12 && Math.abs(p[1] - y[0]) < 3)) l.push([x, y[0], z]); near.set(b.b, l); } }
  const note = (kind: Apart['kind'], building: number, what: string, at: Vec3, who: Iterable<string>) => { const key = `${kind} ${building} ${what}`, spot = at.map((v) => Math.round(v * 4)).join(), o = out.get(key); if (o) { o.spots.add(spot); return; } out.set(key, { kind, building, hero: index.heroes?.[index.buildings[building].source] ?? '', what, size: 0, at: at.map((v) => +v.toFixed(2)) as Vec3, who: [...who].join(' '), spots: new Set([spot]) }); };
  // What a mission built itself is in no file of the town, and its things draw it.
  let done = 0, skipped = 0;
  for (const [id, places] of [...near].filter(([id]) => index.buildings[id]).sort((a, b) => index.buildings[a[0]].tile.localeCompare(index.buildings[b[0]].tile))) {
    if (Date.now() - began > enough) { skipped++; continue; }
    const entry = index.buildings[id], slug = entry.hero ? index.heroes?.[entry.source] : undefined, mesh = slug ? read(`${CITY_ROOT}/heroes/${slug}.mesh`) : null, tile = read(tilePath(entry.tile));
    if (!tile || (slug && !mesh)) { skipped++; continue; }
    const made = answer({ kind: 'near', tile: entry.tile, data: tile, heroes: slug && mesh ? [[slug, mesh]] : [], id, around: places.slice(0, 40).map((at) => ({ at, radius: 14 })), broken: [] });
    clearCache();
    if (!made) { skipped++; continue; }
    done++;
    const base = w.panelBase(id), count = entry.panels, shown = new Uint8Array(count), panel = (i: number) => (base === undefined ? undefined : w.boxes[base + i]?.panel);
    for (const m of [made.solid, made.glass, made.inside] as (Sent | null)[]) {
      if (!m) continue;
      for (let p = 0; p < m.ranges.length / 2 && p < count; p++) {
        const first = m.ranges[p * 2], n = m.ranges[p * 2 + 1];
        if (!n) continue;
        shown[p] = 1;
        // Broken or not there in this mission: the game does not draw it either.
        if (base !== undefined && !w.active(base + p)) continue;
        for (let i = first; i < first + n; i += 3) {
          const [a, b, c] = [0, 1, 2].map((k) => { const v = m.index[i + k] * 3; return [m.position[v] + made.origin[0], m.position[v + 1] + made.origin[1], m.position[v + 2] + made.origin[2]]; }), long = Math.max(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2])), steps = Math.min(40, Math.max(1, Math.ceil(long / 0.25)));
          for (let u = 0; u <= steps; u++) for (let v = 0; v <= steps - u; v++) {
            const s = u / steps, t = v / steps, x = a[0] + (b[0] - a[0]) * s + (c[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * s + (c[2] - a[2]) * t, cell = cells.get(`${Math.round(x)},${Math.round(z)}`);
            if (!cell) continue;
            const y = a[1] + (b[1] - a[1]) * s + (c[1] - a[1]) * t, floor = cell.y.find((f) => y > f + 0.1 && y < f + 2.1);
            if (floor === undefined) continue;
            const ground = w.groundHeight(x, z, floor + 0.6), up = y - ground;
            if (up < 0.55 || up > 1.6 || w.blocked(x, ground + 0.16, z, 0.14, 1.45, true)) continue;
            note('drawn, not solid', id, `${panel(p)?.kind ?? '?'} (${panel(p)?.build ?? '?'})`, [x, y, z], cell.who);
          }
        }
      }
    }
    if (base !== undefined) for (let p = 0; p < count; p++) {
      const q = panel(p);
      if (!q || shown[p] || !w.active(base + p) || q.kind === 'floor' || q.kind === 'roof' || q.kind === 'stair' || Math.min(q.half[0], q.half[1]) < 0.15) continue;
      const [x, y, z] = q.center, cell = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([i, k]) => cells.get(`${Math.round(x) + i},${Math.round(z) + k}`)).find((c) => c?.y.some((f) => y + q.half[1] > f + 0.5 && y - q.half[1] < f + 1.7));
      if (cell) note('solid, not drawn', id, `${q.furnishing ? 'furniture' : q.kind} (${q.build}) ${(q.half[0] * 2).toFixed(1)} x ${(q.half[1] * 2).toFixed(1)} m`, [x, y, z], cell.who);
    }
  }
  return { list: [...out.values()].map(({ spots, ...o }) => ({ ...o, size: spots.size })).filter((o) => o.kind === 'solid, not drawn' || o.size >= 4).sort((a, b) => b.size - a.size).slice(0, 200), houses: done, skipped };
}
