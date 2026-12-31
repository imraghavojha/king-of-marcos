// Experiment D: who judges a way. Neither of the maps: a fine grid of the game's own questions (World.blocked, groundHeight), a quarter of a metre a square.
import type { World } from '../../../src/sim/world.ts';
import type { P3 } from './candidates.ts';
import { Walker } from '../../../src/physics/walker.ts';
import { STEP } from '../../../src/shared/over.ts';

const Q = 0.25;
/** Everywhere that a man of 0.31 m gets to from `from`, never more than a step up or down at a time. */
export class Truth {
  x: number[] = []; y: number[] = []; z: number[] = []; part: number[] = [];
  private at = new Map<number, number[]>();
  readonly w: World;
  constructor(w: World, seeds: P3[], inside: (x: number, z: number) => boolean, most = 4e6) {
    this.w = w;
    seeds.forEach((s, k) => {
      const y = w.groundHeight(s[0], s[2], s[1] + 0.5), first = this.add(s[0], y, s[2], k);
      if (first < 0) return;
      for (let h = first; h < this.x.length && h < most; h++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = this.x[h] + a * Q, Z = this.z[h] + b * Q;
        if (!inside(X, Z)) continue;
        const Y = w.groundHeight(X, Z, this.y[h] + STEP);
        if (Math.abs(Y - this.y[h]) <= STEP) this.add(X, Y, Z, k);
      }
    });
  }
  private add(x: number, y: number, z: number, part: number) {
    const i = Math.round(x / Q), j = Math.round(z / Q), key = (i + 32768) * 65536 + j + 32768, l = this.at.get(key);
    x = i * Q; z = j * Q;
    if (l?.some((k) => Math.abs(this.y[k] - y) < 0.6)) return -1;
    if (this.w.blocked(x, y, z, 0.31, 1.7)) return -1;
    const n = this.x.length;
    this.x.push(x); this.y.push(y); this.z.push(z); this.part.push(part);
    if (l) l.push(n); else this.at.set(key, [n]);
    return n;
  }
}
/** Walks along a way as a body would. Where it cannot go on, or '' if it gets there. `goal`: must end within a metre of it. */
export type Solid = (x: number, y: number, z: number) => boolean;
/** The round body that Rapier moves, 0.29 m. */
export const bodyOf = (w: World): Solid => { const a = new Walker(w); return (x, y, z) => a.blocked(x, y, z, 0.29, 1.7); };
/** What a soldier asks before each step (army.ts). It takes him for a square, so at a corner it wants up to 0.41 m. */
export const stepOf = (w: World): Solid => (x, y, z) => w.blocked(x, y, z, 0.28, 1.66);
export function walks(w: World, way: P3[], goal: P3, solid: Solid): { why: string; at: P3; leg: number } | null {
  let y = way[0][1];
  y = w.groundHeight(way[0][0], way[0][2], y + STEP);
  for (let i = 1; i < way.length; i++) {
    const [ax, , az] = way[i - 1], [bx, , bz] = way[i], d = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(d / 0.1));
    for (let k = 1; k <= n; k++) {
      const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n, Y = w.groundHeight(x, z, y + STEP);
      if (y - Y > 0.5) return { why: 'edge', at: [x, y, z], leg: i };
      if (solid(x, Y, z)) return { why: 'solid', at: [x, Y, z], leg: i };
      y = Y;
    }
  }
  const e = way[way.length - 1];
  return Math.hypot(e[0] - goal[0], e[2] - goal[2]) > 1 || Math.abs(y - goal[1]) > 0.9 ? { why: 'elsewhere', at: [e[0], y, e[2]], leg: way.length } : null;
}
export const metres = (way: P3[]) => { let d = 0; for (let i = 1; i < way.length; i++) d += Math.hypot(way[i][0] - way[i - 1][0], way[i][2] - way[i - 1][2]); return d; };
/** The same numbers every time. */
export const dice = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
