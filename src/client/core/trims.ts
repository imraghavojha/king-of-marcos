import type { Vec3 } from '../../shared/types.ts';
import type { World } from '../../sim/world.ts';
import { HULLS } from './trim-boxes.ts';
import backs from './seat-backs.json' with { type: 'json' };

/** And the backs of the seats in the stands of 04 and 06: between two rows nobody could stand if they had bodies. Made by tools/furniture/backs.mjs. */
const DRAWN: readonly [string, { panels: number; list: number[][] }][] = [...Object.entries(HULLS), ...Object.entries(backs)];

/** Side of the cells, and numbers of one trim: middle, half sizes, cosine and sine of its turn and of its slope, the panel it hangs on, lowest and highest point, squared reach seen from above. */
const CELL = 4, N = 14, none: readonly number[] = [];
const cell = (x: number, z: number) => Math.floor(x / CELL) + 65536 * Math.floor(z / CELL);

/**
 * Plinths, pilasters, frames of doors, posts and beams that the houses draw on a panel of one thickness. The lens and a hand on the wall meet them where one sees them, and they go with their panel.
 * The simulation knows nothing of them: rounds, eyes, bodies, floors and ways ask World, which is the same with and without. trim-boxes.ts was measured where players come, reports/handoff/foundation/FINISHB-page.md.
 */
export class Trims {
  count = 0;
  private data: number[] = [];
  private cells = new Map<number, number[]>();
  /** Cells with something in them, folded to 256 by 256: most of what a ray crosses is empty, and a look here is cheaper than one in the map. */
  private some = new Uint8Array(65536);
  add([x, y, z]: Readonly<Vec3>, [w, h, d]: Readonly<Vec3>, yaw: number, pitch: number, panel: number) {
    const i = this.count++, c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), depth = Math.abs(cp) * d + Math.abs(sp) * h;
    const up = Math.abs(cp) * h + Math.abs(sp) * d;
    this.data.push(x, y, z, w, h, d, c, s, cp, sp, panel, y - up, y + up, w * w + depth * depth + 1e-6);
    const u = Math.abs(c) * w + Math.abs(s) * depth + 0.3, v = Math.abs(s) * w + Math.abs(c) * depth + 0.3;
    for (let a = Math.floor((x - u) / CELL); a <= Math.floor((x + u) / CELL); a++) for (let b = Math.floor((z - v) / CELL); b <= Math.floor((z + v) / CELL); b++) { this.some[(a & 255) | ((b & 255) << 8)] = 1; const k = a + 65536 * b, l = this.cells.get(k); if (l) l.push(i); else this.cells.set(k, [i]); }
  }
  /** How far a ray gets before it meets one, or `limit`. */
  ray(w: World, [x, y, z]: Readonly<Vec3>, [dx, dy, dz]: Readonly<Vec3>, limit: number): number {
    const { data, some } = this, across = dx * dx + dz * dz;
    let u = Math.floor(x / CELL), v = Math.floor(z / CELL);
    const right = dx > 0 ? 1 : -1, down = dz > 0 ? 1 : -1, stepX = Math.abs(dx) > 1e-9 ? CELL / Math.abs(dx) : Infinity, stepZ = Math.abs(dz) > 1e-9 ? CELL / Math.abs(dz) : Infinity;
    let nextX = stepX === Infinity ? Infinity : ((dx > 0 ? u + 1 : u) * CELL - x) / dx, nextZ = stepZ === Infinity ? Infinity : ((dz > 0 ? v + 1 : v) * CELL - z) / dz;
    for (let t = 0; t <= limit; ) {
      const list = some[(u & 255) | ((v & 255) << 8)] ? this.cells.get(u + 65536 * v) : undefined;
      if (nextX < nextZ) { t = nextX; nextX += stepX; u += right; } else { t = nextZ; nextZ += stepZ; v += down; }
      if (list) for (const i of list) {
        const o = i * N, a = x - data[o], f = z - data[o + 2], off = a * dz - f * dx, end = y + dy * limit;
        if (off * off > data[o + 13] * across + 1e-9 || data[o + 11] > (end > y ? end : y) || data[o + 12] < (end < y ? end : y)) continue;
        const b = y - data[o + 1];
        const panel = data[o + 10]; if (!w.active(panel)) continue;
        const c = data[o + 6], s = data[o + 7], cp = data[o + 8], sp = data[o + 9], q = a * s + f * c, e = dx * s + dz * c;
        let near = 0, far = limit;
        for (let k = 0; k < 3; k++) {
          const p = k === 0 ? a * c - f * s : k === 1 ? b * cp + q * sp : q * cp - b * sp, d = k === 0 ? dx * c - dz * s : k === 1 ? dy * cp + e * sp : e * cp - dy * sp, half = data[o + 3 + k];
          if (Math.abs(d) < 1e-8) { if (Math.abs(p) > half) { far = -1; break; } continue; }
          const m = -p / d, r = half / Math.abs(d); near = Math.max(near, m - r); far = Math.min(far, m + r); if (far < near) break;
        }
        // Whoever stands in it already sees out of it: a man in cover presses closer to the panel than its plinth is thick.
        if (far < near || near >= limit || near === 0) continue;
        limit = near;
      }
    }
    return limit;
  }
  /** Is one within `r` of an upright line of height `h`? */
  touch(w: World, x: number, y: number, z: number, r: number, h: number): boolean {
    const { data } = this;
    for (const i of this.cells.get(cell(x, z)) ?? none) {
      const o = i * N, a = x - data[o], f = z - data[o + 2], b = y + h / 2 - data[o + 1], c = data[o + 6], s = data[o + 7], cp = data[o + 8], sp = data[o + 9], q = a * s + f * c;
      if (Math.abs(a * c - f * s) >= data[o + 3] + r || Math.abs(b * cp + q * sp) >= data[o + 4] + (h / 2) * Math.abs(cp) + r * Math.abs(sp) || Math.abs(q * cp - b * sp) >= data[o + 5] + r * Math.abs(cp) + (h / 2) * Math.abs(sp) || !w.active(data[o + 10])) continue;
      return true;
    }
    return false;
  }
}

