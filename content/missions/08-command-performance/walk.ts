import { turnTo } from '../../../src/sim/lure.ts';
import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { tread } from '../../../src/sim/tread.ts';
import { host, since } from '../06-home-court/host.ts';

// For the few whom the play itself moves: the inspector, and whoever has to get off the stage. They walk where anybody can walk.
type C = MissionContext;
/** Room for him there, and no step deeper or higher than a stair. */
function stands(c: C, x: number, y: number, z: number) {
  const w = host(c).world;
  return Math.abs(w.groundHeight(x, z, y + 0.4) - y) < 0.45 && !w.blocked(x, y, z, 0.26, 1.75);
}
/** The square to walk to. The nearest one may lie on the other side of a thin wall from the place itself, and then he has arrived and stands before the wall. */
function square(c: C, to: Vec3, part: number) {
  const { land, world } = host(c), plain = land!.near(to, 3, part);
  let best = plain, least = Infinity;
  for (let k = 0; k < 9; k++) {
    const i = land!.near([to[0] + (k % 3) - 1, to[1], to[2] + Math.floor(k / 3) - 1], 1.5, part);
    if (i < 0) continue;
    const [x, y, z] = land!.point(i), d = Math.hypot(x - to[0], z - to[2]);
    if (d < least && !world.covered(x, y + 1.2, z, to[0], to[1] + 1.2, to[2])) [best, least] = [i, d];
  }
  return best;
}
/** Where he goes next on his way to `to`: there, if nothing stands between for `far` metres, or else the next corner. */
function way(c: C, i: number, to: Vec3, far: number, who: string): [number, number] {
  const g = host(c), v = g.s.army.view, m = c.counters, x = v.x[i], y = v.y[i], z = v.z[i], d = Math.hypot(to[0] - x, to[2] - z) || 1;
  let clear = true;
  for (let k = 0.2; k < far && clear; k += 0.2) clear = stands(c, x + ((to[0] - x) / d) * k, y, z + ((to[2] - z) / d) * k);
  if (clear || !g.land) { delete m[who + '/wayAt']; return [to[0], to[2]]; }
  // A way is looked for twice a second. It costs a millisecond.
  if (m[who + '/wayAt'] === undefined || since(c, who + '/wayAt') > 0.5 || Math.hypot(m[who + '/wayX'] - x, m[who + '/wayZ'] - z) < 0.25) {
    m[who + '/wayAt'] = c.tick;
    [m[who + '/wayX'], m[who + '/wayZ']] = [to[0], to[2]];
    const from = g.land.near([x, y, z], 3), goal = from < 0 ? -1 : square(c, to, g.land.part[from]);
    if (goal >= 0 && goal !== from) {
      g.land.spread(from, 90, goal);
      const w = g.land.route(goal);
      // The first corners are often behind him already.
      if (w) for (let k = 3; k < w.length; k += 3) if (Math.hypot(w[k] - x, w[k + 2] - z) > 0.5) { [m[who + '/wayX'], m[who + '/wayZ']] = [w[k], w[k + 2]]; break; }
    }
  }
  return [m[who + '/wayX'], m[who + '/wayZ']];
}

/**
 * One step of `step` metres towards a place, until he is `near` metres from it. False when he has not moved. tread() of the engine asks for walls but not for the edge of
 * a floor: from the back of the stage it sent them down 1.6 m. So the way is chosen here, and tread() only makes the next step of it.
 */
export function walk(c: C, i: number, to: Vec3, near: number, step: number, who: string): boolean {
  const g = host(c), v = g.s.army.view, d = Math.hypot(to[0] - v.x[i], to[2] - v.z[i]);
  if (d <= near) return false;
  const stride = ([X, Z]: readonly number[]) => {
    const ex = X - v.x[i], ez = Z - v.z[i], e = Math.hypot(ex, ez) || 1, length = Math.min(step, e, 5.5 / 30);
    return { X, Z, ex, ez, length, y: g.world.groundHeight(v.x[i] + ex * length / e, v.z[i] + ez * length / e, v.y[i] + 0.4) };
  };
  const steep = (y: number) => Math.abs(y - v.y[i]) > 0.45;
  // The map chooses the aisle. Rapier decides how much of this stride is possible.
  let next = stride(way(c, i, to, Math.min(30, d - near), who));
  if (steep(next.y)) {
    // At the very edge of the stage the straight line to the next corner can dip over it, and he ran on the spot for ever. First to the middle of his own square.
    const own = g.land?.near([v.x[i], v.y[i], v.z[i]], 1) ?? -1;
    if (own < 0) return false;
    const [x, , z] = g.land!.point(own);
    next = stride([x, z]);
    if (steep(next.y) || next.length < 0.03) return false;
  }
  const { X, Z, ex, ez, y, length } = next;
  [v.x[i], v.z[i]] = tread(g, { key: who, at: [v.x[i], v.y[i], v.z[i]], man: i }, [X, y, Z], length);
  const floor = g.world.groundHeight(v.x[i], v.z[i], v.y[i] + 0.4);
  if (Math.abs(floor - v.y[i]) <= 0.45) v.y[i] = floor;
  turnTo(g, i, Math.atan2(-ex, -ez), 0.14);
  return true;
}

/** Show the next visible bend through the theatre. Cache only the short approach to it. */
export function corner(c: C, to: Vec3): Vec3 {
  const p = c.players.find((q) => q.health > 0);
  if (!p) return to;
  const { land, world } = host(c), [x, y, z] = p.position, m = c.counters;
  if (!land || !world.covered(x, y + 1.3, z, to[0], to[1] + 1, to[2])) return to;
  if (m['bend/act'] === host(c).s.step && since(c, 'bend') < 0.4 && Math.hypot(x - m['bend/x'], z - m['bend/z']) > 1)
    return [m['bend/x'], m['bend/y'], m['bend/z']];
  const from = land.near(p.position, 3), goal = from < 0 ? -1 : land.near(to, 4, land.part[from]);
  if (goal < 0 || goal === from) return to;
  land.spread(from, 150, goal);
  const path = land.route(goal);
  if (path) for (let k = path.length - 3; k >= 3; k -= 3) {
    const [a, b, d] = [path[k], path[k + 1], path[k + 2]];
    if (Math.hypot(a - x, d - z) < 1 || world.covered(x, y + 1.3, z, a, b + 0.7, d)) continue;
    m['bend'] = c.tick;
    m['bend/act'] = host(c).s.step;
    m['bend/x'] = a; m['bend/y'] = b; m['bend/z'] = d;
    return [a, b, d];
  }
  return to;
}
