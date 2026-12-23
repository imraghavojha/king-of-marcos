import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { mark, since } from './host.ts';

/**
 * Walks freed people along legs that are known to be clear. Left to themselves they head straight for anything they can
 * see at chest height, and a bench on the way stops them for good. Progress lives in the counters. `gap` lets a group
 * leave one after another, in the order given.
 */
export function walk(c: MissionContext, name: string, routes: Record<string, Vec3[]>, gap = 0) {
  mark(c, 'walk/' + name);
  const started = since(c, 'walk/' + name);
  Object.entries(routes).forEach(([id, legs], i) => {
    const h = c.person(id), key = 'walk/' + name + '/' + id, n = c.counters[key] ?? 0;
    if (!h || h.mode !== 'hide' || !legs[n]) return;
    if (started < i * gap) { h.hideAt = [...h.position]; return; }
    h.hideAt = [...legs[n]];
    if (n < legs.length - 1 && Math.hypot(h.position[0] - legs[n][0], h.position[2] - legs[n][2]) < 0.42) c.counters[key] = n + 1;
  });
}