/** For a comparison: the lens without them. */
export const muted = { on: false };
const known = new WeakMap<World, Trims | null>(); let asked: World | null = null, had: Trims | null = null;
/** Those of a world, made when somebody asks for them first. Asked for every ray, and nearly always of the same world. */
export function trimsOf(world: World): Trims | null {
  if (world === asked) return had;
  let all = known.get(world); if (all !== undefined) { asked = world; return (had = all); }
  all = null;
  if (world.boxes) for (const [house, made] of DRAWN) {
    const base = world.boxes.findIndex((q, i) => q.b === +house && q.owner === i); let many = 0; if (base >= 0) while (world.boxes[base + many]?.b === +house && world.boxes[base + many].owner === base + many) many++;
    // Another build of the house has other panels: then rather nothing than a wall in a door.
    if (many !== made.panels) continue; all ??= new Trims();
    for (const [panel, x, y, z, w, h, d, yaw, pitch] of made.list) { const c = world.boxes[base + panel].panel.center; all.add([c[0] + x, c[1] + y, c[2] + z], [w, h, d], yaw, pitch, base + panel); }
  }
  known.set(world, all); asked = world; return (had = all);
}
/** The ray of the lens, cut short by them. */
export const trimRay = (world: World | null, o: Readonly<Vec3>, d: Readonly<Vec3>, limit: number): number => world && !muted.on ? (trimsOf(world)?.ray(world, o, d, limit) ?? limit) : limit;
export const atTrim = (world: World, x: number, y: number, z: number, r: number, h: number): boolean => (!muted.on && trimsOf(world)?.touch(world, x, y, z, r, h)) || false;
