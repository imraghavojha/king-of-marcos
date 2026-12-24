import type { Panel } from '../../../src/shared/city.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { PARTS, type PartKind } from '../../../src/client/world/buildings/look.ts';
import type { Ink } from './porch.ts';
import type { Family } from './style.ts';
import type { Trade } from './trades.ts';

// Roofs as one sees them from the hill and from the next roof. What is large enough to hide behind is a solid panel that
// stands on its piece of roof and falls with it; everything flat is a part, and thick enough not to flicker from far away.

export interface RoofSink {
  readonly panels: Panel[];
  readonly parts: readonly (readonly (number | string)[])[];
  ink(layer: string, color: string, dirt?: number): number;
  part(kind: PartKind, panel: number, at: Vec3, size: Vec3, skin: Ink, text?: string): void;
  /** A solid box of this size on a level piece of roof, `x` and `z` metres from its middle. */
  stand(roof: number, x: number, z: number, half: Vec3, skin: Ink): number;
}

const FLATS = new Set<Family>(['garden', 'midrise', 'motel', 'duplex']), HOMES = new Set<Family>(['bungalow', 'victorian', 'ranch', 'suburban', 'duplex', 'trailer', 'garden', 'motel']);
const SHINGLED = new Set(['trussShingle']);

/**
 * The storm of the week before came in from the north-west and left over South LBJ. Under its path one roof in seven has
 * a sheet on it, elsewhere one in forty: an old leak.
 */
export const storm = (x: number, z: number): number => 0.025 + 0.125 * Math.exp(-(((x * 0.891 - z * 0.454 + 50) / 230) ** 2));

