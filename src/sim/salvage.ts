import type { UnitId, Vec3 } from '../shared/types.ts';
import { WEAPON_STATS } from '../shared/weapons.ts';
import { firearm } from './players.ts';
import type { Game } from './index.ts';

const carriers = new Set<UnitId>(['looter', 'crossbowman', 'longbowman', 'engineer', 'sapper']);

/** A single loose pair, shared by the whole party. Never a fresh box for
 * each seat, and never on distant casualties, vehicles or a scripted fall. */
export function salvage(g: Game) {
  const { s, mission } = g;
  if ((!mission.supplies || mission.supplies === 'full') && mission.id !== '04-new-year') return;
  if (s.weaponsLowered || s.openingHold || s.time < (s.counters['salvage/next'] ?? 0)) return;
  for (const e of g.events) {
    if (e.type !== 'soldierDeath' || !carriers.has(e.unit) || (e.cause !== 'bullet' && e.cause !== 'melee' && e.cause !== 'blast')) continue;
    const [x, y, z] = e.position;
    const key = 'salvage/act/' + s.step;
    if ((s.counters[key] ?? 0) >= 1 + s.players.length) return;
    if (!s.players.some(p => {
      const w = WEAPON_STATS[p.weapon];
      return p.health > 0 && !p.unarmed && p.vehicle === null && firearm(p.weapon) &&
        p.ammo + p.reserve <= Math.max(3, w.magazine) &&
        Math.abs(p.position[1] - y) < 3 && Math.hypot(p.position[0] - x, p.position[2] - z) <= 25;
    })) continue;
    if (s.pickups.some(q => q.reward === 'ammo' && Math.abs(q.position[1] - y) < 2 && Math.hypot(q.position[0] - x, q.position[2] - z) < 4)) continue;
    // Beside his shoulder, then by his feet if the wall is in the way.
    for (const offset of [0.65, -0.65, 0]) {
      const X = x + Math.cos(e.yaw) * offset, Z = z - Math.sin(e.yaw) * offset;
      const Y = g.world.groundHeight(X, Z, y + 0.35);
      if (Math.abs(Y - y) > 0.5 || g.world.blocked(X, Y + 0.03, Z, 0.33, 1.75) ||
          g.world.covered(x, y + 0.7, z, X, Y + 0.16, Z)) continue;
      const position: Vec3 = [X, Y, Z];
      s.pickups.push({ reward: 'ammo', position, loose: 2 });
      s.counters[key] = (s.counters[key] ?? 0) + 1;
      s.counters['salvage/next'] = s.time + 30 * 20;
      return;
    }
  }
}
