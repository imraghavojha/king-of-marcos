import type { Panel } from '../../../src/shared/city.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { PanelFlag, skinOf, type PartKind } from '../../../src/client/world/buildings/look.ts';
import type { Ink } from './porch.ts';

// What closes the space under a house that stands high on a slope: field stone, boards, laths, vents, and the little door
// behind which the mower lives. All of it hangs on panels that are there anyway, so it costs none.

interface Hand {
  panels: Panel[]; meta: number[];
  part(kind: PartKind, panel: number, at: Vec3, size: Vec3, skin?: Ink, text?: string): void;
  ink(layer: string, color: string, dirt?: number): number;
}
/** One bare face in the space of its panel: from `x0` to `x1`, from `top` down to `low`, outside at `z`. */
interface Face { panel: number; x0: number; x1: number; top: number; low: number; z: number; porch: boolean }

/** A base lower than this is an ordinary step up and stays as it is. */
const HIGH = 0.85;

/** Dresses every bare base of a house. `earth` is the height of the ground. Returns how much base shows at most. */
export function dressBase(k: Hand, masonry: boolean, earth: (x: number, z: number) => number, r: () => number): number {
  const base = skinOf('base'), slabs = k.panels.flatMap((p, i) => (p.kind === 'floor' && p.storey === 0 && k.meta[i * 4] === base && p.half[2] > 0.45 && p.half[0] > 0.7 && !p.outline ? [i] : []));
  const point = (p: Panel, x: number, z: number): [number, number] => { const c = Math.cos(p.yaw), s = Math.sin(p.yaw); return [p.center[0] + x * c + z * s, p.center[2] - x * s + z * c]; };
  const covered = (x: number, z: number) => slabs.some((i) => { const p = k.panels[i], c = Math.cos(p.yaw), s = Math.sin(p.yaw), dx = x - p.center[0], dz = z - p.center[2]; return Math.abs(dx * c - dz * s) < p.half[0] && Math.abs(dx * s + dz * c) < p.half[2]; });
  const faces: Face[] = [];
  k.panels.forEach((p, i) => {
    const slab = slabs.includes(i);
    if (!slab && (p.kind !== 'wall' || p.storey || p.outline || k.meta[i * 4 + 3] & (PanelFlag.party | PanelFlag.indoors))) return;
    const z = -p.half[2], w = p.half[0], top = slab ? p.half[1] - 0.1 : -p.half[1] - 0.01, ends = [-w, 0, w].map((x) => earth(...point(p, x, z - 0.15)) - p.center[1]), low = Math.min(...ends) - 0.12;
    if (w < 0.35 || top - Math.min(...ends) < HIGH || covered(...point(p, 0, z - 0.3))) return;
    faces.push({ panel: i, x0: -w, x1: w, top, low, z, porch: slab });
  });
  if (!faces.length) return 0;
  const pick = <T>(list: readonly T[]) => list[Math.floor(r() * list.length)], roll = r();
  const stone = k.ink(pick(['fieldstone', 'ledgestone', 'fieldstone']), pick(['#d2c4a8', '#c4b594', '#bfae92']), 0.45), brick = k.ink('brickRed', pick(['#985b48', '#8c5444', '#a8674f']), 0.45), cap = k.ink('concreteWorn', '#b0a99b', 0.5);
  const boards = k.ink('boardBatten', pick(['#8b7762', '#9a958a', '#7c8076', '#b9b2a2']), 0.55), shade = k.ink('paint', '#2a2622', 0.3), plank = k.ink('planks', '#8b7762', 0.6), steel = k.ink('steel', '#6f716c', 0.5);
  // Stone or brick under the house itself. Under the porch, where nobody paid a mason twice, wood more often than not.
  const under: Ink = masonry ? (roll < 0.7 ? stone : brick) : roll < 0.45 ? stone : roll < 0.7 ? brick : boards, kind = (['lath', 'boards', 'stone', 'lath', 'slats'] as const)[Math.floor(r() * 5)];
  let door = false, most = 0;
  faces.forEach((f, n) => {
    const w = f.x1 - f.x0, h = f.top - f.low, x = (f.x0 + f.x1) / 2, y = (f.top + f.low) / 2, z = f.z, bare = h - 0.12;
    most = Math.max(most, bare);
    const box = (bx: number, by: number, a: number, b: number, d: number, skin: Ink, at = z) => k.part('pilaster', f.panel, [bx, by, at], [a, b, d], skin);
    if (!f.porch) {
      box(x, y, w, h, 0.05, under); box(x, f.top - 0.04, w, 0.08, 0.09, under === boards ? 'trim' : cap);
      if (n % 3 === 1 && w > 1.2) k.part('louvre', f.panel, [x + w * 0.2, f.top - 0.34, z - 0.05], [0.46, 0.3, 0.05], 'trim');
    } else if (kind === 'stone') { box(x, y, w, h, 0.07, stone); box(x, f.top + 0.05, w, 0.1, 0.13, cap); }
    else if (kind === 'boards') { box(x, y, w, h, 0.04, boards); for (const e of [f.top - 0.06, f.low + 0.24]) box(x, e, w, 0.11, 0.065, 'trim'); }
    else {
      // Laths before the dark. Piers of brick carry the slab at both ends, so the wood only has to keep out dogs.
      box(x, y, w, h, 0.012, shade);
      const step = 0.2, wide = w - 0.5;
      if (kind === 'lath') { for (let i = 1; i < wide / step; i++) box(f.x0 + 0.25 + i * step, y, 0.045, h, 0.04, 'trim'); }
      for (let i = 1; i < h / (kind === 'lath' ? step : 0.15); i++) box(x, f.top - i * (kind === 'lath' ? step : 0.15), wide, kind === 'lath' ? 0.045 : 0.1, kind === 'lath' ? 0.026 : 0.04, kind === 'lath' ? 'trim' : plank);
      box(x, f.top - 0.05, w, 0.11, 0.06, 'trim');
      for (const e of [f.x0 + 0.17, f.x1 - 0.17]) box(e, y, 0.34, h, 0.09, brick);
    }
    if (f.porch) {
      // The short sides of the porch are seen from the drive.
      const deep = k.panels[f.panel].half[2] * 2, side: Ink = kind === 'stone' ? stone : kind === 'boards' ? boards : kind === 'slats' ? plank : under === boards ? boards : brick;
      for (const e of [-1, 1]) k.part('pilaster', f.panel, [e < 0 ? f.x0 - 0.02 : f.x1 + 0.02, y, deep / 2 - 0.02], [0.05, h, deep - 0.04], side);
    }
    // One door, in a face wide enough, on the higher side of the slope: as tall as the slope allows.
    if (!door && bare > 1 && w > 1.9 && r() < (f.porch ? 0.45 : 0.3)) {
      door = true;
      const tall = Math.min(bare - 0.2, 1.75), at = f.x0 + w * (r() < 0.5 ? 0.24 : 0.76), mid = f.low + 0.14 + tall / 2, out = z - 0.05;
      box(at, mid, 1.02, tall + 0.12, 0.05, 'trim', out); box(at, mid, 0.86, tall, 0.075, plank, out);
      for (const e of [-tall * 0.34, tall * 0.34]) box(at, mid + e, 0.8, 0.1, 0.1, plank, out);
      box(at + 0.34, mid, 0.05, 0.16, 0.12, steel, out);
    }
  });
  return most;
}
