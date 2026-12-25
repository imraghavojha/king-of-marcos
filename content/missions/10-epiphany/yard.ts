import type { MissionContext } from '../../../src/sim/mission.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { cast, dismiss, doing, engage, one, towards } from './cast.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { GOES, SINKS, SLAM } from './mast.ts';
import { slots } from './trial.ts';

// Who is in the street when sixty metres of steel come down on it. A file on its way round the courthouse passes under the
// mast, and a guard stands on the north steps. They hear the stone, look up, shout and run for their lives, to both sides. From
// there they stare and point at whoever comes over their heads, and jump back every time another length of it falls down.
//
// Nobody on the platform can see the street: the edge of the roof hides it. So they are put there when it begins.
type C = MissionContext;
const GROUP = 'below';
/** Where each of them walks as it begins, and where he runs. The last three stand on the steps, right under the gable. */
interface Man { unit: UnitId; at: Vec3; to: Vec3; slow?: number }
const file = (k: number): Vec3 => [-171.5 - (k >> 1) * 2.5, -25.2, 685.5 + (k % 2) * 1.7];
const MEN: Man[] = [
  ...Array.from({ length: 10 }, (_, k): Man => { const at = file(k), side = at[0] > -180 ? 1 : -1; return { unit: k % 4 === 1 ? 'spearman' : k === 0 ? 'manAtArms' : 'levy', at, to: [-180.3 + side * (13 + (k * 5) % 7), -25.2, 684 + ((k * 7) % 11) - 3], slow: k === 5 ? 1.5 : k === 8 ? 1.1 : 0 }; }),
  { unit: 'spearman', at: [-177.2, -25.2, 703.8], to: [-166.5, -25.6, 700.5] },
  { unit: 'spearman', at: [-184.4, -25, 704.2], to: [-194.5, -24.9, 703.4], slow: 0.5 },
  { unit: 'levy', at: [-178.4, -25.2, 699.4], to: [-166, -25.5, 695.5], slow: 1.2 },
];
export function yard(c: C) {
  if (c.counters['mo/go'] === undefined || c.counters['mo/way'] !== 1) return;
  const t = since(c, 'mo/go') - 2.6, g = host(c), a = g.s.army, v = a.view;
  if (mark(c, 'yard')) {
    for (const m of MEN) c.act(one(GROUP, m.unit, m.at, m.at[2] > 695 ? 0 : Math.PI / 2));
    return;
  }
  if (mark(c, 'yard/on')) engage(c, GROUP);
  // In the hall nobody sees them any more.
  if (c.counters['mo/done'] !== undefined) { if (mark(c, 'yard/off')) dismiss(c, GROUP); return; }
  const all = slots(c, GROUP), alive = new Set(cast(c, GROUP));
  // The last time something came down out there.
  const falls = [SLAM, ...SINKS].map((s, n) => (n > 1 ? s + 1.2 : s)).filter((s) => t >= s).at(-1) ?? -Infinity;
  all.forEach((i, k) => {
    const m = MEN[k];
    if (!m || !alive.has(i) || a.stun[i] || a.vy[i] || a.thrown[i]) return;
    const look: Vec3 = [-180.3, -10, t < SLAM ? 664 : 690], own = ((k * 37) % 10) / 10, here: Vec3 = [v.x[i], v.y[i], v.z[i]], out = Math.sign(m.to[0] + 180.3);
    // They walk, and one of the guards stamps his feet.
    if (t < 0.15 + own * 0.35) { if (k < 10) towards(c, i, [here[0] - 4, here[1], here[2]], 1.25); else doing(c, i, 'stand', [-180, 0, 680]); return; }
    // Something has struck up there. What is it?
    if (t < 1.4 + own * 0.8) { doing(c, i, k % 3 === 1 ? 'point' : 'stand', look); return; }
    // It moves. One shouts, and then all of them run. Two do not believe it.
    if (t < GOES - 0.3 + own * 0.9 + (m.slow ?? 0)) { doing(c, i, k % 4 === 0 ? 'shout' : k % 4 === 2 ? 'duck' : 'point', look); return; }
    const back = Math.max(0, falls), since = t - back, goal: Vec3 = [m.to[0] + out * (falls > SLAM ? 2.4 * SINKS.filter((s) => t >= s).length : 0), m.to[1], m.to[2]];
    if (Math.hypot(goal[0] - here[0], goal[2] - here[2]) > 0.4) {
      // Hands over their heads for a moment while it strikes, whoever is not away from under it yet.
      if (t > SLAM && since < 0.5 && Math.abs(here[0] + 180.3) < 7) { doing(c, i, 'duck', look); return; }
      if (falls > SLAM && since < own * 0.5) { doing(c, i, 'duck', look); return; }
      towards(c, i, goal, 4.9 - own * 0.9);
      return;
    }
    doing(c, i, since < 1.1 + own ? 'duck' : k % 3 === 0 ? 'point' : k % 5 === 1 ? 'shout' : 'stand', c.players.find((p) => p.health > 0)?.position as Vec3 ?? look);
  });
}
