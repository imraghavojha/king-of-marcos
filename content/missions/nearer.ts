import type { MissionContext } from '../../src/sim/mission.ts';
import type { UnitId, Vec3 } from '../../src/shared/types.ts';
import { hidden } from '../../src/sim/director.ts';
import { host } from './06-home-court/host.ts';

// Three and four players: men a mission sends anyway start on the stairs next to them, unseen, and not at the far end of the house. `send`
// looks for a place in the plan only, and in a house with floors that is any of them. Used by 09 and 12. With one or two nobody asks here.
type C = MissionContext;
export const many = (c: C) => c.players.length > 2;
/** Out of reach of one's hand (`hidden` wants twelve metres), and not a long walk. A metre up or down counts three times. */
const CLOSE = 12.5, WIDE = 44;
/** Steps, a landing, or the next floor, but never his own: there somebody would come out of a corner that has no door. */
const OWN = 0.7, NEXT = 5.6;
/** Whoever sees one place sees those beside it. */
const BESIDE = 2.5;

/** So many places together that nobody can see and from which one walks to them. With `not`, on another side of them than that. */
export function steps(c: C, men: number, not?: ArrayLike<number>): Vec3[] {
  const g = host(c), { land } = g, all: { i: number; d: number }[] = [];
  for (const p of c.players) {
    if (p.health <= 0) continue;
    const [x, y, z] = p.position, home = land.near(p.position, 3), off = not && Math.atan2(not[0] - x, not[2] - z);
    if (home < 0) continue;
    for (let i = 0; i < land.count; i++) {
      const h = Math.abs(land.y[i] - y);
      if (h < OWN || h > NEXT || land.part[i] !== land.part[home]) continue;
      const flat = Math.hypot(land.x[i] - x, land.z[i] - z), d = flat + h * 3;
      if (flat < CLOSE || d > WIDE || (off !== undefined && Math.cos(Math.atan2(land.x[i] - x, land.z[i] - z) - off) > 0.5)) continue;
      all.push({ i, d });
    }
  }
  all.sort((a, b) => a.d - b.d || a.i - b.i);
  const out: Vec3[] = [], seen: Vec3[] = [], flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
  for (const { i } of all) {
    const at = [...land.point(i)] as Vec3, first = out[0];
    // Together, a step apart.
    if (first && (flat(at, first) > 4 || Math.abs(at[1] - first[1]) > 2.5 || out.some((o) => flat(at, o) < 0.9))) continue;
    if (!first && seen.some((o) => flat(at, o) < BESIDE && Math.abs(at[1] - o[1]) < 2)) continue;
    if (hidden(g, ...at)) out.push(at);
    else seen.push(at);
    if (out.length === men) return out;
    if (seen.length > 60) break;
  }
  return out;
}
/** They start there. Null: there is no such place just now, and nobody has come. */
export function come(c: C, units: UnitId[], group: string, contingent?: 'lantern', not?: ArrayLike<number>): Vec3 | null {
  const at = steps(c, units.length, not);
  if (!at.length || at.length < units.length) return null;
  units.forEach((unit, i) => c.act({ spawn: { unit, at: at[i], group, fixed: true, contingent } }));
  return at[0];
}
