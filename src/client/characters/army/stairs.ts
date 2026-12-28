// Keep the first few casualties where they land. On a crowded, intact
// flight a later fall can continue downhill until it runs out of slope.
// A stair is one sloping panel, not a building or a bucket of X,Z space.
import type { World } from '../../../sim/world.ts';
import type { Vec3 } from '../../../shared/types.ts';

export interface Descent {
  dx: number; dz: number; acceleration: number;
  foot: Vec3;
}

export class Stairs {
  private counts = new Map<number, number>();
  reset() { this.counts.clear(); }

  spill(world: World | undefined, at: Vec3, offset: number): Descent | undefined {
    if (!world?.underfoot) return;
    const [x, y, z] = at;
    for (const i of world.underfoot(x, z)) {
      const { panel: p, c, s, cp, sp } = world.boxes[i];
      if (p.kind !== 'stair' || Math.abs(sp) < 0.24 || cp < 0.65 || !world.active(i)) continue;
      const a = x - p.center[0], b = z - p.center[2], v = a * s + b * c;
      const h = (p.half[1] - v * sp) / cp;
      if (Math.abs(a * c - b * s) > p.half[0] || Math.abs(v * cp - h * sp) > p.half[2] + 0.02 ||
          Math.abs(p.center[1] + h - y) > 0.14) continue;
      const n = this.counts.get(i) ?? 0;
      if (n < 6) { this.counts.set(i, n + 1); return; }

      const sign = Math.sign(sp), dx = s * sign, dz = c * sign;
      const run = p.half[2] * cp + p.half[1] * Math.abs(sp) - v * sign;
      // A missing landing, wall or rail is a reason to leave him here.
      // Check the route once, including a little run-out onto the landing.
      const end = run + 0.35 + 0.85 * offset;
      let floor = y;
      for (let j = 1, steps = Math.ceil(end / 0.4); j <= steps; j++) {
        const d = end * j / steps, u = x + dx * d, w = z + dz * d;
        const next = world.groundHeight(u, w, floor + 0.16);
        if (!Number.isFinite(next) || next < floor - 0.52 || world.blocked(u, next + 0.15, w, 0.15, 0.45, true)) return;
        floor = next;
      }
      return { dx, dz, foot: [x + dx * end, floor, z + dz * end], acceleration: 9.81 * cp * (Math.abs(sp) - 0.14 * cp) };
    }
  }
}
