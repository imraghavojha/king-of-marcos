import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { host, since } from '../06-home-court/host.ts';

// For the few whom the play itself moves: the inspector, and whoever has to get off the stage. They walk where anybody can walk.
type C = MissionContext;
/** Room for him there, and no step deeper or higher than a stair. */
function stands(c: C, x: number, y: number, z: number) {
  const w = host(c).world;
  return Math.abs(w.groundHeight(x, z, y + 0.4) - y) < 0.45 && !w.blocked(x, y, z, 0.26, 1.75);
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
    const from = g.land.near([x, y, z], 3), goal = from < 0 ? -1 : g.land.near(to, 3, g.land.part[from]);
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
 * a floor: from the back of the stage it sent them down 1.6 m, and under the ramp it held the inspector at the flap.
 */
export function walk(c: C, i: number, to: Vec3, near: number, step: number, who: string): boolean {
  const g = host(c), v = g.s.army.view, d = Math.hypot(to[0] - v.x[i], to[2] - v.z[i]);
  if (d <= near) return false;
  const [X, Z] = way(c, i, to, Math.min(30, d - near), who), ex = X - v.x[i], ez = Z - v.z[i], e = Math.hypot(ex, ez) || 1;
  for (const turn of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) {
    const s = Math.sin(turn), k = Math.cos(turn), ux = (ex * k - ez * s) / e, uz = (ez * k + ex * s) / e, x = v.x[i] + ux * step, z = v.z[i] + uz * step;
    if (!stands(c, x, v.y[i], z)) continue;
    // placed: a step like any other, asked for room and for the floor just above.
    [v.x[i], v.y[i], v.z[i]] = [x, g.world.groundHeight(x, z, v.y[i] + 0.4), z];
    v.yaw[i] = Math.atan2(-ux, -uz);
    return true;
  }
  return false;
}
