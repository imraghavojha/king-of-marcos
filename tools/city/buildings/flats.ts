import type { Point } from './footprint.ts';
import { flight, type Kit, type Wall } from './porch.ts';

// Garden flats: which walls look into the court, the galleries along them, the stairs up, and the row of condensers at the back.

export const GALLERY = 1.5;

/** The walls the front doors are on: the long ones that face the lawn in the middle of the estate, or the street if there is no estate. */
export function courtWalls(walls: readonly Wall[], origin: Point, to: Point | null, street: Point): Set<Wall> {
  const score = (w: Wall) => {
    const n: Point = [(w.b[1] - w.a[1]) / w.length, -(w.b[0] - w.a[0]) / w.length], mid: Point = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2];
    let d: Point = street;
    if (to) { const dx = to[0] - origin[0] - mid[0], dz = to[1] - origin[1] - mid[1], l = Math.hypot(dx, dz); d = l > 5 ? [dx / l, dz / l] : [-street[0], -street[1]]; }
    return (n[0] * d[0] + n[1] * d[1]) * Math.min(w.length, 24);
  };
  const long = walls.filter((w) => !w.party && w.length > 6.5).map((w) => ({ w, s: score(w) })).sort((p, q) => q.s - p.s || q.w.length - p.w.length), out = new Set<Wall>();
  let sum = 0;
  for (const { w, s } of long) { if (out.size && (s < long[0].s * 0.55 || s < 2.5 || sum + w.length > 70)) continue; out.add(w); sum += w.length; }
  return out;
}

/** An open gallery along one storey of a court wall, with a steel stair down to the lawn at one end or both. */
export function gallery(k: Kit, w: Wall, widths: readonly number[], n: number): void {
  const { floorY, tall, style, r } = k, y = floorY + n * tall, deep = GALLERY, rail = style.rail ? k.ink('steel', style.rail[1], 0.45) : 'frame', run = tall * 1.12;
  const every = widths[0], stairs = new Set<number>();
  if (n === 1 && w.length > run + 3) { stairs.add(r() < 0.5 ? 0 : widths.length - 1); if (w.length > 34) { stairs.add(0); stairs.add(widths.length - 1); } }
  widths.forEach((bay, i) => {
    const x = (i + 0.5) * every, up = i === 0 ? -1 : 1;
    k.add({ kind: 'floor', build: 'slab', center: k.place(w, x, y - 0.09, -deep / 2 + 0.12), half: [bay / 2, 0.09, deep / 2 + 0.12], yaw: w.yaw, storey: n }, { out: 'base', in: 'trim' });
    k.add({ kind: 'column', build: 'steelColumn', center: k.place(w, i * every + 0.08, (floorY + (n - 1) * tall + y - 0.18) / 2, -deep + 0.1), half: [0.05, (tall - 0.18) / 2, 0.05], yaw: w.yaw, storey: n - 1 }, { out: rail, in: rail });
    if (i === widths.length - 1) k.add({ kind: 'column', build: 'steelColumn', center: k.place(w, w.length - 0.08, (floorY + (n - 1) * tall + y - 0.18) / 2, -deep + 0.1), half: [0.05, (tall - 0.18) / 2, 0.05], yaw: w.yaw, storey: n - 1 }, { out: rail, in: rail });
    // The stair leaves from the bay at the end and runs back along the house, clear of the gallery.
    const at = i === 0 ? 0.62 : w.length - 0.62, foot = at - up * (0.6 + run), way = stairs.has(i) && [0, 0.5, 1].every((t) => k.clear(k.place(w, at + (foot - up * 0.6 - at) * t, 0, -deep - 0.55)));
    if (!way) { k.add({ kind: 'rail', build: 'railing', center: k.place(w, x, y + 0.53, -deep + 0.06), half: [bay / 2, 0.53, 0.025], yaw: w.yaw, storey: n }, { out: rail, in: rail }); return; }
    const rest = bay - 1.24, base = floorY, dir = { u: ((w.b[0] - w.a[0]) / w.length) * up, v: ((w.b[1] - w.a[1]) / w.length) * up };
    if (rest > 0.5) k.add({ kind: 'rail', build: 'railing', center: k.place(w, i === 0 ? 1.24 + rest / 2 : w.length - 1.24 - rest / 2, y + 0.53, -deep + 0.06), half: [rest / 2, 0.53, 0.025], yaw: w.yaw, storey: n }, { out: rail, in: rail });
    k.add({ kind: 'floor', build: 'steelDeck', center: k.place(w, at, y - 0.07, -deep - 0.5), half: [0.62, 0.07, 0.52], yaw: w.yaw, storey: n }, { out: 'base', in: rail });
    k.add({ kind: 'rail', build: 'railing', center: k.place(w, at, y + 0.5, -deep - 0.98), half: [0.62, 0.5, 0.025], yaw: w.yaw, storey: n }, { out: rail, in: rail });
    for (const e of [-0.55, 0.55]) { const low = k.slabY; k.add({ kind: 'column', build: 'steelColumn', center: k.place(w, at + e, (low + y - 0.14) / 2, -deep - 0.95), half: [0.045, (y - 0.14 - low) / 2, 0.045], yaw: w.yaw, storey: 0 }, { out: rail, in: rail }); }
    k.add({ kind: 'stair', build: 'steelDeck', center: k.place(w, at - up * (0.6 + run / 2), (base + y) / 2 - 0.1, -deep - 0.52), half: [0.45, 0.06, Math.hypot(run, tall) / 2], yaw: Math.atan2(-dir.u, -dir.v), pitch: Math.atan2(tall, run), storey: 0 }, { out: rail, in: rail });
    const pad = k.place(w, foot - up * 0.5, 0, -deep - 0.52), earth = k.earth(pad);
    if (floorY - earth > 0.36) { const m = Math.min(Math.ceil((floorY - earth) / 0.34), 5); for (let s = 0; s < m; s++) { const p = k.place(w, foot - up * (0.3 + s * 0.34), 0, -deep - 0.52), h = floorY - ((s + 0.5) * (floorY - earth)) / m; k.add({ kind: 'floor', build: 'slab', center: [p[0], (h + k.slabY) / 2, p[2]], half: [0.2, Math.max((h - k.slabY) / 2, 0.1), 0.5], yaw: w.yaw, storey: 0 }, { out: 'base', in: 'base' }); } }
  });
}

/** A path along the court wall in front of the ground-floor doors, and steps off it where the lawn lies lower. */
export function apron(k: Kit, w: Wall, doors: readonly number[]): void {
  if (!doors.length) return;
  const deep = GALLERY, n = Math.max(1, Math.round(w.length / 7)), top = k.floorY - 0.03;
  for (let i = 0; i < n; i++) k.add({ kind: 'floor', build: 'slab', center: k.place(w, ((i + 0.5) * w.length) / n, (top + k.slabY) / 2, -deep / 2), half: [w.length / n / 2, (top - k.slabY) / 2, deep / 2], yaw: w.yaw, storey: 0 }, { out: 'base', in: 'base' });
  // One flight for every couple of doors: nobody walks round the building to get home.
  for (let i = 0; i < doors.length; i += 3) flight(k, w, doors[i], deep, 1.6, top);
}
