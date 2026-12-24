import type { Point } from './footprint.ts';
import { flight, type Kit, type Wall } from './porch.ts';

// Garden flats: which walls look into the court, the galleries along them, the stairs up, and the row of condensers at the back.

export const GALLERY = 1.5;

/**
 * The walls the front doors are on: the side that looks at the lawn in the middle of the estate, or at the street if there
 * is no estate. Long houses are often broken into bays, so a side is every wall that faces one way, taken together.
 */
export function courtWalls(walls: readonly Wall[], to: Point | null, street: Point): Set<Wall> {
  const sides = new Map<number, { walls: Wall[]; score: number }>();
  for (const w of walls) {
    if (w.length < 2.6) continue;
    const n: Point = [(w.b[1] - w.a[1]) / w.length, -(w.b[0] - w.a[0]) / w.length], mid: Point = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2], key = Math.round(Math.atan2(n[1], n[0]) / (Math.PI / 4) + 8) % 8;
    let d: Point = street;
    if (to) { const dx = to[0] - mid[0], dz = to[1] - mid[1], l = Math.hypot(dx, dz); d = l > 9 ? [dx / l, dz / l] : [-street[0], -street[1]]; }
    const side = sides.get(key) ?? { walls: [], score: 0 };
    // Facing away counts a little against a side and never rules a long one out: a slab house has its doors on a long side.
    side.walls.push(w); side.score += (0.45 + n[0] * d[0] + n[1] * d[1]) * w.length; sides.set(key, side);
  }
  const order = [...sides.values()].sort((p, q) => q.score - p.score), out = new Set<Wall>();
  // A second side of the same court, where the house turns a corner.
  for (const [i, side] of order.slice(0, 2).entries()) if (!i || side.walls.some((w) => w.length > 14 && side.score > order[0].score * 0.7)) for (const w of side.walls.sort((p, q) => q.length - p.length)) out.add(w);
  return out;
}

