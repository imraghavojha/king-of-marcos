import type { MissionContext, Spawn } from '../../../src/sim/mission.ts';
import { watched } from '../../../src/sim/entrance.ts';
import { host } from '../06-home-court/host.ts';
import { driven } from './bed.ts';
import { THIEF } from './wheel.ts';
import { areas } from './places.ts';
import { climb, spotOn, street } from './riders.ts';

// What stands on the street. It is always about a hundred and twenty metres in front of you, whichever street you take,
// and gone once it is as far behind you. Every kind asks for something else from a driver.
type C = MissionContext;
type Man = [unit: Spawn['unit'], side: number, fore: number];
const KINDS: { id: string; men: Man[]; pose: Spawn['pose'] }[] = [
  // Straight through.
  { id: 'column', pose: 'patrol', men: [['levy', -1, 0], ['levy', 0.6, 0.4], ['levy', -0.7, 2], ['manAtArms', 0.9, 2.3], ['levy', -1, 4], ['levy', 0.8, 4.4], ['levy', 0, 6]] },
  // Not through these: a spear stops a car. The other half of the street is free.
  { id: 'hedge', pose: 'guard', men: [['spearman', -3, 0], ['spearman', -1.5, 0], ['spearman', 0, 0], ['levy', -2.2, 2.4], ['levy', -0.7, 2.4]] },
  // Past, and quickly.
  { id: 'bows', pose: 'guard', men: [['crossbowman', 4.6, 0], ['crossbowman', 4.8, 1.8], ['crossbowman', -4.7, 5], ['levy', 4.2, -2]] },
  { id: 'dogs', pose: 'guard', men: [['dog', 3.4, 0], ['dog', 3.9, 1], ['dog', -3.6, 2], ['levy', 4.4, 1.5]] },
  { id: 'shields', pose: 'guard', men: [['pavise', -0.8, 0], ['pavise', 0.6, 0], ['levy', -0.4, 1.6], ['levy', 0.8, 1.8], ['levy', -1.5, 2]] },
];
/** Points of the street, two metres each. */
const FAR = 62, EVERY = 46;
/** Metres before the wall of wagons. Whoever stands beside the street there with a crossbow is driven past, and then he has the back of everybody who works at the chain. */
export const NO_BOWS = 150;
/** The kinds with a crossbow in them. Whoever carries the big shield has one as well. */
const SHOOT = ['bows', 'shields'];
export function ahead(c: C) {
  const { counters } = c, g = host(c), a = g.s.army, v = a.view;
  if (c.tick % 10) return;
  for (const car of driven(c)) {
    const s = street(c, car);
    // The thief knows them. They step out of his way, and what they have in their hands is for whoever stands on his bed.
    const thief = car.occupants[0] === THIEF;
    if (s.off > 14 || car.speed < 5) continue;
    const at = s.at + s.way * FAR, key = `ahead/${s.n}/${Math.floor(at / (thief ? EVERY * 2 : EVERY))}`;
    if (counters[key] !== undefined) continue;
    counters[key] = c.tick;
    const n = (counters['ahead/n'] = (counters['ahead/n'] ?? -1) + 1);
    // The first two are easy, and it never sends the same twice in a row.
    const next = thief ? KINDS[n % 2 ? 3 : 2] : KINDS[n < 2 ? n * 3 : (n * 3 + ((s.n + Math.floor(at / EVERY)) % 2)) % KINDS.length], flip = (n + s.n) % 2 ? -1 : 1;
    const near = at < 1 || at > s.t.x.length - 2 ? undefined : spotOn(c, s.t, at, 0, climb(c, s.t, s.at, at, car.position[1]));
    if (!near) continue;
    // Four people are not always in the same street. Nobody rises out of the asphalt before the one who stands there.
    if (watched(g, ...near.at)) continue;
    const [x, , z] = areas.wall.center, kind = SHOOT.includes(next.id) && Math.hypot(near.at[0] - x, near.at[2] - z) < NO_BOWS ? KINDS[0] : next;
    for (const [unit, side, fore] of kind.men) {
      const p = spotOn(c, s.t, at + (fore * s.way) / 2, side * flip, near.at[1]);
      if (p) c.act({ spawn: { unit, at: p.at, yaw: p.yaw + (s.way > 0 ? Math.PI : 0), group: 'street', pose: kind.pose, fixed: true, wakes: 'seen' } });
    }
  }
  // Behind everybody it is over. Nobody runs after a car for half a mile.
  for (let i = v.count - 1; i >= 0; i--) {
    if (!(a.hp[i] > 0) || !['street', 'pack'].includes(a.groups[a.group[i]]) || counters['on/' + v.id[i]] !== undefined || counters['ride/' + v.id[i]] !== undefined || counters['her/by'] === v.id[i]) continue;
    if (c.players.every((p) => p.health <= 0 || Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) > 150)) c.retire(v.id[i]);
  }
}
