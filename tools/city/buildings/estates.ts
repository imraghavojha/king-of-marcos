import { dealLooks } from './builders.ts';
import type { Point } from './footprint.ts';
import type { Source } from './style.ts';

// Flats, student cottages and trailer parks come in groups that one builder put up together. The survey does not name
// them, but it shows them: the same use, the same roofs, a car park's width between them and no street in between.

export interface Estate {
  /** Survey id of its lowest-numbered building, so it never depends on load order. */
  id: string;
  kind: 'flats' | 'cottages' | 'park';
  size: number;
  middle: Point;
  /** Middle of the roof colours, as the aircraft saw them. */
  roof: string;
  /** Row in ESTATE_LOOKS. */
  look: number;
}

const FLATS = new Set(['apartment', 'terrace']);
const rgb = (color: string) => { const n = parseInt(color.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
const unlike = (a: string, b: string) => { const p = rgb(a), q = rgb(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };

/** Shortest line between two outlines. */
function gap(a: Point[], b: Point[]): { d: number; from: Point; to: Point } {
  let best = { d: Infinity, from: a[0], to: b[0] };
  const look = (ring: Point[], points: Point[]) => {
    for (const p of points) ring.forEach((s, i) => {
      const e = ring[(i + 1) % ring.length], dx = e[0] - s[0], dz = e[1] - s[1], t = Math.min(Math.max(((p[0] - s[0]) * dx + (p[1] - s[1]) * dz) / (dx * dx + dz * dz || 1), 0), 1);
      const q: Point = [s[0] + dx * t, s[1] + dz * t], d = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (d < best.d) best = { d, from: p, to: q };
    });
  };
  look(b, a); look(a, b);
  return best;
}

/** One entry for each building, null for the ones that stand alone. `roadGap` keeps a group on its own side of the street. */
export function findEstates(buildings: readonly Source[], middles: readonly Point[], roadGap: (x: number, z: number) => number, skip: ReadonlySet<string>): (Estate | null)[] {
  const kindOf = (b: Source): Estate['kind'] | null => (b.underground || skip.has(b.id) ? null : b.use === 'mobile_home' ? 'park' : !FLATS.has(b.use) || (b.storeys ?? 1) > 3 ? null : (b.storeys ?? 1) === 1 ? 'cottages' : 'flats');
  const kinds = buildings.map(kindOf), up = buildings.map((_, i) => i), find = (i: number): number => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  const CELL = 90, cells = new Map<number, number[]>(), key = (x: number, z: number) => Math.floor(x / CELL) + Math.floor(z / CELL) * 4096;
  middles.forEach(([x, z], i) => { if (!kinds[i]) return; const at = key(x, z), list = cells.get(at); if (list) list.push(i); else cells.set(at, [i]); });
  middles.forEach(([x, z], i) => {
    if (!kinds[i]) return;
    for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (const j of cells.get(key(x + a * CELL, z + c * CELL)) ?? []) {
      if (j <= i || find(i) === find(j)) continue;
      // An office or laundry of one storey belongs to the flats round it, a trailer never does.
      if ((kinds[i] === 'park') !== (kinds[j] === 'park') || (kinds[i] !== 'park' && unlike(buildings[i].roofColor, buildings[j].roofColor) > 62)) continue;
      const { d, from, to } = gap(buildings[i].footprint[0] as Point[], buildings[j].footprint[0] as Point[]);
      if (d > (kinds[i] === 'park' ? 16 : 24)) continue;
      if ([0.25, 0.5, 0.75].some((t) => roadGap(from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t) < 0)) continue;
      const [p, q] = [find(i), find(j)]; up[Math.max(p, q)] = Math.min(p, q);
    }
  });
  const groups = new Map<number, number[]>();
  kinds.forEach((k, i) => { if (!k) return; const at = find(i), list = groups.get(at); if (list) list.push(i); else groups.set(at, [i]); });
  const out: (Estate | null)[] = buildings.map(() => null), all: Estate[] = [];
  for (const ids of groups.values()) {
    if (ids.length < 3) continue;
    const mid = (f: (i: number) => number) => ids.map(f).sort((a, b) => a - b)[ids.length >> 1], channel = (k: number) => mid((i) => rgb(buildings[i].roofColor)[k]).toString(16).padStart(2, '0');
    const kind = kinds[ids[0]] === 'park' ? 'park' : ids.filter((i) => kinds[i] === 'flats').length * 2 >= ids.length ? 'flats' : 'cottages';
    const estate: Estate = { id: buildings[ids[0]].id, kind, size: ids.length, middle: [ids.reduce((n, i) => n + middles[i][0], 0) / ids.length, ids.reduce((n, i) => n + middles[i][1], 0) / ids.length], roof: `#${channel(0)}${channel(1)}${channel(2)}`, look: 0 };
    all.push(estate);
    for (const i of ids) out[i] = estate;
  }
  dealLooks(all);
  return out;
}
