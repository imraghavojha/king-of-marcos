import type { ClientContext } from '../core/context.ts';
import type { Vec3 } from '../../shared/types.ts';
import type { Effects } from './effects.ts';
import { TILE } from './particles.ts';
import { indoors } from './shade.ts';

/**
 * Something as large as a room strikes water. No dust comes out of a lake: a wall of water stands up along it, white at the top and torn
 * into drops that rain down for two seconds, and a ring of foam runs out from it. `at` lies on the surface. Whoever is inside what fell
 * sees it stand outside the windows, so none of it rises under a roof.
 */
export function drench(at: Vec3, reach: number, power: number, ctx: ClientContext, fx: { particles: Effects['particles']; haze: Pick<Effects['haze'], 'puff'> }) {
  const p = fx.particles, r = p.random, few = ctx.tier === 'low' ? 0.4 : 1, wide = Math.min(9, reach * 1.8);
  /** A place on the water `out` times as far as the edge, or further if a roof is over it. Null: a roof all the way. */
  const spot = (a: number, out: number, up: number): Vec3 | null => {
    for (const more of [0, 3, 6]) {
      const q: Vec3 = [at[0] + Math.cos(a) * (wide * out + more), at[1] + up, at[2] + Math.sin(a) * (wide * out + more)];
      if (indoors(ctx, q) === 1) return q;
    }
    return null;
  };
  for (let i = 0, n = Math.round((16 + 34 * power) * few); i < n; i++) {
    const a = ((i + r.next()) * 6.283) / n, q = spot(a, 0.75 + r.next() * 0.35, 0.1);
    if (!q) continue;
    const jet = p.emit(i % 3 ? TILE.spray + (i & 3) : TILE.drops + (i & 1), q, i % 4 ? 0xb9c4c6 : 0xe2e9e8, 0.7 + r.next() * 0.9, 1 + r.next() * 0.7, 0.72, 0, r.next() * 0.25);
    jet.vel.set(Math.cos(a) * (1.5 + r.next() * 3.5), (5 + 7 * r.next()) * (0.5 + 0.6 * power), Math.sin(a) * (1.5 + r.next() * 3.5));
    jet.gravity = 9.81; jet.drag = 0.35; jet.growth = 1.5 + 1.6 * power; jet.spin = r.signed() * 0.6;
    // Two drops with every jet: they leave it, fall back, and are short lines to the eye.
    for (let k = 0; k < 2; k++) {
      const drop = p.emit(TILE.streak, q, 0xdfe8ea, 0.02 + r.next() * 0.025, 1.3 + r.next() * 0.9, 0.75, 0, r.next() * 0.3);
      drop.vel.set(Math.cos(a) * (1 + r.next() * 6), (6 + 9 * r.next()) * (0.5 + 0.5 * power), Math.sin(a) * (1 + r.next() * 6));
      drop.gravity = 9.81; drop.stretch = 0.035; drop.floor = at[1];
    }
  }
  // The mist it leaves.
  for (let i = 0, n = Math.round((5 + 6 * power) * few); i < n; i++) {
    const a = ((i + r.next()) * 6.283) / n, q = spot(a, 1, 0.8 + r.next() * 1.6);
    if (q) fx.haze.puff(q, [Math.cos(a) * (1.5 + 2 * power), 1 + r.next() * 1.2, Math.sin(a) * (1.5 + 2 * power)], 1.1 + power, 1.3 + r.next() * 0.9, 0xcfd8da, 0.34, 1.6 + power * 1.6, 1.8);
  }
  const ring = p.emit(TILE.wave, [at[0], at[1] + 0.06, at[2]], 0xdde6e6, wide, 1.6, 0.55);
  ring.flat = true; ring.growth = wide * 1.8;
}