export function dressRoof(k: RoofSink, roofs: readonly number[], family: Family, trade: Trade, where: readonly [number, number], r: () => number): void {
  if (['canopy', 'deck', 'crane'].includes(family)) return;
  const chance = (p: number) => r() < p, between = (a: number, b: number) => a + r() * (b - a), pick = <T>(list: readonly T[]): T => list[Math.floor(r() * list.length)];
  const steel = k.ink('steel', '#a3a59f', 0.6), dark = k.ink('paint', '#2c2d2d', 0.6), tar = k.ink('membrane', '#35322f', 0.7), blue = k.ink('canvas', '#2f62a0', 0.35), sheet: Ink = chance(0.72) ? blue : k.ink('canvas', pick(['#6d6a58', '#9aa0a2', '#7a5a3c']), 0.5), lumber = k.ink('lumber', '#b39a70', 0.5);
  /** A box lying on a piece of roof: middle x and z, width, depth, height, and how deep it is sunk in. */
  const lay = (id: number, x0: number, z0: number, w0: number, d0: number, h: number, skin: Ink, up = -0.01) => {
    // It never reaches over the edge of its piece: that would hang in the air when the next one falls.
    const [hx, , hz] = k.panels[id].half, w = Math.min(w0, hx * 2), d = Math.min(d0, hz * 2), x = Math.min(Math.max(x0, w / 2 - hx), hx - w / 2), z = Math.min(Math.max(z0, d / 2 - hz), hz - d / 2), end = z + d / 2;
    k.part('band', id, [x, k.panels[id].half[1] + up + h / 2, Math.abs(end) < 0.012 ? 0.02 : end], [w, h, d], skin);
  };

  // Units that the plan has put on the flat parts become solid, with a duct into the roof and a gas line across it.
  const flat = roofs.filter((id) => { const p = k.panels[id]; return p.pitch === 0 && !p.outline && p.half[0] > 1.2 && p.half[2] > 1.2; }), busy = new Set(k.parts.filter((p) => ['pipe', 'turbine'].includes(PARTS[p[0] as number])).map((p) => p[1] as number));
  const units = k.parts.map((p, i) => [p, i] as const).filter(([p]) => PARTS[p[0] as number] === 'rooftopUnit' && roofs.includes(p[1] as number));
  for (const [p] of units) {
    const id = p[1] as number, [a, b, d] = [p[5], p[6], p[7]] as number[], body = k.stand(id, 0, 0, [a / 2 - 0.02, b / 2 - 0.02, d / 2 - 0.02], steel), { half } = k.panels[id];
    busy.add(id);
    // The drawing moves over to the solid box, which has its foot 2 cm lower.
    Object.assign(p as unknown as number[], { 1: body, 2: 0, 3: -b / 2 + 0.02, 4: 0 });
    if (chance(0.6)) { const long = Math.min(half[2] - d / 2 - 0.1, 1.6); if (long > 0.5) { lay(id, 0, d / 2 + long / 2, 0.55, long, 0.42, steel, 0.12); lay(id, 0, d / 2 + long, 0.7, 0.6, 0.3, steel); } }
    if (chance(0.7)) lay(id, -a / 2 - 0.25, 0, 0.05, half[2] * 2, 0.06, k.ink('paint', '#b3963c', 0.6), 0.05);
  }

  // Nobody has moved in yet, so nothing has been mended.
  if (family === 'site') return;
  if (flat.length) {
    const area = flat.reduce((s, id) => s + 4 * k.panels[id].half[0] * k.panels[id].half[2], 0), free = flat.filter((id) => !busy.has(id)), shop = !FLATS.has(family), hall = family === 'bigBox' || family === 'warehouse';
    const next = (): number | undefined => (free.length ? free.splice(Math.floor(r() * free.length), 1)[0] : undefined);
    /** So many for this much roof; the rest of the division is luck. */
    const times = (every: number, most = 30) => { const n = area / every; return Math.min(Math.floor(n) + (chance(n % 1) ? 1 : 0), most); };
    const each = (n: number, make: (id: number, w: number, d: number) => void) => { for (let i = 0; i < n; i++) { const id = next(); if (id === undefined) return; make(id, k.panels[id].half[0], k.panels[id].half[2]); } };
    if (trade === 'diner' || trade === 'bar' || family === 'fastFood') each(1, (id, _w, d) => {
      // What the kitchen breathes out has been running down the roof for years.
      lay(id, 0, -d * 0.35, 1.5, d * 1.1, 0.03, tar); const fan = k.stand(id, 0, 0.3, [0.36, 0.42, 0.36], steel);
      k.part('band', fan, [0, 0.44, 0], [1.05, 0.16, 1.05], steel); k.part('band', fan, [0, 0.56, 0], [0.5, 0.12, 0.5], dark);
    });
    if (area > 140 && shop) each(1, (id) => { lay(id, 0, 0, 1, 0.84, 0.4, steel); lay(id, 0, 0, 1.12, 0.96, 0.06, dark, 0.38); });
    if (!shop) each(times(120, 14), (id, w) => {
      // One cooler for every flat below, on two sleepers.
      const n = Math.min(Math.floor((w * 2 - 0.4) / 0.95), 4), row = k.stand(id, 0, 0, [n * 0.475 - 0.05, 0.4, 0.38], steel);
      for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.95; k.part('band', row, [x, 0.41, 0], [0.62, 0.04, 0.62], dark); if (i) k.part('band', row, [x - 0.475, 0, 0], [0.12, 0.82, 0.8], dark); for (let j = 0; j < 4; j++) k.part('band', row, [x, -0.22 + j * 0.15, 0], [0.74, 0.05, 0.79], dark); }
      for (const z of [-0.3, 0.3]) lay(id, 0, z, n * 0.95 + 0.2, 0.12, 0.09, lumber);
    });
    if (hall) each(times(95), (id) => { lay(id, 0, 0, 1.36, 1.36, 0.2, steel); lay(id, 0, 0, 1.2, 1.2, 0.27, k.ink('plaster', '#d9dcd6', 0.5)); });
    if (!shop || chance(0.25)) each(Math.min(1 + Math.floor(area / 160), 5), (id, _w, d) => { for (let i = 0, n = 1 + Math.floor(r() * 3); i < n; i++) { const x = (i - (n - 1) / 2) * 0.85, z = between(-d, d) * 0.4; k.part('dish', id, [x, k.panels[id].half[1], z], [between(0.5, 0.75), 0, 0], 'frame'); lay(id, x, z, 0.42, 0.42, 0.07, k.ink('concreteWorn', '#a49d90', 0.7)); } });
    if (shop && chance(0.2)) each(1, (id) => { lay(id, 0, 0, 0.06, 0.06, 3.1, steel); for (const [y, l] of [[2.3, 1.3], [2.6, 1], [2.9, 0.7]] as const) lay(id, 0, 0, l, 0.03, 0.03, steel, y); lay(id, 0, 0, 0.5, 0.5, 0.08, lumber); });
    if (chance(storm(...where) * 1.4)) each(1, (id, w, d) => {
      lay(id, 0, 0, w * 1.8, d * 1.7, 0.045, sheet); lay(id, w * 0.1, 0, 0.14, d * 1.6, 0.09, sheet);
      for (const x of [-0.75, 0, 0.75]) for (const z of [-0.72, 0.72]) lay(id, x * w, z * d, 0.4, 0.2, 0.22, k.ink('block', '#a9a498', 0.6));
    });
    // Patches of tar, one over the other, and long lines where the sheets were joined again.
    each(times(shop ? 75 : 110, 40), (id, w, d) => {
      const x = between(-0.3, 0.3) * w, z = between(-0.3, 0.3) * d;
      lay(id, x, z, between(0.5, 1.2) * w, between(0.4, 1) * d, 0.035, tar); if (chance(0.5)) lay(id, x + between(-0.4, 0.4), z + between(-0.4, 0.4), between(0.4, 0.8) * w, between(0.3, 0.7) * d, 0.045, k.ink('membrane', '#4a4641', 0.6));
      if (chance(0.12)) lay(id, x + w * 0.4, z, 0.32, 0.32, 0.36, dark);
    });
    each(times(60, 40), (id, w, d) => { if (chance(0.5)) lay(id, between(-0.8, 0.8) * w, 0, 0.16, d * 2, 0.03, tar); else lay(id, 0, between(-0.8, 0.8) * d, w * 2, 0.16, 0.03, tar); });
  }

  const slopes = roofs.filter((id) => { const p = k.panels[id]; return p.pitch !== 0 && !p.outline && p.half[0] > 0.7 && p.half[2] > 0.6; });
  if (!slopes.length || family === 'shed') return;
  const home = HOMES.has(family);
  const taken = new Set(k.parts.filter((p) => ['pipe', 'turbine', 'chimney', 'dish'].includes(PARTS[p[0] as number])).map((p) => p[1] as number)), bare = slopes.filter((id) => !taken.has(id)), shingled = SHINGLED.has(k.panels[slopes[0]].build);
  if (!bare.length) return;
  const beside = (id: number) => { const p = k.panels[id], c = Math.cos(p.yaw), s = Math.sin(p.yaw); return bare.flatMap((q) => { const o = k.panels[q], dx = o.center[0] - p.center[0], dz = o.center[2] - p.center[2], x = dx * c - dz * s, z = dx * s + dz * c; return q !== id && Math.abs(o.yaw - p.yaw) < 0.01 && Math.abs(o.pitch - p.pitch) < 0.01 && Math.abs(z) < 0.1 && Math.abs(o.center[1] - p.center[1]) < 0.1 && Math.abs(Math.abs(x) - p.half[0] - o.half[0]) < 0.12 ? [{ q, side: Math.sign(x) }] : []; })[0]; };
  // A sheet over the hole, held down with laths until somebody finds a roofer.
  if (chance(storm(...where))) {
    const id = pick(bare), p = k.panels[id], more = beside(id), d = p.half[2] * between(1.5, 1.94);
    const cover = (q: number, from: number, to: number) => { lay(q, (from + to) / 2, 0, to - from, d, 0.045, sheet); for (const z of [-0.42, 0, 0.42]) lay(q, (from + to) / 2, z * d, to - from - 0.1, 0.09, 0.085, lumber); };
    if (more) { const w = k.panels[more.q].half[0]; cover(id, more.side > 0 ? -p.half[0] * 0.55 : -p.half[0], more.side > 0 ? p.half[0] : p.half[0] * 0.55); cover(more.q, more.side > 0 ? -w : -w * 0.3, more.side > 0 ? w * 0.3 : w); taken.add(more.q); } else cover(id, -p.half[0] * 0.9, p.half[0] * 0.9);
    taken.add(id);
  }
  const rest = () => { const list = bare.filter((id) => !taken.has(id)); if (!list.length) return undefined; const id = pick(list); taken.add(id); return id; };
  // Mended with whatever was left over: another batch of shingles, or a sheet of tin.
  if (chance(home ? 0.22 : 0.45)) for (let i = 0, n = 1 + Math.floor(r() * 2); i < n; i++) { const id = rest(); if (id === undefined) break; const { half } = k.panels[id]; lay(id, between(-0.25, 0.25) * half[0], between(-0.2, 0.2) * half[2], half[0] * between(0.7, 1.3), half[2] * between(0.6, 1.2), 0.03, shingled ? k.ink('shingle', pick(['#4b4744', '#7a6f63', '#5e5a58']), 0.4) : k.ink(chance(0.5) ? 'rust' : 'corrugated', pick(['#8a5a40', '#9b9d97']), 0.7)); }
  // The attic has to breathe: flat metal boxes in a row under the ridge, on the side away from the street.
  if (home && shingled && family !== 'garden' && chance(0.55)) { const id = rest(); if (id !== undefined) { const mate = beside(id); for (const q of mate ? [id, mate.q] : [id]) { const { half } = k.panels[q]; lay(q, 0, half[2] * 0.45, 0.42, 0.42, 0.13, dark); taken.add(q); } } }
  // Halls and shops under a gable have fans in a line instead, one for every few frames.
  if (!home && !family.startsWith('campus') && family !== 'church') { const top = Math.max(...bare.map((id) => k.panels[id].center[1])), line = bare.filter((id) => !taken.has(id) && k.panels[id].center[1] > top - 0.3).filter((_, i) => i % 3 === 0).slice(0, 14); for (const id of line) { const { half } = k.panels[id]; lay(id, 0, half[2] * 0.4, 0.62, 0.62, 0.3, steel); lay(id, 0, half[2] * 0.4, 0.86, 0.86, 0.08, steel, 0.28); taken.add(id); } }
  if (family === 'garden' || family === 'motel') for (let i = 0, n = Math.floor(r() * 5); i < n; i++) { const id = rest(); if (id !== undefined) k.part('dish', id, [0, 0.1, between(-0.5, 0.5)], [between(0.5, 0.7), 0, 0], 'frame'); }
  // Wet straw and a fan: the cooler of people who do not pay for another one. It wants a roof that is nearly level.
  if (['trailer', 'bungalow', 'ranch'].includes(family) && chance(family === 'trailer' ? 0.26 : 0.07)) {
    const level = bare.filter((id) => !taken.has(id) && Math.abs(k.panels[id].pitch) < 0.36), id = level.length ? pick(level) : undefined;
    if (id !== undefined) { const z = k.panels[id].half[2] * 0.4, skin = k.ink('steel', '#b9b8ad', 0.75); lay(id, 0, z, 1.1, 1, 0.12, lumber); lay(id, 0, z, 0.9, 0.86, 0.95, skin, 0.08); for (let j = 0; j < 5; j++) lay(id, 0, z, 0.7, 0.9, 0.05, dark, 0.28 + j * 0.13); lay(id, 0, z, 0.98, 0.94, 0.07, skin, 1.02); }
  }
}