/** An open gallery along one storey of a court wall, with a steel stair down to the lawn at one end or both. */
export function gallery(k: Kit, w: Wall, widths: readonly number[], n: number): void {
  const { floorY, tall, style, r } = k, y = floorY + n * tall, deep = GALLERY, rail = style.rail ? k.ink('steel', style.rail[1], 0.45) : 'frame', run = tall * 1.12;
  const every = widths[0], stairs = new Set<number>();
  if (n === 1 && w.length > run + 3) { stairs.add(r() < 0.5 ? 0 : widths.length - 1); if (w.length > 34) { stairs.add(0); stairs.add(widths.length - 1); } }
  // Slabs and rails were cast and welded two bays at a time.
  const pieces = Math.max(1, Math.round(w.length / Math.min(every * 2, 7.4))), long = w.length / pieces;
  for (let i = 0; i < pieces; i++) k.add({ kind: 'floor', build: 'slab', center: k.place(w, (i + 0.5) * long, y - 0.09, -deep / 2 + 0.12), half: [long / 2, 0.09, deep / 2 + 0.12], yaw: w.yaw, storey: n }, { out: 'base', in: 'trim' });
  const railed: [number, number][] = [];
  const fence = (from: number, to: number) => { const last = railed[railed.length - 1]; if (last && Math.abs(last[1] - from) < 0.02 && to - last[0] < 7.6) last[1] = to; else railed.push([from, to]); };
  widths.forEach((_, i) => {
    const up = i === 0 ? -1 : 1, x0 = i * every, x1 = x0 + every;
    k.add({ kind: 'column', build: 'steelColumn', center: k.place(w, i * every + 0.08, (floorY + (n - 1) * tall + y - 0.18) / 2, -deep + 0.1), half: [0.05, (tall - 0.18) / 2, 0.05], yaw: w.yaw, storey: n - 1 }, { out: rail, in: rail });
    if (i === widths.length - 1) k.add({ kind: 'column', build: 'steelColumn', center: k.place(w, w.length - 0.08, (floorY + (n - 1) * tall + y - 0.18) / 2, -deep + 0.1), half: [0.05, (tall - 0.18) / 2, 0.05], yaw: w.yaw, storey: n - 1 }, { out: rail, in: rail });
    // The stair leaves from the bay at the end and runs back along the house, clear of the gallery.
    const at = i === 0 ? 0.62 : w.length - 0.62, foot = at - up * (0.6 + run), way = stairs.has(i) && [0, 0.5, 1].every((t) => k.clear(k.place(w, at + (foot - up * 0.6 - at) * t, 0, -deep - 0.55)));
    if (!way) { fence(x0, x1); return; }
    const base = floorY, dir = { u: ((w.b[0] - w.a[0]) / w.length) * up, v: ((w.b[1] - w.a[1]) / w.length) * up };
    if (every > 1.8) fence(i === 0 ? 1.24 : x0, i === 0 ? x1 : w.length - 1.24);
    k.add({ kind: 'floor', build: 'steelDeck', center: k.place(w, at, y - 0.07, -deep - 0.5), half: [0.62, 0.07, 0.52], yaw: w.yaw, storey: n }, { out: 'base', in: rail });
    k.add({ kind: 'rail', build: 'railing', center: k.place(w, at, y + 0.5, -deep - 0.98), half: [0.62, 0.5, 0.025], yaw: w.yaw, storey: n }, { out: rail, in: rail });
    for (const e of [-0.55, 0.55]) { const low = k.slabY; k.add({ kind: 'column', build: 'steelColumn', center: k.place(w, at + e, (low + y - 0.14) / 2, -deep - 0.95), half: [0.045, (y - 0.14 - low) / 2, 0.045], yaw: w.yaw, storey: 0 }, { out: rail, in: rail }); }
    k.add({ kind: 'stair', build: 'steelDeck', center: k.place(w, at - up * (0.6 + run / 2), (base + y) / 2 - 0.1, -deep - 0.52), half: [0.45, 0.06, Math.hypot(run, tall) / 2], yaw: Math.atan2(-dir.u, -dir.v), pitch: Math.atan2(tall, run), storey: 0 }, { out: rail, in: rail });
    const pad = k.place(w, foot - up * 0.5, 0, -deep - 0.52), earth = k.earth(pad);
    if (floorY - earth > 0.36) { const m = Math.min(Math.ceil((floorY - earth) / 0.34), 5); for (let s = 0; s < m; s++) { const p = k.place(w, foot - up * (0.3 + s * 0.34), 0, -deep - 0.52), h = floorY - ((s + 0.5) * (floorY - earth)) / m; k.add({ kind: 'floor', build: 'slab', center: [p[0], (h + k.slabY) / 2, p[2]], half: [0.2, Math.max((h - k.slabY) / 2, 0.1), 0.5], yaw: w.yaw, storey: 0 }, { out: 'base', in: 'base' }); } }
  });
  for (const [a, b] of railed) k.add({ kind: 'rail', build: 'railing', center: k.place(w, (a + b) / 2, y + 0.53, -deep + 0.06), half: [(b - a) / 2, 0.53, 0.025], yaw: w.yaw, storey: n }, { out: rail, in: rail });
}

/** A path along the court wall in front of the ground-floor doors, and steps off it where the lawn lies lower. */
export function apron(k: Kit, w: Wall, doors: readonly number[]): void {
  if (!doors.length) return;
  const deep = GALLERY, n = Math.max(1, Math.round(w.length / 7)), top = k.floorY - 0.03;
  for (let i = 0; i < n; i++) k.add({ kind: 'floor', build: 'slab', center: k.place(w, ((i + 0.5) * w.length) / n, (top + k.slabY) / 2, -deep / 2), half: [w.length / n / 2, (top - k.slabY) / 2, deep / 2], yaw: w.yaw, storey: 0 }, { out: 'base', in: 'base' });
  // One flight for every couple of doors: nobody walks round the building to get home.
  for (let i = 0; i < doors.length; i += 3) flight(k, w, doors[i], deep, 1.6, top);
}
