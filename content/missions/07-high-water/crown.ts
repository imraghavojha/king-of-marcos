import type { MissionContext } from '../../../src/sim/mission.ts';
import type { UnitId } from '../../../src/shared/types.ts';
import { wound } from '../../../src/sim/combat.ts';
import { pose } from '../../../src/sim/roles.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { bays, crownY, damZ } from './places.ts';

/**
 * Six who stay on the wall. While all the others already know better they stand on it and hold it, one on each length, and whoever pulls
 * the pin has them over him. One of them runs when the first jet comes out. The others go with the length they stand on.
 */
type C = MissionContext;
type G = ReturnType<typeof host>;
const MEN: UnitId[] = ['engineer', 'manAtArms', 'levy', 'engineer', 'levy', 'manAtArms'], RUNNER = 5;
export const holds = (g: G, i: number) => g.s.army.groups[g.s.army.group[i]] === 'crown';
/** Nobody appears in front of anybody: far off, or behind his back. */
const unseen = (g: G) => g.s.players.every((p) => {
  const x = 464.2 - p.position[0], z = damZ - p.position[2], d = Math.hypot(x, z);
  return p.health <= 0 || d > 90 || (d > 16 && (-Math.sin(p.yaw) * x - Math.cos(p.yaw) * z) / d < -0.1);
});
export function crown(c: C) {
  const g = host(c), m = c.counters, a = g.s.army, v = a.view, gone = since(c, 'dam/breaks');
  if ((c.id === 'drum' || (c.id === 'water' && !c.big)) && m['crown/up'] === undefined && c.tick % 10 === 3 && unseen(g)) {
    mark(c, 'crown/up');
    MEN.forEach((unit, k) => c.act({ spawn: { unit, at: [bays[k][0] + 0.3 * Math.sin(k * 4), crownY, damZ - 0.1 + 0.2 * Math.cos(k * 3)], yaw: Math.PI + 0.5 * Math.sin(k * 2.3), pose: k % 2 ? 'guard' : 'work', wakes: 'hurt', fixed: true, group: 'crown', contingent: 'guild' } }));
  }
  if (m['crown/up'] === undefined || gone > 3) return;
  let k = -1;
  for (let i = 0; i < v.count; i++) {
    if (!holds(g, i)) continue;
    k++;
    if (a.hp[i] <= 0 || (k === RUNNER && m['crown/runs'] !== undefined)) continue;
    if (k === RUNNER && since(c, 'gives') > 1.3) { mark(c, 'crown/runs'); a.passive[i] = 0; pose(g, i, 'flee'); continue; }
    // With the bay he stands on, and no later: some of them stood in the air for a second.
    if (gone > Math.max(0, Math.abs((k % 6) - 2.5) * 0.6 - 0.2) || (gone >= 0 && g.world.groundHeight(v.x[i], v.z[i], crownY + 0.4) < crownY - 0.25)) { wound(g, i, 9999, [1.2 * Math.sin(k * 2), 2.8, 6 + Math.cos(k)], 'fall'); continue; }
    a.passive[i] = a.calm[i] = 1;
    a.steady[i] = 4e9;
    v.y[i] = crownY;
  }
}
