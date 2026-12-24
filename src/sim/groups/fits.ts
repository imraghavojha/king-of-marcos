import type { Game } from '../index.ts';
import type { Vec3 } from '../../shared/types.ts';
import { card } from './list.ts';
import type { GroupId } from './types.ts';

/** How well a place suits a group, for somebody who stands there: 0 not at all, 1 made for it. */
export function fits(g: Game, id: GroupId, at: Vec3, player = 0) {
  const { needs } = card(id),
    w = g.world,
    p = g.s.players[player];
  if (!p) return 0;
  const [x, y, z] = at,
    q = p.position,
    dx = q[0] - x,
    dz = q[2] - z,
    d = Math.hypot(dx, dz);
  if (Math.abs(q[1] - y) > needs.drop) return 0;
  if (g.land) {
    const k = g.land.near(at, 3);
    if (k < 0 || !needs.land.includes(g.land.kind(k))) return 0;
  }
  if (needs.sky && w.sheltered(q[0], q[1] + 1.9, q[2], q[1] + 40)) return 0;
  if (needs.calm && (g.s.weather === 'storm' || g.s.weather === 'rain')) return 0;
  let score = 1;
  if (d < needs.range[0]) score *= d / needs.range[0];
  if (d > needs.range[1] * 2) score *= 0.6;
  // How wide is the ground halfway and at the start?
  const f = Math.max(0.1, d),
    rx = -dz / f,
    rz = dx / f;
  let wide = Infinity;
  for (const t of [0, 0.35, 0.7]) {
    let n = 0;
    for (const side of [-1, 1]) {
      let h = y + (q[1] - y) * t;
      for (let r = side < 0 ? 0 : 0.7; r <= needs.wide[1] / 2; r += 0.7) {
        const X = x + dx * t + rx * r * side,
          Z = z + dz * t + rz * r * side,
          Y = w.groundHeight(X, Z, h + 0.6);
        if (Math.abs(Y - h) > 0.7 || w.blocked(X, Y, Z, 0.25, 1.6) || w.waterHeight(X, Z) > Y + 0.4) break;
        h = Y;
        n += 0.7;
      }
    }
    wide = Math.min(wide, n);
  }
  if (wide < needs.wide[0]) return 0;
  score *= Math.min(1, 0.5 + (0.5 * wide) / needs.wide[1]);
  if (w.covered(x, y + 1.5, z, q[0], q[1] + 1.2, q[2])) score *= 0.75;
  return score;
}
