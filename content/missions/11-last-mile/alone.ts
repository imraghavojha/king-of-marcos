import type { MissionContext } from '../../../src/sim/mission.ts';
import { host } from '../06-home-court/host.ts';
import { aboard, driven } from './bed.ts';

// Whoever plays alone has one pair of eyes, and in this mission also the wheel. He is hunted like everybody else, he hears and
// sees all of it, but not all of it strikes at once. No health for it, no weaker blows: only fewer at the same time.
type C = MissionContext;
/** Men who may strike or shoot at the same time. */
const AT_ONCE = 2,
  /** Seconds without a blow after he has been down. */
  AIR = 8,
  /** Seconds on foot until nobody new comes for him. */
  WALKS = 2;

/** Seconds of air that are left, for everybody. */
export const air = (c: C) => Math.max(0, ((c.counters['air/until'] ?? 0) - c.tick) / 30);
/** How many are at him or on their way right now: on his bed, or riding beside him. */
export function pressing(c: C) {
  const { counters } = c, a = host(c).s.army, v = a.view;
  let n = 0;
  for (const car of driven(c)) n += aboard(c, car).filter((i, slot) => slot > 0 && i !== undefined).length;
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && counters['ride/' + v.id[i]] !== undefined) n++;
  return n;
}
/** May so many more come? With friends always. */
export const may = (c: C, more: number) => air(c) <= 0 && (c.players.length > 1 || pressing(c) + more <= AT_ONCE);

export function mercy(c: C) {
  const { counters } = c, g = host(c), a = g.s.army, v = a.view;
  if (g.events.some((e) => (e.type === 'mission' && e.phase === 'restore') || e.type === 'playerRevived')) counters['air/until'] = c.tick + AIR * 30;
  if (c.players.length > 1) return;
  const p = c.players[0];
  if (!(p.health > 0) || p.stance === 'downed') return;
  // On foot he is not a chase any more. Those who are there stay, and nobody new is sent. (On the way home one rider, when it stays quiet: `halted` in riders.ts.)
  counters.walks = p.vehicle === null ? (counters.walks ?? 0) + 1 : 0;
  const walks = counters.walks >= WALKS * 30;
  if (walks && g.s.director.enabled) (counters['walks/quiet'] = 1), c.act({ director: false });
  else if (!walks && counters['walks/quiet']) (counters['walks/quiet'] = 0), c.act({ director: true });
  const near: [number, number][] = [];
  for (let i = 0; i < v.count; i++) {
    if (!(a.hp[i] > 0) || v.pose[i] || a.boss[i] || counters['on/' + v.id[i]] !== undefined || counters['ride/' + v.id[i]] !== undefined) continue;
    const d = Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]);
    if (d < 45) near.push([d, i]);
  }
  near.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  // The others come close, shout, and wait for their turn. Whoever has begun to strike finishes it.
  near.forEach(([, i], k) => { if ((k >= AT_ONCE || air(c) > 0) && !a.wind[i]) a.delay[i] = Math.max(a.delay[i], 14); });
}
