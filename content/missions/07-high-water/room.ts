import type { MissionContext } from '../../../src/sim/mission.ts';
import { poses } from '../../../src/sim/roles.ts';
import { host } from '../06-home-court/host.ts';
import { routed } from './bed.ts';

const LOOSE = ['sit', 'spectate', 'flee'].map((p) => poses.indexOf(p as (typeof poses)[number]));
const CLOSE = 0.34, STEP = 0.018;
/**
 * After the drum nobody leads them any more: some look on, some run into the same corner. The engine keeps two apart who march or fight,
 * but not two who have stopped. Whoever stands in somebody else shuffles aside, as slowly as one does without noticing it.
 */
export function room(c: MissionContext) {
  if (!routed(c)) return;
  const g = host(c), a = g.s.army, v = a.view, some: number[] = [];
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !a.deck[i] && LOOSE.includes(v.pose[i])) some.push(i);
  for (let n = 1; n < some.length; n++) {
    const j = some[n];
    for (let k = 0; k < n; k++) {
      const i = some[k], dx = v.x[j] - v.x[i], dz = v.z[j] - v.z[i], d = Math.hypot(dx, dz);
      if (d >= CLOSE || Math.abs(v.y[j] - v.y[i]) > 1) continue;
      // Away from him, and if there is a wall, along it.
      const from = d > 0.02 ? Math.atan2(dz, dx) : j * 2.4;
      for (const turn of [0, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4]) {
        const x = v.x[j] + Math.cos(from + turn) * STEP, z = v.z[j] + Math.sin(from + turn) * STEP, y = g.world.groundHeight(x, z, v.y[j] + 0.4);
        if (Math.abs(y - v.y[j]) > 0.25 || g.world.blocked(x, y, z, 0.25, 1.5)) continue;
        v.x[j] = x; v.y[j] = y; v.z[j] = z;
        break;
      }
      break;
    }
  }
}
